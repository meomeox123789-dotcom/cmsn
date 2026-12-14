import { useState, useCallback } from 'react';
import { Star, CheckCircle2 } from 'lucide-react';

const TOTAL_STARS = 5;

export default function Level2Stars({ onComplete }) {
  const [found, setFound] = useState(new Set());
  const [message, setMessage] = useState('');

  const handleStarClick = useCallback((index) => {
    if (found.has(index)) return;
    setFound((prev) => {
      const next = new Set(prev);
      next.add(index);
      if (next.size === TOTAL_STARS) {
        setMessage('Tìm đủ 5 ngôi sao! Bạn nhận được mảnh ghép bí mật thứ hai ✨');
        setTimeout(() => onComplete(), 1500);
      }
      return next;
    });
  }, [found, onComplete]);

  const remaining = TOTAL_STARS - found.size;

  return (
    <section className="level level-2">
      <div className="level-header">
        <span className="level-icon">✦</span>
        <h2>Màn 2: Những ngôi sao thất lạc</h2>
      </div>

      <div className="level-card sky-scene">
        <div className="star-counter">
          <Star size={18} fill="#f7d58c" />
          <span>Đã tìm thấy: {found.size} / {TOTAL_STARS}</span>
        </div>

        <div className="stars-field" aria-label="Tìm 5 ngôi sao ẩn">
          {[...Array(TOTAL_STARS)].map((_, i) => {
            const isFound = found.has(i);
            return (
              <div
                key={i}
                className={`star ${isFound ? 'star-found' : 'star-hidden'}`}
                style={{
                  top: ['12%', '38%', '62%', '82%', '45%'][i],
                  left: ['18%', '72%', '28%', '68%', '50%'][i],
                }}
                onClick={() => handleStarClick(i)}
                aria-label={`Ngôi sao ${i + 1}`}
                title="Nhấn để tìm sao"
              >
                {isFound ? (
                  <>
                    <Star size={20} fill="#f7d58c" className="star-glow" />
                    <span className="sparkle">✨</span>
                  </>
                ) : (
                  <span className="star-core">✦</span>
                )}
              </div>
            );
          })}
        </div>

        {found.size > 0 && found.size < TOTAL_STARS && (
          <p className="progress-hint">Còn lại {remaining} ngôi sao nữa thôi!</p>
        )}

        {message && <p className="result-msg success"><CheckCircle2 size={16} /> {message}</p>}
      </div>
    </section>
  );
}
