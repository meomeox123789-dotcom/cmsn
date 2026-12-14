export default function FloatingHearts({ count = 8, className = '' }) {
  const hearts = Array.from({ length: count }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: i * 0.8,
    size: 12 + Math.random() * 14,
    color: ['#f8a9c5', '#d9b8ed', '#f4b8c8', '#ff9aa2'][i % 4],
  }));

  return (
    <div className={`floating-hearts ${className}`} aria-hidden="true">
      {hearts.map((h) => (
        <span
          key={h.id}
          className="floating-heart"
          style={{
            left: `${h.left}%`,
            animationDelay: `${h.delay}s`,
            fontSize: `${h.size}px`,
            color: h.color,
          }}
        >
          ♥
        </span>
      ))}
    </div>
  );
}
