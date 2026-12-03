// Real bike photo (background removed, BK Motors decal) — drops in from the top, lands, then drifts with tyre smoke & skid marks.
export default function HeroBike() {
  return (
    <div className="hero-bike" aria-hidden="true">
      <svg className="hb-ground" viewBox="0 0 640 120" preserveAspectRatio="none">
        <ellipse className="hb-shadow" cx="330" cy="62" rx="280" ry="16" />
        <path className="skid" d="M640 66 C 500 76, 330 80, 120 66" />
        <path className="skid two" d="M650 52 C 510 60, 350 64, 150 52" />
      </svg>
      <div className="hb-move">
        <div className="hb-smoke">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} className={'puff p' + i} />)}</div>
        <img className="hb-img" src="/hero-bike.webp" alt="" width="880" height="544" fetchPriority="high" />
        <i className="hb-light" />
      </div>
      <div className="drop-lines">{[22, 38, 54, 70].map((x) => <i key={x} style={{ left: x + '%' }} />)}</div>
    </div>
  );
}
