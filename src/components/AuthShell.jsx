import { ShieldCheck } from "lucide-react";
export default function AuthShell({ eyebrow, title, subtitle, children, wide = false }) {
  return <main className="ot-auth">
    <aside className="ot-auth-aside" aria-label="One True Logistics">
      <div className="flex items-center gap-3 text-sm font-semibold"><span className="rounded-lg bg-white p-2"><img src="/images/otli-logo.webp" alt="One True Logistics Inc." className="h-10 w-auto object-contain"/></span><span>OneTrue Logistics<br/><small className="font-normal text-slate-300">Container depot & yard operations</small></span></div>
      <div><img className="ot-auth-photo" src="/images/company/yard-overview.webp" alt="Container yard"/><h1>Container operations, connected.</h1><p className="mt-4">Access bookings, track container movements, and manage your logistics activity in one secure workspace.</p></div>
      <div className="flex items-center gap-2 text-sm text-slate-300"><ShieldCheck size={18}/> Account-based access</div>
    </aside>
    <section className="ot-auth-form" data-wide={wide}><img className="ot-auth-logo" src="/images/otli-logo.webp" alt="One True Logistics Inc."/><p className="ot-auth-eyebrow">{eyebrow}</p><h2>{title}</h2><p className="ot-auth-subtitle">{subtitle}</p>{children}</section>
  </main>;
}
