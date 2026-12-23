import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import ClientSidebar from "./ClientSidebar";
import Footer from "./Footer";
import { useAuthStore } from "../../stores/authStore";
import { useSocket } from "../../hooks/useSocket";
import RateChangeNoticeModal from "../rates/RateChangeNoticeModal";

const DESKTOP_QUERY = "(min-width: 1024px)";

export default function Layout({ children }) {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const { connected } = useSocket({ token, enabled: user?.userType === "client" });
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("ot-client-sidebar") === "collapsed"; }
    catch { return false; }
  });
  const [desktop, setDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  const [mobileOpen, setMobileOpen] = useState(false);
  const workspaceRef = useRef(null);
  const headerRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const update = (event) => {
      setDesktop(event.matches);
      if (event.matches) setMobileOpen(false);
    };
    const key = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    update(query);
    if (query.addEventListener) query.addEventListener("change", update);
    else query.addListener(update);
    window.addEventListener("keydown", key);
    return () => {
      if (query.removeEventListener) query.removeEventListener("change", update);
      else query.removeListener(update);
      window.removeEventListener("keydown", key);
    };
  }, []);

  // The header can wrap at narrow widths. Keep the drawer below its actual
  // height so the same hamburger remains visible and clickable when open.
  useLayoutEffect(() => {
    const header = headerRef.current;
    const workspace = workspaceRef.current;
    if (!header || !workspace) return;
    const measure = () => workspace.style.setProperty(
      "--ot-client-header-height", `${header.getBoundingClientRect().height}px`
    );
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(header);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const toggle = () => {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      setCollapsed((current) => {
        try { localStorage.setItem("ot-client-sidebar", current ? "expanded" : "collapsed"); }
        catch { /* Sidebar remains usable when storage is unavailable. */ }
        return !current;
      });
    } else {
      setMobileOpen((value) => !value);
    }
  };

  return (
    <div className="ot-workspace" ref={workspaceRef}>
      <a className="ot-skip" href="#main-content">Skip to content</a>
      <ClientSidebar user={user} collapsed={collapsed} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="ot-client-body" data-collapsed={collapsed}>
        <Navbar connected={connected} headerRef={headerRef} toggleSidebar={toggle} sidebarExpanded={desktop ? !collapsed : mobileOpen} />
        <RateChangeNoticeModal enabled={Boolean(user?.id && user?.userType === "client")} />
        <main id="main-content" tabIndex={-1} className="ot-content">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
