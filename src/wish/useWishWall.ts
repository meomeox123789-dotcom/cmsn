import { useCallback, useEffect, useState } from 'react';
import { supabase, isOnlineEnabled } from '../services/supabase/client';

export interface Wish {
  id: string;
  sender_name: string;
  message: string;
  created_at: string;
}

export type SendResult = 'ok' | 'error' | 'cooldown';

const LS_WISHES = 'birthday-quest-wishes'; // chế độ demo (không có Supabase), mới nhất ở đầu
const LS_LAST_SENT = 'wish-last-sent';
const COOLDOWN_MS = 30_000;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* trình duyệt chặn storage */
  }
}

const LS_MINE = 'wish-my-edits'; // các lời chúc đã gửi từ trình duyệt này (kèm mã sửa)
const TOKEN_RE = /^[0-9a-f]{32,64}$/;

export interface SavedWishRef {
  token: string;
  name: string;
  snippet: string;
}

export const isValidToken = (t: string | null): t is string => !!t && TOKEN_RE.test(t);
export const editLink = (token: string) => `${window.location.origin}/wish?edit=${token}`;

function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getSavedWishes(): SavedWishRef[] {
  return readJson<SavedWishRef[]>(LS_MINE, []).filter((w) => isValidToken(w.token));
}

function rememberWish(token: string, name: string, message: string): void {
  const ref: SavedWishRef = { token, name, snippet: message.length > 40 ? `${message.slice(0, 40)}…` : message };
  writeJson(LS_MINE, [ref, ...getSavedWishes().filter((w) => w.token !== token)].slice(0, 5));
}

export interface SendOutcome {
  result: SendResult;
  token?: string;
}

/** Gửi lời chúc. Supabase: luôn 'pending' chờ duyệt, kèm mã sửa. Demo: lưu local và coi như đã duyệt. */
export async function sendWish(name: string, message: string): Promise<SendOutcome> {
  const last = Number(localStorage.getItem(LS_LAST_SENT) ?? 0);
  if (Date.now() - last < COOLDOWN_MS) return { result: 'cooldown' };

  const sender_name = name.trim();
  const text = message.trim();
  const token = newToken();
  try {
    if (!isOnlineEnabled || !supabase) {
      const stored = readJson<unknown[]>(LS_WISHES, []);
      const item = {
        id: `local-${Date.now()}`,
        sender_name,
        message: text,
        status: 'approved',
        created_at: new Date().toISOString(),
        edit_token: token,
      };
      writeJson(LS_WISHES, [item, ...stored]);
    } else {
      const { error } = await supabase.rpc('create_wish', { p_name: sender_name, p_message: text, p_token: token });
      if (error) throw error;
    }
    localStorage.setItem(LS_LAST_SENT, String(Date.now()));
    rememberWish(token, sender_name, text);
    return { result: 'ok', token };
  } catch {
    return { result: 'error' };
  }
}

export interface EditableWish {
  sender_name: string;
  message: string;
  locked: boolean;
}
export type LoadEditResult =
  | { state: 'ok'; wish: EditableWish }
  | { state: 'not_found' }
  | { state: 'error' };

export async function loadWishForEdit(token: string): Promise<LoadEditResult> {
  try {
    if (!isOnlineEnabled || !supabase) {
      const found = readJson<Array<Record<string, unknown>>>(LS_WISHES, []).find((w) => w.edit_token === token);
      if (!found) return { state: 'not_found' };
      // Demo: lời chúc hiện luôn trong hòm thư nên cho sửa tự do để dễ thử
      return {
        state: 'ok',
        wish: { sender_name: String(found.sender_name ?? ''), message: String(found.message ?? ''), locked: false },
      };
    }
    const { data, error } = await supabase.rpc('get_wish_by_token', { p_token: token });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : null;
    if (!row) return { state: 'not_found' };
    return {
      state: 'ok',
      wish: { sender_name: String(row.sender_name), message: String(row.message), locked: row.status !== 'pending' },
    };
  } catch {
    return { state: 'error' };
  }
}

export type UpdateResult = 'ok' | 'locked' | 'not_found' | 'error';

export async function updateWish(token: string, name: string, message: string): Promise<UpdateResult> {
  const sender_name = name.trim();
  const text = message.trim();
  try {
    if (!isOnlineEnabled || !supabase) {
      const all = readJson<Array<Record<string, unknown>>>(LS_WISHES, []);
      const idx = all.findIndex((w) => w.edit_token === token);
      if (idx < 0) return 'not_found';
      all[idx] = { ...all[idx], sender_name, message: text };
      writeJson(LS_WISHES, all);
    } else {
      const { data, error } = await supabase.rpc('update_wish_by_token', {
        p_token: token,
        p_name: sender_name,
        p_message: text,
      });
      if (error) throw error;
      if (data !== 'ok') return data === 'locked' ? 'locked' : 'not_found';
    }
    rememberWish(token, sender_name, text);
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Đọc các lời chúc đã duyệt, cũ → mới. enabled=false: không tải gì (tường đang niêm phong). */
export function useWishWall(enabled: boolean) {
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    if (!isOnlineEnabled || !supabase) {
      const local = readJson<Array<Partial<Wish>>>(LS_WISHES, []);
      setWishes(
        local
          .map((w, i) => ({
            id: String(w.id ?? `local-${i}`),
            sender_name: String(w.sender_name ?? ''),
            message: String(w.message ?? ''),
            created_at: String(w.created_at ?? new Date().toISOString()),
          }))
          .filter((w) => w.sender_name && w.message)
          .sort((a, b) => a.created_at.localeCompare(b.created_at)),
      );
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('birthday_wishes')
        .select('id, sender_name, message, created_at')
        .eq('status', 'approved')
        .order('created_at', { ascending: true });
      if (error) throw error;
      setWishes(
        (data ?? []).map((w) => ({
          id: String(w.id),
          sender_name: w.sender_name as string,
          message: w.message as string,
          created_at: w.created_at as string,
        })),
      );
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void load();
  }, [load]);

  // Realtime: lời chúc mới được duyệt thì thêm phong thư mới
  useEffect(() => {
    if (!enabled || !isOnlineEnabled || !supabase) return;
    const client = supabase;
    const channel = client
      .channel('wish-wall')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'birthday_wishes' }, () => {
        void load();
      })
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [enabled, load]);

  return { wishes, loading, loadError, reload: load, demoMode: !isOnlineEnabled };
}
