const ROSE_COLORS = {
  blush: { base: "#cf6f90", mid: "#f3a8c0", tip: "#ffe2ec" },
  rose: { base: "#b44b70", mid: "#e786a6", tip: "#fbd0de" },
  cream: { base: "#d9b691", mid: "#f6e0c8", tip: "#fffaf2" },
  peach: { base: "#dd8165", mid: "#f7b096", tip: "#ffe1d2" },
  dusty: { base: "#b0556f", mid: "#de8ba4", tip: "#f8cddb" },
} as const;

type RoseColorKey = keyof typeof ROSE_COLORS;

function SvgRose({
  cx,
  cy,
  r,
  colors,
}: {
  cx: number;
  cy: number;
  r: number;
  colors: (typeof ROSE_COLORS)[RoseColorKey];
}) {
  const outer = [0, 60, 120, 180, 240, 300];
  const mid = [30, 102, 174, 246, 318];
  const inner = [12, 96, 180, 264];
  return (
    <g>
      {outer.map((a) => (
        <ellipse
          key={`o${a}`}
          cx={cx}
          cy={cy - r * 0.42}
          rx={r * 0.52}
          ry={r * 0.64}
          fill={colors.mid}
          stroke={colors.base}
          strokeOpacity={0.3}
          strokeWidth={1}
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      ))}
      {mid.map((a) => (
        <ellipse
          key={`m${a}`}
          cx={cx}
          cy={cy - r * 0.27}
          rx={r * 0.37}
          ry={r * 0.47}
          fill={colors.tip}
          stroke={colors.mid}
          strokeOpacity={0.45}
          strokeWidth={0.9}
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      ))}
      {inner.map((a) => (
        <ellipse
          key={`i${a}`}
          cx={cx}
          cy={cy - r * 0.14}
          rx={r * 0.24}
          ry={r * 0.31}
          fill={colors.base}
          opacity={0.88}
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.17} fill={colors.mid} />
      <circle cx={cx} cy={cy} r={r * 0.09} fill={colors.base} opacity={0.85} />
    </g>
  );
}

function SvgSakura({
  cx,
  cy,
  r,
  fill,
}: {
  cx: number;
  cy: number;
  r: number;
  fill: string;
}) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle
          key={a}
          cx={cx}
          cy={cy - r * 0.52}
          r={r * 0.48}
          fill={fill}
          opacity={0.96}
          transform={`rotate(${a} ${cx} ${cy})`}
        />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.24} fill="#e5aa4f" />
    </g>
  );
}

const LEAVES: { x: number; y: number; rot: number; scale: number; fill: string }[] = [
  { x: 128, y: 198, rot: -62, scale: 1, fill: "#6f8f74" },
  { x: 268, y: 196, rot: 60, scale: 1, fill: "#6f8f74" },
  { x: 142, y: 234, rot: -108, scale: 0.86, fill: "#84a186" },
  { x: 256, y: 236, rot: 106, scale: 0.86, fill: "#84a186" },
  { x: 176, y: 238, rot: -162, scale: 0.7, fill: "#95ae9d" },
  { x: 228, y: 240, rot: 160, scale: 0.7, fill: "#95ae9d" },
  { x: 196, y: 96, rot: -18, scale: 0.82, fill: "#7d9a80" },
  { x: 214, y: 100, rot: 22, scale: 0.8, fill: "#7d9a80" },
];

const SPRIGS: {
  d: string;
  leaves: { x: number; y: number; r: number; fill: string }[];
}[] = [
  {
    d: "M 150 210 C 116 186 86 156 62 112",
    leaves: [
      { x: 130, y: 186, r: 11, fill: "#9fb8a7" },
      { x: 112, y: 168, r: 12, fill: "#8aa693" },
      { x: 100, y: 146, r: 11, fill: "#a9c1b1" },
      { x: 84, y: 136, r: 12, fill: "#8aa693" },
      { x: 78, y: 114, r: 10, fill: "#b3c9b9" },
      { x: 60, y: 108, r: 9, fill: "#9fb8a7" },
    ],
  },
  {
    d: "M 250 210 C 286 188 316 156 338 116",
    leaves: [
      { x: 270, y: 188, r: 11, fill: "#8aa693" },
      { x: 288, y: 170, r: 12, fill: "#a9c1b1" },
      { x: 300, y: 148, r: 11, fill: "#8aa693" },
      { x: 316, y: 138, r: 12, fill: "#9fb8a7" },
      { x: 322, y: 118, r: 10, fill: "#b3c9b9" },
      { x: 340, y: 112, r: 9, fill: "#8aa693" },
    ],
  },
  {
    d: "M 162 196 C 140 160 116 122 92 84",
    leaves: [
      { x: 142, y: 156, r: 10, fill: "#a3bcab" },
      { x: 126, y: 132, r: 11, fill: "#8aa693" },
      { x: 116, y: 110, r: 10, fill: "#b3c9b9" },
      { x: 98, y: 88, r: 9, fill: "#9fb8a7" },
    ],
  },
  {
    d: "M 240 196 C 262 160 288 124 310 90",
    leaves: [
      { x: 258, y: 158, r: 10, fill: "#8aa693" },
      { x: 274, y: 134, r: 11, fill: "#a9c1b1" },
      { x: 286, y: 112, r: 10, fill: "#8aa693" },
      { x: 306, y: 94, r: 9, fill: "#b3c9b9" },
    ],
  },
];

