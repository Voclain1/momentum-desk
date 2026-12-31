import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/tenant/server";
import { tenantData } from "@/lib/tenant";
import { formatMoneyWhole, money } from "@/lib/money";

export interface SearchHit { id: string; kind: string; title: string; subtitle: string; href: string; }

/** Global search: permission-filtered, tenant-scoped, bounded. */
export async function GET(request: Request) {
  const tenant = await requireTenant("workspace:read");
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ hits: [] });
  const scoped = tenantData.scoped(tenant.organization.id);
  const contains = { contains: q, mode: "insensitive" as const };
  const locale = tenant.organization.locale;
  const jobs: Array<Promise<SearchHit[]>> = [];

  if (tenant.can("customers:read")) jobs.push(scoped.customer.findMany({
    where: { OR: [{ displayName: contains }, { legalName: contains }, { email: contains }, { phone: contains }, { taxId: contains }] },
    take: 5, orderBy: { updatedAt: "desc" }, select: { id: true, displayName: true, email: true, city: true },
  }).then(rows => rows.map(r => ({ id: r.id, kind: "Customer", title: r.displayName, subtitle: [r.email, r.city].filter(Boolean).join(" · ") || "Customer", href: `/app/customers/${r.id}` }))));

  if (tenant.can("sales:read")) jobs.push(scoped.lead.findMany({
    where: { archivedAt: null, OR: [{ contactName: contains }, { companyName: contains }, { email: contains }, { phone: contains }, { summary: contains }] },
    take: 5, orderBy: { updatedAt: "desc" }, select: { id: true, contactName: true, companyName: true, email: true },
  }).then(rows => rows.map(r => ({ id: r.id, kind: "Lead", title: r.companyName ?? r.contactName ?? "Lead", subtitle: r.email ?? "Lead", href: `/app/leads/${r.id}` }))));

  if (tenant.can("quotes:read")) jobs.push(scoped.quote.findMany({
    where: { OR: [{ number: contains }, { recipientName: contains }, { recipientEmail: contains }] },
    take: 5, orderBy: { updatedAt: "desc" }, select: { id: true, number: true, status: true, recipientName: true, totalMinor: true, currency: true },
  }).then(rows => rows.map(r => ({ id: r.id, kind: "Quote", title: `${r.number} · ${r.recipientName ?? ""}`.trim(), subtitle: `${r.status} · ${formatMoneyWhole(money(r.totalMinor, r.currency), locale)}`, href: `/app/quotes/${r.id}` }))));

  if (tenant.can("invoices:read")) jobs.push(scoped.invoice.findMany({
    where: { OR: [{ number: contains }, { recipientName: contains }, { recipientEmail: contains }] },
    take: 5, orderBy: { updatedAt: "desc" }, select: { id: true, number: true, status: true, recipientName: true, outstandingMinor: true, currency: true },
  }).then(rows => rows.map(r => ({ id: r.id, kind: "Invoice", title: `${r.number ?? "Draft invoice"} · ${r.recipientName ?? ""}`.trim(), subtitle: `${r.status} · ${formatMoneyWhole(money(r.outstandingMinor, r.currency), locale)} outstanding`, href: `/app/invoices/${r.id}` }))));

  if (tenant.can("payments:read")) jobs.push(scoped.payment.findMany({
    where: { voidedAt: null, OR: [{ reference: contains }, { providerReference: contains }, { note: contains }, { customer: { displayName: contains } }] },
    take: 5, orderBy: { receivedOn: "desc" }, select: { id: true, amountMinor: true, currency: true, reference: true, customer: { select: { id: true, displayName: true } } },
  }).then(rows => rows.map(r => ({ id: r.id, kind: "Payment", title: `${formatMoneyWhole(money(r.amountMinor, r.currency), locale)} · ${r.customer.displayName}`, subtitle: r.reference ?? "Payment received", href: `/app/customers/${r.customer.id}` }))));

  jobs.push(scoped.task.findMany({
    where: { completedAt: null, OR: [{ title: contains }, { notes: contains }] },
    take: 5, orderBy: { dueOn: "asc" }, select: { id: true, title: true, dueOn: true },
  }).then(rows => rows.map(r => ({ id: r.id, kind: "Task", title: r.title, subtitle: r.dueOn ? `Due ${r.dueOn.toISOString().slice(0,10)}` : "Open task", href: "/app/tasks" }))));

  const hits = (await Promise.all(jobs)).flat();
  return NextResponse.json({ hits });
}
