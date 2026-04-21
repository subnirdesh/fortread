import { useState, useEffect } from "react";
import {
  Users, Castle, FileText, MessageSquare, Sparkles,
  TrendingUp, RefreshCw, UserCheck, ShieldAlert, ArrowUp,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import apiClient from "../services/apiClient";

const fetchStats = async (days) => {
  const res = await apiClient.get(`/admin/platform/stats?days=${days}`);
  return res.data?.data;
};

/* ── Period toggle ── */
function PeriodToggle({ value, onChange }) {
  return (
    <div style={{ display: "flex", background: "#ede6d6", borderRadius: 5, padding: 3, gap: 2 }}>
      {[7, 30].map(d => (
        <button key={d} onClick={() => onChange(d)} style={{
          padding: "5px 14px", borderRadius: 3, fontSize: 12, fontWeight: 500,
          fontFamily: "inherit", cursor: "pointer", border: "none",
          background: value === d ? "#fff" : "transparent",
          color: value === d ? "#1a1612" : "#7a6e62",
          boxShadow: value === d ? "0 1px 3px rgba(26,22,18,.1)" : "none",
          transition: "all .15s",
        }}>{d}d</button>
      ))}
    </div>
  );
}

/* ── Sparkline ── */
function Sparkline({ data, field, color, loading }) {
  if (loading || !data?.length) {
    return (
      <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 36 }}>
        {[...Array(7)].map((_, i) => (
          <div key={i} style={{ flex: 1, background: "rgba(26,22,18,.07)", borderRadius: "2px 2px 0 0", height: `${35 + i * 8}%`, animation: "sk 1.4s ease-in-out infinite" }} />
        ))}
      </div>
    );
  }
  const max = Math.max(...data.map(d => d[field] || 0), 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 36 }}>
      {data.map((day, i) => {
        const pct = Math.max(((day[field] || 0) / max) * 100, day[field] > 0 ? 5 : 0);
        return (
          <div key={i} title={`${day.date?.slice(5)}: ${day[field] || 0}`}
            style={{ flex: 1, background: color, borderRadius: "2px 2px 0 0", height: `${pct}%`, transition: "height .3s ease" }} />
        );
      })}
    </div>
  );
}

