import type { AttentionItem, Totals } from "./service";

/**
 * Pure selectors for the Phase 3 dashboard home. They only rank and shape
 * figures the dashboard service already fetched for the viewer's role —
 * nothing here invents a number, a goal, or a deadline. A `null` input
 * means the role may not see that part of the business at all.
 */

export interface InsightInput {
  /** Overdue issued invoices: count and outstanding totals per currency. */
  overdue: { count: number; totals: Totals } | null;
  /** Quotes sent, still valid, awaiting a reply. */
  quotesAwaiting: { count: number; totals: Totals } | null;
  /** Open leads whose follow-up date is today or earlier. */
  followUpsDue: number | null;
}

export type Insight =
  | { kind: "overdue"; count: number; totals: Totals; href: "/app/receivables" }
  | { kind: "quotes"; count: number; totals: Totals; href: "/app/quotes" }
  | { kind: "follow-ups"; count: number; href: "/app/leads" }
  | { kind: "clear" };

/**
 * The single highest-value signal for the insight banner: cash already
 * overdue first, then quotes waiting on a reply, then leads waiting on a
 * follow-up. Amounts in different currencies are never compared or added,
 * so the ranking is by kind, not by size.
 */
export function selectInsight(input: InsightInput): Insight {
  if (input.overdue && input.overdue.count > 0) {
    return { kind: "overdue", count: input.overdue.count, totals: input.overdue.totals, href: "/app/receivables" };
  }
  if (input.quotesAwaiting && input.quotesAwaiting.count > 0) {
    return { kind: "quotes", count: input.quotesAwaiting.count, totals: input.quotesAwaiting.totals, href: "/app/quotes" };
  }
  if (input.followUpsDue !== null && input.followUpsDue > 0) {
    return { kind: "follow-ups", count: input.followUpsDue, href: "/app/leads" };
  }
  return { kind: "clear" };
}

export interface NextTask {
  title: string;
  /** "Overdue" or "Due today", already worded for the card. */
  dueLabel: string;
  overdue: boolean;
  href: "/app/tasks";
}

export type NextMove =
  | { kind: "attention"; item: AttentionItem }
  | { kind: "task"; task: NextTask }
  | { kind: "clear" };

/**
 * "Your next move": the most urgent real item. Attention items carry their
 * own rank (broken promises and overdue invoices first, late follow-ups
 * last); the viewer's own task slots in by due state — an overdue task
 * outranks a quote about to expire but never an overdue invoice, and a
 * task due today outranks a late lead follow-up.
 */
export function selectNextMove(items: AttentionItem[], task: NextTask | null): NextMove {
  const top = items[0] ?? null;
  if (!task) return top ? { kind: "attention", item: top } : { kind: "clear" };
  const taskRank = task.overdue ? 320 : 460;
  if (!top || taskRank < top.rank) return { kind: "task", task };
  return { kind: "attention", item: top };
}

export interface Momentum {
  currency: string;
  collectedMinor: bigint;
  waitingMinor: bigint;
  /** Collected as a whole percentage of collected + waiting, 0–100. */
  percent: number;
}

/**
 * The momentum meter: of the money in motion in one currency — collected
 * this month plus still outstanding — how much has landed. There is no
 * goal setting yet, so the meter never claims one; it is labelled with
 * exactly what it measures. The workspace's base currency wins when it
 * has any money in motion, otherwise the first currency that does.
 * Returns null when there is nothing to measure.
 */
export function momentum(collected: Totals | null, waiting: Totals | null, baseCurrency: string): Momentum | null {
  const byCurrency = new Map<string, { collected: bigint; waiting: bigint }>();
  for (const t of collected ?? []) {
    const entry = byCurrency.get(t.currency) ?? { collected: 0n, waiting: 0n };
    entry.collected += t.amountMinor;
    byCurrency.set(t.currency, entry);
  }
  for (const t of waiting ?? []) {
    const entry = byCurrency.get(t.currency) ?? { collected: 0n, waiting: 0n };
    entry.waiting += t.amountMinor;
    byCurrency.set(t.currency, entry);
  }
  const active = [...byCurrency].filter(([, v]) => v.collected + v.waiting > 0n);
  if (active.length === 0) return null;
  const [currency, amounts] = active.find(([c]) => c === baseCurrency) ?? active[0];
  const total = amounts.collected + amounts.waiting;
  return {
    currency,
    collectedMinor: amounts.collected,
    waitingMinor: amounts.waiting,
    percent: Math.round((Number(amounts.collected) / Number(total)) * 100),
  };
}

/** A payment is worth celebrating on the home screen for a week. */
export const CELEBRATION_WINDOW_DAYS = 7;

/**
 * Whether a payment received on `receivedOn` (YYYY-MM-DD, workspace
 * timezone) is recent enough to celebrate on `today`. Future-dated
 * payments are not celebrated before they land.
 */
export function isCelebrationWorthy(receivedOn: string, today: string): boolean {
  const days = Math.round((Date.parse(today) - Date.parse(receivedOn)) / 86_400_000);
  return days >= 0 && days <= CELEBRATION_WINDOW_DAYS;
}
