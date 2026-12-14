import { useState, useCallback } from 'react';
import { Inbox, Heart, Sparkles } from 'lucide-react';

export default function WishList({ wishes, revealedIds, onReveal }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const unrevealed = wishes.filter((w) => !revealedIds.includes(w.id));
  const revealed = wishes.filter((w) => revealedIds.includes(w.id));

  const handleReveal = useCallback((wish) => {
    onReveal(wish.id);
  }, [onReveal]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % unrevealed.length);
  };

  if (wishes.length === 0) {
    return (
      <section className="wish-list empty">
        <div className="empty-state">
          <Inbox size={32} />
          <h3>Chưa có lời chúc nào</h3>
          <p>Hãy trở lại sau khi bạn bè gửi lời chúc đến Mộng Dao nhé!</p>
        </div>
      </section>
    );
  }

  return (
    <section className="wish-list">
      <header className="wish-header">
        <Inbox size={20} />
        <h2>Hộp thư tình yêu</h2>
        <p>{unrevealed.length} thư chưa mở · {revealed.length} thư đã đọc</p>
      </header>

      <div className="envelope-wall">
        {unrevealed.map((wish, i) => (
          <WishEnvelope
            key={wish.id}
            wish={wish}
            isRevealed={false}
            onReveal={() => {
              handleReveal(wish);
              setCurrentIndex(i);
            }}
          />
        ))}
      </div>

      {unrevealed.length > 0 && (
        <div className="active-envelope">
          <h3>Đang đọc: {unrevealed[currentIndex]?.sender_name}</h3>
          <WishEnvelope
            wish={unrevealed[currentIndex]}
            isRevealed={revealedIds.includes(unrevealed[currentIndex]?.id)}
            onReveal={() => handleReveal(unrevealed[currentIndex])}
            onNext={handleNext}
          />
        </div>
      )}

      {revealed.length > 0 && (
        <div className="revealed-section">
          <h3>💌 Những lời chúc đã đọc</h3>
          <div className="revealed-list">
            {revealed.map((wish) => (
              <article key={wish.id} className="revealed-card">
                <Heart size={14} fill="#f472b6" />
                <span>{wish.sender_name}</span>
                <span className="date">{new Date(wish.created_at).toLocaleDateString('vi-VN')}</span>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
