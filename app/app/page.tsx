import Link from "next/link";
import {
  CreditCard,
  FileText,
  Filter,
  ReceiptText,
  RefreshCcw,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { todayIn } from "@/lib/dates";
import { isCelebrationWorthy, momentum, selectInsight, selectNextMove } from "@/lib/dashboard/home";
import { attention, dashboardFigures, dashboardHomeExtras, recentFlow } from "@/lib/dashboard/service";
import { myNextTask } from "@/lib/tasks/service";
import { tenantData } from "@/lib/tenant";
import { requireTenant } from "@/lib/tenant/server";
import { RecentActivity } from "./_components/activity";
import { AttentionPanel, type Card, MetricGrid, RevenueFlowPanel } from "./_components/dashboard";
import {
  CelebrationCard,
  EmptyHome,
  HeroStats,
  InsightBanner,
  MomentumMeter,
  NextMoveCard,
  ToolTiles,
  type ToolTile,
} from "./_components/home";
import { MyTasks } from "./_components/my-tasks";
import { SetupChecklist } from "./_components/setup-checklist";

function greeting(timezone: string) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: timezone }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage() {
  // Checked here as well as in the layout: layouts do not re-run on every navigation.
  const tenant = await requireTenant("workspace:read");
  const { organization } = tenant;
  const today = todayIn(organization.timezone);
  const can = {
    sales: tenant.can("sales:read"),
    quotes: tenant.can("quotes:read"),
    invoices: tenant.can("invoices:read"),
    payments: tenant.can("payments:read"),
    collections: tenant.can("collections:read"),
    customers: tenant.can("customers:read"),
  };
  const [figures, items, flow, extras, nextTask] = await Promise.all([
    dashboardFigures(tenantData, organization.id, today, can),
    attention(tenantData, organization.id, today, can),
    recentFlow(tenantData, organization.id),
    dashboardHomeExtras(tenantData, organization.id, today, can),
    myNextTask(tenantData, { organizationId: organization.id, userId: tenant.user.id }, today, {
      leads: can.sales,
      customers: can.customers,
    }),
  ]);

  // Pipeline and quotes stay as metric cards; collected and outstanding
  // move up into the hero pills, so nothing is shown twice.
  const cards: Card[] = [
    ...(figures.pipeline ? [{ label: "Open pipeline", totals: figures.pipeline.totals, note: `${figures.pipeline.leads} open ${figures.pipeline.leads === 1 ? "lead" : "leads"}`, tone: "green" as const, href: "/app/pipeline" }] : []),
    ...(figures.quotes ? [{ label: "Quotes awaiting a reply", totals: figures.quotes.totals, note: `${figures.quotes.count} sent and still valid`, tone: "amber" as const, href: "/app/quotes" }] : []),
  ];

  const tiles: ToolTile[] = [
    ...(can.sales
      ? [{ label: "Leads", href: "/app/leads", icon: UserPlus, badge: figures.pipeline?.followUpsDue, badgeLabel: "follow-ups due" }]
      : []),
    ...(can.sales ? [{ label: "Pipeline", href: "/app/pipeline", icon: Filter }] : []),
    ...(can.quotes
      ? [{ label: "Quotes", href: "/app/quotes", icon: FileText, badge: figures.quotes?.count, badgeLabel: "awaiting a reply" }]
      : []),
    ...(can.invoices
      ? [{ label: "Invoices", href: "/app/invoices", icon: ReceiptText, badge: figures.invoices?.overdue, badgeLabel: "overdue" }]
      : []),
    ...(can.payments ? [{ label: "Payments", href: "/app/payments", icon: CreditCard }] : []),
    ...(can.collections
      ? [{ label: "Collections", href: "/app/receivables", icon: RefreshCcw, badge: figures.invoices?.overdue, badgeLabel: "overdue invoices" }]
      : []),
    ...(can.customers ? [{ label: "Customers", href: "/app/customers", icon: Users }] : []),
    // Momentum AI lives inside the work it helps with: the receivables
    // summary for collections roles, quote assist in the builder for
    // sales roles. There is no standalone AI page to link to.
    ...(can.collections
      ? [{ label: "Momentum AI", href: "/app/receivables", icon: Sparkles }]
      : tenant.can("quotes:write")
        ? [{ label: "Momentum AI", href: "/app/quotes/new", icon: Sparkles }]
        : []),
  ];

  const insight = selectInsight({
    overdue: figures.invoices ? { count: figures.invoices.overdue, totals: figures.invoices.overdueTotals } : null,
    quotesAwaiting: figures.quotes ? { count: figures.quotes.count, totals: figures.quotes.totals } : null,
    followUpsDue: figures.pipeline ? figures.pipeline.followUpsDue : null,
  });
  const move = selectNextMove(items, nextTask);
  const meter = momentum(figures.collected?.totals ?? null, figures.invoices?.totals ?? null, organization.baseCurrency);
  const otherCurrencies = new Set([
    ...(figures.collected?.totals.map((t) => t.currency) ?? []),
    ...(figures.invoices?.totals.map((t) => t.currency) ?? []),
  ]).size > 1;
  const monthLabel = new Intl.DateTimeFormat(organization.locale, { month: "long", timeZone: "UTC" }).format(
    new Date(`${today.slice(0, 8)}01T00:00:00Z`),
  );
  const celebration =
    extras.latestPayment && isCelebrationWorthy(extras.latestPayment.receivedOn, today) ? extras.latestPayment : null;
  const receivedLabel = celebration
    ? celebration.receivedOn === today
      ? "today"
      : new Intl.DateTimeFormat(organization.locale, { dateStyle: "medium", timeZone: "UTC" }).format(
          new Date(`${celebration.receivedOn}T00:00:00Z`),
        )
    : "";

  // A workspace with nothing in it yet gets first steps, not zeros.
  const isEmpty =
    (figures.pipeline?.leads ?? 0) === 0 &&
    (figures.quotes?.count ?? 0) === 0 &&
    (figures.invoices?.count ?? 0) === 0 &&
    (figures.collected?.payments ?? 0) === 0 &&
    (extras.customers ?? 0) === 0 &&
    !extras.latestPayment;
  const emptyActions = [
    ...(tenant.can("sales:write")
      ? [{ label: "Add your first lead", detail: "Someone who might buy. Follow-ups keep them warm.", href: "/app/leads/new" }]
      : []),
    ...(tenant.can("customers:write")
      ? [{ label: "Add your first customer", detail: "The business or person you sell to.", href: "/app/customers/new" }]
      : []),
    ...(tenant.can("quotes:write")
      ? [{ label: "Send your first quote", detail: "A clear price they can accept in one tap.", href: "/app/quotes/new" }]
      : []),
    ...(tenant.can("invoices:write")
      ? [{ label: "Send your first invoice", detail: "Ask for the money, politely and on time.", href: "/app/invoices/new" }]
      : []),
  ];

  const firstName = tenant.user.name.split(" ")[0];
  return (
    <div className="dashboard-home">
      {isEmpty ? null : (
      <HeroStats
        locale={organization.locale}
        collected={
          figures.collected
            ? {
                totals: figures.collected.totals,
                note: `${figures.collected.payments} ${figures.collected.payments === 1 ? "payment" : "payments"} received`,
              }
            : null
        }
        waiting={
          figures.invoices
            ? {
                totals: figures.invoices.totals,
                note:
                  figures.invoices.count === 0
                    ? "No invoices outstanding"
                    : `${figures.invoices.count} ${figures.invoices.count === 1 ? "invoice" : "invoices"} outstanding, ${figures.invoices.overdue} overdue`,
              }
            : null
        }
      />
      )}

      <header className="topbar dashboard-topbar">
        <div>
          <p>{organization.name.toUpperCase()}</p>
          <h1>{greeting(organization.timezone)}, {firstName}.</h1>
        </div>
        <div className="header-actions">
          {tenant.can("sales:write") ? <Link href="/app/leads/new" className="icon-button text-button link-as-button">＋ Lead</Link> : null}
          {tenant.can("quotes:write") ? <Link href="/app/quotes/new" className="icon-button text-button link-as-button">＋ Quote</Link> : null}
          {tenant.can("invoices:write") ? <Link href="/app/invoices/new" className="new-button link-as-button">＋ Invoice</Link> : null}
        </div>
      </header>

      <SetupChecklist tenant={tenant} />

      <section className="hero-row">
        <div>
          <h2>Your revenue desk</h2>
          <p>What needs attention across your pipeline and cash flow.</p>
          <p className="currency-basis">Amounts are shown in their own currencies and never added together.</p>
        </div>
      </section>

      <ToolTiles tiles={tiles} />
      {isEmpty && emptyActions.length > 0 ? (
        <EmptyHome actions={emptyActions} />
      ) : (
        <>
          <InsightBanner insight={insight} locale={organization.locale} />
          <section className="home-columns">
            <NextMoveCard move={move} locale={organization.locale} />
            {can.payments || can.invoices ? (
              <MomentumMeter value={meter} monthLabel={monthLabel} locale={organization.locale} otherCurrencies={otherCurrencies} />
            ) : null}
          </section>
          {celebration ? (
            <CelebrationCard payment={celebration} locale={organization.locale} receivedLabel={receivedLabel} />
          ) : null}
        </>
      )}

      <MetricGrid cards={cards} locale={organization.locale} />

      <section className="main-grid">
        <AttentionPanel items={items} locale={organization.locale} />
        <RevenueFlowPanel flow={flow} canSeeMetrics={can.sales || can.invoices} />
      </section>

      <MyTasks tenant={tenant} />
      <RecentActivity tenant={tenant} />
    </div>
  );
}
