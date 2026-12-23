import type { PlayerSummary } from "@/lib/contract";
import { getInitials } from "../lib/format";

const COLORS = [
  ["#d42f3f", "#ffffff"],
  ["#f2c14e", "#0e2619"],
  ["#fbf7ef", "#0e2619"],
  ["#5cc489", "#0e2619"],
] as const;

/** The branches, top to bottom: where each ends, and how wide it is there. */
const TIERS = [
  { top: 34, bottom: 128, half: 66 },
  { top: 84, bottom: 208, half: 100 },
  { top: 150, bottom: 296, half: 134 },
];
const FIRST_ROW = 100;
const LAST_ROW = 268;

/** Fills the wide rows at the bottom first. Row k from the top holds up to k + 2. */
function hang(count: number) {
  let size = 1;
  while ((size * (size + 3)) / 2 < count) size++;
  const rows: number[] = [];
  for (let left = count, k = size + 1; left > 0; k--) {
    rows.unshift(Math.min(left, k));
    left -= k;
  }
  const gap = rows.length > 1 ? (LAST_ROW - FIRST_ROW) / (rows.length - 1) : 0;
  const spots = rows.flatMap((n, row) => {
    const y = rows.length > 1 ? FIRST_ROW + row * gap : 200;
    // The narrowest the tree gets around here, less room for the ornament itself.
    const half = 14 + ((y - 60) / 236) * 86;
    return Array.from({ length: n }, (_, i) => ({ x: 150 + (n === 1 ? 0 : -half + (2 * half * i) / (n - 1)), y }));
  });
  // Never so big that two in a row touch.
  const near = spots.slice(1).flatMap((s, i) => (s.y === spots[i]!.y ? [(s.x - spots[i]!.x) * 0.46] : []));
  const radius = Math.min(17, gap ? gap * 0.42 : 17, ...near);
  return { spots, radius };
}

/** Everyone in the room is an ornament. It lights up when they join; the star waits for them all. */
export function FamilyTree({ players, meId }: { players: PlayerSummary[]; meId: string }) {
  const { spots, radius } = hang(players.length);
  const isFull = players.every((p) => p.hasJoined);
  return (
    // The list of names under it says the same thing in words.
    <svg aria-hidden="true" viewBox="0 0 300 336" className="mx-auto block w-full max-w-[340px]">
      <ellipse cx="150" cy="322" rx="118" ry="11" fill="#fbf7ef" />
      <rect x="138" y="290" width="24" height="32" fill="#5a3d28" />
      {[...TIERS].reverse().map((t, i) => (
        <path
          key={t.top}
          d={`M150 ${t.top}Q${150 - t.half * 0.45} ${t.bottom - 34} ${150 - t.half} ${t.bottom}Q150 ${t.bottom + 18} ${150 + t.half} ${t.bottom}Q${150 + t.half * 0.45} ${t.bottom - 34} 150 ${t.top}Z`}
          fill={["#1f4732", "#245240", "#2a5f45"][i]}
        />
      ))}
      <g>
        <rect x="62" y="298" width="34" height="26" rx="3" fill="#d42f3f" />
        <path d="M79 298v26M62 309h34" stroke="#f2c14e" strokeWidth="4" />
        <rect x="204" y="304" width="28" height="20" rx="3" fill="#f2c14e" />
        <path d="M218 304v20M204 313h28" stroke="#d42f3f" strokeWidth="4" />
      </g>
      {isFull ? <circle cx="150" cy="32" r="34" fill="#f2c14e" opacity="0.18" /> : null}
      <path
        d="M150 8l6.8 15.6 17 1.5-12.9 11.2 3.9 16.6L150 44l-14.8 8.9 3.9-16.6-12.9-11.2 17-1.5Z"
        fill={isFull ? "#f2c14e" : "#163625"}
        stroke={isFull ? "none" : "#3f6e52"}
        strokeWidth="2"
      />
      {players.map((p, i) => {
        const { x, y } = spots[i]!;
        const [fill, ink] = COLORS[i % COLORS.length]!;
        return (
          <g key={p.id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            {p.hasJoined ? (
              <>
                <rect x={-radius * 0.22} y={-radius * 1.25} width={radius * 0.44} height={radius * 0.4} fill="#dcaa36" />
                <circle r={radius} fill={fill} />
                {p.id === meId ? <circle r={radius + 3} fill="none" stroke="#fbf7ef" strokeWidth="2" /> : null}
              </>
            ) : (
              <circle r={radius} fill="#12301f" stroke="#6f9a80" strokeWidth="1.5" strokeDasharray="3 3" />
            )}
            {radius >= 10 ? (
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={radius * 0.82}
                fontWeight="700"
                fill={p.hasJoined ? ink : "#b8ccbe"}
              >
                {getInitials(p.displayName)}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
