import { Plus } from "lucide-react";

/**
 * Live map — Leaflet + OpenStreetMap wires up on build day (Mon 1 Dec).
 * Until then this is a stylised preview: the road network is illustrative
 * and the pins sit at illustrative positions; the donor statuses are real
 * seed data. Pins are HTML (percent-positioned) so they never clip or
 * distort at any panel size; only the road layer stretches.
 */
const VERIFIED: Array<[number, number]> = [
  [18, 18],
  [68, 14],
  [30, 32],
  [72, 36],
  [22, 56],
  [70, 58],
];
const PENDING: Array<[number, number]> = [
  [16, 46],
  [82, 56],
  [32, 60],
  [64, 64],
];

function Pin({
  x,
  y,
  color,
  label,
}: {
  x: number;
  y: number;
  color: string;
  label: string;
}) {
  return (
    <span
      className="absolute -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${x}%`, top: `${y}%` }}
      title={label}
      aria-hidden="true"
    >
      <span className={`absolute -inset-1.5 rounded-full ${color} opacity-25`} />
      <span className={`relative block h-2.5 w-2.5 rounded-full ${color} ring-2 ring-ink`} />
    </span>
  );
}

export default function LiveMap() {
  return (
    <section
      className="relative min-h-[460px] overflow-hidden rounded-3xl bg-ink shadow-lift ring-1 ring-ink/20 sm:min-h-80"
      aria-label="Live map"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 600 420"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="khoon-glow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#b91c1c" stopOpacity="0.32" />
            <stop offset="55%" stopColor="#b91c1c" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#b91c1c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="600" height="420" fill="#0a1418" />
        <rect width="600" height="420" fill="url(#khoon-glow)" />
        {/* street grid */}
        <g stroke="#ffffff" strokeOpacity="0.09" strokeWidth="1.5">
          <line x1="0" y1="84" x2="600" y2="84" />
          <line x1="0" y1="168" x2="600" y2="168" />
          <line x1="0" y1="252" x2="600" y2="252" />
          <line x1="0" y1="336" x2="600" y2="336" />
          <line x1="96" y1="0" x2="96" y2="420" />
          <line x1="204" y1="0" x2="204" y2="420" />
          <line x1="312" y1="0" x2="312" y2="420" />
          <line x1="420" y1="0" x2="420" y2="420" />
          <line x1="516" y1="0" x2="516" y2="420" />
        </g>
        {/* arterials */}
        <g stroke="#ffffff" strokeOpacity="0.16" strokeWidth="2.5" fill="none">
          <path d="M-10 320 C 140 260, 260 300, 340 210 S 520 120, 610 90" />
          <path d="M60 -10 C 120 140, 260 180, 300 300 S 380 380, 430 430" />
        </g>
        {/* river */}
        <path
          d="M-10 60 C 120 110, 240 60, 360 120 S 540 150, 610 110"
          stroke="#5ed3c6"
          strokeOpacity="0.18"
          strokeWidth="10"
          fill="none"
          strokeLinecap="round"
        />
      </svg>

      {/* donor pins — illustrative positions, real seed statuses */}
      {VERIFIED.map(([x, y]) => (
        <Pin key={`v-${x}-${y}`} x={x} y={y} color="bg-emerald-400" label="Verified donor" />
      ))}
      {PENDING.map(([x, y]) => (
        <Pin key={`p-${x}-${y}`} x={x} y={y} color="bg-amber-400" label="Pending donor" />
      ))}
      {/* hospital */}
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        aria-hidden="true"
      >
        <span className="absolute -inset-3 rounded-full bg-blood-bright opacity-20" />
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-blood-bright text-white ring-2 ring-white/80">
          <Plus className="h-5 w-5" strokeWidth={3} />
        </span>
      </span>

      <div className="absolute inset-0 flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/70">Live map</p>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/80 ring-1 ring-white/15 backdrop-blur-sm">
            Stylised preview
          </span>
        </div>
        <div className="rounded-2xl bg-ink/70 p-4 ring-1 ring-white/10 backdrop-blur-sm">
          <h2 className="font-display text-2xl text-white">Donors near the hospital</h2>
          <p className="mt-1 text-sm leading-relaxed text-white/65">
            Donors as pins, colour-coded by verification status. Leaflet + OpenStreetMap wire up here on
            build day.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-semibold text-white/75">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Verified
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" /> Pending
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-blood-bright ring-1 ring-white/60" /> Hospital
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
