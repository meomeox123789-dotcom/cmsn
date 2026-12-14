import { useEffect, useRef } from 'react';
import { startGame } from './game/main';

export default function GamePage() {
  const gameRef = useRef<HTMLDivElement | null>(null);
  const phaserGameRef = useRef<ReturnType<typeof startGame> | null>(null);

  useEffect(() => {
    // Defer initialization by one task so React Strict Mode's development-only
    // setup/cleanup check can cancel its first pass before Phaser creates a canvas.
    const startup = window.setTimeout(() => {
      if (gameRef.current && !phaserGameRef.current) {
        phaserGameRef.current = startGame(gameRef.current);
      }
    }, 0);

    return () => {
      window.clearTimeout(startup);
      const game = phaserGameRef.current;
      phaserGameRef.current = null;
      game?.destroy(true);
    };
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', minHeight: '360px', background: '#ead9ec', display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', touchAction: 'none' }}>
      <div ref={gameRef} style={{ width: 'min(100vw, 120vh)', height: 'min(100vh, 66.6667vw)', maxWidth: '100vw', maxHeight: '100vh', overflow: 'hidden', boxShadow: '0 20px 60px rgba(95, 64, 94, 0.25)', touchAction: 'none' }}>
        {/* Phaser canvas will be injected here */}
      </div>
    </div>
  );
}
