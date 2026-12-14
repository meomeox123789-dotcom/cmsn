export default function Confetti({ count = 40, className = '' }) {
  const pieces = Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: -10 - Math.random() * 20,
    delay: Math.random() * 2,
    duration: 2 + Math.random() * 2,
    size: 6 + Math.random() * 8,
    bg: ['#f8a9c5', '#f7d58c', '#c9b4ed', '#a8e6cf', '#ff9aa2'][i % 5],
  }));

  return (
    <div className={`confetti-container ${className}`} aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.bg,
          }}
        />
      ))}
    </div>
  );
}
