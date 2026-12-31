import Link from "next/link";
import { Suspense } from "react";
import {
  Building,
  HandCoins,
  Receipt,
  ScrollText,
  Sparkles,
  SquareKanban,
  Target,
  Wallet,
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
  // Auth resolves before Suspense so the skeleton never masks a 404/redirect,
  // and no loading.tsx sits above nested routes for the same reason.
  const tenant = await requireTenant("workspace:read");
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent tenant={tenant} />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="dashboard-home skeleton-home" aria-busy="true">
      <span className="sr-only" role="status">Loading your workspace</span>
      <div className="skeleton skeleton-hero" aria-hidden />
      <div className="skeleton-row" aria-hidden>
        <div className="skeleton skeleton-line skeleton-line-title" />
        <div className="skeleton skeleton-pill" />
      </div>
      <div className="skeleton-tiles" aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="skeleton-tile">
            <div className="skeleton skeleton-tile-icon" />
            <div className="skeleton skeleton-line" />
          </div>
        ))}
      </div>
      <div className="skeleton-focus" aria-hidden>
        <div className="skeleton skeleton-panel" />
        <div className="skeleton skeleton-panel" />
      </div>
    </div>
  );
}

async function DashboardContent({ tenant }: { tenant: Awaited<ReturnType<typeof requireTenant>> }) {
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
    ...(figures.pipeline ? [{ label: "Open pipeline", totals: figures.pipeline.totals, note: `${figures.pipeline.leads} open ${figures.pipeline.leads === 1 ? "lead" : "leads"}`, tone: "green" as const as const, href: "/app/pipeline" }] : []),
    ...(figures.quotes ? [{ label: "Quotes awaiting a reply", totals: figures.quotes.totals, note: `${figures.quotes.count} sent and still valid`, tone: "amber" as const as const, href: "/app/quotes" }] : []),
  ];

  const tiles: ToolTile[] = [
    ...(can.sales
      ? [{ label: "Leads", href: "/app/leads", icon: Target, tone: "sky" as const, badge: figures.pipeline?.followUpsDue, badgeLabel: "follow-ups due" }]
      : []),
    ...(can.sales ? [{ label: "Pipeline", href: "/app/pipeline", icon: SquareKanban, tone: "indigo" as const }] : []),
    ...(can.quotes
      ? [{ label: "Quotes", href: "/app/quotes", icon: ScrollText, tone: "violet" as const, badge: figures.quotes?.count, badgeLabel: "awaiting a reply" }]
      : []),
    ...(can.invoices
      ? [{ label: "Invoices", href: "/app/invoices", icon: Receipt, tone: "cyan" as const, badge: figures.invoices?.overdue, badgeLabel: "overdue" }]
      : []),
    ...(can.payments ? [{ label: "Payments", href: "/app/payments", icon: Wallet, tone: "blue" as const }] : []),
    ...(can.collections
      ? [{ label: "Collections", href: "/app/receivables", icon: HandCoins, tone: "sand" as const, badge: figures.invoices?.overdue, badgeLabel: "overdue invoices" }]
      : []),
    ...(can.customers ? [{ label: "Customers", href: "/app/customers", icon: Building, tone: "slate" as const }] : []),
    // Momentum AI lives inside the work it helps with: the receivables
    // summary for collections roles, quote assist in the builder for
    // sales roles. There is no standalone AI page to link to.
    ...(can.collections
      ? [{ label: "Momentum AI", href: "/app/receivables", icon: Sparkles, deep: true }]
      : tenant.can("quotes:write")
        ? [{ label: "Momentum AI", href: "/app/quotes/new", icon: Sparkles, deep: true }]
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
        lead={{
          heading: `${monthLabel} is moving`,
          body: "Collected, waiting and what needs a nudge — in each currency on its own, never added together.",
        }}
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
                    : `${figures.invoices.count} ${figures.invoices.count === 1 ? "invoice" : "invoices"} · ${figures.invoices.overdue} overdue`,
              }
            : null
        }
      />
      )}

      <header className="topbar dashboard-topbar">
        <div>
          <h1>{greeting(organization.timezone)}, {firstName}</h1>
          <p className="dashboard-date">
            {new Intl.DateTimeFormat(organization.locale, { weekday: "long", day: "numeric", month: "long", timeZone: organization.timezone }).format(new Date())}
            {" · "}let&apos;s move some money today
          </p>
        </div>
        <div className="header-actions">
          {tenant.can("invoices:write") ? <Link href="/app/invoices/new" className="new-button link-as-button"><span aria-hidden>＋</span> New invoice</Link> : null}
        </div>
      </header>

      <SetupChecklist tenant={tenant} />

      <ToolTiles tiles={tiles} />
      {isEmpty && emptyActions.length > 0 ? (
        <EmptyHome actions={emptyActions} />
      ) : (
        <section className="home-focus">
          <div className="home-focus-banner">
            <h3 className="home-section-title">Needs your attention</h3>
            <InsightBanner insight={insight} locale={organization.locale} />
          </div>
          <NextMoveCard move={move} locale={organization.locale} />
          <div className="home-focus-side">
            {can.payments || can.invoices ? (
              <MomentumMeter value={meter} monthLabel={monthLabel} locale={organization.locale} otherCurrencies={otherCurrencies} />
            ) : null}
            {celebration ? (
              <CelebrationCard payment={celebration} locale={organization.locale} receivedLabel={receivedLabel} />
            ) : null}
          </div>
          <div className="home-focus-attention">
            <AttentionPanel items={items} locale={organization.locale} />
          </div>
        </section>
      )}

      <MetricGrid cards={cards} locale={organization.locale} />

      <section className="main-grid">
        <RevenueFlowPanel flow={flow} canSeeMetrics={can.sales || can.invoices} />
      </section>
      <p className="currency-basis">Amounts are shown in their own currencies and never added together.</p>

      <MyTasks tenant={tenant} />
      <RecentActivity tenant={tenant} />
    </div>
  );
}
