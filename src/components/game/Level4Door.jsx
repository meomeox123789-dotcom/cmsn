import { useState } from 'react';
import { Key, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

const PUZZLE = {
  question:
    'Tôi mở cửa mà không cần chìa khóa, tôi được hình thành từ âm thanh và ý nghĩa. Nhập một chữ duy nhất.',
  answer: 'mocua',
  hint: 'Gộp từ "mở cửa" thành một từ liền.',
};

export default function Level4Door({ onComplete }) {
const [stage, setStage] = useState('closed');
const [code, setCode] = useState('');
  const [hintVisible, setHintVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [msgType, setMsgType] = useState('');

  const checkCode = () => {
    const clean = code.trim().toLowerCase().replace(/\s/g, '');
    if (clean === PUZZLE.answer) {
      setMsgType('success');
      setMessage('Cánh cửa mở ra! Bạn nhận được mảnh ghép bí mật thứ tư 🗝️');
      setStage('opening');
      setTimeout(() => setStage('open'), 800);
      setTimeout(() => onComplete(), 2000);
    } else {
      setMsgType('error');
      setMessage('Mã chưa đúng, hãy thử lại.');
    }
  };

  return (
    <section className="level level-4">
      <div className="level-header">
        <span className="level-icon">🗝️</span>
        <h2>Màn 4: Chìa khóa cuối cùng</h2>
      </div>

      <div className="level-card">
        <div className="door-scene">
          <div
            className={`door ${stage === 'opening' || stage === 'open' ? 'door-open' : 'door-closed'}`}
          >
            <div className="door-left"></div>
            <div className="door-right"></div>
            <div className="door-knob">🗝️</div>
          </div>

          {stage === 'closed' && (
            <div className="door-puzzle">
              <p className="puzzle-question">{PUZZLE.question}</p>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Nhập mật mã..."
                maxLength="20"
                className="code-input"
              />
              <div className="code-actions">
                <button className="btn btn-primary" onClick={checkCode} disabled={!code.trim()}>
                  Mở cửa
                </button>
                <button
                  className="btn btn-ghost"
                  onClick={() => setHintVisible(!hintVisible)}
                >
                  {hintVisible ? 'Ẩn gợi ý' : 'Xem gợi ý'}
                </button>
              </div>
              {hintVisible && <p className="hint-text">💡 {PUZZLE.hint}</p>}
              {message && (
                <p className={`result-msg ${msgType}`}>
                  {msgType === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  {message}
                </p>
              )}
            </div>
          )}

          {stage === 'open' && (
            <div className="door-open-msg">
              <Sparkles size={24} className="sparkle-icon" />
              <h3>Cánh cửa đã mở!</h3>
              <p>Bạn nhận được <strong>Mảnh ghép bí mật #4</strong></p>
              <p className="next-hint">Đến kho báu cuối cùng...</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
