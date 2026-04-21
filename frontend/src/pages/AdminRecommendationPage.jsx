import { useState, useEffect } from "react";
import {
  Sparkles, BookOpen, AlertTriangle, Database,
  Clock, RefreshCw, CheckCircle, XCircle, BarChart3,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import apiClient from "../services/apiClient";

/* ═══════════════════════════════════════════════
   fortread — AdminRecommendationsPage
   Clean, minimal, DM Sans only, no gradients
════════════════════════════════════════════════ */

const fmt = (ms) => {
  if (ms == null) return "—";
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
};

/* ── Skeleton ── */
function Sk({ h = 16, w = "60%" }) {
  return <div style={{ height: h, width: w, borderRadius: 3, background: "rgba(26,22,18,.07)", animation: "sk 1.4s ease-in-out infinite" }} />;
}

/* ── Stat card ── */
function StatCard({ icon: Icon, label, value, sub, accent, loading }) {
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, padding: "16px 18px", borderTop: `2px solid ${accent}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <Icon size={15} color={accent} />
      </div>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Sk h={22} w="50%" />
          <Sk h={12} w="70%" />
        </div>
      ) : (
        <>
          <p style={{ fontSize: 24, fontWeight: 600, color: "#1a1612", margin: "0 0 3px", letterSpacing: "-0.02em", lineHeight: 1 }}>{value ?? "—"}</p>
          <p style={{ fontSize: 11, color: "#7a6e62", margin: 0, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 500 }}>{label}</p>
          {sub && <p style={{ fontSize: 11, color: accent, margin: "5px 0 0" }}>{sub}</p>}
        </>
      )}
    </div>
  );
}

/* ── Model split bar ── */
function ModelSplitBar({ mlPct, geminiPct, loading }) {
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, padding: "16px 18px" }}>
      <p style={{ fontSize: 12, fontWeight: 600, color: "#1a1612", margin: "0 0 14px" }}>Requests by model</p>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Sk h={12} w="100%" /><Sk h={12} w="100%" />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[
            { label: "Fortread AI", pct: mlPct,     accent: "#c0614a" },
            { label: "Gemini",      pct: geminiPct, accent: "#2a7aaa" },
          ].map(({ label, pct, accent }) => (
            <div key={label}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: accent }} />
                  <span style={{ fontSize: 12, color: "#1a1612", fontWeight: 500 }}>{label}</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: accent }}>{pct}%</span>
              </div>
              <div style={{ height: 5, background: "rgba(26,22,18,.07)", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 3, transition: "width .5s ease" }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Response time card ── */
function ResponseTimeCard({ mlMs, geminiMs, loading }) {
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, padding: "16px 18px" }}>
      <p style={{ fontSize: 12, fontWeight: 600, color: "#1a1612", margin: "0 0 4px" }}>Avg response time</p>
      <p style={{ fontSize: 10, color: "#9a8f84", margin: "0 0 14px" }}>Cache hits excluded — full pipeline only</p>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Sk h={42} w="100%" /><Sk h={42} w="100%" />
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[
            { label: "Fortread AI", value: fmt(mlMs),     icon: BookOpen,  accent: "#c0614a", bg: "rgba(192,97,74,.06)"  },
            { label: "Gemini",      value: fmt(geminiMs), icon: Sparkles,  accent: "#2a7aaa", bg: "rgba(42,122,170,.06)" },
          ].map(({ label, value, icon: Icon, accent, bg }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: bg, border: `1px solid ${accent}20`, borderRadius: 6, padding: "11px 14px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Icon size={13} color={accent} />
                <span style={{ fontSize: 12, fontWeight: 500, color: "#1a1612" }}>{label}</span>
              </div>
              <span style={{ fontSize: 14, fontWeight: 600, color: accent }}>{value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Daily trend chart ── */
function DailyTrendChart({ data, loading }) {
  const maxTotal = Math.max(...(data || []).map(d => (d.fortreadMl || 0) + (d.gemini || 0)), 1);

  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, padding: "16px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: "#1a1612", margin: 0 }}>Daily requests — last 7 days</p>
        <div style={{ display: "flex", gap: 12 }}>
          {[{ label: "Fortread AI", color: "#c0614a" }, { label: "Gemini", color: "#2a7aaa" }].map(({ label, color }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "#7a6e62" }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: color }} />
              {label}
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 100 }}>
          {[60, 40, 80, 55, 70, 45, 90].map((h, i) => (
            <div key={i} style={{ flex: 1, background: "rgba(26,22,18,.06)", borderRadius: "3px 3px 0 0", height: `${h}%`, animation: "sk 1.4s ease-in-out infinite" }} />
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 100 }}>
          {(data || []).map((day, i) => {
            const ml = day.fortreadMl || 0;
            const gem = day.gemini || 0;
            const total = ml + gem;
            const totalH = total > 0 ? Math.max((total / maxTotal) * 100, 4) : 0;
            const mlH = total > 0 ? (ml / total) * totalH : 0;
            const gemH = totalH - mlH;
            const dateLabel = new Date(day.date).toLocaleDateString("en-US", { weekday: "short" });
            return (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                {total > 0 && <span style={{ fontSize: 9, color: "#9a8f84", fontVariantNumeric: "tabular-nums" }}>{total}</span>}
                <div style={{ width: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 80 }}>
                  <div style={{ width: "100%", overflow: "hidden", borderRadius: "3px 3px 0 0", height: `${totalH}%`, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                    <div style={{ width: "100%", background: "#2a7aaa", height: `${gemH}%` }} />
                    <div style={{ width: "100%", background: "#c0614a", height: `${mlH}%` }} />
                  </div>
                </div>
                <span style={{ fontSize: 9, color: "#9a8f84" }}>{dateLabel}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Cache card ── */
function CacheCard({ hitRate, totalHits, loading }) {
  const pct = hitRate ?? 0;
  const good = pct >= 50;
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, padding: "16px 18px" }}>
      <p style={{ fontSize: 12, fontWeight: 600, color: "#1a1612", margin: "0 0 3px" }}>Cache performance</p>
      <p style={{ fontSize: 10, color: "#9a8f84", margin: "0 0 16px" }}>Last 7 days · DB cache hit rate</p>
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Sk h={60} w="100%" /><Sk h={12} w="80%" />
        </div>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14 }}>
            {/* Ring */}
            <div style={{ position: "relative", width: 64, height: 64, flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: 64, height: 64, transform: "rotate(-90deg)" }}>
                <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(26,22,18,.08)" strokeWidth="4" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#c0614a" strokeWidth="4"
                  strokeDasharray={`${pct * 0.88} 88`} strokeLinecap="round" />
              </svg>
              <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600, color: "#1a1612" }}>{pct}%</span>
            </div>
            <div>
              <p style={{ fontSize: 24, fontWeight: 600, color: "#1a1612", margin: "0 0 3px", letterSpacing: "-0.02em" }}>{pct}%</p>
              <p style={{ fontSize: 11, color: "#7a6e62", margin: 0, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 500 }}>Hit rate</p>
              {totalHits != null && <p style={{ fontSize: 11, color: "#c0614a", margin: "4px 0 0" }}>{totalHits.toLocaleString()} total hits</p>}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 7, background: good ? "rgba(58,122,74,.06)" : "rgba(176,122,32,.06)", border: `1px solid ${good ? "rgba(58,122,74,.2)" : "rgba(176,122,32,.2)"}`, borderRadius: 6, padding: "9px 12px" }}>
            <CheckCircle size={12} color={good ? "#3a7a4a" : "#b07a20"} style={{ flexShrink: 0, marginTop: 1 }} />
            <p style={{ fontSize: 11, color: good ? "#3a7a4a" : "#b07a20", margin: 0, lineHeight: 1.45 }}>
              {good ? "Cache is working well — saving API calls" : "Low hit rate — consider extending TTL"}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

/* ══════════ MAIN PAGE ══════════ */
export default function AdminRecommendationsPage() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true); setError(null);
      const res = await apiClient.get("/admin/recommendations/stats");
      setStats(res.data?.data || res.data);
    } catch { setError("Failed to load recommendation stats."); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchStats(); }, []);

  const s = stats || {};

  return (
    <AdminLayout>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f0e8; color: #1a1612; font-family: 'DM Sans', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
        @keyframes sk   { 0%,100%{opacity:1} 50%{opacity:.5} }
        @keyframes spin { to { transform: rotate(360deg); } }
        .g4 { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
        .g32{ display:grid; grid-template-columns:2fr 1fr;       gap:12px; }
        .g2 { display:grid; grid-template-columns:1fr 1fr;       gap:12px; }
        @media(max-width:1050px){ .g4{grid-template-columns:1fr 1fr} .g32{grid-template-columns:1fr} }
        @media(max-width:600px) { .g4,.g2{grid-template-columns:1fr} }
      `}</style>

      <div style={{ maxWidth: 1060, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontSize: 19, fontWeight: 600, color: "#1a1612", margin: "0 0 3px", letterSpacing: "-0.01em" }}>Recommendations</h1>
            <p style={{ fontSize: 13, color: "#7a6e62", margin: 0 }}>AI model usage analytics — no user data stored</p>
          </div>
          <button onClick={fetchStats} disabled={loading} style={{
            display: "flex", alignItems: "center", gap: 6, padding: "7px 13px",
            fontSize: 12, fontWeight: 500, color: "#1a1612",
            background: "#fff", border: "1px solid rgba(26,22,18,.18)", borderRadius: 5,
            cursor: loading ? "not-allowed" : "pointer", opacity: loading ? .6 : 1,
            fontFamily: "inherit",
          }}>
            <RefreshCw size={12} style={{ animation: loading ? "spin .8s linear infinite" : "none" }} />
            Refresh
          </button>
        </div>

        {error && (
          <div style={{ background: "rgba(160,78,59,.07)", border: "1px solid rgba(160,78,59,.2)", borderLeft: "3px solid #a04e3b", borderRadius: 6, padding: "10px 14px", marginBottom: 18, display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#a04e3b" }}>
            <XCircle size={13} /> {error}
          </div>
        )}

        {/* KPI row */}
        <div className="g4" style={{ marginBottom: 12 }}>
          <StatCard loading={loading} icon={BarChart3}     label="Total requests"    value={s.totalRequests?.toLocaleString()} sub={`${s.requestsToday ?? 0} today`}                                  accent="#c0614a" />
          <StatCard loading={loading} icon={Database}      label="Cache hit rate"    value={s.cacheHitRate != null ? `${s.cacheHitRate}%` : null} sub="Last 7 days"                                    accent="#5a5aaa" />
          <StatCard loading={loading} icon={Clock}         label="Avg response"      value={s.avgResponseTimeMlMs != null ? fmt(s.avgResponseTimeMlMs) : null} sub="Fortread AI (full pipeline)"      accent="#2a7aaa" />
          <StatCard loading={loading} icon={AlertTriangle} label="Errors"            value={s.totalErrors?.toLocaleString()} sub={s.errorRate != null ? `${s.errorRate}% error rate` : null}           accent="#a04e3b" />
        </div>

        {/* Chart + cache */}
        <div className="g32" style={{ marginBottom: 12 }}>
          <DailyTrendChart data={s.dailyTrend} loading={loading} />
          <CacheCard hitRate={s.cacheHitRate} totalHits={s.totalCacheHits} loading={loading} />
        </div>

        {/* Model split + response times */}
        <div className="g2" style={{ marginBottom: 20 }}>
          <ModelSplitBar mlPct={s.mlPercent ?? 0} geminiPct={s.geminiPercent ?? 0} loading={loading} />
          <ResponseTimeCard mlMs={s.avgResponseTimeMlMs} geminiMs={s.avgResponseTimeGeminiMs} loading={loading} />
        </div>

        {/* Privacy note */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8, background: "rgba(58,122,74,.05)", border: "1px solid rgba(58,122,74,.18)", borderRadius: 6, padding: "11px 14px" }}>
          <CheckCircle size={13} color="#3a7a4a" style={{ flexShrink: 0, marginTop: 1 }} />
          <p style={{ fontSize: 12, color: "#3a7a4a", margin: 0, lineHeight: 1.5 }}>
            <span style={{ fontWeight: 600 }}>Privacy note:</span> Only aggregated metrics are stored —
            request counts, response times, cache hits, and error rates.
            No user identities, no query text, no personal data.
          </p>
        </div>

      </div>
    </AdminLayout>
  );
}