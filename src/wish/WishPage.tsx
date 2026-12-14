import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { Check, Copy, Heart, Pencil, Send, Sparkles } from 'lucide-react';
import {
  editLink,
  getSavedWishes,
  isValidToken,
  loadWishForEdit,
  sendWish,
  updateWish,
} from './useWishWall';
import type { EditableWish } from './useWishWall';
import { cardLook } from './cardStyle';
import { isOnlineEnabled } from '../services/supabase/client';
import './wish.css';

const NAME_MAX = 40;
const MSG_MAX = 400;

interface CardProps {
  name: string;
  message: string;
  lookKey: string;
}

/** Thiệp xem trước khi đang viết */
function PreviewCard({ name, message, lookKey }: CardProps) {
  const look = cardLook(lookKey);
  const style = {
    '--bg': look.theme.bg,
    '--edge': look.theme.edge,
    '--ink': look.theme.ink,
    '--rot': '0deg',
  } as CSSProperties;

  return (
    <article className="wcard wcard--preview" style={style}>
      <span className={`wcard__tape wcard__tape--${look.tape}`} aria-hidden="true" />
      <span className="wcard__sticker" aria-hidden="true">{look.sticker}</span>
      <p className="wcard__msg">{message || 'Lời chúc của bạn sẽ hiện ở đây…'}</p>
      <footer className="wcard__foot">
        <span className="wcard__name">— {name || 'Tên của bạn'}</span>
      </footer>
    </article>
  );
}

type FormStatus = 'idle' | 'ok' | 'error' | 'cooldown' | 'locked' | 'not_found';

interface FormProps {
  initialToken?: string;
  initialName?: string;
  initialMessage?: string;
}

function EditLinkBox({ token }: { token: string }) {
  const link = editLink(token);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      inputRef.current?.select(); // trình duyệt không cho clipboard: chọn sẵn để bấm Ctrl+C
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="wedit-link">
      <label htmlFor="w-edit-link">Link để sửa lời chúc (chỉ sửa được khi chưa được duyệt)</label>
      <div className="wedit-link__row">
        <input id="w-edit-link" ref={inputRef} readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="wbtn wbtn--ghost" onClick={() => void copy()}>
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Đã chép' : 'Chép'}
        </button>
      </div>
    </div>
  );
}

function WriteForm({ initialToken, initialName = '', initialMessage = '' }: FormProps) {
  const [token, setToken] = useState<string | null>(initialToken ?? null);
  const [name, setName] = useState(initialName);
  const [message, setMessage] = useState(initialMessage);
  const [trap, setTrap] = useState(''); // honeypot chống bot
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<FormStatus>('idle');
  const [justUpdated, setJustUpdated] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const editing = token !== null;
  const canSend = !sending && name.trim().length > 0 && message.trim().length > 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    if (trap) {
      setStatus('ok'); // bot: giả vờ thành công, không gửi gì
      return;
    }
    setSending(true);
    if (token) {
      const r = await updateWish(token, name, message);
      setJustUpdated(true);
      setStatus(r);
    } else {
      const out = await sendWish(name, message);
      setJustUpdated(false);
      if (out.result === 'ok' && out.token) setToken(out.token);
      setStatus(out.result);
    }
    setSending(false);
  };

  const keepEditing = () => setStatus('idle');

  const writeAnother = () => {
    setToken(null);
    setName('');
    setMessage('');
    setStatus('idle');
    setJustUpdated(false);
    if (window.location.search) window.history.replaceState(null, '', '/wish');
    setTimeout(() => nameRef.current?.focus(), 0);
  };

  const previewKey = useMemo(() => `${name}|${message.length % 7}`, [name, message]);

  if (status === 'ok' && token) {
    return (
      <div className="wmodal__panel wmodal__panel--inline">
        <div className="wmodal__done">
          <div className="wmodal__done-icon" aria-hidden="true">{justUpdated ? '✏️' : '💌'}</div>
          <h2>{justUpdated ? 'Đã cập nhật lời chúc!' : 'Đã gửi rồi nè!'}</h2>
          <p>
            {justUpdated
              ? 'Lời chúc mới của bạn đã được lưu. '
              : 'Cảm ơn bạn đã gửi yêu thương đến Mộng Dao. '}
            Lá thư sẽ vào hòm thư sau khi được duyệt, và Mộng Dao sẽ đọc khi mở kho báu trong game 💖
          </p>
          <EditLinkBox token={token} />
          <div className="whero__actions">
            <button className="wbtn wbtn--ghost" onClick={keepEditing}>
              <Pencil size={16} /> Sửa lại lời chúc
            </button>
            <button className="wbtn wbtn--primary" onClick={writeAnother}>
              <Heart size={16} /> Viết thêm một lời chúc
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wmodal__panel wmodal__panel--inline">
      <form onSubmit={handleSubmit} className="wmodal__form">
        <h2>{editing ? 'Sửa lời chúc của bạn' : 'Viết thiệp cho Mộng Dao'}</h2>

        <label htmlFor="w-name">Tên của bạn</label>
        <input
          id="w-name"
          ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NAME_MAX}
          placeholder="Ví dụ: Minh Anh"
          autoComplete="nickname"
        />

        <label htmlFor="w-msg">Lời chúc</label>
        <textarea
          id="w-msg"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={MSG_MAX}
          rows={6}
          placeholder="Viết điều dễ thương bạn muốn gửi đến Mộng Dao…"
        />
        <span className="wmodal__count">{message.length} / {MSG_MAX}</span>

        {/* honeypot: người thật không thấy */}
        <input
          className="wmodal__trap"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={trap}
          onChange={(e) => setTrap(e.target.value)}
          name="website"
        />

        {status === 'error' && <p className="wmodal__note wmodal__note--err">Chưa gửi được, bạn thử lại sau nhé!</p>}
        {status === 'cooldown' && (
          <p className="wmodal__note wmodal__note--err">Bạn vừa gửi xong, đợi một chút rồi gửi tiếp nhé 🌷</p>
        )}
        {status === 'locked' && (
          <p className="wmodal__note wmodal__note--err">
            Lời chúc này đã được duyệt nên không sửa được nữa. Cần chỉnh thì nhắn người tổ chức giúp bạn nhé.
          </p>
        )}
        {status === 'not_found' && (
          <p className="wmodal__note wmodal__note--err">Không tìm thấy lời chúc này, có thể link sửa đã cũ.</p>
        )}

        <button className="wbtn wbtn--primary wmodal__send" type="submit" disabled={!canSend}>
          {sending ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Gửi lời chúc'} <Send size={16} />
        </button>
        {editing && (
          <button type="button" className="wbtn wbtn--ghost" onClick={writeAnother}>
            Viết lời chúc mới
          </button>
        )}
      </form>

      <aside className="wmodal__preview" aria-label="Xem trước thiệp">
        <span className="wmodal__preview-label">Xem trước</span>
        <PreviewCard name={name.trim()} message={message.trim()} lookKey={previewKey} />
      </aside>
    </div>
  );
}

