import { useState, useEffect } from 'react';
import { ArrowLeft, Sparkles, Heart, Crown } from 'lucide-react';
import GameMap from '../components/game/GameMap';
import { LEVELS } from '../data/levels';

export default function GamePage({ onFinish }) {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [isCompleted, setIsCompleted] = useState(false);
  const [levelData, setLevelData] = useState({});

  const handleLevelComplete = (level) => {
    setLevelData((prev) => ({ ...prev, [level]: true }));
    setCurrentLevel((prev) => Math.max(prev, level + 1));
  };

  useEffect(() => {
    if (currentLevel > 5) {
      setIsCompleted(true);
    }
  }, [currentLevel]);

  if (isCompleted) {
    return (
      <section className="game-complete">
        <div className="complete-card">
          <Crown size={48} fill="#f7d58c" />
          <h1>Hoàn thành tất cả 5 màn!</h1>
          <p>Bạn đã thu thập đủ 4 mảnh ghép bí mật.</p>
          <button className="btn btn-primary" onClick={onFinish}>
            Mở kho báu sinh nhật <Sparkles size={16} />
          </button>
        </div>
      </section>
    );
  }

  const current = LEVELS.find((l) => l.id === currentLevel);

  return (
    <section className="game-page">
      <header className="game-header-bar">
        <button className="btn btn-ghost btn-back" onClick={() => { /* back handled by parent */ }}>
          <ArrowLeft size={16} /> Về trang chủ
        </button>
        <div className="game-header-title">
          <Sparkles size={14} />
          <span>Birthday Quest</span>
          <Sparkles size={14} />
        </div>
        <Heart size={18} fill="#f472b6" />
      </header>

      <div className="game-progress">
        <span>Màn {currentLevel} / 5</span>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${((currentLevel - 1) / 5) * 100}%` }} />
        </div>
      </div>

      <GameMap
        currentLevel={currentLevel}
        isCompleted={isCompleted}
        onLevelComplete={handleLevelComplete}
        onFinish={onFinish}
      />

      {current && (
        <div className="level-hint">
          <Sparkles size={12} /> {current.hint}
        </div>
      )}
    </section>
  );
}
