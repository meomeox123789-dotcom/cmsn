import { useState, useEffect } from 'react';
import { Paperclip, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

const RIDDLE = {
  question:
    'Tôi là thứ có bao nhiêu trang tùy người viết, nhưng không bao giờ là sách. Tôi được gấp nhỏ, đóng phong bì và gửi đến người yêu thích. Tôi là gì?',
  answer: 'thư',
  hint: 'Gộp cách từ đi: "bức thư".',
};

export default function Level1Letter({ onComplete }) {
  const [stage, setStage] = useState('sealed'); // sealed | opened | answering | done
  const [answer, setAnswer] = useState('');
  const [hintVisible, setHintVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [msgType, setMsgType] = useState('');

  const checkAnswer = () => {
    const clean = answer.trim().toLowerCase();
    if (clean === RIDDLE.answer) {
      setMsgType('success');
      setMessage('Đúng rồi! Bạn nhận được mảnh ghép bí mật đầu tiên 💖');
      setStage('done');
      setTimeout(() => onComplete(), 1500);
    } else {
      setMsgType('error');
      setMessage('Chưa đúng đâu, hãy thử lại nhé!');
      setHintVisible(true);
    }
  };

  return (
    <section className="level level-1">
      <div className="level-header">
        <span className="level-icon">💌</span>
        <h2>Màn 1: Bức thư bí mật</h2>
      </div>

      <div className="level-card">
        {stage === 'sealed' && (
          <div className="envelope-wrap" onClick={() => setStage('opened')}>
            <div className="envelope">
              <div className="envelope-flap"></div>
              <div className="envelope-body">
                <Paperclip className="envelope-clip" size={20} />
                <span className="envelope-text">Đối với: Lăng Mộng Dao</span>
              </div>
            </div>
            <p className="envelope-hint">Chạm vào phong bì để mở thư</p>
          </div>
        )}

        {stage === 'opened' && (
          <div className="letter-open animate-open">
            <div className="letter-content">
              <p className="letter-greeting">Kính mến Lăng Mộng Dao,</p>
              <p className="letter-body">
                Bạn nhận được một câu đố từ không gian cyberspace. Giải đúng nó để nhận mảnh ghép bí mật đầu tiên.
              </p>
              <p className="letter-riddle">{RIDDLE.question}</p>
              <button className="btn btn-primary" onClick={() => setStage('answering')}>
                Tôi muốn trả lời
              </button>
            </div>
          </div>
        )}

        {stage === 'answering' && (
          <div className="answer-form">
            <label>Đáp án của bạn:</label>
            <input
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Ví dụ: thư"
              maxLength="20"
              className="answer-input"
            />
            <div className="answer-actions">
              <button className="btn btn-primary" onClick={checkAnswer} disabled={!answer.trim()}>
                Gửi đáp án
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => setHintVisible(!hintVisible)}
              >
                {hintVisible ? 'Ẩn gợi ý' : 'Xem gợi ý'}
              </button>
            </div>
            {hintVisible && (
              <p className="hint-text">💡 {RIDDLE.hint}</p>
            )}
            {message && (
              <p className={`result-msg ${msgType}`}>
                {msgType === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {message}
              </p>
            )}
          </div>
        )}

        {stage === 'done' && (
          <div className="completion">
            <Sparkles className="sparkle-icon" size={32} />
            <h3>Nhiệm vụ hoàn thành!</h3>
            <p>Bạn nhận được <strong>Mảnh ghép bí mật #1</strong></p>
            <p className="next-hint">Chuẩn bị sang màn tiếp theo...</p>
          </div>
        )}
      </div>
    </section>
  );
}
