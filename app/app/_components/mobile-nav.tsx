"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { House, LayoutGrid, Plus, Receipt, Settings, SquareKanban, Users, X } from "lucide-react";
import { isCurrent, navItems } from "./nav-links";
import { SignOutButton } from "./sign-out-button";

export type CreateLink = { label: string; href: string };

type Panel = "create" | "more" | null;

/**
 * Mobile shell (Phase 2): bottom navigation with a centre create action.
 * Replaces the old pattern where navigation simply disappeared on small
 * screens. "More" keeps every module, Team, Settings and sign-out
 * reachable; create links are permission-filtered on the server.
 */
export function MobileNav({
  createLinks,
  userName,
  userEmail,
}: {
  createLinks: CreateLink[];
  userName: string;
  userEmail: string;
}) {
  const pathname = usePathname();
  // Panel state is keyed to the route it was opened on, so navigating
  // closes the sheet without an effect.
  const [sheet, setSheet] = useState<{ panel: Panel; path: string }>({ panel: null, path: pathname });
  const panel = sheet.path === pathname ? sheet.panel : null;
  const setPanel = useCallback((next: Panel) => setSheet({ panel: next, path: pathname }), [pathname]);
  useEffect(() => {
    if (!panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, setPanel]);

  const toggle = (next: Exclude<Panel, null>) => setPanel(panel === next ? null : next);

  const tabs = [
    { label: "Home", href: "/app", icon: House },
    { label: "Pipeline", href: "/app/pipeline", icon: SquareKanban },
  ];
  const invoicesCurrent = isCurrent(pathname, "/app/invoices");

  return (
    <div className="mobile-nav-wrap">
      {panel ? (
        <div className="mobile-sheet" role="dialog" aria-label={panel === "create" ? "Create" : "More"}>
          <div className="mobile-sheet-head">
            <strong>{panel === "create" ? "Create" : "More"}</strong>
            <button type="button" aria-label="Close" onClick={() => setPanel(null)}>
              <X aria-hidden size={18} strokeWidth={1.8} />
            </button>
          </div>
          {panel === "create" ? (
            createLinks.length > 0 ? (
              <nav className="mobile-sheet-list" aria-label="Create">
                {createLinks.map((link) => (
                  <Link href={link.href} key={link.href}>
                    <Plus aria-hidden size={18} strokeWidth={1.8} />
                    {link.label}
                  </Link>
                ))}
              </nav>
            ) : (
              <p className="mobile-sheet-empty">Your role cannot create records in this workspace.</p>
            )
          ) : (
            <>
              <nav className="mobile-sheet-list" aria-label="All modules">
                {navItems
                  .filter((item) => item.href)
                  .map((item) => {
                    const Icon = item.icon;
                    const current = isCurrent(pathname, item.href!);
                    return (
                      <Link
                        href={item.href!}
                        key={item.label}
                        className={current ? "active" : undefined}
                        aria-current={current ? "page" : undefined}
                      >
                        <Icon aria-hidden size={18} strokeWidth={1.8} />
                        {item.label}
                      </Link>
                    );
                  })}
                <Link href="/app/team">
                  <Users aria-hidden size={18} strokeWidth={1.8} />
                  Team
                </Link>
                <Link href="/app/settings">
                  <Settings aria-hidden size={18} strokeWidth={1.8} />
                  Settings
                </Link>
              </nav>
              <div className="mobile-sheet-profile">
                <span>
                  <strong>{userName}</strong>
                  <small>{userEmail}</small>
                </span>
                <SignOutButton />
              </div>
            </>
          )}
        </div>
      ) : null}
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const current = isCurrent(pathname, tab.href);
          return (
            <Link
              href={tab.href}
              key={tab.href}
              className={current ? "active" : undefined}
              aria-current={current ? "page" : undefined}
            >
              <Icon aria-hidden size={21} strokeWidth={1.8} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          className="mobile-create"
          aria-label="Create"
          aria-expanded={panel === "create"}
          onClick={() => toggle("create")}
        >
          <Plus aria-hidden size={24} strokeWidth={2} />
        </button>
        <Link
          href="/app/invoices"
          className={invoicesCurrent ? "active" : undefined}
          aria-current={invoicesCurrent ? "page" : undefined}
        >
          <Receipt aria-hidden size={21} strokeWidth={1.8} />
          <span>Invoices</span>
        </Link>
        <button
          type="button"
          aria-expanded={panel === "more"}
          className={panel === "more" ? "active" : undefined}
          onClick={() => toggle("more")}
        >
          <LayoutGrid aria-hidden size={21} strokeWidth={1.8} />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
