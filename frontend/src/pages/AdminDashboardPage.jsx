import { useState, useEffect } from "react";
import {
  Users, Castle, FileText, MessageSquare,
  Sparkles, AlertTriangle, TrendingUp, RefreshCw,
  UserCheck, Activity, Database, ShieldAlert,
  ArrowUp, Minus,
} from "lucide-react";
import AdminLayout from "./AdminLayout";
import apiClient from "../services/apiClient";

// ─── API ──────────────────────────────────────────────────────────────────────

const fetchStats = async (days) => {
  const res = await apiClient.get(`/admin/platform/stats?days=${days}`);
  return res.data?.data;
};

// ─── Period toggle ────────────────────────────────────────────────────────────

function PeriodToggle({ value, onChange }) {
  return (
    <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-1">
      {[7, 30].map((d) => (
        <button key={d} onClick={() => onChange(d)}
          className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
            value === d
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}>
          {d}d
        </button>
      ))}
    </div>
  );
}

// ─── Metric card ──────────────────────────────────────────────────────────────

function MetricCard({ icon, label, value, sub, subIcon, color, loading, wide }) {
  return (
    <div className={`bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden hover:shadow-lg transition-all ${wide ? "col-span-2" : ""}`}>
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="p-5">
        <div className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center mb-4`}>
          {icon}
        </div>
        {loading ? (
          <div className="space-y-2 animate-pulse">
            <div className="h-8 bg-slate-100 rounded w-24" />
            <div className="h-3 bg-slate-100 rounded w-32" />
          </div>
        ) : (
          <>
            <p className="text-3xl font-bold text-slate-800 leading-none mb-1">
              {value ?? "—"}
            </p>
            <p className="text-xs text-slate-500">{label}</p>
            {sub && (
              <div className="flex items-center gap-1 mt-2">
                {subIcon}
                <p className="text-[11px] font-semibold text-indigo-600">{sub}</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({ icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
        <span className="text-indigo-600">{icon}</span>
      </div>
      <div>
        <h2 className="font-bold text-slate-800 text-sm leading-none">{title}</h2>
        {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

// ─── Sparkline (CSS bar chart) ────────────────────────────────────────────────

function Sparkline({ data, field, color, loading }) {
  if (loading || !data?.length) {
    return (
      <div className="flex items-end gap-1 h-12">
        {[...Array(7)].map((_, i) => (
          <div key={i} className="flex-1 bg-slate-100 rounded-t animate-pulse"
            style={{ height: `${40 + Math.random() * 50}%` }} />
        ))}
      </div>
    );
  }

  const max = Math.max(...data.map(d => d[field] || 0), 1);
  return (
    <div className="flex items-end gap-1 h-12">
      {data.map((day, i) => {
        const pct = Math.max(((day[field] || 0) / max) * 100, day[field] > 0 ? 6 : 0);
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
            <div className={`w-full ${color} rounded-t transition-all duration-500`}
              style={{ height: `${pct}%` }} />
            {/* Tooltip */}
            <div className="absolute bottom-full mb-1 hidden group-hover:flex bg-slate-800 text-white text-[9px] px-1.5 py-0.5 rounded whitespace-nowrap z-10">
              {day.date?.slice(5)}: {day[field] || 0}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Trend card (metric + sparkline) ─────────────────────────────────────────

function TrendCard({ icon, title, total, periodCount, field, color, barColor, trend, loading }) {
  return (
    <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden hover:shadow-lg transition-all">
      <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className={`w-8 h-8 rounded-xl ${color} flex items-center justify-center`}>
            {icon}
          </div>
          {!loading && periodCount > 0 && (
            <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full">
              <ArrowUp className="w-2.5 h-2.5 text-emerald-600" />
              <span className="text-[10px] font-bold text-emerald-600">+{periodCount}</span>
            </div>
          )}
        </div>
        {loading ? (
          <div className="space-y-2 animate-pulse mb-4">
            <div className="h-7 bg-slate-100 rounded w-20" />
            <div className="h-3 bg-slate-100 rounded w-28" />
          </div>
        ) : (
          <div className="mb-4">
            <p className="text-2xl font-bold text-slate-800">{total?.toLocaleString() ?? "—"}</p>
            <p className="text-xs text-slate-500">{title}</p>
            {periodCount > 0 && (
              <p className="text-[11px] text-indigo-500 font-medium mt-0.5">
                +{periodCount} this period
              </p>
            )}
          </div>
        )}
        <Sparkline data={trend} field={field} color={barColor} loading={loading} />
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function AdminDashboardPage() {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [days,    setDays]    = useState(7);

  const load = async (d) => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchStats(d);
      setStats(data);
    } catch (err) {
      console.error(err);
      setError("Failed to load platform stats.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(days); }, [days]);

  const s         = stats || {};
  const users     = s.users      || {};
  const forts     = s.forts      || {};
  const content   = s.content    || {};
  const discovery = s.discovery  || {};
  const mod       = s.moderation || {};
  const trend     = s.dailyTrend || [];

  return (
    <AdminLayout>
      <div className="px-6 py-8 max-w-6xl mx-auto">

        {/* ── Page header ── */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 mb-1">Platform Overview</h1>
            <p className="text-slate-500 text-sm">
              Key metrics across users, content, forts and discovery
            </p>
          </div>
          <div className="flex items-center gap-3">
            <PeriodToggle value={days} onChange={setDays} />
            <button onClick={() => load(days)} disabled={loading}
              className="flex items-center gap-2 bg-white/80 border border-indigo-200 text-indigo-600 px-4 py-2 rounded-xl text-sm font-medium hover:bg-indigo-50 hover:scale-105 transition-all disabled:opacity-50">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-6 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* ── Hero KPIs ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MetricCard loading={loading}
            icon={<Users className="w-4 h-4 text-indigo-600" />}
            color="bg-indigo-50"
            value={users.total?.toLocaleString()}
            label="Total Users"
            sub={`+${users.newInPeriod ?? 0} in ${days}d`}
            subIcon={<TrendingUp className="w-3 h-3 text-indigo-500" />}
          />
          <MetricCard loading={loading}
            icon={<UserCheck className="w-4 h-4 text-emerald-600" />}
            color="bg-emerald-50"
            value={users.active?.toLocaleString()}
            label="Active Users"
            sub={`${users.dau ?? 0} active today`}
            subIcon={<Activity className="w-3 h-3 text-emerald-500" />}
          />
          <MetricCard loading={loading}
            icon={<Castle className="w-4 h-4 text-purple-600" />}
            color="bg-purple-50"
            value={forts.total?.toLocaleString()}
            label="Active Forts"
            sub={`${forts.pending ?? 0} pending approval`}
            subIcon={<Minus className="w-3 h-3 text-purple-500" />}
          />
          <MetricCard loading={loading}
            icon={<Sparkles className="w-4 h-4 text-blue-600" />}
            color="bg-blue-50"
            value={discovery.totalRequests?.toLocaleString()}
            label="AI Discoveries"
            sub={`${discovery.cacheHitRate ?? 0}% cache hit rate`}
            subIcon={<Database className="w-3 h-3 text-blue-500" />}
          />
        </div>

        {/* ── Trend charts row ── */}
        <div className="mb-8">
          <SectionHeader
            icon={<TrendingUp className="w-4 h-4" />}
            title="Growth Trends"
            subtitle={`Daily activity over the last ${days} days — hover bars for detail`}
          />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <TrendCard loading={loading}
              icon={<Users className="w-4 h-4 text-indigo-600" />}
              title="Users" color="bg-indigo-50"
              total={users.total} periodCount={users.newInPeriod}
              field="newUsers" barColor="bg-indigo-400" trend={trend}
            />
            <TrendCard loading={loading}
              icon={<FileText className="w-4 h-4 text-orange-600" />}
              title="Posts" color="bg-orange-50"
              total={content.totalPosts} periodCount={content.newPostsInPeriod}
              field="newPosts" barColor="bg-orange-400" trend={trend}
            />
            <TrendCard loading={loading}
              icon={<MessageSquare className="w-4 h-4 text-teal-600" />}
              title="Comments" color="bg-teal-50"
              total={content.totalComments} periodCount={content.newCommentsInPeriod}
              field="newComments" barColor="bg-teal-400" trend={trend}
            />
            <TrendCard loading={loading}
              icon={<Sparkles className="w-4 h-4 text-blue-600" />}
              title="Discoveries" color="bg-blue-50"
              total={discovery.totalRequests} periodCount={discovery.requestsInPeriod}
              field="discoveries" barColor="bg-blue-400" trend={trend}
            />
          </div>
        </div>

        {/* ── Content + Forts + Moderation ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">

          {/* Content stats */}
          <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            <div className="p-5">
              <SectionHeader
                icon={<FileText className="w-4 h-4" />}
                title="Content"
                subtitle="Posts & comments breakdown"
              />
              <div className="space-y-4">
                {[
                  { label: "Total posts",        value: content.totalPosts,          sub: `+${content.newPostsToday ?? 0} today`    },
                  { label: `New posts (${days}d)`, value: content.newPostsInPeriod,   sub: null                                       },
                  { label: "Total comments",     value: content.totalComments,       sub: `+${content.newCommentsToday ?? 0} today` },
                  { label: `New comments (${days}d)`, value: content.newCommentsInPeriod, sub: null                                  },
                ].map(({ label, value, sub }) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <span className="text-xs text-slate-500">{label}</span>
                    <div className="text-right">
                      {loading ? (
                        <div className="h-4 w-12 bg-slate-100 rounded animate-pulse" />
                      ) : (
                        <>
                          <span className="text-sm font-bold text-slate-800">
                            {value?.toLocaleString() ?? "—"}
                          </span>
                          {sub && <p className="text-[10px] text-indigo-500">{sub}</p>}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Forts stats */}
          <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            <div className="p-5">
              <SectionHeader
                icon={<Castle className="w-4 h-4" />}
                title="Forts"
                subtitle="Communities & memberships"
              />
              <div className="space-y-4">
                {[
                  { label: "Approved forts",      value: forts.total,        sub: null },
                  { label: `New forts (${days}d)`, value: forts.newInPeriod,  sub: null },
                  { label: "Pending approval",    value: forts.pending,       sub: forts.pending > 0 ? "Needs review" : "All clear" },
                  { label: "Total memberships",   value: forts.totalMembers,  sub: null },
                ].map(({ label, value, sub }) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <span className="text-xs text-slate-500">{label}</span>
                    <div className="text-right">
                      {loading ? (
                        <div className="h-4 w-12 bg-slate-100 rounded animate-pulse" />
                      ) : (
                        <>
                          <span className={`text-sm font-bold ${label === "Pending approval" && value > 0 ? "text-amber-600" : "text-slate-800"}`}>
                            {value?.toLocaleString() ?? "—"}
                          </span>
                          {sub && <p className={`text-[10px] ${label === "Pending approval" && value > 0 ? "text-amber-500" : "text-indigo-500"}`}>{sub}</p>}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Moderation + user health */}
          <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            <div className="p-5">
              <SectionHeader
                icon={<ShieldAlert className="w-4 h-4" />}
                title="Moderation"
                subtitle="Platform health signals"
              />
              <div className="space-y-4">
                {[
                  { label: "Open reports",         value: mod.openReports,  warn: mod.openReports > 0,  sub: mod.openReports > 0 ? "Needs attention" : "All resolved" },
                  { label: `Bans issued (${days}d)`, value: mod.bansInPeriod, warn: false,               sub: null },
                  { label: "New users today",      value: users.newToday,   warn: false,               sub: null },
                  { label: "DAU (last 24h)",       value: users.dau,        warn: false,               sub: null },
                ].map(({ label, value, warn, sub }) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                    <span className="text-xs text-slate-500">{label}</span>
                    <div className="text-right">
                      {loading ? (
                        <div className="h-4 w-12 bg-slate-100 rounded animate-pulse" />
                      ) : (
                        <>
                          <span className={`text-sm font-bold ${warn ? "text-red-600" : "text-slate-800"}`}>
                            {value?.toLocaleString() ?? "—"}
                          </span>
                          {sub && <p className={`text-[10px] ${warn ? "text-red-500" : "text-indigo-500"}`}>{sub}</p>}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Discovery detail ── */}
        <div className="bg-white/90 backdrop-blur-sm border border-indigo-100 rounded-2xl overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
          <div className="p-5">
            <SectionHeader
              icon={<Sparkles className="w-4 h-4" />}
              title="AI Discovery"
              subtitle="Recommendation engine usage"
            />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Total requests",          value: discovery.totalRequests,    color: "text-blue-600"   },
                { label: `Requests (${days}d)`,     value: discovery.requestsInPeriod, color: "text-indigo-600" },
                { label: "Requests today",          value: discovery.requestsToday,    color: "text-purple-600" },
                { label: "Cache hit rate",          value: `${discovery.cacheHitRate ?? 0}%`, color: "text-emerald-600" },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-slate-50 rounded-xl p-4 text-center">
                  {loading ? (
                    <div className="h-7 bg-slate-200 rounded w-16 mx-auto mb-2 animate-pulse" />
                  ) : (
                    <p className={`text-2xl font-bold ${color} mb-1`}>{value ?? "—"}</p>
                  )}
                  <p className="text-[11px] text-slate-500">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer note */}
        <p className="text-center text-[11px] text-slate-400 mt-6">
          Stats computed live from DB · Last refreshed {new Date().toLocaleTimeString()}
        </p>
      </div>
    </AdminLayout>
  );
}