import { useState, useCallback } from 'react';
import { EnvelopeOpen, Heart, Sparkles, ArrowRight } from 'lucide-react';

export default function WishEnvelope({ wish, isRevealed, onReveal, onNext }) {
  const [opened, setOpened] = useState(isRevealed);
  const [hovering, setHovering] = useState(false);

  const handleClick = () => {
    if (!opened) {
      setOpened(true);
      onReveal();
    }
  };

  return (
    <article
      className={`wish-envelope ${opened ? 'opened' : 'closed'} ${hovering ? 'hover' : ''}`}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      aria-label={`Lời chúc từ ${wish.sender_name}`}
    >
      <div className="envelope-front">
        <div className="envelope-flap"></div>
        <div className="envelope-body">
          <EnvelopeOpen size={18} className="envelope-icon" />
          <span className="envelope-label">Thư từ {wish.sender_name}</span>
        </div>
      </div>

      {opened && (
        <div className="envelope-content">
          <div className="letter-inner">
            <p className="letter-text">{wish.message}</p>
            <div className="letter-signature">— {wish.sender_name}</div>
            <span className="letter-date">{new Date(wish.created_at).toLocaleDateString('vi-VN')}</span>
          </div>
          <div className="envelope-actions">
            {onNext && (
              <button className="btn btn-primary btn-sm" onClick={onNext}>
                Lời chúc tiếp theo <ArrowRight size={14} />
              </button>
            )}
            <div className="heart-effect">
              <Heart size={14} className="heart-anim" />
              <Sparkles size={12} className="sparkle-anim" />
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
