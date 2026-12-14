import { useState } from 'react';
import { Gift, CheckCircle2, Heart } from 'lucide-react';

export default function Level5Treasure({ onComplete }) {
  const [stage, setStage] = useState('closed'); // closed | opening | open | done
  const [message, setMessage] = useState('');

  const openChest = () => {
    setStage('opening');
    setMessage('Rương kho báu đang mở...');
    setTimeout(() => {
      setStage('open');
      setMessage('Chúc mừng! Bạn đã thu thập đủ 4 mảnh ghép bí mật.');
    }, 1000);
    setTimeout(() => {
      setStage('done');
      setMessage('Khu vực lời chúc sinh nhật đã được mở khóa!');
      onComplete();
    }, 2500);
  };

  return (
    <section className="level level-5">
      <div class="level-header">
        <span className="level-icon">🎁</span>
        <h2>Màn 5: Kho báu sinh nhật</h2>
      </div>

      <div className="level-card">
        <div className="treasure-scene">
          <div
            className={`chest ${stage !== 'closed' ? 'chest-open' : 'chest-closed'}`}
            onClick={stage === 'closed' ? openChest : undefined}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && openChest()}
            aria-label="Mở rương kho báu"
          >
            <div className="chest-lid"></div>
            <div className="chest-body"></div>
            <div className="chest-lock">🔒</div>
            <div className="chest-shine" aria-hidden="true"></div>
          </div>

          {stage === 'opening' && (
            <div className="chest-glow"></div>
          )}

          {stage === 'open' && (
            <div className="treasure-content">
              <Gift size={32} className="gift-icon" />
              <h3>Kho báu đã mở!</h3>
              <p>{message}</p>
              <div className="treasure-items">
                <span>💖</span> <span>🎂</span> <span>✦</span> <span>🎁</span> <span>🌷</span>
              </div>
            </div>
          )}

          {stage === 'done' && (
            <div className="treasure-done">
              <CheckCircle2 size={32} fill="#22c55e" />
              <h3>Hoàn thành hành trình!</h3>
              <p>Bạn đã mở khóa tất cả mảnh ghép và khu vực lời chúc sinh nhật.</p>
              <p className="next-hint">Tiến đến thư mục amore...</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
