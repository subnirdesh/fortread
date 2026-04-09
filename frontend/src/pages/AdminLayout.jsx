import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Shield, Castle, Sparkles, LayoutDashboard, Menu, X, ArrowLeft, ChevronRight } from "lucide-react";

const NAV_ITEMS = [
  { path: "/admin/dashboard",       label: "Platform",        icon: LayoutDashboard, description: "Users, content & growth" },
  { path: "/admin/forts",           label: "Forts",           icon: Castle,          description: "Approve & moderate forts" },
  { path: "/admin/recommendations", label: "Recommendations", icon: Sparkles,        description: "AI model analytics" },
];

function Sidebar({ onClose }) {
  const location = useLocation();
  const isActive = (p) => location.pathname.startsWith(p);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", fontFamily: "'DM Sans', sans-serif" }}>

      {/* Logo */}
      <div style={{ padding: "22px 20px 18px", borderBottom: "1px solid rgba(255,255,255,.07)" }}>
        <Link to="/" onClick={onClose} style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: 6, background: "#c0614a", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Shield size={14} color="#fff" />
          </div>
          <div>
            <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, color: "#f5f0e8", margin: 0, letterSpacing: "-0.02em", lineHeight: 1 }}>
              fort<span style={{ color: "#c0614a" }}>read</span>
            </p>
            <p style={{ fontSize: 9, color: "rgba(245,240,232,.35)", margin: "3px 0 0", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 500 }}>Admin</p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "16px 10px", display: "flex", flexDirection: "column", gap: 2 }}>
        <p style={{ fontSize: 9, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(245,240,232,.25)", padding: "0 10px", marginBottom: 8 }}>
          Management
        </p>
        {NAV_ITEMS.map(({ path, label, icon: Icon, description }) => {
          const active = isActive(path);
          return (
            <Link key={path} to={path} onClick={onClose} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 5, textDecoration: "none",
              background: active ? "rgba(192,97,74,.14)" : "transparent",
              borderLeft: active ? "2px solid #c0614a" : "2px solid transparent",
              transition: "background .15s",
            }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,.05)"; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <Icon size={14} color={active ? "#c0614a" : "rgba(245,240,232,.4)"} style={{ flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: active ? 500 : 400, color: active ? "#f5f0e8" : "rgba(245,240,232,.55)", margin: 0, lineHeight: 1 }}>{label}</p>
                <p style={{ fontSize: 10, color: active ? "rgba(245,240,232,.4)" : "rgba(245,240,232,.22)", margin: "3px 0 0", lineHeight: 1.2 }}>{description}</p>
              </div>
              {active && <ChevronRight size={11} color="rgba(192,97,74,.6)" />}
            </Link>
          );
        })}
      </nav>

      {/* Back link */}
      <div style={{ padding: "14px 20px", borderTop: "1px solid rgba(255,255,255,.06)" }}>
        <Link to="/" style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          fontSize: 11, color: "rgba(245,240,232,.3)", textDecoration: "none",
          transition: "color .2s", fontFamily: "'DM Sans', sans-serif",
        }}
          onMouseEnter={e => e.currentTarget.style.color = "rgba(245,240,232,.65)"}
          onMouseLeave={e => e.currentTarget.style.color = "rgba(245,240,232,.3)"}
        >
          <ArrowLeft size={11} /> Back to fortread
        </Link>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentPage = NAV_ITEMS.find(n => location.pathname.startsWith(n.path));

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=DM+Sans:opsz,wght@9..40,400;9..40,500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f0e8; font-family: 'DM Sans', sans-serif; -webkit-font-smoothing: antialiased; }
        .adm-sidebar  { display: flex; }
        .adm-mobilebar{ display: none; }
        .adm-burger   { display: none; }
        @media (max-width: 1024px) {
          .adm-sidebar   { display: none !important; }
          .adm-mobilebar { display: flex !important; }
          .adm-burger    { display: flex !important; }
        }
        @keyframes drawerIn { from { transform: translateX(-100%); } to { transform: translateX(0); } }
        @keyframes fadeIn   { from { opacity: 0; }                  to { opacity: 1; } }
      `}</style>

      <div style={{ minHeight: "100vh", display: "flex", background: "#f5f0e8" }}>

        {/* Desktop sidebar */}
        <aside className="adm-sidebar" style={{ width: 210, flexShrink: 0, background: "#1a1612", flexDirection: "column" }}>
          <Sidebar onClose={() => {}} />
        </aside>

        {/* Main */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>

          {/* Mobile topbar */}
          <div className="adm-mobilebar" style={{
            alignItems: "center", gap: 10, padding: "0 20px", height: 54,
            background: "#1a1612", borderBottom: "1px solid rgba(255,255,255,.07)",
          }}>
            <button className="adm-burger" onClick={() => setMobileOpen(true)} style={{ background: "none", border: "none", cursor: "pointer", padding: 4, display: "flex", alignItems: "center" }}>
              <Menu size={17} color="rgba(245,240,232,.65)" />
            </button>
            <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, color: "#f5f0e8", letterSpacing: "-0.01em" }}>
              fort<span style={{ color: "#c0614a" }}>read</span>
            </span>
            {currentPage && (
              <>
                <span style={{ color: "rgba(245,240,232,.2)", fontSize: 13 }}>/</span>
                <span style={{ fontSize: 12, color: "rgba(245,240,232,.5)", fontFamily: "'DM Sans', sans-serif" }}>{currentPage.label}</span>
              </>
            )}
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflowY: "auto", padding: "32px 36px" }}>
            {children}
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <>
          <div onClick={() => setMobileOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(26,22,18,.55)", zIndex: 400, animation: "fadeIn .2s ease" }} />
          <div style={{ position: "fixed", top: 0, left: 0, bottom: 0, width: 215, background: "#1a1612", zIndex: 401, animation: "drawerIn .22s cubic-bezier(.16,1,.3,1)", boxShadow: "4px 0 32px rgba(26,22,18,.3)" }}>
            <button onClick={() => setMobileOpen(false)} style={{ position: "absolute", top: 14, right: 14, background: "rgba(255,255,255,.07)", border: "none", borderRadius: 4, width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "rgba(245,240,232,.45)", zIndex: 10 }}>
              <X size={13} />
            </button>
            <Sidebar onClose={() => setMobileOpen(false)} />
          </div>
        </>
      )}
    </>
  );
}