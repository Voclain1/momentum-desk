import { describe, expect, it } from "vitest";
import { isCelebrationWorthy, momentum, selectInsight, selectNextMove, type NextTask } from "./home";
import type { AttentionItem } from "./service";

const totals = (currency: string, amountMinor: bigint) => [{ currency, amountMinor }];

describe("selectInsight", () => {
  it("puts overdue cash first, then quotes awaiting a reply, then follow-ups", () => {
    const all = {
      overdue: { count: 2, totals: totals("NGN", 85000000n) },
      quotesAwaiting: { count: 3, totals: totals("NGN", 120000000n) },
      followUpsDue: 4,
    };
    expect(selectInsight(all)).toEqual({ kind: "overdue", count: 2, totals: all.overdue.totals, href: "/app/receivables" });
    expect(selectInsight({ ...all, overdue: { count: 0, totals: [] } })).toEqual({
      kind: "quotes", count: 3, totals: all.quotesAwaiting.totals, href: "/app/quotes",
    });
    expect(selectInsight({ overdue: null, quotesAwaiting: null, followUpsDue: 4 })).toEqual({
      kind: "follow-ups", count: 4, href: "/app/leads",
    });
  });

  it("is clear when nothing needs action or the role sees none of it", () => {
    expect(selectInsight({ overdue: { count: 0, totals: [] }, quotesAwaiting: { count: 0, totals: [] }, followUpsDue: 0 }))
      .toEqual({ kind: "clear" });
    expect(selectInsight({ overdue: null, quotesAwaiting: null, followUpsDue: null })).toEqual({ kind: "clear" });
  });
});

const item = (rank: number, kind: AttentionItem["kind"] = "Invoice"): AttentionItem => ({
  kind, title: "Ade Stores", reason: "INV-0001 is 3 days overdue", href: "/app/invoices/x", amount: null, rank,
});
const task = (overdue: boolean): NextTask => ({
  title: "Call Ade Stores", dueLabel: overdue ? "Overdue" : "Due today", overdue, href: "/app/tasks",
});

describe("selectNextMove", () => {
  it("never lets a task outrank an overdue invoice or broken promise", () => {
    expect(selectNextMove([item(100, "Promise")], task(true)).kind).toBe("attention");
    expect(selectNextMove([item(210)], task(true)).kind).toBe("attention");
  });

  it("puts an overdue task ahead of an expiring quote and a late follow-up", () => {
    expect(selectNextMove([item(402, "Quote")], task(true))).toEqual({ kind: "task", task: task(true) });
    expect(selectNextMove([item(500, "Lead")], task(false))).toEqual({ kind: "task", task: task(false) });
  });

  it("falls back to whichever exists, and is clear when neither does", () => {
    expect(selectNextMove([item(500, "Lead")], null).kind).toBe("attention");
    expect(selectNextMove([], task(false)).kind).toBe("task");
    expect(selectNextMove([], null)).toEqual({ kind: "clear" });
  });
});

describe("momentum", () => {
  it("measures collected against collected plus waiting, in the base currency", () => {
    expect(momentum(totals("NGN", 300n), totals("NGN", 100n), "NGN")).toEqual({
      currency: "NGN", collectedMinor: 300n, waitingMinor: 100n, percent: 75,
    });
  });

  it("never adds currencies together: other currencies are left out, not summed in", () => {
    const result = momentum(
      [{ currency: "NGN", amountMinor: 100n }, { currency: "USD", amountMinor: 900n }],
      [{ currency: "USD", amountMinor: 100n }],
      "NGN",
    );
    expect(result).toEqual({ currency: "NGN", collectedMinor: 100n, waitingMinor: 0n, percent: 100 });
  });

  it("uses another currency when the base has nothing in motion, and is null when nothing does", () => {
    expect(momentum(null, totals("USD", 50n), "NGN")?.percent).toBe(0);
    expect(momentum([], [], "NGN")).toBeNull();
    expect(momentum(null, null, "NGN")).toBeNull();
    expect(momentum(totals("NGN", 0n), totals("NGN", 0n), "NGN")).toBeNull();
  });
});

describe("isCelebrationWorthy", () => {
  it("celebrates payments from the last week, not older or future-dated ones", () => {
    expect(isCelebrationWorthy("2026-12-22", "2026-12-22")).toBe(true);
    expect(isCelebrationWorthy("2026-12-15", "2026-12-22")).toBe(true);
    expect(isCelebrationWorthy("2026-12-14", "2026-12-22")).toBe(false);
    expect(isCelebrationWorthy("2026-12-23", "2026-12-22")).toBe(false);
  });
});
