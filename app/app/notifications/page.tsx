import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, CalendarClock, ClipboardCheck, FileText, ReceiptText, Wallet } from "lucide-react";
import { dateValue, todayIn } from "@/lib/dates";
import { formatMoneyWhole, money } from "@/lib/money";
import { tenantData } from "@/lib/tenant";
import { requireTenant } from "@/lib/tenant/server";
import { EmptyState } from "../_components/list-ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Notifications — MomentumDesk" };

type Notice = {
  key: string;
  href: string;
  title: string;
  detail: string;
  icon: typeof BellRing;
  urgent?: boolean;
};

/**
 * Notifications are computed live from real workspace signals — overdue
 * tasks assigned to you, lead follow-ups due, quotes awaiting a reply,
 * overdue invoices and payments received in the last 7 days. Nothing is
 * stored and nothing is invented; each item links to the record itself.
 */
export default async function NotificationsPage() {
  const tenant = await requireTenant("workspace:read");
  const { organization, user } = tenant;
  const today = todayIn(organization.timezone);
  const scoped = tenantData.scoped(organization.id);
  const locale = organization.locale;
  const day = (value: Date) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(value);

  const [tasks, leads, quotes, invoices, payments] = await Promise.all([
    scoped.task.findMany({
      where: { completedAt: null, assigneeUserId: user.id, dueOn: { lt: dateValue(today) } },
      orderBy: { dueOn: "asc" },
      take: 20,
      select: { id: true, title: true, dueOn: true },
    }),
    tenant.can("sales:read")
      ? scoped.lead.findMany({
          where: { archivedAt: null, closedAt: null, nextFollowUpOn: { lte: dateValue(today) } },
          orderBy: { nextFollowUpOn: "asc" },
          take: 20,
          select: { id: true, contactName: true, companyName: true, nextFollowUpOn: true },
        })
      : [],
    tenant.can("quotes:read")
      ? scoped.quote.findMany({
          where: { status: "sent", expiresOn: { gte: dateValue(today) } },
          orderBy: { expiresOn: "asc" },
          take: 20,
          select: {
            id: true,
            number: true,
            currency: true,
            totalMinor: true,
            expiresOn: true,
            customer: { select: { displayName: true } },
          },
        })
      : [],
    tenant.can("invoices:read")
      ? scoped.invoice.findMany({
          where: { status: "issued", outstandingMinor: { gt: 0 }, dueOn: { lt: dateValue(today) } },
          orderBy: { dueOn: "asc" },
          take: 20,
          select: {
            id: true,
            number: true,
            currency: true,
            outstandingMinor: true,
            dueOn: true,
            customer: { select: { displayName: true } },
          },
        })
      : [],
    tenant.can("invoices:read")
      ? scoped.payment.findMany({
          where: { voidedAt: null, receivedOn: { gte: dateValue(addDays(today, -7)), lte: dateValue(today) } },
          orderBy: { receivedOn: "desc" },
          take: 20,
          select: {
            id: true,
            currency: true,
            amountMinor: true,
            receivedOn: true,
            customer: { select: { displayName: true } },
          },
        })
      : [],
  ]);

  const notices: Notice[] = [
    ...tasks.map((task) => ({
      key: `task-${task.id}`,
      href: "/app/tasks",
      title: `Overdue task: ${task.title}`,
      detail: task.dueOn ? `Was due ${day(task.dueOn)}` : "No due date",
      icon: ClipboardCheck,
      urgent: true,
    })),
    ...invoices.map((invoice) => ({
      key: `invoice-${invoice.id}`,
      href: `/app/invoices/${invoice.id}`,
      title: `Invoice ${invoice.number ?? ""} overdue`.trim(),
      detail: `${invoice.customer.displayName} · ${formatMoneyWhole(money(invoice.outstandingMinor, invoice.currency), locale)} outstanding · due ${day(invoice.dueOn)}`,
      icon: ReceiptText,
      urgent: true,
    })),
    ...leads.map((lead) => ({
      key: `lead-${lead.id}`,
      href: `/app/leads/${lead.id}`,
      title: `Follow up ${lead.companyName ?? lead.contactName ?? "lead"}`,
      detail: lead.nextFollowUpOn ? `Follow-up was due ${day(lead.nextFollowUpOn)}` : "Follow-up due",
      icon: CalendarClock,
    })),
    ...quotes.map((quote) => ({
      key: `quote-${quote.id}`,
      href: `/app/quotes/${quote.id}`,
      title: `Quote ${quote.number} awaiting reply`,
      detail: `${quote.customer.displayName} · ${formatMoneyWhole(money(quote.totalMinor, quote.currency), locale)} · expires ${day(quote.expiresOn)}`,
      icon: FileText,
    })),
    ...payments.map((payment) => ({
      key: `payment-${payment.id}`,
      href: "/app/payments",
      title: `Payment received from ${payment.customer.displayName}`,
      detail: `${formatMoneyWhole(money(payment.amountMinor, payment.currency), locale)} · ${day(payment.receivedOn)}`,
      icon: Wallet,
    })),
  ];

  return (
    <>
      <header className="topbar">
        <div>
          <h1>Notifications</h1>
          <p className="page-sub">What needs your attention, from your live workspace</p>
        </div>
      </header>
      <section className="panel" aria-label="Notifications">
        {notices.length === 0 ? (
          <EmptyState
            icon={BellRing}
            title="All clear"
            hint="No overdue tasks, follow-ups, quotes or invoices need attention right now."
          />
        ) : (
          <ul className="notice-list">
            {notices.map((notice) => (
              <li key={notice.key}>
                <Link href={notice.href} className="notice-row">
                  <span className={`notice-icon${notice.urgent ? " urgent" : ""}`}>
                    <notice.icon aria-hidden size={18} strokeWidth={1.9} />
                  </span>
                  <span className="notice-text">
                    <strong title={notice.title}>{notice.title}</strong>
                    <small title={notice.detail}>{notice.detail}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function addDays(isoDay: string, days: number): string {
  const date = new Date(`${isoDay}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
