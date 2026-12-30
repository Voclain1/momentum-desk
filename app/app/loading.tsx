/**
 * Dashboard skeleton (Phase 1 futuristic motion): shimmer placeholders
 * shaped like the hero, tiles and focus panels so layout never jumps.
 * Decorative only — screen readers get one calm status line.
 */
export default function DashboardLoading() {
  return (
    <div className="dashboard-home skeleton-home" aria-busy="true">
      <span className="sr-only" role="status">
        Loading your workspace
      </span>
      <div className="skeleton skeleton-hero" aria-hidden />
      <div className="skeleton-row" aria-hidden>
        <div className="skeleton skeleton-line skeleton-line-title" />
        <div className="skeleton skeleton-pill" />
      </div>
      <div className="skeleton-tiles" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="skeleton-tile">
            <div className="skeleton skeleton-tile-icon" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
      <div className="skeleton-focus" aria-hidden>
        <div className="skeleton skeleton-panel" />
        <div className="skeleton skeleton-panel" />
      </div>
    </div>
  );
}
