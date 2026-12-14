import { useState, useCallback, useEffect } from 'react';
import { supabase, isOnlineEnabled } from '../services/supabase/client';

export function useWishes(sessionToken) {
  const [wishes, setWishes] = useState([]);
  const [revealed, setRevealed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState(null); // 'success' | 'error'

  // Tải danh sách lời chúc đã duyệt
  const loadWishes = useCallback(async () => {
    if (!isOnlineEnabled || !supabase) {
      // Fallback localStorage
      try {
        const stored = JSON.parse(localStorage.getItem('birthday-quest-wishes') || '[]');
        setWishes(stored);
      } catch { setWishes([]); }
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const { data, error: err } = await supabase
        .from('birthday_wishes')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      if (err) throw err;
      setWishes(data || []);
    } catch {
      setError('Không thể tải lời chúc.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Tải danh sách đã mở (chỉ cho session này)
  const loadRevealed = useCallback(async () => {
    if (!isOnlineEnabled || !supabase || !sessionToken) {
      try {
        const stored = JSON.parse(localStorage.getItem('birthday-quest-revealed') || '[]');
        setRevealed(stored);
      } catch { setRevealed([]); }
      return;
    }
    try {
      // Lấy session_id từ token
      const { data: session } = await supabase
        .from('game_sessions')
        .select('id')
        .eq('session_token', sessionToken)
        .maybeSingle();
      if (!session) return;

      const { data: reveals } = await supabase
        .from('wish_reveals')
        .select('wish_id')
        .eq('session_id', session.id);
      setRevealed((reveals || []).map((r) => r.wish_id));
    } catch { /* ignore */ }
  }, [sessionToken]);

  useEffect(() => {
    loadWishes();
    loadRevealed();
  }, [loadWishes, loadRevealed]);

  // Gửi lời chúc mới
  const submitWish = useCallback(async (senderName, message) => {
    const cleanName = senderName.trim();
    const cleanMessage = message.trim();

    if (!cleanName || !cleanMessage) {
      setSendStatus('error');
      return { success: false, message: 'Bạn hãy điền tên và lời chúc nhé!' };
    }
    if (cleanName.length > 40 || cleanMessage.length > 400) {
      setSendStatus('error');
      return { success: false, message: 'Tên tối đa 40 ký tự, lời chúc tối đa 400 ký tự.' };
    }

    setSending(true);
    setSendStatus(null);

    const item = {
      sender_name: cleanName,
      message: cleanMessage,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    if (!isOnlineEnabled || !supabase) {
      // Demo local
      try {
        const current = JSON.parse(localStorage.getItem('birthday-quest-wishes') || '[]');
        const newItem = { ...item, id: `local-${Date.now()}` };
        localStorage.setItem('birthday-quest-wishes', JSON.stringify([newItem, ...current]));
        setWishes([newItem, ...current]);
        setSending(false);
        setSendStatus('success');
        return { success: true, message: 'Đã lưu lời chúc trên thiết bị này.' };
      } catch {
        setSending(false);
        setSendStatus('error');
        return { success: false, message: 'Lưu thất bại.' };
      }
    }

    try {
      const { data, error: err } = await supabase
        .from('birthday_wishes')
        .insert(item)
        .select()
        .single();
      if (err) throw err;
      setWishes((prev) => [data, ...prev]);
      setSending(false);
      setSendStatus('success');
      return { success: true, message: 'Lời chúc đã được gửi đến Mộng Dao. Cảm ơn bạn! 💖' };
    } catch {
      setSending(false);
      setSendStatus('error');
      return { success: false, message: 'Chưa gửi được lời chúc. Thử lại sau nhé!' };
    }
  }, []);

  // Đánh dấu đã mở lời chúc
  const markRevealed = useCallback(async (wishId) => {
    if (revealed.includes(wishId)) return;
    setRevealed((prev) => [...prev, wishId]);

    if (!isOnlineEnabled || !supabase || !sessionToken) {
      try {
        const stored = JSON.parse(localStorage.getItem('birthday-quest-revealed') || '[]');
        if (!stored.includes(wishId)) {
          localStorage.setItem('birthday-quest-revealed', JSON.stringify([...stored, wishId]));
        }
      } catch { /* ignore */ }
      return;
    }

    try {
      const { data: session } = await supabase
        .from('game_sessions')
        .select('id')
        .eq('session_token', sessionToken)
        .maybeSingle();
      if (!session) return;

      await supabase.from('wish_reveals').insert({
        session_id: session.id,
        wish_id: wishId,
      });
    } catch { /* ignore - local state đã cập nhật */ }
  }, [revealed, sessionToken]);

  return {
    wishes,
    revealed,
    loading,
    error,
    sending,
    sendStatus,
    submitWish,
    markRevealed,
    reload: loadWishes,
  };
}
