import type { Metadata } from "next";
import Link from "next/link";
import { todayIn } from "@/lib/dates";
import { INVOICE_FILTERS, type InvoiceFilter, invoiceStatus, listInvoices } from "@/lib/invoices/service";
import { formatMoneyHero, formatMoneyWhole, money } from "@/lib/money";
import { addDays, dateValue } from "@/lib/dates";
import { tenantData } from "@/lib/tenant";
import { requireTenant } from "@/lib/tenant/server";
import { ReceiptText, SearchX } from "lucide-react";
import { ChipFilters, EmptyState, PaidProgress, RowAvatar, SummaryBand } from "../_components/list-ui";
import { NoAccess } from "../_components/no-access";
import { INVOICE_STATUS_LABELS } from "./labels";

export const metadata: Metadata = { title: "Invoices — MomentumDesk" };

const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);
const FILTER_LABELS: Record<InvoiceFilter, string> = {
  open: "All open", draft: "Drafts", unpaid: "Unpaid", overdue: "Overdue", paid: "Paid", void: "Void", all: "All",
};

export default async function InvoicesPage({ searchParams }: PageProps<"/app/invoices">) {
  const tenant = await requireTenant("workspace:read");
  if (!tenant.can("invoices:read")) return <NoAccess title="Invoices" />;
  const params = await searchParams;
  const status = INVOICE_FILTERS.includes(one(params.status) as InvoiceFilter) ? (one(params.status) as InvoiceFilter) : "open";
  const { organization } = tenant;
  const today = todayIn(organization.timezone);
  const query = { q: one(params.q), status, page: Number(one(params.page) ?? 1) };
  const { items, total, page, pageCount } = await listInvoices(tenantData, organization.id, query, today);
  const date = new Intl.DateTimeFormat(organization.locale, { dateStyle: "medium", timeZone: "UTC" });
  const show = (minor: bigint, currency: string) => formatMoneyWhole(money(minor, currency), organization.locale);
  const hero = (minor: bigint, currency: string) => formatMoneyHero(money(minor, currency), organization.locale);

  // Summary band (§11.2): real aggregates across every open invoice,
  // per currency, never summed across currencies.
  const scoped = tenantData.scoped(organization.id);
  const openWhere = { status: "issued" as const, outstandingMinor: { gt: 0 } };
  const [outstanding, overdue, dueSoon, collected] = await Promise.all([
    scoped.invoice.groupBy({ by: ["currency"], where: openWhere, _sum: { outstandingMinor: true }, _count: true }),
    scoped.invoice.groupBy({ by: ["currency"], where: { ...openWhere, dueOn: { lt: dateValue(today) } }, _sum: { outstandingMinor: true } }),
    scoped.invoice.groupBy({ by: ["currency"], where: { ...openWhere, dueOn: { gte: dateValue(today), lte: dateValue(addDays(today, 7)) } }, _sum: { outstandingMinor: true } }),
    tenant.can("payments:read")
      ? scoped.payment.groupBy({ by: ["currency"], where: { voidedAt: null, receivedOn: { gte: dateValue(`${today.slice(0, 8)}01`), lte: dateValue(today) } }, _sum: { amountMinor: true } })
      : [],
  ]);
  const joinTotals = (rows: { currency: string; _sum: Record<string, bigint | null> }[], key: string, format: typeof show) =>
    rows.length ? rows.map((row) => format(row._sum[key] ?? 0n, row.currency)).join(" · ") : show(0n, organization.baseCurrency);
  const openCount = outstanding.reduce((n: number, row: { _count: number }) => n + row._count, 0);

  const href = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ q: query.q, status, page, ...changes })) {
      if (value !== undefined && value !== "" && !(key === "status" && value === "open") && !(key === "page" && value === 1)) next.set(key, String(value));
    }
    const search = next.toString();
    return search ? `/app/invoices?${search}` : "/app/invoices";
  };

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Invoices</h1>
          <p className="page-sub">{openCount} open{overdue.length ? ` · ${joinTotals(overdue, "outstandingMinor", show)} overdue` : ""}</p>
        </div>
        {tenant.can("invoices:write") ? (
          <div className="header-actions">
            <Link href="/app/invoices/new" className="new-button link-as-button"><span aria-hidden>＋</span> New invoice</Link>
          </div>
        ) : null}
      </header>
      <SummaryBand
        label="Outstanding"
        value={joinTotals(outstanding, "outstandingMinor", show)}
        pills={[
          { label: "Overdue", value: joinTotals(overdue, "outstandingMinor", hero) },
          { label: "Due this week", value: joinTotals(dueSoon, "outstandingMinor", hero) },
          ...(collected.length ? [{ label: "Collected", value: joinTotals(collected, "amountMinor", hero) }] : []),
        ]}
      />
      <form className="list-filters" role="search" action="/app/invoices">
        <input type="search" name="q" defaultValue={query.q} placeholder="Search number or customer" aria-label="Search invoices" />
        <ChipFilters name="status" value={status} label="Status" options={INVOICE_FILTERS.map((value) => ({ value, label: FILTER_LABELS[value] }))} />
      </form>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h3>{total === 1 ? "1 invoice" : `${total} invoices`}</h3>
            <p>Amounts are in each invoice&apos;s own currency, never added across currencies.</p>
          </div>
        </div>
        {items.length === 0 ? (
          query.q || status !== "open" ? (
            <EmptyState icon={SearchX} title="No invoices match these filters." hint="Try a different search, or clear the filters to see every invoice." action={{ href: "/app/invoices", label: "Clear filters" }} />
          ) : (
            <EmptyState icon={ReceiptText} title="No open invoices." hint="Invoices you issue will wait here until they are paid." action={tenant.can("invoices:write") ? { href: "/app/invoices/new", label: "Create your first invoice" } : undefined} />
          )
        ) : (
          <table className="team-table card-table">
            <thead>
              <tr><th>Invoice</th><th>Status</th><th>Due</th><th className="num">Total</th><th className="num">Owed</th></tr>
            </thead>
            <tbody>
              {items.map((invoice) => {
                const shown = invoiceStatus(invoice, today);
                return (
                  <tr key={invoice.id}>
                    <td className="cell-main">
                      <RowAvatar name={invoice.customer.displayName} />
                      <span className="cell-copy">
                        <Link href={`/app/invoices/${invoice.id}`} className="row-link"><strong title={invoice.customer.displayName}>{invoice.customer.displayName}</strong></Link>
                        <small title={`${invoice.number ?? "Draft"} · due ${date.format(invoice.dueOn)}`}>{invoice.number ?? "Draft"} · due {date.format(invoice.dueOn)}</small>
                        <PaidProgress paidMinor={invoice.paidMinor} totalMinor={invoice.totalMinor} label={`${hero(invoice.paidMinor, invoice.currency)} of ${hero(invoice.totalMinor, invoice.currency)} paid`} />
                      </span>
                    </td>
                    <td className="cell-status" data-label="Status"><span className={`status-pill ${shown}`}>{INVOICE_STATUS_LABELS[shown]}</span></td>
                    <td className="cell-extra" data-label="Due">{date.format(invoice.dueOn)}</td>
                    <td className="num cell-extra" data-label="Total">{show(invoice.totalMinor, invoice.currency)}</td>
                    <td className="num cell-amount" data-label="Owed">{invoice.status === "issued" ? show(invoice.outstandingMinor, invoice.currency) : show(invoice.totalMinor, invoice.currency)}</td>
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
