import { useState } from 'react';
import { Send, Heart } from 'lucide-react';

export default function WishForm({ onSubmit, sending = false, sendStatus = null }) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [localNotice, setLocalNotice] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalNotice('');
    if (!name.trim() || !message.trim()) {
      setLocalNotice('Bạn hãy điền tên và lời chúc nhé!');
      return;
    }
    if (name.length > 40 || message.length > 400) {
      setLocalNotice('Tên tối đa 40 ký tự, lời chúc tối đa 400 ký tự.');
      return;
    }
    onSubmit(name, message);
  };

  return (
    <form className="wish-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label htmlFor="wish-sender">Tên của bạn</label>
        <input
          id="wish-sender"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ví dụ: Minh Anh..."
          maxLength="40"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="wish-message">Lời chúc dành cho Mộng Dao</label>
        <textarea
          id="wish-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Viết điều dễ thương bạn muốn gửi đến Mộng Dao..."
          rows="4"
          maxLength="400"
          required
        />
        <span className="char-count">{message.length} / 400 ký tự</span>
      </div>

      {localNotice && <p className="notice error">{localNotice}</p>}

      <div className="form-actions">
        <small className="heart-note">
          <Heart size={14} /> Lời chúc của bạn sẽ được Mộng Dao đọc sau khi hoàn thành trò chơi
        </small>
        <button
          type="submit"
          className="btn btn-primary btn-send"
          disabled={sending || !name.trim() || !message.trim()}
        >
          {sending ? 'Đang gửi...' : 'Gửi lời chúc'} <Send size={16} />
        </button>
      </div>

      {sendStatus === 'success' && (
        <p className="notice success">💖 Đã gửi lời chúc thành công! Cảm ơn bạn.</p>
      )}
      {sendStatus === 'error' && (
        <p className="notice error">Không gửi được. Hãy thử lại sau nhé!</p>
      )}
    </form>
  );
}
