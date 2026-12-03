// Original BK-styled sport bike (pure SVG): drops in from the top, lands, then drifts with tyre smoke and skid marks.
export default function HeroBike() {
  const spokes = [0, 72, 144, 216, 288];
  const Wheel = ({ cx }) => (
    <g className="wheel" style={{ transformOrigin: `${cx}px 250px` }}>
      <circle cx={cx} cy="250" r="68" fill="#0b0b0e" stroke="#16161b" strokeWidth="6" />
      <circle cx={cx} cy="250" r="50" fill="none" stroke="#2b2b33" strokeWidth="3" />
      <circle cx={cx} cy="250" r="46" fill="none" stroke="#e11d2e" strokeWidth="4" />
      {spokes.map((a) => (
        <line key={a} x1={cx} y1="250" x2={cx + 44 * Math.cos((a * Math.PI) / 180)} y2={250 + 44 * Math.sin((a * Math.PI) / 180)}
          stroke="#cfcfd6" strokeWidth="5" strokeLinecap="round" />
      ))}
      <circle cx={cx} cy="250" r="26" fill="none" stroke="#8a8a96" strokeWidth="3" strokeDasharray="4 4" />
      <circle cx={cx} cy="250" r="9" fill="#e9e9ef" />
    </g>
  );
  return (
    <div className="hero-bike" aria-hidden="true">
      <svg viewBox="0 0 640 360" className="hb-svg">
        <defs>
          <linearGradient id="hbRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff3b4a" /><stop offset="1" stopColor="#b10f1f" /></linearGradient>
          <linearGradient id="hbGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fb4ff" stopOpacity=".55" /><stop offset="1" stopColor="#1b2350" stopOpacity=".85" /></linearGradient>
          <radialGradient id="hbSmoke"><stop offset="0" stopColor="#d9d9e0" stopOpacity=".75" /><stop offset="1" stopColor="#d9d9e0" stopOpacity="0" /></radialGradient>
        </defs>

        {/* skid marks + shadow (ground) */}
        <path className="skid" d="M600 322 C 470 330, 330 334, 150 322" />
        <path className="skid two" d="M610 312 C 480 318, 340 322, 170 312" />
        <ellipse className="hb-shadow" cx="300" cy="322" rx="250" ry="14" />

        <g className="hb-body">
          {/* tyre smoke */}
          <g className="smoke">
            {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} className={"puff p" + i} cx={140 - i * 16} cy={296 - i * 6} r="58" fill="url(#hbSmoke)" />)}
          </g>
          <Wheel cx={150} />
          <Wheel cx={470} />
          {/* swingarm, fork, exhaust */}
          <path d="M150 250 L290 214" stroke="#26262e" strokeWidth="16" strokeLinecap="round" />
          <path d="M470 250 L425 112" stroke="#d4d4dc" strokeWidth="13" strokeLinecap="round" />
          <path d="M290 238 L175 176 L135 172" stroke="#9a9aa6" strokeWidth="14" strokeLinecap="round" fill="none" />
          <rect x="120" y="164" width="40" height="18" rx="4" fill="#5a5a66" />
          {/* engine */}
          <path d="M240 168 h100 l18 30 -18 46 h-86 l-26 -34 z" fill="#202027" stroke="#3a3a44" strokeWidth="3" />
          <path d="M262 186 h60 M262 202 h66 M262 218 h58" stroke="#4a4a56" strokeWidth="4" strokeLinecap="round" />
          {/* tail + seat */}
          <path d="M108 92 L262 120 L246 152 L158 134 Z" fill="url(#hbRed)" />
          <path d="M170 116 Q 215 104 272 116 L 262 130 Q 215 122 174 130 Z" fill="#111116" />
          {/* tank + fairing */}
          <path d="M262 118 Q 318 82 404 96 L 452 110 L 474 150 L 440 196 Q 380 218 330 212 L 262 196 Q 246 160 262 118 Z" fill="url(#hbRed)" />
          <path d="M300 150 Q 380 132 452 142" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M318 172 Q 384 160 438 168" stroke="#011855" strokeWidth="6" fill="none" strokeLinecap="round" />
          <text x="338" y="200" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontSize="26" fill="#fff" fontStyle="italic">BK</text>
          {/* windscreen, headlight, bars, mirror */}
          <path d="M404 96 L 432 62 Q 446 76 452 110 Z" fill="url(#hbGlass)" />
          <path d="M450 122 l 26 8 -6 16 -24 -6 z" fill="#fff6c9" className="headlight" />
          <path d="M408 92 L 392 76" stroke="#222" strokeWidth="7" strokeLinecap="round" />
          <path d="M420 84 l -6 -16 h -14" stroke="#333" strokeWidth="4" fill="none" strokeLinecap="round" />
          {/* rear light */}
          <path d="M108 92 l -6 8 12 3 z" fill="#ff6b77" />
        </g>
        {/* speed lines while dropping */}
        <g className="drop-lines">
          {[200, 270, 340, 410].map((x, i) => <line key={x} x1={x} y1={10 + i * 6} x2={x} y2={90 + i * 6} stroke="#ff3b4a" strokeWidth="3" strokeLinecap="round" />)}
        </g>
      </svg>
    </div>
  );
}