/* ── Stat row ── */
function StatRow({ label, value, sub, warn, loading }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid rgba(26,22,18,.06)" }}>
      <span style={{ fontSize: 12, color: "#7a6e62" }}>{label}</span>
      <div style={{ textAlign: "right" }}>
        {loading
          ? <div style={{ height: 14, width: 48, borderRadius: 3, background: "rgba(26,22,18,.08)", animation: "sk 1.4s ease-in-out infinite" }} />
          : <>
              <span style={{ fontSize: 14, fontWeight: 600, color: warn ? "#a04e3b" : "#1a1612" }}>
                {value?.toLocaleString() ?? "—"}
              </span>
              {sub && <p style={{ fontSize: 10, color: warn ? "#a04e3b" : "#9a8f84", margin: "1px 0 0" }}>{sub}</p>}
            </>
        }
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [days,    setDays]    = useState(7);

  const load = async (d) => {
    try { setLoading(true); setError(null); setStats(await fetchStats(d)); }
    catch { setError("Failed to load platform stats."); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(days); }, [days]);

  const users     = stats?.users      || {};
  const forts     = stats?.forts      || {};
  const content   = stats?.content    || {};
  const discovery = stats?.discovery  || {};
  const mod       = stats?.moderation || {};
  const trend     = stats?.dailyTrend || [];

  const kpis = [
    { icon: Users,     label: "Total users",    value: users.total?.toLocaleString(),             sub: `+${users.newInPeriod ?? 0} this period`,         accent: "#c0614a" },
    { icon: UserCheck, label: "Active users",   value: users.active?.toLocaleString(),            sub: `${users.dau ?? 0} active today`,                 accent: "#3a7a4a" },
    { icon: Castle,    label: "Active forts",   value: forts.total?.toLocaleString(),             sub: `${forts.pending ?? 0} pending`,                  accent: "#5a5aaa" },
    { icon: Sparkles,  label: "AI discoveries", value: discovery.totalRequests?.toLocaleString(), sub: `${discovery.cacheHitRate ?? 0}% cache hit rate`, accent: "#2a7aaa" },
  ];

  const trends = [
    { icon: Users,         label: "Users",       total: users.total,             period: users.newInPeriod,           field: "newUsers",    color: "#c0614a" },
    { icon: FileText,      label: "Posts",       total: content.totalPosts,      period: content.newPostsInPeriod,    field: "newPosts",    color: "#c49a3c" },
    { icon: MessageSquare, label: "Comments",    total: content.totalComments,   period: content.newCommentsInPeriod, field: "newComments", color: "#2a7a7a" },
    { icon: Sparkles,      label: "Discoveries", total: discovery.totalRequests, period: discovery.requestsInPeriod,  field: "discoveries", color: "#2a7aaa" },
  ];

  const discStats = [
    { label: "Total requests",      value: discovery.totalRequests?.toLocaleString()    },
    { label: `Requests (${days}d)`, value: discovery.requestsInPeriod?.toLocaleString() },
    { label: "Requests today",      value: discovery.requestsToday?.toLocaleString()    },
    { label: "Cache hit rate",      value: `${discovery.cacheHitRate ?? 0}%`            },
  ];

  return (
    <AdminLayout>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f0e8; color: #1a1612; font-family: 'DM Sans', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
        @keyframes sk   { 0%,100%{opacity:1} 50%{opacity:.45} }
        @keyframes spin { to { transform: rotate(360deg); } }
        .g4  { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
        .g3  { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
        .g42 { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
        @media(max-width:1050px){ .g4,.g42{ grid-template-columns:1fr 1fr } }
        @media(max-width: 800px){ .g3{ grid-template-columns:1fr 1fr } }
        @media(max-width: 540px){ .g4,.g3,.g42{ grid-template-columns:1fr } }
      `}</style>

      <div style={{ maxWidth: 1060, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 28, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 600, color: "#1a1612", margin: "0 0 3px", letterSpacing: "-0.01em" }}>Platform Overview</h1>
            <p style={{ fontSize: 13, color: "#7a6e62", margin: 0 }}>Key metrics across users, content, forts and discovery</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <PeriodToggle value={days} onChange={setDays} />
            <button onClick={() => load(days)} disabled={loading} style={{
              display: "flex", alignItems: "center", gap: 6, padding: "7px 14px",
              fontSize: 12, fontWeight: 500, color: "#1a1612",
              background: "#fff", border: "1px solid rgba(26,22,18,.18)",
              borderRadius: 5, cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? .6 : 1, fontFamily: "inherit",
            }}>
              <RefreshCw size={12} style={{ animation: loading ? "spin .8s linear infinite" : "none" }} />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div style={{ background: "rgba(160,78,59,.07)", border: "1px solid rgba(160,78,59,.2)", borderLeft: "3px solid #a04e3b", borderRadius: 6, padding: "10px 14px", marginBottom: 20, fontSize: 13, color: "#a04e3b" }}>
            {error}
          </div>
        )}

        {/* KPI cards */}
        <div className="g4" style={{ marginBottom: 20 }}>
          {kpis.map(({ icon: Icon, label, value, sub, accent }) => (
            <div key={label} style={{ background: "#fff", border: "1px solid rgba(26,22,18,.09)", borderRadius: 7, padding: "16px 18px", borderTop: `3px solid ${accent}` }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                <Icon size={15} color={accent} />
              </div>
              {loading
                ? <>
                    <div style={{ height: 26, width: "50%", borderRadius: 3, background: "rgba(26,22,18,.08)", animation: "sk 1.4s ease-in-out infinite", marginBottom: 7 }} />
                    <div style={{ height: 12, width: "70%", borderRadius: 3, background: "rgba(26,22,18,.05)", animation: "sk 1.4s ease-in-out infinite" }} />
                  </>
                : <>
                    <p style={{ fontSize: 26, fontWeight: 600, color: "#1a1612", margin: "0 0 3px", letterSpacing: "-0.02em", lineHeight: 1 }}>{value ?? "—"}</p>
                    <p style={{ fontSize: 11, color: "#7a6e62", margin: "0 0 4px", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 500 }}>{label}</p>
                    {sub && <p style={{ fontSize: 11, color: accent, margin: 0 }}>{sub}</p>}
                  </>
              }
            </div>
          ))}
        </div>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "24px 0 16px" }}>
          <div style={{ flex: 1, height: 1, background: "rgba(26,22,18,.1)" }} />
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9a8f84" }}>Growth trends</span>
          <div style={{ flex: 1, height: 1, background: "rgba(26,22,18,.1)" }} />
        </div>

        {/* Trend cards */}
        <div className="g4" style={{ marginBottom: 20 }}>
          {trends.map(({ icon: Icon, label, total, period, field, color }) => (
            <div key={label} style={{ background: "#fff", border: "1px solid rgba(26,22,18,.09)", borderRadius: 7, padding: "16px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Icon size={13} color={color} />
                  <span style={{ fontSize: 11, fontWeight: 500, color: "#7a6e62", textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</span>
                </div>
                {!loading && period > 0 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 3, background: "rgba(58,122,74,.08)", border: "1px solid rgba(58,122,74,.2)", padding: "2px 7px", borderRadius: 20 }}>
                    <ArrowUp size={9} color="#3a7a4a" />
                    <span style={{ fontSize: 10, fontWeight: 600, color: "#3a7a4a" }}>+{period}</span>
                  </div>
                )}
              </div>
              {loading
                ? <div style={{ height: 22, width: "45%", borderRadius: 3, background: "rgba(26,22,18,.08)", animation: "sk 1.4s ease-in-out infinite", marginBottom: 12 }} />
                : <p style={{ fontSize: 22, fontWeight: 600, color: "#1a1612", margin: "0 0 12px", letterSpacing: "-0.02em" }}>{total?.toLocaleString() ?? "—"}</p>
              }
              <Sparkline data={trend} field={field} color={color} loading={loading} />
            </div>
          ))}
        </div>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "24px 0 16px" }}>
          <div style={{ flex: 1, height: 1, background: "rgba(26,22,18,.1)" }} />
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9a8f84" }}>Breakdown</span>
          <div style={{ flex: 1, height: 1, background: "rgba(26,22,18,.1)" }} />
        </div>

        {/* 3-col breakdown */}
        <div className="g3" style={{ marginBottom: 20 }}>

          {/* Content */}
          <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.09)", borderRadius: 7, overflow: "hidden" }}>
            <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(26,22,18,.07)", display: "flex", alignItems: "center", gap: 7 }}>
              <FileText size={13} color="#c49a3c" />
              <span style={{ fontSize: 12, fontWeight: 600, color: "#1a1612" }}>Content</span>
            </div>
            <div style={{ padding: "0 16px 4px" }}>
              <StatRow label="Total posts"              value={content.totalPosts}            sub={`+${content.newPostsToday ?? 0} today`}    loading={loading} />
              <StatRow label={`New posts (${days}d)`}   value={content.newPostsInPeriod}      loading={loading} />
              <StatRow label="Total comments"           value={content.totalComments}         sub={`+${content.newCommentsToday ?? 0} today`} loading={loading} />
              <StatRow label={`New comments (${days}d)`}value={content.newCommentsInPeriod}   loading={loading} />
            </div>
          </div>

          {/* Forts */}
          <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.09)", borderRadius: 7, overflow: "hidden" }}>
            <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(26,22,18,.07)", display: "flex", alignItems: "center", gap: 7 }}>
              <Castle size={13} color="#5a5aaa" />
              <span style={{ fontSize: 12, fontWeight: 600, color: "#1a1612" }}>Forts</span>
            </div>
            <div style={{ padding: "0 16px 4px" }}>
              <StatRow label="Approved forts"           value={forts.total}          loading={loading} />
              <StatRow label={`New forts (${days}d)`}   value={forts.newInPeriod}    loading={loading} />
              <StatRow label="Pending approval"         value={forts.pending}        sub={forts.pending > 0 ? "Needs review" : "All clear"} warn={forts.pending > 0} loading={loading} />
              <StatRow label="Total memberships"        value={forts.totalMembers}   loading={loading} />
            </div>
          </div>

          {/* Moderation */}
          <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.09)", borderRadius: 7, overflow: "hidden" }}>
            <div style={{ padding: "14px 16px", borderBottom: "1px solid rgba(26,22,18,.07)", display: "flex", alignItems: "center", gap: 7 }}>
              <ShieldAlert size={13} color="#a04e3b" />
              <span style={{ fontSize: 12, fontWeight: 600, color: "#1a1612" }}>Moderation</span>
            </div>
            <div style={{ padding: "0 16px 4px" }}>
              <StatRow label="Open reports"             value={mod.openReports}     sub={mod.openReports > 0 ? "Needs attention" : "All resolved"} warn={mod.openReports > 0} loading={loading} />
              <StatRow label={`Bans (${days}d)`}        value={mod.bansInPeriod}    loading={loading} />
              <StatRow label="New users today"          value={users.newToday}      loading={loading} />
              <StatRow label="DAU (last 24h)"           value={users.dau}           loading={loading} />
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "24px 0 16px" }}>
          <div style={{ flex: 1, height: 1, background: "rgba(26,22,18,.1)" }} />
          <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#9a8f84" }}>AI discovery</span>
          <div style={{ flex: 1, height: 1, background: "rgba(26,22,18,.1)" }} />
        </div>

        {/* Discovery */}
        <div className="g42">
          {discStats.map(({ label, value }) => (
            <div key={label} style={{ background: "#fff", border: "1px solid rgba(26,22,18,.09)", borderRadius: 7, padding: "16px 18px" }}>
              {loading
                ? <div style={{ height: 24, width: "50%", borderRadius: 3, background: "rgba(26,22,18,.08)", animation: "sk 1.4s ease-in-out infinite", marginBottom: 7 }} />
                : <p style={{ fontSize: 22, fontWeight: 600, color: "#1a1612", margin: "0 0 4px", letterSpacing: "-0.01em" }}>{value ?? "—"}</p>
              }
              <p style={{ fontSize: 11, color: "#7a6e62", margin: 0, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 500 }}>{label}</p>
            </div>
          ))}
        </div>

        <p style={{ textAlign: "center", fontSize: 11, color: "#c0b8b0", marginTop: 28 }}>
          Last refreshed {new Date().toLocaleTimeString()}
        </p>

      </div>
    </AdminLayout>
  );
}