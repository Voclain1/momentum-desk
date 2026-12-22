import type { Metadata } from "next";
import Link from "next/link";
import { todayIn } from "@/lib/dates";
import { formatMoneyHero, formatMoneyWhole, money } from "@/lib/money";
import { agingReport, BUCKETS, type Bucket, openReceivables } from "@/lib/receivables/service";
import { tenantData } from "@/lib/tenant";
import { requireTenant } from "@/lib/tenant/server";
import { BadgeCheck, HandCoins } from "lucide-react";
import { ChipFilters, EmptyState, RowAvatar, SummaryBand } from "../_components/list-ui";
import { NoAccess } from "../_components/no-access";
import { aiAvailable } from "@/lib/ai/server";
import { receivablesSummaryAction } from "../ai/actions";
import { ReceivablesSummaryPanel } from "../ai/panels";

export const metadata: Metadata = { title: "Collections — MomentumDesk" };

const BUCKET_LABELS: Record<Bucket, string> = {
  current: "Not yet due", "1-30": "1–30 days", "31-60": "31–60 days", "61-90": "61–90 days", "90+": "Over 90 days",
};
const one = (value: string | string[] | undefined) => (typeof value === "string" ? value : undefined);

export default async function ReceivablesPage({ searchParams }: PageProps<"/app/receivables">) {
  const tenant = await requireTenant("workspace:read");
  if (!tenant.can("collections:read")) return <NoAccess title="Collections" />;
  const params = await searchParams;
  const { organization } = tenant;
  const today = todayIn(organization.timezone);
  const bucket = BUCKETS.includes(one(params.bucket) as Bucket) ? (one(params.bucket) as Bucket) : undefined;
  const mine = one(params.owner) === "me";
  const [report, rows] = await Promise.all([
    agingReport(tenantData, organization.id, { today, baseCurrency: organization.baseCurrency }),
    openReceivables(tenantData, organization.id, today, { bucket, ownerUserId: mine ? tenant.user.id : undefined }),
  ]);
  const show = (minor: bigint, currency: string) => formatMoneyWhole(money(minor, currency), organization.locale);
  const hero = (minor: bigint, currency: string) => formatMoneyHero(money(minor, currency), organization.locale);
  const bucketTotal = (buckets: Bucket[]) =>
    report.byCurrency.length
      ? report.byCurrency.map((row) => hero(buckets.reduce((n, b) => n + (row.totals[b] ?? 0n), 0n), row.currency)).join(" · ")
      : show(0n, organization.baseCurrency);
  const outstandingTotal = report.byCurrency.length
    ? report.byCurrency.map((row) => show(row.totals.total, row.currency)).join(" · ")
    : show(0n, organization.baseCurrency);
  const openInvoices = report.byCurrency.reduce((n, row) => n + row.invoices, 0);
  const date = new Intl.DateTimeFormat(organization.locale, { dateStyle: "medium", timeZone: "UTC" });

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Receivables</h1>
          <p className="page-sub">{openInvoices} open {openInvoices === 1 ? "invoice" : "invoices"}</p>
        </div>
      </header>

      <SummaryBand
        label="Outstanding"
        value={outstandingTotal}
        pills={[
          { label: "Not yet due", value: bucketTotal(["current"]) },
          { label: "1–30 days", value: bucketTotal(["1-30"]) },
          { label: "Over 30 days", value: bucketTotal(["31-60", "61-90", "90+"]) },
        ]}
      />
      {(await aiAvailable(tenant.organization.id)) ? <ReceivablesSummaryPanel summarize={receivablesSummaryAction} /> : null}
      <section className="panel" aria-label="Ageing">
        <div className="panel-heading">
          <div>
            <h3>What customers owe, by age</h3>
            <p>Each currency on its own line; totals in {organization.baseCurrency} use the rates shown.</p>
          </div>
        </div>
        {report.byCurrency.length === 0 ? (
          <EmptyState icon={BadgeCheck} title="Nothing is owed. Every issued invoice is paid." hint="When an issued invoice is waiting on payment, it will show up here by age." />
        ) : (
          <table className="team-table aging">
            <thead>
              <tr>
                <th>Currency</th>
                {BUCKETS.map((b) => <th key={b} className="num">{BUCKET_LABELS[b]}</th>)}
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {report.byCurrency.map((row) => (
                <tr key={row.currency}>
                  <td>{row.currency} <small>{row.invoices} {row.invoices === 1 ? "invoice" : "invoices"}</small></td>
                  {BUCKETS.map((b) => <td key={b} className="num" data-label={BUCKET_LABELS[b]}>{row.totals[b] ? show(row.totals[b], row.currency) : "—"}</td>)}
                  <td className="num" data-label="Total"><strong>{show(row.totals.total, row.currency)}</strong></td>
                </tr>
              ))}
              <tr className="base-row">
                <td>
                  In {organization.baseCurrency}
                  {report.inBase.complete ? null : <small> incomplete</small>}
                </td>
                {BUCKETS.map((b) => <td key={b} className="num" data-label={BUCKET_LABELS[b]}>{show(report.inBase.totals[b], organization.baseCurrency)}</td>)}
                <td className="num" data-label="Total"><strong>{show(report.inBase.totals.total, organization.baseCurrency)}</strong></td>
              </tr>
            </tbody>
          </table>
        )}
        {report.inBase.rates.length || report.inBase.missing.length ? (
          <div className="rates-used">
            {report.inBase.rates.map((r) => (
              <p key={r.currency}>
                1 {r.currency} = {r.rate} {organization.baseCurrency} ({r.source === "manual" ? "entered by your team" : r.source}, {date.format(r.effectiveOn)})
                {r.stale ? <strong> · older than a week</strong> : null}
              </p>
            ))}
            {report.inBase.missing.length ? (
              <p role="note" className="settings-message error">
                No rate for {report.inBase.missing.join(", ")}: those amounts are left out of the {organization.baseCurrency} totals.
                {tenant.can("settings:write") ? <> Add a rate in <Link href="/app/settings">Settings</Link>.</> : null}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      <form className="list-filters" role="search" action="/app/receivables">
        <ChipFilters
          name="bucket"
          value={bucket ?? ""}
          label="Age"
          options={[{ value: "" as Bucket | "", label: "All ages" }, ...BUCKETS.map((b) => ({ value: b as Bucket | "", label: BUCKET_LABELS[b] }))]}
        />
        <select name="owner" defaultValue={mine ? "me" : ""} aria-label="Owner">
          <option value="">Everyone&apos;s</option>
          <option value="me">Mine</option>
        </select>
        <button type="submit" className="new-button">Filter</button>
      </form>

      <section className="panel" aria-label="Open invoices">
        <div className="panel-heading">
          <div><h3>{rows.length === 1 ? "1 open invoice" : `${rows.length} open invoices`}</h3><p>Oldest due first.</p></div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={HandCoins} title="No open invoices match." hint="Try a different age or owner, or clear the filters." action={{ href: "/app/receivables", label: "Clear filters" }} />
        ) : (
          <table className="team-table card-table">
            <thead>
              <tr><th>Invoice</th><th>Due</th><th>Collection</th><th className="num">Owed</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="cell-main">
                    <RowAvatar name={row.customer.displayName} />
                    <span className="cell-copy">
                      <Link href={`/app/invoices/${row.id}`} className="row-link"><strong title={row.customer.displayName}>{row.customer.displayName}</strong></Link>
                      <small title={`${row.number} · due ${date.format(row.dueOn)}`}>{row.number} · due {date.format(row.dueOn)}{row.daysOverdue ? ` · ${row.daysOverdue} days overdue` : ""}</small>
                    </span>
                  </td>
                  <td className="cell-extra" data-label="Due"><span>
                    {date.format(row.dueOn)}
                    <small>{row.daysOverdue ? `${row.daysOverdue} days overdue` : "not yet due"}</small></span>
                  </td>
                  <td className="cell-status" data-label="Collection"><span>
                    {row.disputedAt ? <span className="status-pill disputed">Disputed</span> : null}
                    {row.collection?.status === "escalated" ? <span className="status-pill overdue">Escalated</span> : null}
                    {row.collection?.status === "paused" ? <span className="status-pill">Paused</span> : null}
                    {row.promises[0] ? <small>Promised {show(row.promises[0].amountMinor, row.currency)} by {date.format(row.promises[0].promisedOn)}</small> : null}
                    {row.collection?.owner ? <small>Owner: {row.collection.owner.name}</small> : null}</span>
                  </td>
                  <td className="num cell-amount" data-label="Owed">{show(row.outstandingMinor, row.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
