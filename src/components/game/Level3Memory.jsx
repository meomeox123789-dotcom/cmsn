import { useState, useCallback, useEffect } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';

const SYMBOLS = ['💗', '🎂', '🌷', '✦', '🎁', '🎈', '🍭', '🦄'];
const PAIR_COUNT = 4; // 8 cards total

export default function Level3Memory({ onComplete }) {
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState(new Set());
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    initGame();
  }, []);

  const initGame = () => {
    const pairs = SYMBOLS.slice(0, PAIR_COUNT);
    const board = [...pairs, ...pairs];
    setCards(shuffle(board));
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setMessage('');
    setIsChecking(false);
  };

  const shuffle = (array) => {
    const a = [...array];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const handleCardClick = useCallback((index) => {
    if (isChecking) return;
    if (flipped.includes(index) || matched.has(index)) return;

    setFlipped((prev) => [...prev, index]);

    if (flipped.length === 1) {
      // Second card
      const firstIndex = flipped[0];
      setMoves((m) => m + 1);
      setIsChecking(true);

      setTimeout(() => {
        if (cards[firstIndex] === cards[index]) {
          setMatched((prev) => new Set([...prev, firstIndex, index]));
          setFlipped([]);
          setIsChecking(false);
          if (matched.size + 2 === PAIR_COUNT * 2) {
            setMessage('Hoàn thành bộ ký giải! Bạn nhận được mảnh ghép bí mật thứ ba 🃏');
            setTimeout(() => onComplete(), 1500);
          }
        } else {
          setFlipped([]);
          setIsChecking(false);
        }
      }, 800);
    }
  }, [cards, flipped, matched, isChecking]);

  const completed = matched.size === PAIR_COUNT * 2;

  return (
    <section className="level level-3">
      <div className="level-header">
        <span className="level-icon">🃏</span>
        <h2>Màn 3: Ký ức đáng yêu</h2>
      </div>

      <div className="level-card">
        <div className="memory-stats">
          <span>Cặp đã ghép: {matched.size / 2} / {PAIR_COUNT}</span>
          <span>Lượt chơi: {moves}</span>
          <button className="btn btn-ghost btn-sm" onClick={initGame}>
            <RefreshCw size={16} /> Chơi lại
          </button>
        </div>

        <div className="memory-board">
          {cards.map((symbol, index) => {
            const isFlipped = flipped.includes(index) || matched.has(index);
            const isMatched = matched.has(index);
            return (
              <div
                key={index}
                className={`memory-card ${isFlipped ? 'flipped' : ''} ${isMatched ? 'matched' : ''}`}
                onClick={() => handleCardClick(index)}
              >
                <div className="card-front">?</div>
                <div className="card-back">{symbol}</div>
              </div>
            );
          })}
        </div>

        {message && (
          <p className="result-msg success"><CheckCircle2 size={16} /> {message}</p>
        )}
      </div>
    </section>
  );
}


