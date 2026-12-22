import { currencyExponent } from "./currencies";
import { toDecimalString, type Money } from "./money";

export type FormatMoneyOptions = {
  /** Short form for dashboards, e.g. "$286K". Not for documents. */
  compact?: boolean;
  /** How to show the currency: "symbol" ($), "narrowSymbol", "code" (USD) or "name". */
  currencyDisplay?: Intl.NumberFormatOptions["currencyDisplay"];
};

/**
 * Formats `Money` for display in an explicit locale.
 *
 * The amount is handed to `Intl.NumberFormat` as an exact decimal string, so
 * no precision is lost to floating point. Full (non-compact) output always
 * shows the ISO 4217 number of decimal places for the currency.
 */
export function formatMoney(
  value: Money,
  locale: string,
  options: FormatMoneyOptions = {},
): string {
  const exponent = currencyExponent(value.currency);
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: value.currency,
    currencyDisplay: options.currencyDisplay ?? "symbol",
    ...(options.compact
      ? { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 }
      : { minimumFractionDigits: exponent, maximumFractionDigits: exponent }),
  });
  return formatter.format(toDecimalString(value) as Intl.StringNumericLiteral);
}

/**
 * Row form: full amount, but a trailing ".00" is noise outside documents
 * and totals, so whole amounts drop it (₦850,000, not ₦850,000.00).
 * Amounts with real minor units keep them exactly.
 */
export function formatMoneyWhole(value: Money, locale: string): string {
  const exponent = currencyExponent(value.currency);
  const scale = 10n ** BigInt(exponent);
  if (exponent === 0 || value.amountMinor % scale !== 0n) return formatMoney(value, locale);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: value.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(toDecimalString(value) as Intl.StringNumericLiteral);
}

/**
 * Hero form for stat pills and summary bands: millions abbreviate to
 * ₦4.82m so the figure stays on one line; anything smaller uses the
 * whole row form. Never for documents, totals or rows.
 */
export function formatMoneyHero(value: Money, locale: string): string {
  const exponent = currencyExponent(value.currency);
  const major = Number(value.amountMinor) / 10 ** exponent;
  if (Math.abs(major) < 1_000_000) return formatMoneyWhole(value, locale);
  const millions = major / 1_000_000;
  const digits = Math.abs(millions) >= 100 ? 0 : 2;
  const rounded = Number(millions.toFixed(digits));
  const symbol = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: value.currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? value.currency;
  const sign = rounded < 0 ? "-" : "";
  return `${sign}${symbol}${Math.abs(rounded).toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  })}m`;
}
