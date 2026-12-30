"use client";

import { useEffect, useRef, useState } from "react";
import { formatMoneyHero, money } from "@/lib/money";

/**
 * Hero amounts count up once on mount (Phase 1 futuristic motion).
 * Transform/opacity-free: only text changes, tabular numbers keep width
 * stable. Reduced-motion users see the final figure immediately.
 * Amounts arrive as strings so bigint minor units cross the server
 * boundary exactly; each currency counts on its own, never summed.
 */
export interface CountUpTotal {
  amountMinor: string;
  currency: string;
}

const DURATION_MS = 1100;

export function CountUpAmounts({
  totals,
  locale,
  empty,
}: {
  totals: CountUpTotal[];
  locale: string;
  empty: string;
}) {
  const [progress, setProgress] = useState(0);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame.current = requestAnimationFrame(() => setProgress(1));
      return () => {
        if (frame.current !== null) cancelAnimationFrame(frame.current);
      };
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      // easeOutExpo: fast arrival, gentle settle.
      setProgress(t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, []);

  if (totals.length === 0) return <>{empty}</>;
  const label = totals
    .map((t) => {
      const target = BigInt(t.amountMinor);
      const current =
        progress >= 1 ? target : BigInt(Math.round(Number(target) * progress));
      return formatMoneyHero(money(current, t.currency), locale);
    })
    .join(" · ");
  const finalLabel = totals
    .map((t) => formatMoneyHero(money(BigInt(t.amountMinor), t.currency), locale))
    .join(" · ");
  return (
    <>
      <span className="count-up num" aria-hidden="true">
        {label}
      </span>
      <span className="sr-only">{finalLabel}</span>
    </>
  );
}
