const RADII = [46, 41, 47, 39, 45, 42, 47, 40, 46, 41, 45, 39];

const point = (radius: number, angle: number) =>
  `${(48 + radius * Math.cos(angle)).toFixed(1)},${(48 + radius * Math.sin(angle)).toFixed(1)}`;

const points = RADII.flatMap((radius, index) => {
  const angle = (index * Math.PI) / 6 - 1.4;
  return [point(radius, angle), point(32, angle + Math.PI / 12)];
}).join(' ');

type Props = {
  value: string;
  /** Only the edge, for a rating that is not given. */
  empty?: boolean;
};

/** The yellow star of every rating. */
export function Burst({ value, empty = false }: Props) {
  return (
    <svg viewBox="0 0 100 100" className="w-full font-extrabold">
      <polygon
        points={points}
        strokeWidth="2.5"
        strokeLinejoin="round"
        className={`stroke-lamp ${empty ? 'fill-white' : 'fill-lamp'}`}
      />
      <text
        x="48"
        y="58"
        fontSize="30"
        textAnchor="middle"
        className="fill-ink"
      >
        {value}
      </text>
    </svg>
  );
}
