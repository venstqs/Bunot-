import type { CSSProperties } from "react";
import { cn } from "../lib/cn";

/** Fixed numbers, so server and browser draw the same snow. */
const FLAKES = Array.from({ length: 16 }, (_, i) => {
  const seconds = 11 + ((i * 7) % 12);
  return {
    left: (i * 61.8) % 100,
    size: 4 + ((i * 5) % 5),
    drift: ((i * 29) % 70) - 35,
    seconds,
    // Negative, so the sky is already full when the page opens.
    delay: -((i * 3.7) % seconds),
    opacity: 0.25 + ((i * 13) % 5) / 10,
  };
});

/**
 * Falls behind everything. It settles after about a minute to save the battery, except on the TV,
 * which passes `forever`. Off with Big text and with reduced motion (globals.css).
 */
export function Snowfall({ forever = false }: { forever?: boolean }) {
  return (
    <div aria-hidden="true" className="bunot-snow pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {FLAKES.map((f, i) => (
        <span
          key={i}
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              animationDuration: `${f.seconds}s`,
              animationDelay: `${f.delay}s`,
              animationIterationCount: forever ? "infinite" : Math.ceil(70 / f.seconds),
              "--drift": `${f.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Parol({ x, y, size }: { x: number; y: number; size: number }) {
  const point = (i: number, r: number) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  };
  const star = Array.from({ length: 10 }, (_, i) => point(i, i % 2 ? size * 0.45 : size)).join(" ");
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size * 1.9} fill="#f2c14e" opacity="0.12" />
      <path
        d={`M${-size * 0.6} ${size * 0.7}l${-size * 0.35} ${size}M${size * 0.6} ${size * 0.7}l${size * 0.35} ${size}`}
        stroke="#d42f3f"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <polygon points={star} fill="#f2c14e" />
      <circle r={size * 0.3} fill="#d42f3f" />
    </g>
  );
}

function House({ x, y, w, roof }: { x: number; y: number; w: number; roof: string }) {
  const h = w * 0.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* On stilts, like a bahay kubo. */}
      <path d={`M${w * 0.12} 0v16M${w * 0.5} 0v16M${w * 0.88} 0v16`} stroke="#0a1d13" strokeWidth="5" />
      <rect y={-h} width={w} height={h + 2} fill="#0a1d13" />
      <path d={`M${-w * 0.16} ${-h + 4}L${w * 0.24} ${-h - w * 0.4}H${w * 0.76}L${w * 1.16} ${-h + 4}Z`} fill={roof} />
      <path
        d={`M${w * 0.1} ${-h - w * 0.25}L${w * 0.24} ${-h - w * 0.4}H${w * 0.76}L${w * 0.9} ${-h - w * 0.25}Q${w * 0.7} ${-h - w * 0.32} ${w * 0.5} ${-h - w * 0.23}T${w * 0.1} ${-h - w * 0.25}Z`}
        fill="#fbf7ef"
      />
      {[0.16, 0.6].map((at) => (
        <g key={at}>
          <rect x={w * at} y={-h * 0.72} width={w * 0.24} height={h * 0.42} rx="2" fill="#f2c14e" />
          <path d={`M${w * (at + 0.12)} ${-h * 0.72}v${h * 0.42}`} stroke="#0a1d13" strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

function Palm({ x, y, h, lean }: { x: number; y: number; h: number; lean: number }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round" fill="none">
      <path d={`M0 4Q${lean * 0.2} ${-h * 0.6} ${lean} ${-h}`} stroke="#0a1d13" strokeWidth="7" />
      <g transform={`translate(${lean} ${-h})`} stroke="#285a40" strokeWidth="7">
        <path d="M0 0Q-22 -20 -46 2M0 0Q-26 -4 -36 22M0 0Q22 -20 46 2M0 0Q26 -4 36 22M0 0Q-4 -22 -20 -30M0 0Q6 -22 22 -28" />
      </g>
      {[0.25, 0.45, 0.65, 0.85].map((t, i) => (
        <circle key={t} cx={lean * t * t} cy={-h * t} r="3.5" fill={i % 2 ? "#d42f3f" : "#f2c14e"} />
      ))}
    </g>
  );
}

/** A barrio on Christmas night, with snow it would never get. Sits at the bottom of the page. */
export function Barrio({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 190"
      preserveAspectRatio="xMidYMax slice"
      className={cn("pointer-events-none block h-auto min-h-[150px] w-full", className)}
    >
      <path d="M0 128Q200 78 430 116T860 104T1200 120V190H0Z" fill="#12301f" />
      <Palm x={424} y={150} h={80} lean={-16} />
      <Palm x={792} y={150} h={86} lean={18} />
      <Palm x={90} y={156} h={86} lean={18} />
      <Palm x={1120} y={156} h={80} lean={-14} />
      <House x={468} y={138} w={88} roof="#a82230" />
      <House x={650} y={136} w={104} roof="#285a40" />
      <House x={210} y={144} w={110} roof="#285a40" />
      <House x={930} y={142} w={96} roof="#a82230" />
      {/* The line of lanterns between the houses. */}
      <path d="M560 74Q604 104 652 66M320 76Q396 122 462 82M770 74Q850 124 926 82" stroke="#3f6e52" strokeWidth="2" fill="none" />
      <Parol x={605} y={98} size={15} />
      <Parol x={392} y={110} size={12} />
      <Parol x={850} y={112} size={12} />
      <path d="M0 158Q180 138 420 154T820 148T1200 156V190H0Z" fill="#fbf7ef" />
      <path d="M0 166Q180 146 420 162T820 156T1200 164V190H0Z" fill="#163625" />
    </svg>
  );
}

/** For the corner of a letter. */
export function Holly({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 40" className={cn("pointer-events-none", className)}>
      <path d="M31 24Q26 27 22 34Q18 30 13 32Q12 26 4 24Q11 20 11 13Q18 15 22 10Q25 18 31 24Z" fill="#285a40" />
      <path d="M33 24Q38 27 42 34Q46 30 51 32Q52 26 60 24Q53 20 53 13Q46 15 42 10Q39 18 33 24Z" fill="#1f4732" />
      <path d="M30 24L10 23M34 24L54 23" stroke="#5cc489" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="27" cy="22" r="5" fill="#d42f3f" />
      <circle cx="37" cy="22" r="5" fill="#d42f3f" />
      <circle cx="32" cy="29" r="5" fill="#a82230" />
    </svg>
  );
}
