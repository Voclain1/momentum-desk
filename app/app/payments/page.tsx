import type { Metadata } from "next";
import Link from "next/link";
import { formatMoneyHero, formatMoneyWhole, money } from "@/lib/money";
import { dateValue, todayIn } from "@/lib/dates";
import { PROVIDERS } from "@/lib/payments/providers";
import { tenantData } from "@/lib/tenant";
import { requireTenant } from "@/lib/tenant/server";
import { METHOD_LABELS } from "../invoices/labels";
import { Wallet } from "lucide-react";
import { EmptyState, RowAvatar, SummaryBand } from "../_components/list-ui";
import { NoAccess } from "../_components/no-access";

export const metadata: Metadata = { title: "Payments — MomentumDesk" };

const PAGE_SIZE = 50;

/** Every payment received, newest first, with the invoices it paid and any refunds. */
export default async function PaymentsPage({ searchParams }: PageProps<"/app/payments">) {
  const tenant = await requireTenant("workspace:read");
  if (!tenant.can("payments:read")) return <NoAccess title="Payments" />;
  const requested = Number((await searchParams).page ?? 1);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;
  const payments = await tenantData.scoped(tenant.organization.id).payment.findMany({
    orderBy: [{ receivedOn: "desc" }, { createdAt: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE + 1,
    include: {
      customer: { select: { id: true, displayName: true } },
      allocations: { where: { voidedAt: null }, include: { invoice: { select: { id: true, number: true } } } },
      refunds: { where: { status: { not: "failed" } }, select: { amountMinor: true } },
    },
  });
  const locale = tenant.organization.locale;
  const show = (minor: bigint, currency: string) => formatMoneyWhole(money(minor, currency), locale);
  const hero = (minor: bigint, currency: string) => formatMoneyHero(money(minor, currency), locale);
  const today = todayIn(tenant.organization.timezone);
  const scoped = tenantData.scoped(tenant.organization.id);
  const [monthTotals, monthCount, allTotals] = await Promise.all([
    scoped.payment.groupBy({ by: ["currency"], where: { voidedAt: null, receivedOn: { gte: dateValue(`${today.slice(0, 8)}01`), lte: dateValue(today) } }, _sum: { amountMinor: true } }),
    scoped.payment.count({ where: { voidedAt: null, receivedOn: { gte: dateValue(`${today.slice(0, 8)}01`), lte: dateValue(today) } } }),
    scoped.payment.groupBy({ by: ["currency"], where: { voidedAt: null }, _sum: { amountMinor: true } }),
  ]);
  const joinTotals = (rows: { currency: string; _sum: { amountMinor: bigint | null } }[], format: typeof show) =>
    rows.length ? rows.map((row) => format(row._sum.amountMinor ?? 0n, row.currency)).join(" · ") : show(0n, tenant.organization.baseCurrency);
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(dateValue(`${today.slice(0, 8)}01`));
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const more = payments.length > PAGE_SIZE;
  return (
    <>
      <header className="topbar"><div><h1>Payments</h1><p className="page-sub">{monthCount} received in {monthLabel}</p></div></header>
      <SummaryBand
        label={`Collected in ${monthLabel}`}
        value={joinTotals(monthTotals, show)}
        pills={[
          { label: "Payments", value: String(monthCount) },
          { label: "Collected all time", value: joinTotals(allTotals, hero) },
        ]}
      />
      <section className="panel" aria-label="Payments received">
        <div className="panel-heading"><div><h3>Payments received</h3><p>Newest first. Record a payment from its invoice.</p></div></div>
        {payments.length === 0 ? (
          <EmptyState icon={Wallet} title="No payments yet." hint="They appear here when recorded on an invoice or paid online." action={tenant.can("invoices:read") ? { href: "/app/invoices", label: "See open invoices" } : undefined} />
        ) : (
          <table className="team-table card-table">
            <thead><tr><th>Customer</th><th>Invoices</th><th>How</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {payments.slice(0, PAGE_SIZE).map((p) => {
                const refunded = p.refunds.reduce((n, r) => n + r.amountMinor, 0n);
                const provider = PROVIDERS[p.source as keyof typeof PROVIDERS]?.name;
                return (
                  <tr key={p.id} className={p.voidedAt ? "voided" : undefined}>
                    <td className="cell-main">
                      <RowAvatar name={p.customer.displayName} />
                      <span className="cell-copy">
                        <Link href={`/app/customers/${p.customer.id}`} className="row-link"><strong title={p.customer.displayName}>{p.customer.displayName}</strong></Link>
                        <small>{date.format(p.receivedOn)}{p.voidedAt ? " · voided" : ""}</small>
                      </span>
                    </td>
                    <td className="cell-extra" data-label="Invoices"><span>{p.allocations.length ? p.allocations.map((a, i) => <span key={a.id}>{i ? ", " : ""}<Link href={`/app/invoices/${a.invoice.id}`}>{a.invoice.number}</Link></span>) : "—"}</span></td>
                    <td className="cell-extra" data-label="How"><span>{provider ? `${provider} · ` : ""}{METHOD_LABELS[p.method as keyof typeof METHOD_LABELS] ?? p.method}{p.reference ? ` · ${p.reference}` : ""}</span></td>
                    <td className="num cell-amount" data-label="Amount"><span>
                      {p.voidedAt ? <s>{show(p.amountMinor, p.currency)}</s> : show(p.amountMinor, p.currency)}
                      {p.voidedAt ? <small> voided</small> : null}
                      {refunded > 0n ? <small> · {show(refunded, p.currency)} refunded</small> : null}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        <nav className="pager" aria-label="Pages">
          {page > 1 ? <Link href={`/app/payments?page=${page - 1}`} className="link-button">← Newer</Link> : null}
          {more ? <Link href={`/app/payments?page=${page + 1}`} className="link-button">Older →</Link> : null}
        </nav>
      </section>
    </>
  );
}
