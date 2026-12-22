/**
 * MomentumDesk logo — Ascending M, A1 + A2 responsive system
 * (decided 22 Dec 2026; see DESIGN-SYSTEM.md in the audit workspace).
 *
 * A1 (refined ribbon, stroke 11) is the primary mark for lockups,
 * headers and documents. A2 (bold, stroke 15) is the same geometry
 * at a heavier weight for app icons, favicons and small sizes where
 * pixels are scarce — pass weight="a2" there. Never recolour,
 * stretch, or add effects; mono/reversed are the only alternates.
 */
type LogoProps = {
  /** Mark box size in px. Wordmark scales from it. */
  size?: number;
  /** Show the MomentumDesk wordmark next to the mark. */
  wordmark?: boolean;
  /** "dark" = reversed white mark for navy/blue surfaces. */
  tone?: "light" | "dark";
  /** A1 primary weight, A2 bold small-size weight. */
  weight?: "a1" | "a2";
  className?: string;
};

const GEOMETRY = {
  a1: { strokeWidth: 11, path: "M23 78 V36 L43 56 L63 28 V78", dot: { cx: 73, cy: 14, r: 5.5 } },
  a2: { strokeWidth: 15, path: "M22 78 V40 L42 60 L62 32 V78", dot: { cx: 77, cy: 18, r: 7.5 } },
} as const;

export function Logo({ size = 32, wordmark = false, tone = "light", weight = "a1", className }: LogoProps) {
  const geo = GEOMETRY[weight];
  const onDark = tone === "dark";
  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0, display: "block" }}
    >
      {!onDark && (
        <defs>
          <linearGradient id="md-logo-gradient" gradientUnits="userSpaceOnUse" x1="20" y1="84" x2="78" y2="10">
            <stop offset="0" stopColor="#173A9E" />
            <stop offset=".55" stopColor="#2456E6" />
            <stop offset="1" stopColor="#2F6BFF" />
          </linearGradient>
        </defs>
      )}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={geo.strokeWidth}>
        <path d={geo.path} stroke={onDark ? "#FFFFFF" : "url(#md-logo-gradient)"} />
      </g>
      <circle cx={geo.dot.cx} cy={geo.dot.cy} r={geo.dot.r} fill={onDark ? "#FFFFFF" : "#2F6BFF"} />
    </svg>
  );

  if (!wordmark) {
    return (
      <span className={className} role="img" aria-label="MomentumDesk" style={{ display: "inline-flex" }}>
        {mark}
      </span>
    );
  }

  return (
    <span
      className={className}
      style={{ display: "inline-flex", alignItems: "center", gap: Math.round(size * 0.32) }}
    >
      {mark}
      <span
        style={{
          fontSize: Math.round(size * 0.72),
          letterSpacing: "-0.025em",
          lineHeight: 1,
          whiteSpace: "nowrap",
          color: onDark ? "#FFFFFF" : "#16213D",
        }}
      >
        <strong style={{ fontWeight: 700 }}>Momentum</strong>
        <span style={{ fontWeight: 500, color: onDark ? "#9DB9FF" : "#2456E6" }}>Desk</span>
      </span>
    </span>
  );
}
