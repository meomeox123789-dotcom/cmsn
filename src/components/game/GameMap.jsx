import { useState } from 'react';
import { ArrowRight, MapPin, Sparkles } from 'lucide-react';
import Level1Letter from './Level1Letter';
import Level2Stars from './Level2Stars';
import Level3Memory from './Level3Memory';
import Level4Door from './Level4Door';
import Level5Treasure from './Level5Treasure';

const LEVEL_COMPS = {
  1: Level1Letter,
  2: Level2Stars,
  3: Level3Memory,
  4: Level4Door,
  5: Level5Treasure,
};

export default function GameMap({ currentLevel, isCompleted, onLevelComplete, onFinish }) {
  const [activeLevel, setActiveLevel] = useState(currentLevel);

  const handleLevelComplete = (level) => {
    onLevelComplete(level);
    if (level >= 5) {
      onFinish();
    } else {
      setActiveLevel(level + 1);
    }
  };

  const LevelComp = LEVEL_COMPS[activeLevel];

  return (
    <section className="game-map">
      <aside className="game-sidebar">
        <h2>Hành trình</h2>
        <div className="level-list">
          {[1, 2, 3, 4, 5].map((n) => {
            const isDone = n < activeLevel;
            const isActive = n === activeLevel;
            const isLocked = n > activeLevel;
            return (
              <div
                key={n}
                className={`level-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''} ${isLocked ? 'locked' : ''}`}
                onClick={!isLocked ? () => setActiveLevel(n) : undefined}
              >
                <span className="level-badge">{n}</span>
                <span className="level-name">{['Thư bí mật', 'Ngôi sao', 'Ký ức', 'Cánh cửa', 'Kho báu'][n - 1]}</span>
                {isDone && <span className="level-done">✓</span>}
              </div>
            );
          })}
        </div>
        {isCompleted && (
          <div className="finish-badge">
            <Sparkles size={16} /> Đã hoàn thành全部
          </div>
        )}
      </aside>

      <main className="game-area">
        <header className="game-header">
          <h1>Birthday Quest</h1>
          <p>Hành trình tìm kiếm món quà bí mật cho Lăng Mộng Dao</p>
        </header>

        {LevelComp ? (
          <LevelComp onComplete={() => handleLevelComplete(activeLevel)} />
        ) : (
          <div className="empty-state">Không tìm thấy màn chơi.</div>
        )}
      </main>
    </section>
  );
}
