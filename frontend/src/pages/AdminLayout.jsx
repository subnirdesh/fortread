import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Shield, Castle, Sparkles, ChevronRight,
  Menu, X, BarChart3,
} from "lucide-react";

const NAV_ITEMS = [
  {
    path: "/admin/forts",
    label: "Forts",
    icon: <Castle className="w-4 h-4" />,
    description: "Approve, reject, moderate forts",
  },
  {
    path: "/admin/recommendations",
    label: "Recommendations",
    icon: <Sparkles className="w-4 h-4" />,
    description: "AI model analytics & stats",
  },
];

export default function AdminLayout({ children }) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-5 py-5 border-b border-indigo-800/40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-bold text-white text-sm leading-none">Admin Panel</p>
            <p className="text-indigo-300 text-[11px] leading-none mt-0.5">Fortread</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <p className="text-[10px] font-semibold text-indigo-400 uppercase tracking-wider px-3 mb-3">
          Management
        </p>
        {NAV_ITEMS.map((item) => {
          const active = location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group ${
                active
                  ? "bg-white/15 text-white shadow-sm"
                  : "text-indigo-200 hover:bg-white/8 hover:text-white"
              }`}
            >
              <span className={active ? "text-white" : "text-indigo-400 group-hover:text-indigo-200"}>
                {item.icon}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-none">{item.label}</p>
                <p className={`text-[10px] leading-none mt-1 ${active ? "text-indigo-200" : "text-indigo-400"}`}>
                  {item.description}
                </p>
              </div>
              {active && <ChevronRight className="w-3.5 h-3.5 text-indigo-300" />}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-indigo-800/40">
        <Link to="/" className="text-xs text-indigo-400 hover:text-indigo-200 transition-colors">
          ← Back to Fortread
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 flex">

      {/* ── Desktop sidebar ── */}
      <div className="hidden lg:flex w-56 flex-shrink-0 bg-gradient-to-b from-indigo-700 via-purple-700 to-indigo-800 shadow-xl flex-col">
        <Sidebar />
      </div>

      {/* ── Mobile sidebar overlay ── */}
      {mobileOpen && (
        <>
          <div className="fixed inset-0 bg-black/40 z-40 lg:hidden"
            onClick={() => setMobileOpen(false)} />
          <div className="fixed inset-y-0 left-0 w-64 bg-gradient-to-b from-indigo-700 via-purple-700 to-indigo-800 z-50 lg:hidden shadow-2xl flex flex-col">
            <button onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-indigo-300 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <Sidebar />
          </div>
        </>
      )}

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Mobile topbar */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-indigo-700 to-purple-700 shadow-md">
          <button onClick={() => setMobileOpen(true)}>
            <Menu className="w-5 h-5 text-white" />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-white" />
            <span className="font-bold text-white text-sm">Admin Panel</span>
          </div>
        </div>

        {/* Page content */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </div>
    </div>
  );
}