import Link from "next/link";
import { ArrowRight, Check, Sparkles, TrendingUp, type LucideIcon } from "lucide-react";
import type { Insight, Momentum, NextMove } from "@/lib/dashboard/home";
import type { Totals } from "@/lib/dashboard/service";
import { formatMoneyHero, formatMoneyWhole, money } from "@/lib/money";
import { Avatar } from "./list-ui";
import { Amounts } from "./dashboard";
import { CountUpAmounts } from "./count-up";
import { METHOD_LABELS } from "../invoices/labels";

/**
 * Phase 3 dashboard home components. Every figure comes from the
 * dashboard service for the viewer's role; these components only lay
 * them out. No emojis — Lucide icons only (22 Dec 2026).
 */

export interface HeroFigure {
  totals: Totals;
  note: string;
}

/** Collected this month / Waiting on, as pills in the blue hero. */
export function HeroStats({
  collected,
  waiting,
  locale,
  lead,
}: {
  collected: HeroFigure | null;
  waiting: HeroFigure | null;
  locale: string;
  /** Desktop hero lead copy; hidden on phones where the shell greets. */
  lead?: { heading: string; body: string };
}) {
  if (!collected && !waiting) return null;
  return (
    <section className="hero-stats" aria-label="Key figures">
      {lead ? (
        <div className="hero-lead">
          <h2>{lead.heading}</h2>
          <p>{lead.body}</p>
        </div>
      ) : null}
      {collected ? (
        <Link href="/app/payments" className="hero-stat" aria-label={`Collected this month: ${collected.note}. Open payments`}>
          <small>Collected</small>
          <strong><CountUpAmounts totals={collected.totals.map((t) => ({ amountMinor: t.amountMinor.toString(), currency: t.currency }))} locale={locale} empty="Nothing yet" /></strong>
          <span>{collected.note}</span>
        </Link>
      ) : null}
      {waiting ? (
        <Link href="/app/receivables" className="hero-stat" aria-label={`Waiting on: ${waiting.note}. Open collections`}>
          <small>Waiting on</small>
          <strong><CountUpAmounts totals={waiting.totals.map((t) => ({ amountMinor: t.amountMinor.toString(), currency: t.currency }))} locale={locale} empty="Nothing outstanding" /></strong>
          <span>{waiting.note}</span>
        </Link>
      ) : null}
    </section>
  );
}

export interface ToolTile {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Count of things needing action; shown as a badge when above zero. */
  badge?: number;
  /** What the badge counts, for the link's accessible name. */
  badgeLabel?: string;
  /** The one deep-blue tile per grid (Momentum AI, §11.2). */
  deep?: boolean;
  /** Distinct restrained tint per tool so tiles never look alike. */
  tone?: "sky" | "indigo" | "violet" | "cyan" | "blue" | "sand" | "slate";
}

