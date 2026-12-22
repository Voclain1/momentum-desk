"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartColumn,
  CreditCard,
  FileText,
  Filter,
  House,
  LayoutGrid,
  ReceiptText,
  RefreshCcw,
  SquareCheckBig,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  icon: LucideIcon;
  /** Present once the module has a route; until then the item renders as "Soon". */
  href?: string;
};

// V1 modules from docs/product-spec.md §4, in lead-to-cash order.
// Real icons only — no emojis or glyph substitutes in the UI (22 Dec 2026).
export const navItems: NavItem[] = [
  { label: "Overview", icon: House, href: "/app" },
  { label: "Customers", icon: Users, href: "/app/customers" },
  { label: "Leads", icon: UserPlus, href: "/app/leads" },
  { label: "Pipeline", icon: Filter, href: "/app/pipeline" },
  { label: "Tasks", icon: SquareCheckBig, href: "/app/tasks" },
  { label: "Catalogue", icon: LayoutGrid, href: "/app/catalogue" },
  { label: "Quotes", icon: FileText, href: "/app/quotes" },
  { label: "Invoices", icon: ReceiptText, href: "/app/invoices" },
  { label: "Payments", icon: CreditCard, href: "/app/payments" },
  { label: "Collections", icon: RefreshCcw, href: "/app/receivables" },
  { label: "Metrics", icon: ChartColumn, href: "/app/metrics" },
];

/** A section is current on its own page and any page below it (Overview only on /app). */
export function isCurrent(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);
}

export function NavLinks({ badges = {} }: { badges?: Record<string, number> }) {
  const pathname = usePathname();
  return (
    <nav className="nav-list" aria-label="Primary navigation">
      {navItems.map((item) => {
        const Icon = item.icon;
        if (!item.href) {
          return (
            <span className="nav-soon" aria-disabled="true" key={item.label}>
              <Icon aria-hidden size={18} strokeWidth={1.8} />
              {item.label}
              <small>Soon</small>
            </span>
          );
        }
        const current = isCurrent(pathname, item.href);
        return (
          <Link
            className={current ? "active" : undefined}
            aria-current={current ? "page" : undefined}
            href={item.href}
            key={item.label}
          >
            <Icon aria-hidden size={18} strokeWidth={1.8} />
            <span className="nav-label">{item.label}</span>
            {badges[item.href] ? (
              <span className="nav-badge" aria-label={`${badges[item.href]} needing attention`}>
                {badges[item.href] > 99 ? "99+" : badges[item.href]}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
