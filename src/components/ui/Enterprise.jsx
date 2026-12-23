import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Search, ChevronRight, X, Inbox, AlertCircle } from "lucide-react";

export function Breadcrumbs({ items, root = "Workspace" }) {
  const { pathname } = useLocation();
  const current = items.find(item => item.path === pathname);
  return <nav className="ot-breadcrumb" aria-label="Breadcrumb"><span className="ot-breadcrumb-parent">{current?.group || root}</span><ChevronRight size={13} className="ot-breadcrumb-divider shrink-0" aria-hidden="true"/><strong aria-current="page">{current?.label || "Workspace"}</strong></nav>;
}
export function ModuleSearch({ items }) {
  const [query, setQuery] = useState("");
  const details = useRef(null);
  const input = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => { if (details.current) details.current.open = false; setQuery(""); }, [pathname]);
  const matches = items.filter(item => `${item.label} ${item.group || ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    const close = event => { if (details.current && !details.current.contains(event.target)) details.current.open = false; };
    const key = event => { if (event.key === "Escape" && details.current?.open) { details.current.open = false; details.current.querySelector("summary")?.focus(); } };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown",close); document.removeEventListener("keydown",key); };
  }, []);
  return <details ref={details} className="ot-command" onToggle={() => { if (details.current?.open) input.current?.focus(); }}><summary aria-label="Search modules"><Search size={16}/><span>Find a page</span></summary><div className="ot-command-panel"><input ref={input} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search available pages" aria-label="Search available pages"/><ul>{matches.map(item => <li key={item.path}><Link to={item.path} onClick={() => { details.current.open = false; }}>{item.label}<small className="block text-slate-500">{item.group}</small></Link></li>)}</ul>{!matches.length && <p className="p-3 text-sm text-slate-500">No matching pages.</p>}</div></details>;
}
export function PageHeading({ title, description, actions }) {
  return <div className="ot-page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="flex flex-wrap gap-2">{actions}</div>}</div>;
}
export function MetricCard({ label, value, icon: Icon, loading, hint }) {
  return <article className="ot-panel ot-metric"><div className="min-w-0"><p className="ot-metric-label">{label}</p><div className="ot-metric-value">{loading ? <span className="ot-skeleton w-16 h-7" aria-label="Loading"/> : value}</div>{hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}</div>{Icon && <span className="ot-metric-icon"><Icon size={18} aria-hidden="true"/></span>}</article>;
}
export function StatusBadge({ label, tone = "neutral" }) { return <span className="ot-status" data-tone={tone}>{label}</span>; }
export function EmptyState({ title = "No records", description, action }) { return <div className="ot-empty"><Inbox size={25} aria-hidden="true"/><strong>{title}</strong>{description && <p>{description}</p>}{action}</div>; }
export function ErrorState({ message, retry }) { return <div role="alert" className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={18} className="shrink-0"/><div className="flex-1">{message}</div>{retry && <button type="button" className="font-semibold underline" onClick={retry}>Retry</button>}</div>; }
// Native dialog handles modal focus containment, restoration, and screen reader isolation.
export function Dialog({ title, description, children, footer, onClose, busy = false, drawer = false }) {
  const ref = useRef(null); const titleId = useId(); const descId = useId();
  useEffect(() => { const el = ref.current; if (!el.open) el.showModal(); return () => { if (el.open) el.close(); }; }, []);
  return <dialog ref={ref} className={`ot-dialog ${drawer ? "ot-drawer" : ""}`} aria-labelledby={titleId} aria-describedby={description ? descId : undefined} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}><header className="ot-dialog-header"><div><h2 id={titleId}>{title}</h2>{description && <p id={descId}>{description}</p>}</div><button type="button" className="ot-icon-button" aria-label="Close dialog" disabled={busy} onClick={onClose}><X size={20}/></button></header><div className="ot-dialog-body">{children}</div>{footer && <footer className="ot-dialog-footer">{footer}</footer>}</dialog>;
}
