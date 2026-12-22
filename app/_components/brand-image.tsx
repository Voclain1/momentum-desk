import { ImageResponse } from "next/og";

/**
 * Generated brand images (logo A1 + A2 responsive system, 22 Dec 2026).
 * A2 bold weight on a blue-gradient squircle for icons; A1 lockup on
 * navy for social cards. Generated in code so the assets stay in step
 * with the Logo component geometry.
 */
export function markSvg(size: number, weight: "a1" | "a2", color = "#FFFFFF") {
  const geo =
    weight === "a1"
      ? { strokeWidth: 11, path: "M23 78 V36 L43 56 L63 28 V78", dot: { cx: 73, cy: 14, r: 5.5 } }
      : { strokeWidth: 15, path: "M22 78 V40 L42 60 L62 32 V78", dot: { cx: 77, cy: 18, r: 7.5 } };
  return (
    <svg width={size} height={size} viewBox="0 0 96 96">
      <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" strokeWidth={geo.strokeWidth}>
        <path d={geo.path} />
      </g>
      <circle cx={geo.dot.cx} cy={geo.dot.cy} r={geo.dot.r} fill={color} />
    </svg>
  );
}

export function appIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: size * 0.27,
          background: "linear-gradient(145deg, #2F6BFF, #1D47C4 55%, #173A9E)",
        }}
      >
        {markSvg(Math.round(size * 0.66), "a2")}
      </div>
    ),
    { width: size, height: size },
  );
}

async function outfitFonts() {
  try {
    const [medium, bold] = await Promise.all([
      fetch("https://fonts.gstatic.com/s/outfit/v15/QGYyz_MVcBeNP4NjuGObqx1XmO1I4QK1C4E.ttf").then((r) =>
        r.arrayBuffer(),
      ),
      fetch("https://fonts.gstatic.com/s/outfit/v15/QGYyz_MVcBeNP4NjuGObqx1XmO1I4deyC4E.ttf").then((r) =>
        r.arrayBuffer(),
      ),
    ]);
    return [
      { name: "Outfit", data: medium, weight: 500 as const, style: "normal" as const },
      { name: "Outfit", data: bold, weight: 700 as const, style: "normal" as const },
    ];
  } catch {
    return [];
  }
}

export async function socialCard() {
  const fonts = await outfitFonts();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "84px 96px",
          background: "linear-gradient(150deg, #12307C 0%, #0B1F4B 55%, #081736 100%)",
          color: "#FFFFFF",
          fontFamily: "Outfit, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          {markSvg(118, "a1")}
          <div style={{ display: "flex", fontSize: 84, letterSpacing: -2, lineHeight: 1 }}>
            <span style={{ fontWeight: 700 }}>Momentum</span>
            <span style={{ fontWeight: 500, color: "#9DB9FF" }}>Desk</span>
          </div>
        </div>
        <div style={{ marginTop: 44, fontSize: 44, fontWeight: 700, letterSpacing: -1, lineHeight: 1.2, maxWidth: 900 }}>
          AI Revenue Operations for growing businesses
        </div>
        <div style={{ marginTop: 22, fontSize: 27, fontWeight: 500, color: "#A9BCE0" }}>
          Turn enquiries into revenue — from first conversation to final payment.
        </div>
        <div style={{ marginTop: 48, display: "flex", gap: 12 }}>
          {["Leads", "Quotes", "Invoices", "Payments", "Collections"].map((step) => (
            <span
              key={step}
              style={{
                border: "1.5px solid #2B4C9E",
                background: "rgba(36,86,230,0.22)",
                color: "#DCE6FF",
                borderRadius: 999,
                padding: "9px 20px",
                fontSize: 22,
                fontWeight: 500,
              }}
            >
              {step}
            </span>
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
}
