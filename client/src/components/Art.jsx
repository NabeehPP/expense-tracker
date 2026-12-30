// Small hand-drawn style graphics. Movement is plain CSS (see styles.css) and
// switches off for people who prefer reduced motion.

export function Printer() {
  return (
    <svg className="art printer" viewBox="0 0 160 120" aria-hidden="true">
      <clipPath id="slot"><rect x="30" y="42" width="100" height="78" /></clipPath>
      <g clipPath="url(#slot)">
        <g className="paper">
          <path d="M48 30h64v74l-8-5-8 5-8-5-8 5-8-5-8 5-8-5-8 5z" fill="#fff" stroke="#1c1917" strokeWidth="2" />
          <path d="M58 56h32M58 66h44M58 76h24" stroke="#b8b0a5" strokeWidth="3" strokeLinecap="round" />
          <text x="102" y="90" textAnchor="end" fontSize="14" fontWeight="700" fill="#15803d">₹</text>
        </g>
      </g>
      <rect x="22" y="14" width="116" height="30" rx="8" fill="#1c1917" />
      <rect x="40" y="37" width="80" height="5" rx="2.5" fill="#6b645e" />
      <circle className="lamp" cx="122" cy="27" r="4" fill="#4ade80" />
    </svg>
  );
}

// fill is 0 to 1: how much of the split money has come back.
export function Jar({ fill }) {
  const height = Math.round(fill * 62);
  return (
    <svg className="art jar" viewBox="0 0 120 130" role="img" aria-label={`Jar ${Math.round(fill * 100)}% full`}>
      {[46, 62, 74].map((x, i) => (
        <g className="coin" style={{ animationDelay: `${i * 0.7}s` }} key={x}>
          <circle cx={x} cy="16" r="8" fill="#e9b949" stroke="#1c1917" strokeWidth="1.5" />
          <text x={x} y="19.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1c1917">₹</text>
        </g>
      ))}
      <rect className="level" x="28" y={116 - height} width="64" height={height} rx="4" fill="#e9b949" />
      <path d="M38 40v8c-10 4-14 10-14 20v40c0 8 5 12 12 12h48c7 0 12-4 12-12V68c0-10-4-16-14-20v-8"
        fill="none" stroke="#1c1917" strokeWidth="3" strokeLinejoin="round" />
      <rect x="34" y="32" width="52" height="9" rx="3" fill="#1c1917" />
    </svg>
  );
}
