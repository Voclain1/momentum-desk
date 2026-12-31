"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building, CheckSquare, Receipt, ScrollText, Search, Target, Wallet, X } from "lucide-react";

interface Hit { id: string; kind: string; title: string; subtitle: string; href: string; }
const ICONS: Record<string, typeof Search> = { Customer: Building, Lead: Target, Quote: ScrollText, Invoice: Receipt, Payment: Wallet, Task: CheckSquare };
const ACTIONS = [
  { kind: "Action", title: "New lead", subtitle: "Create", href: "/app/leads/new" },
  { kind: "Action", title: "New customer", subtitle: "Create", href: "/app/customers/new" },
  { kind: "Action", title: "New quote", subtitle: "Create", href: "/app/quotes/new" },
  { kind: "Action", title: "New invoice", subtitle: "Create", href: "/app/invoices/new" },
  { kind: "Action", title: "Pipeline", subtitle: "Go to", href: "/app/pipeline" },
  { kind: "Action", title: "Receivables", subtitle: "Go to", href: "/app/receivables" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreRef = useRef<Element | null>(null);
  const router = useRouter();

  const close = useCallback(() => { setOpen(false); setQ(""); setHits([]); (restoreRef.current as HTMLElement | null)?.focus?.(); }, []);
  const show = useCallback(() => { restoreRef.current = document.activeElement; setOpen(true); }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (open) close(); else show(); }
      if (e.key === "Escape" && open) close();
    };
    const onOpen = () => show();
    window.addEventListener("keydown", onKey);
    window.addEventListener("momentumdesk:palette", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("momentumdesk:palette", onOpen); };
  }, [open, close, show]);

  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 30); }, [open]);

  useEffect(() => {
    if (!open || q.trim().length < 2) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/app/search?q=${encodeURIComponent(q.trim())}`);
        const data = res.ok ? await res.json() : { hits: [] };
        setHits(data.hits ?? []); setActive(0);
      } catch { setHits([]); } finally { setLoading(false); }
    }, 180);
    return () => clearTimeout(t);
  }, [q, open]);

  const items: Hit[] = q.trim().length < 2
    ? ACTIONS.filter(a => a.title.toLowerCase().includes(q.trim().toLowerCase())).map((a, i) => ({ id: `a${i}`, ...a }))
    : hits;

  const go = (hit: Hit) => { close(); router.push(hit.href); };

  if (!open) return null;
  return (
    <div className="palette-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search and commands">
        <div className="palette-input-row">
          <Search aria-hidden size={19} />
          <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); setLoading(e.target.value.trim().length >= 2); }}
            placeholder="Search customers, leads, quotes, invoices…"
            aria-label="Search customers, leads, quotes, invoices, payments and tasks"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setActive(a => Math.min(a + 1, items.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
              if (e.key === "Enter" && items[active]) { e.preventDefault(); go(items[active]); }
            }} />
          <button type="button" className="palette-close" aria-label="Close search" onClick={close}><X aria-hidden size={18} /></button>
        </div>
        <div className="palette-results" role="listbox" aria-label="Search results">
          {loading ? <p className="palette-empty">Searching…</p> : null}
          {!loading && q.trim().length >= 2 && items.length === 0 ? <p className="palette-empty">No matches for “{q.trim()}”.</p> : null}
          {items.map((hit, i) => {
            const Icon = ICONS[hit.kind] ?? Search;
            return (
              <button key={`${hit.kind}-${hit.id}`} type="button" role="option" aria-selected={i === active}
                className={`palette-item${i === active ? " active" : ""}`}
                onMouseEnter={() => setActive(i)} onClick={() => go(hit)}>
                <span className={`palette-icon kind-${hit.kind.toLowerCase()}`}><Icon aria-hidden size={18} /></span>
                <span className="palette-copy"><strong title={hit.title}>{hit.title}</strong><small title={hit.subtitle}>{hit.subtitle}</small></span>
                <span className="palette-kind">{hit.kind}</span>
              </button>
            );
          })}
        </div>
        <p className="palette-hint">↑↓ navigate · Enter open · Esc close</p>
      </div>
    </div>
  );
}

export function PaletteTrigger({ className, label }: { className?: string; label?: string }) {
  return (
    <button type="button" className={className ?? "shell-search palette-trigger"}
      aria-label={`${label ?? "Search customers, invoices…"} Ctrl K`}
      onClick={() => window.dispatchEvent(new Event("momentumdesk:palette"))}>
      <Search aria-hidden size={17} strokeWidth={1.8} />
      <span>{label ?? "Search customers, invoices…"}</span>
      <kbd>Ctrl K</kbd>
    </button>
  );
}
