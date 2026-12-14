import { useCallback, useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Gamepad2, Heart, Mail, X } from 'lucide-react';
import { useWishWall } from './useWishWall';
import { cardLook } from './cardStyle';
import { SaveSystem } from '../game/systems/SaveSystem';
import './wish.css';
import './wishwall.css';

const LS_READ = 'wishwall-read';
const FLOATERS = ['🌸', '⭐', '💗', '✨', '🎀', '☁️', '🌷', '🎈'];

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('vi-VN');
};

const themeVars = (key: string) => {
  const look = cardLook(key);
  return {
    look,
    style: { '--bg': look.theme.bg, '--edge': look.theme.edge, '--ink': look.theme.ink } as CSSProperties,
  };
};

function loadRead(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_READ) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch {
    return new Set();
  }
}

export default function WishWallPage() {
  // Chỉ mở khi người chơi đã mở rương trong game (trên cùng trình duyệt)
  const [unlocked] = useState(() => SaveSystem.load().chestOpened);
  const { wishes, loading, loadError, reload, demoMode } = useWishWall(unlocked);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [read, setRead] = useState<Set<string>>(loadRead);

  useEffect(() => {
    document.title = 'Hòm thư chúc mừng sinh nhật 💌';
  }, []);

  // Đánh dấu thư đã đọc khi mở
  useEffect(() => {
    if (openIdx === null) return;
    const id = wishes[openIdx]?.id;
    if (!id) return;
    setRead((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, [openIdx, wishes]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_READ, JSON.stringify([...read]));
    } catch {
      /* bỏ qua */
    }
  }, [read]);

  const total = wishes.length;
  const move = useCallback(
    (delta: number) => setOpenIdx((i) => (i === null || total === 0 ? i : (i + delta + total) % total)),
    [total],
  );

  // Bàn phím: Esc đóng, ← → chuyển thư
  useEffect(() => {
    if (openIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenIdx(null);
      else if (e.key === 'ArrowLeft') move(-1);
      else if (e.key === 'ArrowRight') move(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIdx, move]);

  const readCount = wishes.filter((w) => read.has(w.id)).length;
  const firstUnread = wishes.findIndex((w) => !read.has(w.id));
  const current = openIdx !== null ? wishes[openIdx] : undefined;
  const currentTheme = current ? themeVars(`${current.sender_name}|${current.message}`) : null;

  return (
    <div className="wish-root">
      <div className="wish-bg" aria-hidden="true">
        {FLOATERS.map((f, i) => (
          <span key={i} style={{ '--i': i } as CSSProperties}>{f}</span>
        ))}
      </div>

      <main className="wish-main">
        <header className="whero">
          <span className="whero__chip"><Mail size={14} /> Hòm thư sinh nhật</span>
          <h1>Thư chúc mừng dành cho <em>Mộng Dao</em></h1>

          {unlocked ? (
            <>
              <p>
                {total > 0
                  ? `Có ${total} lá thư từ bạn bè đang chờ bạn. Chạm vào từng phong thư để đọc nhé!`
                  : 'Chưa có lá thư nào được duyệt. Hãy quay lại sau nhé!'}
              </p>
              {total > 0 && (
                <div className="whero__actions">
                  {firstUnread >= 0 && (
                    <button className="wbtn wbtn--primary" onClick={() => setOpenIdx(firstUnread)}>
                      <Mail size={16} /> Mở thư chưa đọc
                    </button>
                  )}
                  <a className="wbtn wbtn--ghost" href="/"><Gamepad2 size={16} /> Vào game</a>
                </div>
              )}
              {total > 0 && (
                <div className="whero__count" aria-live="polite">
                  <Heart size={14} fill="currentColor" /> Đã đọc {readCount} / {total} thư
                </div>
              )}
              {demoMode && (
                <p className="whero__demo">Chế độ demo: đang đọc lời chúc lưu trên trình duyệt này.</p>
              )}
            </>
          ) : (
            <p>Hòm thư đang được niêm phong.</p>
          )}
        </header>

        {!unlocked ? (
          <section className="wlocked" aria-label="Hòm thư đang được niêm phong">
            <div className="wlocked__box" aria-hidden="true">🎁</div>
            <h2>Hãy mở rương sinh nhật trước nhé</h2>
            <p>Những lá thư sẽ hiện ra khi bạn mở kho báu ở cuối hành trình trong game 💌</p>
            <a className="wbtn wbtn--primary" href="/"><Gamepad2 size={16} /> Vào game</a>
          </section>
        ) : loading ? (
          <div className="wenv-grid" aria-busy="true">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="wenv wenv--skeleton" />
            ))}
          </div>
        ) : loadError ? (
          <div className="wempty">
            <div className="wempty__icon">🌧️</div>
            <h2>Chưa tải được thư</h2>
            <button className="wbtn wbtn--ghost" onClick={() => void reload()}>Thử lại</button>
          </div>
        ) : total === 0 ? (
          <div className="wempty">
            <div className="wempty__icon">📭</div>
            <h2>Hòm thư còn trống</h2>
            <p>Khi có lời chúc được duyệt, phong thư sẽ hiện ở đây.</p>
          </div>
        ) : (
          <section className="wenv-grid" aria-label="Các phong thư">
            {wishes.map((w, i) => {
              const { look, style } = themeVars(`${w.sender_name}|${w.message}`);
              const isRead = read.has(w.id);
              return (
                <button
                  key={w.id}
                  type="button"
                  className={`wenv${isRead ? ' is-read' : ''}`}
                  style={{ ...style, '--delay': `${Math.min(i, 14) * 50}ms` } as CSSProperties}
                  onClick={() => setOpenIdx(i)}
                  aria-label={`Mở thư của ${w.sender_name}${isRead ? ' (đã đọc)' : ''}`}
                >
                  <span className="wenv__flap" aria-hidden="true" />
                  <span className="wenv__num" aria-hidden="true">#{i + 1}</span>
                  <span className="wenv__seal" aria-hidden="true">{isRead ? look.sticker : '♥'}</span>
                  <span className="wenv__from">Từ: {w.sender_name}</span>
                </button>
              );
            })}
          </section>
        )}

        <footer className="wfoot">Made with 💗 for Lăng Mộng Dao</footer>
      </main>

      {current && currentTheme && openIdx !== null && (
        <div
          className="wletter"
          role="presentation"
          onMouseDown={(e) => e.target === e.currentTarget && setOpenIdx(null)}
        >
          <div
            className="wletter__stage"
            role="dialog"
            aria-modal="true"
            aria-label={`Thư của ${current.sender_name}`}
            style={currentTheme.style}
          >
            <button className="wletter__close" onClick={() => setOpenIdx(null)} aria-label="Đóng thư" autoFocus>
              <X size={18} />
            </button>

            <article className="wletter__paper" key={current.id}>
              <span className={`wcard__tape wcard__tape--${currentTheme.look.tape}`} aria-hidden="true" />
              <span className="wletter__sticker" aria-hidden="true">{currentTheme.look.sticker}</span>
              <p className="wletter__to">Gửi Mộng Dao,</p>
              <div className="wletter__body">{current.message}</div>
              <footer className="wletter__sign">
                <span className="wletter__name">— {current.sender_name}</span>
                <time>{formatDate(current.created_at)}</time>
              </footer>
            </article>

            {total > 1 && (
              <nav className="wletter__nav" aria-label="Chuyển thư">
                <button className="wbtn wbtn--ghost" onClick={() => move(-1)} aria-label="Thư trước">
                  <ChevronLeft size={18} />
                </button>
                <span>{openIdx + 1} / {total}</span>
                <button className="wbtn wbtn--ghost" onClick={() => move(1)} aria-label="Thư sau">
                  <ChevronRight size={18} />
                </button>
              </nav>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
