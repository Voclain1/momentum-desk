import { AlertCircle, CheckCircle2, Clock3, Download, Info, ShieldCheck, XCircle } from "lucide-react";
import { Logo } from "@/app/_components/logo";
import type { DocumentBrand } from "./document-view";

/**
 * Phase 5 — the customer-facing trust surface (DESIGN-SYSTEM §11).
 * The seller's identity leads (logo/accent where set); MomentumDesk stays a
 * subtle powered-by footer. Amounts are calm, tabular and never wrap.
 */

export type PublicTone = "saved" | "error" | "neutral";

const BANNER_ICONS = { saved: CheckCircle2, error: AlertCircle, neutral: Info } as const;

export function PublicBanner({ tone, children }: { tone: PublicTone; children: React.ReactNode }) {
  const Icon = BANNER_ICONS[tone];
  return (
    <p role="status" className={`public-banner-card public-banner-${tone}`}>
      <span className="public-banner-icon" aria-hidden="true">
        <Icon size={20} strokeWidth={1.8} />
      </span>
      <span className="public-banner-text">{children}</span>
    </p>
  );
}

export function PublicHero({
  seller,
  brand,
  eyebrow,
  status,
  amountLabel,
  amount,
  facts,
  pdfHref,
}: {
  seller: string;
  brand?: DocumentBrand;
  /** e.g. "Quote Q-0042" — the document's own name. */
  eyebrow: string;
  status: { label: string; tone: "paid" | "open" | "overdue" | "closed" };
  amountLabel: string;
  amount: string;
  facts: [string, string][];
  pdfHref: string;
}) {
  return (
    <header
      className="public-hero"
      style={brand?.accentColor ? ({ "--public-accent": brand.accentColor } as React.CSSProperties) : undefined}
    >
      <div className="public-hero-top">
        <div className="public-seller">
          {/* Hero logo is decorative: seller name sits beside it; the document carries the labelled logo. */}
          {brand?.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- a small stored logo, served with its own long cache
            <img className="public-seller-logo" src={brand.logoUrl} alt="" />
          ) : (
            <span className="public-seller-initial" aria-hidden="true">
              {seller.trim().charAt(0).toUpperCase() || "S"}
            </span>
          )}
          <span className="public-seller-copy">
            <strong title={seller}>{seller}</strong>
            <small title={eyebrow}>{eyebrow}</small>
          </span>
        </div>
        <span className={`public-status public-status-${status.tone}`}>
          {status.tone === "paid" ? <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" /> : null}
          {status.tone === "overdue" ? <Clock3 size={14} strokeWidth={2} aria-hidden="true" /> : null}
          {status.tone === "closed" ? <XCircle size={14} strokeWidth={2} aria-hidden="true" /> : null}
          {status.label}
        </span>
      </div>
      <div className="public-hero-amount">
        <small>{amountLabel}</small>
        <strong>{amount}</strong>
      </div>
      <div className="public-hero-foot">
        <dl className="public-hero-facts">
          {facts.map(([label, value]) => (
            <div key={label} className="public-glass-pill">
              <dt>{label}</dt>
              <dd title={value}>{value}</dd>
            </div>
          ))}
        </dl>
        <a href={pdfHref} className="public-pdf-button" download>
          <Download size={16} strokeWidth={2} aria-hidden="true" />
          Download PDF
        </a>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <span className="public-footer-brand">
        <ShieldCheck size={15} strokeWidth={1.8} aria-hidden="true" />
        Sent with
        <Logo size={18} wordmark weight="a2" />
      </span>
      <a href="/privacy">Privacy</a>
    </footer>
  );
}