/** Mở từ link /wish?edit=<mã>: tải lời chúc rồi điền sẵn vào form */
function EditLoader({ token }: { token: string }) {
  const [state, setState] = useState<
    { kind: 'loading' } | { kind: 'ready'; wish: EditableWish } | { kind: 'not_found' } | { kind: 'error' }
  >({ kind: 'loading' });

  useEffect(() => {
    let alive = true;
    void loadWishForEdit(token).then((r) => {
      if (!alive) return;
      setState(r.state === 'ok' ? { kind: 'ready', wish: r.wish } : { kind: r.state });
    });
    return () => {
      alive = false;
    };
  }, [token]);

  if (state.kind === 'loading') return <div className="wedit-note" aria-busy="true">Đang tải lời chúc của bạn…</div>;
  if (state.kind === 'not_found') {
    return (
      <div className="wedit-note">
        <h2>Link sửa không hợp lệ</h2>
        <p>Link này có thể bị sai hoặc lời chúc đã bị xóa. Bạn có thể viết một lời chúc mới.</p>
        <a className="wbtn wbtn--primary" href="/wish">Viết lời chúc mới</a>
      </div>
    );
  }
  if (state.kind === 'error') {
    return (
      <div className="wedit-note">
        <h2>Chưa tải được lời chúc</h2>
        <p>Bạn thử tải lại trang sau nhé.</p>
      </div>
    );
  }
  if (state.wish.locked) {
    return (
      <div className="wedit-note">
        <h2>Lời chúc đã được duyệt 💖</h2>
        <p>Để giữ nguyên lá thư Mộng Dao sẽ đọc, lời chúc đã duyệt không sửa được nữa. Cần chỉnh thì nhắn người tổ chức giúp bạn nhé.</p>
        <a className="wbtn wbtn--primary" href="/wish">Viết lời chúc mới</a>
      </div>
    );
  }
  return <WriteForm initialToken={token} initialName={state.wish.sender_name} initialMessage={state.wish.message} />;
}

/** Danh sách lời chúc đã gửi từ trình duyệt này, để quay lại sửa */
function MySent() {
  const [items] = useState(getSavedWishes);
  if (items.length === 0) return null;
  return (
    <section className="wmine" aria-label="Lời chúc bạn đã gửi">
      <h2>Lời chúc bạn đã gửi từ trình duyệt này</h2>
      <ul>
        {items.map((w) => (
          <li key={w.token}>
            <span><strong>{w.name}</strong> — {w.snippet}</span>
            <a href={`/wish?edit=${w.token}`}><Pencil size={14} /> Sửa</a>
          </li>
        ))}
      </ul>
    </section>
  );
}

const FLOATERS = ['🌸', '⭐', '💗', '✨', '🎀', '☁️', '🌷', '🎈'];

export default function WishPage() {
  const [editToken] = useState(() => {
    const t = new URLSearchParams(window.location.search).get('edit');
    return isValidToken(t) ? t : null;
  });

  useEffect(() => {
    document.title = 'Gửi lời chúc sinh nhật cho Lăng Mộng Dao 💌';
  }, []);

  return (
    <div className="wish-root">
      <div className="wish-bg" aria-hidden="true">
        {FLOATERS.map((f, i) => (
          <span key={i} style={{ '--i': i } as CSSProperties}>{f}</span>
        ))}
      </div>

      <main className="wish-main">
        <header className="whero">
          <span className="whero__chip"><Sparkles size={14} /> Gửi lời chúc</span>
          <h1>Gửi lời chúc đến <em>Mộng Dao</em></h1>
          <p>
            Viết vài dòng dễ thương, lời chúc của bạn sẽ được gói thành một lá thư.
            Mộng Dao sẽ đọc tất cả khi mở kho báu trong game 💌
          </p>
          {!isOnlineEnabled && (
            <p className="whero__demo">Chế độ demo: lời chúc chỉ lưu trên trình duyệt này (chưa cấu hình Supabase).</p>
          )}
        </header>

        {editToken ? <EditLoader token={editToken} /> : <WriteForm />}
        {!editToken && <MySent />}

        <footer className="wfoot">Made with 💗 for Lăng Mộng Dao</footer>
      </main>
    </div>
  );
}