const BABY_DOTS: { x: number; y: number; r: number }[] = [
  { x: 82, y: 142, r: 4.4 }, { x: 70, y: 152, r: 3.6 }, { x: 92, y: 126, r: 3.8 },
  { x: 320, y: 146, r: 4.4 }, { x: 332, y: 158, r: 3.6 }, { x: 310, y: 130, r: 3.8 },
  { x: 118, y: 96, r: 4 }, { x: 106, y: 104, r: 3.2 },
  { x: 286, y: 100, r: 4 }, { x: 298, y: 108, r: 3.2 },
  { x: 196, y: 62, r: 4 }, { x: 214, y: 68, r: 3.4 }, { x: 182, y: 74, r: 3.2 },
  { x: 116, y: 246, r: 4 }, { x: 286, y: 250, r: 4 },
  { x: 98, y: 262, r: 3.4 }, { x: 304, y: 266, r: 3.4 },
];

export function BouquetFallback() {
  return (
    <div className="relative mx-auto w-full max-w-4xl select-none">
      <div className="relative aspect-square sm:aspect-[16/10] w-full overflow-hidden rounded-[2rem] border border-[#edd5dc] bg-[radial-gradient(ellipse_75%_68%_at_50%_44%,#fffaf7_0%,#fcecef_46%,#f8dfe7_100%)] shadow-[0_30px_70px_-40px_rgba(184,93,118,0.5),inset_0_1px_0_rgba(255,255,255,0.85)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-[#f8c8d8]/55 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-10 h-72 w-72 rounded-full bg-[#f3d3b8]/50 blur-3xl"
        />
        <div className="flex h-full w-full items-center justify-center p-4">
          <svg
            viewBox="0 0 400 420"
            role="img"
            aria-label="Suluboya çiçek buketi: güller, sakuralar, okaliptüs yaprakları ve kurdeleli krepe kağıdı"
            className="h-full max-h-[560px] w-auto max-w-full"
          >
            <defs>
              <linearGradient id="bp-wrap" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbe3e3" />
                <stop offset="52%" stopColor="#f4cdd6" />
                <stop offset="100%" stopColor="#cf93a6" />
              </linearGradient>
              <linearGradient id="bp-wrap-inner" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff7f1" />
                <stop offset="100%" stopColor="#f8d9dd" />
              </linearGradient>
              <linearGradient id="bp-ribbon" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d97b94" />
                <stop offset="100%" stopColor="#b8506c" />
              </linearGradient>
            </defs>

            {/* Ground shadow */}
            <ellipse cx="200" cy="398" rx="108" ry="15" fill="#8b5a66" opacity="0.16" />

            {/* Back tissue ruffle */}
            <path
              d="M 116 196 C 128 150 170 128 200 132 C 230 128 272 150 284 196 C 262 214 230 222 200 214 C 170 222 138 214 116 196 Z"
              fill="url(#bp-wrap-inner)"
              opacity="0.9"
            />

            {/* Eucalyptus sprigs */}
            {SPRIGS.map((sprig, i) => (
              <g key={`sprig-${i}`}>
                <path
                  d={sprig.d}
                  fill="none"
                  stroke="#6e8a74"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                {sprig.leaves.map((leaf, j) => (
                  <ellipse
                    key={j}
                    cx={leaf.x}
                    cy={leaf.y}
                    rx={leaf.r}
                    ry={leaf.r * 0.78}
                    fill={leaf.fill}
                    opacity="0.92"
                    transform={`rotate(${(j % 2 === 0 ? -28 : 30)} ${leaf.x} ${leaf.y})`}
                  />
                ))}
              </g>
            ))}

            {/* Leaves */}
            {LEAVES.map((leaf, i) => (
              <path
                key={`leaf-${i}`}
                d="M 0 0 C -15 -18 -13 -46 0 -66 C 13 -46 15 -18 0 0 Z"
                fill={leaf.fill}
                opacity="0.95"
                transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rot}) scale(${leaf.scale})`}
              />
            ))}

            {/* Wrap cone */}
            <path
              d="M 96 190 C 110 214 152 228 200 220 C 248 228 290 214 304 190 L 268 286 L 226 356 L 202 398 L 176 356 L 132 286 Z"
              fill="url(#bp-wrap)"
              stroke="#c98a9e"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
            {[-0.8, -0.5, -0.2, 0.12, 0.45, 0.78].map((k, i) => (
              <path
                key={i}
                d={`M 200 394 Q ${200 + k * 96} ${290 + (i % 2) * 12} ${200 + k * 112} 210`}
                fill="none"
                stroke="#c27f96"
                strokeOpacity="0.22"
                strokeWidth="1.2"
              />
            ))}
            <path
              d="M 200 397 L 178 357 L 226 357 Z"
              fill="#c98a9e"
              opacity="0.35"
            />

            {/* Baby's breath */}
            {BABY_DOTS.map((d, i) => (
              <circle
                key={`dot-${i}`}
                cx={d.x}
                cy={d.y}
                r={d.r}
                fill={i % 3 === 0 ? "#fff7ee" : "#ffeef3"}
                stroke="#e7bccb"
                strokeOpacity="0.35"
                strokeWidth="0.6"
              />
            ))}

            {/* Roses */}
            <SvgRose cx={222} cy={98} r={38} colors={ROSE_COLORS.peach} />
            <SvgRose cx={158} cy={104} r={36} colors={ROSE_COLORS.dusty} />
            <SvgRose cx={200} cy={142} r={54} colors={ROSE_COLORS.blush} />
            <SvgRose cx={138} cy={164} r={42} colors={ROSE_COLORS.cream} />
            <SvgRose cx={264} cy={160} r={44} colors={ROSE_COLORS.dusty} />
            <SvgRose cx={122} cy={222} r={37} colors={ROSE_COLORS.peach} />
            <SvgRose cx={278} cy={224} r={37} colors={ROSE_COLORS.blush} />
            <SvgRose cx={200} cy={216} r={36} colors={ROSE_COLORS.rose} />

            {/* Sakura accents */}
            <SvgSakura cx={172} cy={174} r={19} fill="#fff8fb" />
            <SvgSakura cx={232} cy={190} r={17} fill="#ffe6ef" />
            <SvgSakura cx={86} cy={182} r={16} fill="#ffe6ef" />
            <SvgSakura cx={316} cy={184} r={16} fill="#fff8fb" />

            {/* Ribbon band */}
            <path
              d="M 140 292 C 174 310 226 310 260 292 L 254 276 C 224 292 176 292 146 276 Z"
              fill="url(#bp-ribbon)"
            />
            <path
              d="M 146 280 C 176 296 224 296 254 280"
              fill="none"
              stroke="#f3b6c6"
              strokeOpacity="0.5"
              strokeWidth="1.4"
            />

            {/* Ribbon bow */}
            <path
              d="M 200 308 C 224 278 268 282 266 308 C 264 332 226 326 200 314 Z"
              fill="url(#bp-ribbon)"
              stroke="#a94662"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <path
              d="M 200 308 C 176 278 132 282 134 308 C 136 332 174 326 200 314 Z"
              fill="url(#bp-ribbon)"
              stroke="#a94662"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <path
              d="M 202 312 C 214 334 226 352 244 374 L 224 370 C 212 350 202 332 196 316 Z"
              fill="#c9627d"
            />
            <path
              d="M 198 312 C 186 336 174 354 156 376 L 176 370 C 188 350 198 332 204 316 Z"
              fill="#d77b93"
            />
            <ellipse cx="200" cy="310" rx="14" ry="12" fill="#b8506c" />
            <ellipse cx="197" cy="306" rx="5" ry="4" fill="#e897ab" opacity="0.6" />
          </svg>
        </div>

        <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3 py-1 text-[11px] font-medium tracking-wide text-[#9f4a63] backdrop-blur-sm sm:left-5 sm:top-5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#d7aab7]" />
          Çiçek Buketi · 3B
        </div>
        <div className="pointer-events-none absolute bottom-4 right-4 sm:bottom-5 sm:right-5">
          <span className="rounded-full border border-white/60 bg-[#fffdfb]/70 px-3.5 py-1.5 text-[11px] text-[#876d76] backdrop-blur-sm">
            Buketin resmi görünümü
          </span>
        </div>
      </div>
    </div>
  );
}
