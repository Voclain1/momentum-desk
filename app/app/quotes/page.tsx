import type { Metadata } from "next";
import Link from "next/link";
import { todayIn } from "@/lib/dates";
import { formatMoneyHero, formatMoneyWhole, money } from "@/lib/money";
import { dateValue } from "@/lib/dates";
import { displayStatus, listQuotes, STATUS_FILTERS, type StatusFilter } from "@/lib/quotes/service";
import { tenantData } from "@/lib/tenant";
import { requireTenant } from "@/lib/tenant/server";
import { FileText, SearchX } from "lucide-react";
import { ChipFilters, EmptyState, RowAvatar, SummaryBand } from "../_components/list-ui";
import { NoAccess } from "../_components/no-access";
import { STATUS_LABELS } from "./labels";

export const metadata: Metadata = { title: "Quotes — MomentumDesk" };

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
const FILTER_LABELS: Record<StatusFilter, string> = {
  open: "All open", draft: "Drafts", sent: "Sent", accepted: "Accepted", rejected: "Rejected", all: "All",
};

export default async function QuotesPage({ searchParams }: PageProps<"/app/quotes">) {
  const tenant = await requireTenant("workspace:read");
  if (!tenant.can("quotes:read")) return <NoAccess title="Quotes" />;
  const params = await searchParams;
  const status = STATUS_FILTERS.includes(one(params.status) as StatusFilter) ? (one(params.status) as StatusFilter) : "open";
  const query = { q: one(params.q), status, page: Number(one(params.page) ?? 1) };
  const { organization } = tenant;
  const { items, total, page, pageCount } = await listQuotes(tenantData, organization.id, query);
  const today = todayIn(organization.timezone);
  const date = new Intl.DateTimeFormat(organization.locale, { dateStyle: "medium", timeZone: "UTC" });
  const show = (minor: bigint, currency: string) => formatMoneyWhole(money(minor, currency), organization.locale);
  const hero = (minor: bigint, currency: string) => formatMoneyHero(money(minor, currency), organization.locale);
  const scoped = tenantData.scoped(organization.id);
  const [awaiting, drafts, accepted] = await Promise.all([
    scoped.quote.groupBy({ by: ["currency"], where: { status: "sent", expiresOn: { gte: dateValue(today) } }, _sum: { totalMinor: true }, _count: true }),
    scoped.quote.count({ where: { status: "draft" } }),
    scoped.quote.groupBy({ by: ["currency"], where: { status: "accepted" }, _sum: { totalMinor: true } }),
  ]);
  const joinTotals = (rows: { currency: string; _sum: { totalMinor: bigint | null } }[], format: typeof show) =>
    rows.length ? rows.map((row) => format(row._sum.totalMinor ?? 0n, row.currency)).join(" · ") : show(0n, organization.baseCurrency);
  const awaitingCount = awaiting.reduce((n: number, row: { _count: number }) => n + row._count, 0);

  const href = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ q: query.q, status, page, ...changes })) {
      if (value !== undefined && value !== "" && !(key === "status" && value === "open") && !(key === "page" && value === 1)) next.set(key, String(value));
    }
    const search = next.toString();
    return search ? `/app/quotes?${search}` : "/app/quotes";
  };

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Quotes</h1>
          <p className="page-sub">{awaitingCount} awaiting a reply · {drafts} {drafts === 1 ? "draft" : "drafts"}</p>
        </div>
        {tenant.can("quotes:write") ? (
          <div className="header-actions">
            <Link href="/app/quotes/new" className="new-button link-as-button"><span aria-hidden>＋</span> New quote</Link>
          </div>
        ) : null}
      </header>
      <SummaryBand
        label="Awaiting a reply"
        value={joinTotals(awaiting, show)}
        pills={[
          { label: "Sent", value: String(awaitingCount) },
          { label: "Drafts", value: String(drafts) },
          { label: "Accepted", value: joinTotals(accepted, hero) },
        ]}
      />
      <form className="list-filters" role="search" action="/app/quotes">
        <input type="search" name="q" defaultValue={query.q} placeholder="Search number or customer" aria-label="Search quotes" />
        <ChipFilters name="status" value={status} label="Status" options={STATUS_FILTERS.map((value) => ({ value, label: FILTER_LABELS[value] }))} />
      </form>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>{total === 1 ? "1 quote" : `${total} quotes`}</h3>
            <p>Totals are in each quote&apos;s own currency.</p>
          </div>
        </div>
        {items.length === 0 ? (
          query.q || status !== "open" ? (
            <EmptyState icon={SearchX} title="No quotes match these filters." hint="Try a different search, or clear the filters to see every quote." action={{ href: "/app/quotes", label: "Clear filters" }} />
          ) : (
            <EmptyState icon={FileText} title="No open quotes." hint="Send a quote and it will wait here for the customer to accept." action={tenant.can("quotes:write") ? { href: "/app/quotes/new", label: "Create your first quote" } : undefined} />
          )
        ) : (
          <table className="team-table card-table">
            <thead>
              <tr><th>Quote</th><th>Status</th><th>Valid until</th><th className="num">Total</th></tr>
            </thead>
            <tbody>
              {items.map((quote) => {
                const shown = displayStatus(quote, today);
                return (
                  <tr key={quote.id}>
                    <td className="cell-main">
                      <RowAvatar name={quote.customer.displayName} />
                      <span className="cell-copy">
                        <Link href={`/app/quotes/${quote.id}`} className="row-link"><strong title={quote.customer.displayName}>{quote.customer.displayName}</strong></Link>
                        <small title={`${quote.number}${quote.revision > 1 ? ` · revision ${quote.revision}` : ""} · valid until ${date.format(quote.expiresOn)}`}>{quote.number}{quote.revision > 1 ? ` · revision ${quote.revision}` : ""} · valid until {date.format(quote.expiresOn)}</small>
                      </span>
                    </td>
                    <td className="cell-status" data-label="Status"><span className={`status-pill ${shown}`}>{STATUS_LABELS[shown]}</span></td>
                    <td className="cell-extra" data-label="Valid until">{date.format(quote.expiresOn)}</td>
                    <td className="num cell-amount" data-label="Total">{show(quote.totalMinor, quote.currency)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {pageCount > 1 ? (
          <nav className="pager" aria-label="Pages">
            {page > 1 ? <Link href={href({ page: page - 1 })}>← Previous</Link> : <span />}
            <span>Page {page} of {pageCount}</span>
            {page < pageCount ? <Link href={href({ page: page + 1 })}>Next →</Link> : <span />}
          </nav>
        ) : null}
      </section>
    </>
  );
}
