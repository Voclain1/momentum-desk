import { TooManyRequests } from "@/app/_documents/too-many";
import { rateLimit } from "@/lib/security/server";
import { documentBrand } from "@/lib/branding/service";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuoteDocument } from "@/app/_documents/quote-document";
import { PublicBanner, PublicFooter, PublicHero } from "@/app/_documents/public-shell";
import { dateText } from "@/lib/documents/present";
import { emailSender } from "@/lib/email/server";
import { formatMoney, money } from "@/lib/money";
import { openQuote } from "@/lib/quotes/public";
import { publicLinks, tenantData } from "@/lib/tenant";
import { confirmCodeAction, rejectAction, requestCodeAction, visitorFrom } from "./actions";
import { Respond } from "./respond";

// Private by token: never indexed, and the token is not sent onward as a referrer.
export const metadata: Metadata = {
  title: "Quote",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function PublicQuotePage({ params }: PageProps<"/q/[token]">) {
  const { token } = await params;
  const limited = await rateLimit("documentView");
  if (!limited.allowed) return <TooManyRequests retryAfter={limited.retryAfter} />;
  const view = await openQuote({ data: tenantData, links: publicLinks, email: emailSender }, token, await visitorFrom());
  // Unknown, revoked and draft links all look the same.
  if (view.state === "invalid") notFound();
  if (view.state === "superseded") {
    return (
      <main className="public-page">
        <section className="panel no-access public-state-card" role="note">
          <strong>This quote was replaced by a newer version.</strong>
          <p>Ask {view.seller} for the link to the latest version.</p>
        </section>
        <PublicFooter />
      </main>
    );
  }

  const { quote, seller } = view;
  const date = new Intl.DateTimeFormat(seller.locale, { dateStyle: "long" });
  const brand = await documentBrand(tenantData, quote.organizationId);
  const status =
    quote.status === "accepted"
      ? { label: "Accepted", tone: "paid" as const }
      : quote.status === "rejected"
        ? { label: "Declined", tone: "closed" as const }
        : view.expired
          ? { label: "Expired", tone: "overdue" as const }
          : { label: "Awaiting your answer", tone: "open" as const };
  return (
    <main className="public-page">
      <PublicHero
        seller={seller.name}
        brand={brand}
        eyebrow={`Quote ${quote.number}${quote.revision > 1 ? ` · revision ${quote.revision}` : ""}`}
        status={status}
        amountLabel={`Total (${quote.currency})`}
        amount={formatMoney(money(quote.totalMinor, quote.currency), seller.locale)}
        facts={[
          ["Valid until", dateText(quote.expiresOn, seller.locale)],
          ["Issued", dateText(quote.issuedOn, seller.locale)],
        ]}
        pdfHref={`/q/${token}/pdf`}
      />
      {quote.status === "accepted" && view.acceptance ? (
        <PublicBanner tone="saved">
          Accepted{view.acceptance.name ? ` by ${view.acceptance.name}` : ""} on {date.format(view.acceptance.at)}. Thank you; {seller.name} has
          your acceptance of this version.
        </PublicBanner>
      ) : null}
      {quote.status === "rejected" ? (
        <PublicBanner tone="error">You declined this quote. Your answer has been recorded for {seller.name}.</PublicBanner>
      ) : null}
      {view.expired ? <PublicBanner tone="error">This quote has expired. Contact {seller.name} for a new one.</PublicBanner> : null}
      <QuoteDocument quote={quote} seller={seller.name} locale={seller.locale} brand={brand} />
      {view.open ? (
        <Respond
          requestCode={requestCodeAction.bind(null, token)}
          confirmCode={confirmCodeAction.bind(null, token)}
          reject={rejectAction.bind(null, token)}
          recipientEmail={view.recipientEmail}
          pendingCode={view.pendingCode}
        />
      ) : null}
      <PublicFooter />
    </main>
  );
}
