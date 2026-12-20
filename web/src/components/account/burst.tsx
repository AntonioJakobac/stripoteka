const RADII = [46, 41, 47, 39, 45, 42, 47, 40, 46, 41, 45, 39];

const point = (radius: number, angle: number) =>
  `${(48 + radius * Math.cos(angle)).toFixed(1)},${(48 + radius * Math.sin(angle)).toFixed(1)}`;

const points = RADII.flatMap((radius, index) => {
  const angle = (index * Math.PI) / 6 - 1.4;
  return [point(radius, angle), point(32, angle + Math.PI / 12)];
}).join(' ');

export function Burst({ value }: { value: string }) {
  return (
    <svg viewBox="0 0 100 100" className="w-full font-title">
      <polygon
        points={points}
        transform="translate(4 4)"
        className="fill-ink"
      />
      <polygon
        points={points}
        strokeWidth="3"
        strokeLinejoin="round"
        className="fill-lamp stroke-ink"
      />
      <text
        x="48"
        y="58"
        fontSize="28"
        textAnchor="middle"
        className="fill-ink"
      >
        {value}
      </text>
    </svg>
  );
}
