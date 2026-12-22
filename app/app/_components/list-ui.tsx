import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/**
 * Phase 4 shared list/detail pieces: one empty-state shape, one avatar
 * initial, one hero-facts row — so every module feels like the same app.
 * Presentation only; callers keep their own data, permissions and copy.
 */

export function EmptyState({
  icon: Icon,
  title,
  hint,
  action,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  hint?: string;
  /** Primary next step, already permission-gated by the caller. */
  action?: { href: string; label: string };
  compact?: boolean;
}) {
  return (
    <div className={compact ? "empty-state compact" : "empty-state"}>
      <span className="empty-state-icon" aria-hidden>
        <Icon size={compact ? 20 : 26} strokeWidth={1.8} />
      </span>
      <strong>{title}</strong>
      {hint ? <p>{hint}</p> : null}
      {action ? (
        <Link href={action.href} className="new-button link-as-button">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

/** Up to two initials for the soft-blue row avatar (mobile card rows). */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return words
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

export function RowAvatar({ name }: { name: string }) {
  return (
    <span className={`row-avatar avatar-${avatarTone(name)}`} aria-hidden>
      {initials(name)}
    </span>
  );
}

/** Calm fact chips under a detail-page title: status, amount, dates. */
export function HeroFacts({ facts }: { facts: { label: string; value: string }[] }) {
  if (!facts.length) return null;
  return (
    <dl className="hero-facts">
      {facts.map((fact) => (
        <div key={fact.label} className="hero-fact">
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Avatar warmth budget (§11.2): sand / mint / blue gradient initials are
 * the only non-blue hues besides semantic status. Tone is a stable hash
 * of the name so a customer keeps their colour everywhere.
 */
export function avatarTone(name: string): "sand" | "mint" | "blue" {
  let hash = 0;
  for (const char of name.trim().toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (["sand", "mint", "blue"] as const)[hash % 3];
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`avatar avatar-${size} avatar-${avatarTone(name)}`} aria-hidden>
      {initials(name)}
    </span>
  );
}

/**
 * Summary band opening a money list (§11.2): one headline figure plus up
 * to three glass pills, all from the caller's real data. Amounts arrive
 * pre-formatted so per-currency handling stays with the caller.
 */
export function SummaryBand({
  label,
  value,
  pills,
}: {
  label: string;
  value: string;
  pills: { label: string; value: string }[];
}) {
  return (
    <section className="summary-band" aria-label={label}>
      <p className="summary-band-label">{label}</p>
      <p className="summary-band-value num">{value}</p>
      {pills.length ? (
        <ul className="summary-band-pills">
          {pills.slice(0, 3).map((pill) => (
            <li key={pill.label} className="glass-pill">
              <span>{pill.label}</span>
              <strong className="num">{pill.value}</strong>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/**
 * Chip filters (§11.2): the primary filter is a chip row, never a bare
 * select. Chips are submit buttons inside the caller's GET form, so the
 * search text and secondary selects ride along and URL params are
 * unchanged. The active chip is navy and carries aria-pressed.
 */
export function ChipFilters<T extends string>({
  name,
  value,
  options,
  label,
}: {
  name: string;
  value: T;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div className="chip-filters" role="group" aria-label={label}>
      {/* Implicit submission (Enter in search) uses the first submit
          button; this keeps the active filter instead of resetting it. */}
      <button type="submit" name={name} value={value} className="sr-only" tabIndex={-1} aria-hidden="true">
        {options.find((option) => option.value === value)?.label ?? value}
      </button>
      {options.map((option) => (
        <button
          key={option.value}
          type="submit"
          name={name}
          value={option.value}
          className={option.value === value ? "chip-filter active" : "chip-filter"}
          aria-pressed={option.value === value}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Partial-payment progress: paid share of the total, with a text label. */
export function PaidProgress({ paidMinor, totalMinor, label }: { paidMinor: bigint; totalMinor: bigint; label: string }) {
  if (totalMinor <= 0n || paidMinor <= 0n || paidMinor >= totalMinor) return null;
  const percent = Math.min(100, Math.max(2, Math.round((Number(paidMinor) / Number(totalMinor)) * 100)));
  return (
    <span className="paid-progress">
      <span
        className="paid-progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <i style={{ width: `${percent}%` }} />
      </span>
      <small>{label}</small>
    </span>
  );
}

export interface JourneyStep {
  label: string;
  /** Formatted date, or null when the step has not happened. */
  date: string | null;
  state: "done" | "current" | "todo" | "alert";
}

/**
 * Detail journey timeline (§11.2): Issued → Viewed → Due → Paid, built by
 * the caller from real dates/status only — a step with no date renders
 * as not-yet, never invented.
 */
export function JourneyTimeline({ steps, label }: { steps: JourneyStep[]; label: string }) {
  return (
    <ol className="journey" aria-label={label}>
      {steps.map((step, index) => (
        <li key={step.label} className={`journey-step journey-${step.state}`}>
          <span className="journey-dot" aria-hidden>
            {step.state === "done" ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
            ) : step.state === "alert" ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
            ) : null}
          </span>
          {index < steps.length - 1 ? <span className="journey-line" aria-hidden /> : null}
          <strong>{step.label}</strong>
          <small>{step.date ?? "—"}</small>
        </li>
      ))}
    </ol>
  );
}

/** Detail item rows with icon chips (§11.2); totals stay in the document. */
export function ItemRows({
  items,
}: {
  items: { id: string; description: string; meta: string; amount: string }[];
}) {
  if (!items.length) return null;
  return (
    <section className="panel item-rows" aria-label="Items">
      <div className="panel-heading">
        <div>
          <h3>Items</h3>
        </div>
      </div>
      <ul>
        {items.map((item, index) => (
          <li key={item.id}>
            <span className={`item-chip avatar-${(["blue", "mint", "sand"] as const)[index % 3]}`} aria-hidden>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></svg>
            </span>
            <span className="cell-copy">
              <strong title={item.description}>{item.description}</strong>
              <small title={item.meta}>{item.meta}</small>
            </span>
            <span className="num item-amount">{item.amount}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
