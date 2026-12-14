import { useState, useEffect, useCallback } from 'react';
import { supabase, isOnlineEnabled } from '../services/supabase/client';
import { generateToken, sleep } from '../utils/helpers';

const STORAGE_KEY = 'birthday-quest-session';
const FALLBACK_SESSION_TOKEN = 'demo-local-session';

export function useGameProgress() {
  const [session, setSession] = useState(null);
  const [progress, setProgress] = useState({});
  const [levelsCompleted, setLevelsCompleted] = useState([]);
  const [isCompleted, setIsCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, syncing, synced, error

  const tokenFromUrl = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('token')
    : null;

  // Khôi phục session từ localStorage hoặc tạo mới
  useEffect(() => {
    const init = async () => {
      try {
        let stored = null;
        try {
          stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        } catch { stored = null; }

        let sessionToken = tokenFromUrl || (stored?.sessionToken) || FALLBACK_SESSION_TOKEN;

        // Nếu có token mới từ URL, cập nhật localStorage
        if (tokenFromUrl && (!stored || stored.sessionToken !== tokenFromUrl)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionToken: tokenFromUrl }));
        }

        setSession({ sessionToken });

        if (isOnlineEnabled && supabase) {
          await loadFromSupabase(sessionToken);
        } else {
          loadFromLocal();
        }
      } catch (err) {
        setError('Không thể tải tiến trình游戏.');
        setLoading(false);
      }
    };
    init();
  }, [tokenFromUrl]);

  const loadFromSupabase = useCallback(async (token) => {
    setSyncStatus('syncing');
    try {
      // Lấy hoặc tạo session
      let { data: sessions, error: selErr } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('session_token', token)
        .maybeSingle();

      if (selErr) throw selErr;

      let sessionId;
      if (!sessions) {
        const { data: newSession, error: insErr } = await supabase
          .from('game_sessions')
          .insert({ session_token: token, current_level: 1, is_completed: false })
          .select()
          .single();
        if (insErr) throw insErr;
        sessionId = newSession.id;
        sessions = newSession;
      } else {
        sessionId = sessions.id;
      }

      setSession(sessions);
      setIsCompleted(!!sessions.is_completed);

      // Lấy progress
      const { data: progList, error: progErr } = await supabase
        .from('game_progress')
        .select('*')
        .eq('session_id', sessionId);

      if (progErr) throw progErr;

      const progMap = {};
      const completed = [];
      (progList || []).forEach((p) => {
        progMap[p.level] = p.progress_data || {};
        if (p.is_completed) completed.push(p.level);
      });

      setProgress(progMap);
      setLevelsCompleted(completed);
      setSyncStatus('synced');
      setLoading(false);

      // Lưu vào localStorage làm cache
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        sessionToken: token,
        progress: progMap,
        levelsCompleted: completed,
        isCompleted: !!sessions.is_completed,
      }));
    } catch (err) {
      setError('Mất kết nối Supabase, đang dùng dữ liệu cục bộ.');
      loadFromLocal();
      setSyncStatus('error');
      setLoading(false);
    }
  }, []);

  const loadFromLocal = useCallback(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (stored) {
        setProgress(stored.progress || {});
        setLevelsCompleted(stored.levelsCompleted || []);
        setIsCompleted(!!stored.isCompleted);
      }
    } catch { /* ignore */ }
    setLoading(false);
    setSyncStatus('synced');
  }, []);

  // Lưu progress lên Supabase và localStorage
  const saveProgress = useCallback(async (level, data, completed = false) => {
    const sessionToken = session?.sessionToken || FALLBACK_SESSION_TOKEN;

    // Cập nhật local state ngay
    setProgress((prev) => ({ ...prev, [level]: data }));
    setLevelsCompleted((prev) => {
      const next = completed
        ? [...new Set([...prev, level])]
        : prev.filter((l) => l !== level);
      return next;
    });

    // Lưu localStorage
    const cache = {
      sessionToken,
      progress: { ...progress, [level]: data },
      levelsCompleted: completed
        ? [...new Set([...levelsCompleted, level])]
        : levelsCompleted.filter((l) => l !== level),
      isCompleted: isCompleted,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    } catch { /* ignore */ }

    if (!isOnlineEnabled || !supabase) return;

    try {
      setSyncStatus('syncing');
      // Upsert session level
      await supabase.from('game_sessions').upsert({
        session_token: sessionToken,
        current_level: completed ? Math.max(session?.current_level || 1, level + 1) : session?.current_level || 1,
        is_completed: completed && level === 5,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'session_token' });

      // Upsert progress
      await supabase.from('game_progress').upsert({
        session_id: session?.id,
        level,
        progress_data: data,
        is_completed: completed,
        completed_at: completed ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      });

      if (completed && level === 5) {
        setIsCompleted(true);
      }

      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      // Dữ liệu đã lưu local, sẽ sync lại khi có mạng
    }
  }, [session, progress, levelsCompleted, isCompleted]);

  return {
    session,
    progress,
    levelsCompleted,
    isCompleted,
    loading,
    error,
    syncStatus,
    saveProgress,
  };
}