export function ToolTiles({ tiles }: { tiles: ToolTile[] }) {
  if (tiles.length === 0) return null;
  return (
    <section className="home-section" aria-labelledby="money-tools-heading">
      <div className="home-section-head">
        <h3 id="money-tools-heading">Your money tools</h3>
      </div>
      <ul className="tool-tiles">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          const badge = tile.badge && tile.badge > 0 ? tile.badge : null;
          return (
            <li key={tile.label}>
              <Link
                href={tile.href}
                className={tile.deep ? "tool-tile tool-tile-deep" : "tool-tile"}
                aria-label={badge && tile.badgeLabel ? `${tile.label}, ${badge} ${tile.badgeLabel}` : tile.label}
              >
                <span className={tile.tone ? `tool-tile-icon tool-tone-${tile.tone}` : "tool-tile-icon"}>
                  <Icon aria-hidden size={26} strokeWidth={1.8} />
                  {badge ? (
                    <span className="tool-tile-badge" aria-hidden>
                      {badge > 99 ? "99+" : badge}
                    </span>
                  ) : null}
                </span>
                <span className="tool-tile-label" title={tile.label}>{tile.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** The navy insight banner: one real signal, or a calm all-clear. */
export function InsightBanner({ insight, locale }: { insight: Insight; locale: string }) {
  const copy =
    insight.kind === "overdue"
      ? {
          heading: `${plural(insight.count, "invoice is", "invoices are")} overdue`,
          body: (
            <>
              <Amounts totals={insight.totals} locale={locale} empty="Money" /> is waiting past its due date.
              A gentle nudge today gives it the best chance of landing soon.
            </>
          ),
          cta: "Open collections",
        }
      : insight.kind === "quotes"
        ? {
            heading: `${plural(insight.count, "quote is", "quotes are")} awaiting a reply`,
            body: (
              <>
                <Amounts totals={insight.totals} locale={locale} empty="Quotes" /> sent and still valid.
                A short follow-up while they are warm can move them to yes.
              </>
            ),
            cta: "Open quotes",
          }
        : insight.kind === "follow-ups"
          ? {
              heading: `${plural(insight.count, "lead needs", "leads need")} a follow-up`,
              body: <>Their follow-up date has arrived. A quick check-in keeps the conversation — and the deal — alive.</>,
              cta: "Open leads",
            }
          : {
              heading: "All clear right now",
              body: <>No overdue invoices, quotes awaiting a reply, or late follow-ups. A good moment to win the next customer.</>,
              cta: null,
            };
  return (
    <section className="insight-banner" aria-label="Insight">
      <span className="insight-icon" aria-hidden>
        <Sparkles size={24} strokeWidth={1.8} />
      </span>
      <div className="insight-copy">
        <h3>{copy.heading}</h3>
        <p>{copy.body}</p>
        {copy.cta && insight.kind !== "clear" ? (
          <Link href={insight.href} className="insight-cta">
            {copy.cta} <ArrowRight aria-hidden size={16} strokeWidth={2} />
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/** One highlighted next action, from real urgent work. */
export function NextMoveCard({ move, locale }: { move: NextMove; locale: string }) {
  return (
    <section className="panel next-move" aria-labelledby="next-move-heading">
      <div className="panel-heading">
        <div>
          <h3 id="next-move-heading">Your next move</h3>
          <p>One thing at a time</p>
        </div>
        <Link href="/app/tasks" className="link-button">All tasks</Link>
      </div>
      {move.kind === "attention" ? (
        <div className="next-move-body">
          <div className="next-move-row">
            <Avatar name={move.item.title} />
            <div className="next-move-copy">
              <strong title={move.item.title}>{move.item.title}</strong>
              <p>{move.item.kind} · {move.item.reason}</p>
            </div>
            {move.item.amount ? (
              <p className="next-move-amount num">
                {formatMoneyWhole(money(move.item.amount.amountMinor, move.item.amount.currency), locale)}
              </p>
            ) : null}
          </div>
          <Link href={move.item.href} className="new-button link-as-button next-move-cta">
            Open <ArrowRight aria-hidden size={16} strokeWidth={2} />
          </Link>
        </div>
      ) : move.kind === "task" ? (
        <div className="next-move-body">
          <span className="pill">{move.task.dueLabel}</span>
          <strong>{move.task.title}</strong>
          <p>Assigned to you. Tick it off and the next one surfaces here.</p>
          <Link href={move.task.href} className="new-button link-as-button next-move-cta">
            Open tasks <ArrowRight aria-hidden size={16} strokeWidth={2} />
          </Link>
        </div>
      ) : (
        <div className="next-move-body">
          <strong>Nothing urgent</strong>
          <p>No overdue invoices, expiring quotes, late follow-ups or tasks due. Enjoy the quiet — or go win a lead.</p>
        </div>
      )}
    </section>
  );
}

/**
 * Collected this month against collected plus still outstanding, in one
 * currency. Labelled as exactly that — there is no goal setting yet, so
 * the meter never pretends there is one.
 */
export function MomentumMeter({
  value,
  monthLabel,
  locale,
  otherCurrencies,
}: {
  value: Momentum | null;
  monthLabel: string;
  locale: string;
  otherCurrencies: boolean;
}) {
  return (
    <section className="panel momentum-meter" aria-labelledby="momentum-heading">
      <div className="panel-heading">
        <div>
          <h3 id="momentum-heading">{monthLabel} momentum</h3>
          <p>Collected vs still waiting</p>
        </div>
        <TrendingUp aria-hidden size={20} strokeWidth={1.8} className="momentum-icon" />
      </div>
      {value ? (
        <div className="momentum-body">
          <div className="momentum-figures">
            <strong className="num">{formatMoneyWhole(money(value.collectedMinor, value.currency), locale)} collected</strong>
            <span className="pill momentum-percent">{value.percent}%</span>
          </div>
          <div
            className="momentum-track"
            role="progressbar"
            aria-label={`Collected ${value.percent}% of the money in motion in ${value.currency}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={value.percent}
          >
            <i style={{ width: `${value.percent}%` }} />
          </div>
          <p className="momentum-caption">
            Of{" "}
            <span className="num">
              {formatMoneyHero(money(value.collectedMinor + value.waitingMinor, value.currency), locale)}
            </span>{" "}
            in motion — collected this month plus invoices still outstanding
            {otherCurrencies ? `, in ${value.currency} only; other currencies are never added in` : ""}.
          </p>
        </div>
      ) : (
        <div className="momentum-body">
          <p className="momentum-caption">
            No money in motion yet this month. Send an invoice and this meter starts moving when it is paid.
          </p>
        </div>
      )}
    </section>
  );
}

export interface CelebrationPayment {
  customerName: string;
  amountMinor: bigint;
  currency: string;
  method: string;
  receivedOn: string;
}

/** The most recent payment, while it is still fresh enough to celebrate. */
export function CelebrationCard({
  payment,
  locale,
  receivedLabel,
}: {
  payment: CelebrationPayment;
  locale: string;
  receivedLabel: string;
}) {
  const method = METHOD_LABELS[payment.method as keyof typeof METHOD_LABELS] ?? payment.method;
  return (
    <section className="celebration-card" aria-label="Latest payment">
      <span className="celebration-icon" aria-hidden>
        <Check size={22} strokeWidth={2.2} />
      </span>
      <div className="celebration-copy">
        <strong>
          {payment.customerName} paid{" "}
          <span className="num">{formatMoneyWhole(money(payment.amountMinor, payment.currency), locale)}</span>
        </strong>
        <p>
          {method} · received {receivedLabel}
        </p>
      </div>
      <span className="pill celebration-pill">Paid</span>
    </section>
  );
}

/** A brand-new workspace: first steps instead of a wall of zeros. */
export function EmptyHome({ actions }: { actions: { label: string; detail: string; href: string }[] }) {
  return (
    <section className="panel empty-home" aria-labelledby="empty-home-heading">
      <div className="panel-heading">
        <div>
          <h3 id="empty-home-heading">Let&apos;s get your first money moving</h3>
          <p>Three small steps and this page starts looking alive.</p>
        </div>
      </div>
      <ol className="empty-home-steps">
        {actions.map((action) => (
          <li key={action.href}>
            <div>
              <strong>{action.label}</strong>
              <small>{action.detail}</small>
            </div>
            <Link href={action.href} className="new-button link-as-button">
              Start <ArrowRight aria-hidden size={16} strokeWidth={2} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
