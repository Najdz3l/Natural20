const RUNES = [
  "M0-5V5M0-5L4-2M0-1L4 2",
  "M-3 5V-5L3 0L-3 2",
  "M-3-5L3 5M3-5L-3 5",
  "M0-5V5M-4-2L0 2L4-2",
  "M-3 5V-5L3-2L-3 1L3 5",
  "M0-5L4 0L0 5L-4 0Z",
];

const triangle = (turn: number): string =>
  [0, 1, 2]
    .map((i) => {
      const a = (i * 2 * Math.PI) / 3 + turn;
      return `${(Math.cos(a) * 72).toFixed(1)},${(Math.sin(a) * 72).toFixed(1)}`;
    })
    .join(" ");

// Runy są z kresek, żeby nie zależały od czcionek w telefonie
const MagicCircle = () => (
  <svg viewBox="-100 -100 200 200" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="0.9">
      {[94, 90, 74, 36].map((r) => (
        <circle key={r} r={r} />
      ))}
      <polygon points={triangle(-Math.PI / 2)} />
      <polygon points={triangle(Math.PI / 2)} />
      {Array.from({ length: 18 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 20}) translate(0 -83)`} d={RUNES[i % RUNES.length]} />
      ))}
    </g>
  </svg>
);

export default MagicCircle;
