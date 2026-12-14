import { useState } from 'react';
import { Gift, Sparkles, Heart, ArrowRight } from 'lucide-react';
import Level5Treasure from '../components/game/Level5Treasure';

export default function TreasurePage({ onUnlockWishes }) {
  const [treasureCompleted, setTreasureCompleted] = useState(false);

  return (
    <section className="treasure-page">
      <header className="page-header">
        <Sparkles size={16} />
        <h1>Kho báu sinh nhật</h1>
        <Sparkles size={16} />
      </header>

      <div className="treasure-container">
        {!treasureCompleted ? (
          <Level5Treasure onComplete={() => setTreasureCompleted(true)} />
        ) : (
          <div className="treasure-unlocked">
            <Gift size={48} className="unlocked-gift" />
            <h2>Kho báu đã mở! 🎊</h2>
            <p>
              Bạn đã thu thập đủ 4 mảnh ghép bí mật. Khu vực lời chúc sinh nhật
              hiện đã được mở khóa. Hãy đến đọc những lời nhắn từ bạn bè nhé!
            </p>
            <button className="btn btn-primary" onClick={onUnlockWishes}>
              Xem lời chúc sinh nhật <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
