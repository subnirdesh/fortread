import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, BookOpen, Zap, AlertTriangle,
  Database, Clock, TrendingUp, RefreshCw,
  CheckCircle, XCircle, BarChart3,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import apiClient from "../services/apiClient";

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, color, loading }) {
  return (
    <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden hover:shadow-lg transition-all">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center`}>
            {icon}
          </div>
        </div>
        {loading ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-7 bg-slate-100 rounded w-20" />
            <div className="h-3 bg-slate-100 rounded w-28" />
          </div>
        ) : (
          <>
            <p className="text-2xl font-bold text-slate-800">{value ?? "—"}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            {sub && <p className="text-[11px] text-indigo-500 mt-1 font-medium">{sub}</p>}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Model split bar ──────────────────────────────────────────────────────────
function ModelSplitBar({ mlPct, geminiPct, loading }) {
  return (
    <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="p-5">
        <h3 className="font-bold text-slate-800 text-sm mb-4">Requests by Model</h3>
        {loading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-4 bg-slate-100 rounded" />
            <div className="h-4 bg-slate-100 rounded" />
          </div>
        ) : (
          <div className="space-y-3">
            {/* Fortread AI */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                  <span className="text-xs font-medium text-slate-700">Fortread AI</span>
                </div>
                <span className="text-xs font-bold text-indigo-600">{mlPct}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-700"
                  style={{ width: `${mlPct}%` }} />
              </div>
            </div>
            {/* Gemini */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  <span className="text-xs font-medium text-slate-700">Gemini</span>
                </div>
                <span className="text-xs font-bold text-blue-600">{geminiPct}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-700"
                  style={{ width: `${geminiPct}%` }} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Response time card ───────────────────────────────────────────────────────
function ResponseTimeCard({ mlMs, geminiMs, loading }) {
  const fmt = (ms) => {
    if (ms == null) return "No data";
    return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`;
  };
  return (
    <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="p-5">
        <h3 className="font-bold text-slate-800 text-sm mb-4">Avg Response Time</h3>
        <p className="text-[10px] text-slate-400 mb-3">Cache hits excluded — full pipeline only</p>
        {loading ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-12 bg-slate-100 rounded-xl" />
            <div className="h-12 bg-slate-100 rounded-xl" />
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-500" />
                <span className="text-xs font-medium text-slate-700">Fortread AI</span>
              </div>
              <span className="text-sm font-bold text-indigo-700">{fmt(mlMs)}</span>
            </div>
            <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <span className="text-xs font-medium text-slate-700">Gemini</span>
              </div>
              <span className="text-sm font-bold text-blue-700">{fmt(geminiMs)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Daily trend chart (pure CSS bars) ───────────────────────────────────────
function DailyTrendChart({ data, loading }) {
  if (loading) {
    return (
      <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
        <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
        <div className="p-5">
          <div className="h-4 bg-slate-100 rounded w-32 mb-6 animate-pulse" />
          <div className="flex items-end gap-2 h-32">
            {[60, 40, 80, 55, 70, 45, 90].map((h, i) => (
              <div key={i} className="flex-1 bg-slate-100 rounded-t animate-pulse" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const maxTotal = Math.max(...(data || []).map(d => (d.fortreadMl || 0) + (d.gemini || 0)), 1);

  return (
    <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="p-5">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-slate-800 text-sm">Daily Requests — Last 7 Days</h3>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" />Fortread AI</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />Gemini</span>
          </div>
        </div>
        <div className="flex items-end gap-2 h-36">
          {(data || []).map((day, i) => {
            const ml     = day.fortreadMl || 0;
            const gemini = day.gemini || 0;
            const total  = ml + gemini;
            const totalH = total > 0 ? Math.max((total / maxTotal) * 100, 4) : 0;
            const mlH    = total > 0 ? (ml / total) * totalH : 0;
            const geminiH = totalH - mlH;
            const dateLabel = new Date(day.date).toLocaleDateString("en-US", { weekday: "short" });
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[9px] text-slate-400 font-medium">{total > 0 ? total : ""}</span>
                <div className="w-full flex flex-col justify-end" style={{ height: "100px" }}>
                  <div className="w-full rounded-t overflow-hidden flex flex-col justify-end"
                    style={{ height: `${totalH}%` }}>
                    <div className="w-full bg-blue-400" style={{ height: `${geminiH}%` }} />
                    <div className="w-full bg-indigo-500" style={{ height: `${mlH}%` }} />
                  </div>
                </div>
                <span className="text-[9px] text-slate-400">{dateLabel}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Cache performance card ───────────────────────────────────────────────────
function CacheCard({ hitRate, totalHits, loading }) {
  const pct = hitRate ?? 0;
  return (
    <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="p-5">
        <h3 className="font-bold text-slate-800 text-sm mb-1">Cache Performance</h3>
        <p className="text-[10px] text-slate-400 mb-4">Last 7 days · DB cache hit rate</p>
        {loading ? (
          <div className="animate-pulse space-y-3">
            <div className="h-16 bg-slate-100 rounded-xl" />
            <div className="h-3 bg-slate-100 rounded" />
          </div>
        ) : (
          <>
            {/* Donut-style display */}
            <div className="flex items-center gap-4 mb-4">
              <div className="relative w-16 h-16 flex-shrink-0">
                <svg viewBox="0 0 36 36" className="w-16 h-16 -rotate-90">
                  <circle cx="18" cy="18" r="14" fill="none" stroke="#e2e8f0" strokeWidth="4" />
                  <circle cx="18" cy="18" r="14" fill="none"
                    stroke="url(#cacheGrad)" strokeWidth="4"
                    strokeDasharray={`${pct * 0.88} 88`}
                    strokeLinecap="round" />
                  <defs>
                    <linearGradient id="cacheGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-indigo-700">
                  {pct}%
                </span>
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-800">{pct}%</p>
                <p className="text-xs text-slate-500">Cache hit rate</p>
                <p className="text-[11px] text-indigo-500 mt-0.5 font-medium">
                  {totalHits?.toLocaleString()} total hits
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
              <p className="text-[11px] text-emerald-700">
                {pct >= 50 ? "Cache is working well — saving API calls" : "Low hit rate — consider extending TTL"}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function AdminRecommendationsPage() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get("/admin/recommendations/stats");
      setStats(res.data?.data || res.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load recommendation stats.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const s = stats || {};

  return (
    <AdminLayout>
      <div className="px-6 py-8 max-w-6xl mx-auto">

        {/* Page header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <h1 className="text-2xl font-bold text-slate-800">Recommendations</h1>
            </div>
            <p className="text-slate-500 text-sm">AI model usage analytics — no user data stored</p>
          </div>
          <button onClick={fetchStats} disabled={loading}
            className="flex items-center gap-2 bg-white/80 border border-indigo-200 text-indigo-600 px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-50 hover:scale-105 transition-all disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-6 flex items-center gap-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* ── Overview stat cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard loading={loading}
            icon={<BarChart3 className="w-4 h-4 text-indigo-600" />}
            color="bg-indigo-50"
            label="Total Requests"
            value={s.totalRequests?.toLocaleString()}
            sub={`${s.requestsToday ?? 0} today`}
          />
          <StatCard loading={loading}
            icon={<Database className="w-4 h-4 text-purple-600" />}
            color="bg-purple-50"
            label="Cache Hit Rate"
            value={s.cacheHitRate != null ? `${s.cacheHitRate}%` : null}
            sub="Last 7 days"
          />
          <StatCard loading={loading}
            icon={<Clock className="w-4 h-4 text-blue-600" />}
            color="bg-blue-50"
            label="Avg Response"
            value={s.avgResponseTimeMlMs != null
              ? `${(s.avgResponseTimeMlMs / 1000).toFixed(1)}s`
              : null}
            sub="Fortread AI (full pipeline)"
          />
          <StatCard loading={loading}
            icon={<AlertTriangle className="w-4 h-4 text-rose-600" />}
            color="bg-rose-50"
            label="Errors"
            value={s.totalErrors?.toLocaleString()}
            sub={s.errorRate != null ? `${s.errorRate}% error rate` : null}
          />
        </div>

        {/* ── Charts row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <div className="lg:col-span-2">
            <DailyTrendChart data={s.dailyTrend} loading={loading} />
          </div>
          <CacheCard
            hitRate={s.cacheHitRate}
            totalHits={s.totalCacheHits}
            loading={loading}
          />
        </div>

        {/* ── Model split + response times row ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ModelSplitBar
            mlPct={s.mlPercent ?? 0}
            geminiPct={s.geminiPercent ?? 0}
            loading={loading}
          />
          <ResponseTimeCard
            mlMs={s.avgResponseTimeMlMs}
            geminiMs={s.avgResponseTimeGeminiMs}
            loading={loading}
          />
        </div>

        {/* Privacy note */}
        <div className="mt-6 flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
          <CheckCircle className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-slate-500 leading-relaxed">
            <span className="font-semibold text-slate-600">Privacy note:</span> Only aggregated metrics are stored —
            request counts, response times, cache hits, and error rates.
            No user identities, no query text, no personal data.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}