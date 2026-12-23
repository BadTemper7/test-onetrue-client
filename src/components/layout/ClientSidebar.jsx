import { NavLink } from "react-router-dom";
import { clientPages } from "../../design/navigation";
import logo from "../../assets/logo.webp";

export default function ClientSidebar({ user, collapsed, mobileOpen, onClose }) {
  const pages = clientPages(user);
  const groups = [...new Set(pages.map((page) => page.group))];

  return (
    <>
      <aside
        id="client-navigation"
        className="ot-sidebar ot-client-sidebar"
        data-collapsed={collapsed}
        data-mobile-open={mobileOpen}
      >
        <div className="ot-sidebar-brand">
          <NavLink to="/" aria-label="OneTrue overview" onClick={onClose}>
            <img src={logo} alt="OneTrue" />
          </NavLink>
          <div className="ot-brand-copy">
            <strong className="text-sm text-slate-800">OneTrue</strong>
            <small>Client portal</small>
          </div>
        </div>
        <nav className="flex-1 min-h-0 overflow-y-auto" aria-label="Client navigation">
          {groups.map((group) => (
            <div key={group}>
              <p className="ot-sidebar-section">{group}</p>
              {pages.filter((page) => page.group === group).map((page) => (
                <NavLink
                  to={page.path}
                  end={page.path === "/"}
                  key={page.path}
                  title={page.label}
                  className="ot-nav-link"
                  onClick={onClose}
                >
                  <page.icon size={18} className="shrink-0" aria-hidden="true" />
                  <span className="ot-nav-label">{page.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-600 ot-brand-copy">
          One True Logistics Inc.
        </div>
      </aside>
      {mobileOpen && (
        <button type="button" aria-label="Dismiss navigation overlay" tabIndex={-1} className="ot-client-overlay" onClick={onClose} />
      )}
    </>
  );
}
