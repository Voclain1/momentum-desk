import type { Metadata } from "next";
import { Bell, Search } from "lucide-react";
import { hasPermission, type Permission } from "@/lib/auth/authorization";
import { requireWorkspace } from "@/lib/auth/session";
import Link from "next/link";
import { MobileNav, type CreateLink } from "./_components/mobile-nav";
import { Sidebar } from "./_components/sidebar";
import { Avatar } from "./_components/list-ui";
import { dateValue, todayIn } from "@/lib/dates";
import { tenantData } from "@/lib/tenant";

export const metadata: Metadata = {
  title: "Workspace — MomentumDesk",
};

function greeting(timezone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: timezone }).format(
      new Date(),
    ),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function WorkspaceLayout({ children }: LayoutProps<"/app">) {
  const workspace = await requireWorkspace();
  const { organization, user, role } = workspace;
  const firstName = user.name.trim().split(/\s+/)[0] ?? user.name;

  // Centre create action routes to the existing create flows, filtered by
  // the same permissions those pages enforce.
  const createCandidates: Array<CreateLink & { permission: Permission }> = [
    { label: "New lead", href: "/app/leads/new", permission: "sales:write" },
    { label: "New customer", href: "/app/customers/new", permission: "customers:write" },
    { label: "New quote", href: "/app/quotes/new", permission: "quotes:write" },
    { label: "New invoice", href: "/app/invoices/new", permission: "invoices:write" },
  ];
  const createLinks = createCandidates
    .filter((link) => hasPermission(role, link.permission))
    .map(({ label, href }) => ({ label, href }));

  // Nav badge pills + bell dot (§11.3): counts of work needing action,
  // asked for only when the role may see that module.
  const today = todayIn(organization.timezone);
  const scoped = tenantData.scoped(organization.id);
  const [followUpsDue, quotesAwaiting, overdueInvoices] = await Promise.all([
    hasPermission(role, "sales:read")
      ? scoped.lead.count({ where: { archivedAt: null, closedAt: null, nextFollowUpOn: { lte: dateValue(today) } } })
      : 0,
    hasPermission(role, "quotes:read")
      ? scoped.quote.count({ where: { status: "sent", expiresOn: { gte: dateValue(today) } } })
      : 0,
    hasPermission(role, "invoices:read")
      ? scoped.invoice.count({ where: { status: "issued", outstandingMinor: { gt: 0 }, dueOn: { lt: dateValue(today) } } })
      : 0,
  ]);
  const navBadges: Record<string, number> = {
    "/app/leads": followUpsDue,
    "/app/quotes": quotesAwaiting,
    "/app/invoices": overdueInvoices,
    "/app/receivables": overdueInvoices,
  };
  const attentionCount = followUpsDue + quotesAwaiting + overdueInvoices;

  return (
    <div className="app-shell">
      <Sidebar workspace={workspace} badges={navBadges} />
      <main className="content">
        {/* Mobile greeting header (Phase 2). Desktop keeps the sidebar +
            per-page topbar; Phase 3 brings the full home hierarchy. */}
        <header className="shell-header">
          <div className="shell-top">
            <Avatar name={user.name} size="lg" />
            <div className="shell-greeting">
              <strong>
                {greeting(organization.timezone)}, {firstName}
              </strong>
              <small>{organization.name}</small>
            </div>
            <Link
              href="/app/tasks"
              className="shell-bell"
              aria-label={attentionCount > 0 ? `Tasks, ${attentionCount} needing attention` : "Tasks"}
            >
              <Bell aria-hidden size={19} strokeWidth={1.9} />
              {attentionCount > 0 ? <i aria-hidden /> : null}
            </Link>
          </div>
          <form className="shell-search" role="search" action="/app/customers">
            <Search aria-hidden size={17} strokeWidth={1.8} />
            <input
              type="search"
              name="q"
              placeholder="Search customers, invoices…"
              aria-label="Search customers"
            />
          </form>
        </header>
        {workspace.organization.deleteAfter ? (
          <p role="alert" className="settings-message error closing-banner">
            This workspace is closing. It and all its data will be deleted on{" "}
            {new Intl.DateTimeFormat(workspace.organization.locale, { dateStyle: "long", timeZone: workspace.organization.timezone }).format(workspace.organization.deleteAfter)}.
            Download everything from <Link href="/app/settings">Settings</Link> before then; an owner can cancel there.
          </p>
        ) : null}
        {children}
      </main>
      <MobileNav createLinks={createLinks} userName={user.name} userEmail={user.email} />
    </div>
  );
}
