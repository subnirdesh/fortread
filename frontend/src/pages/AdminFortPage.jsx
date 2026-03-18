import { useState, useEffect, useCallback } from "react";
import { CheckCircle, XCircle, RefreshCw, Clock, ChevronLeft, ChevronRight, BookOpen, Users, Sparkles, LayoutGrid } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import fortService from "../services/fortService";

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fortTypeColors = {
  BY_BOOK:          { bg: "bg-violet-100",  text: "text-violet-700",  label: "By Book" },
  BY_GENRE:         { bg: "bg-pink-100",    text: "text-pink-700",    label: "By Genre" },
  GENRE:            { bg: "bg-pink-100",    text: "text-pink-700",    label: "Genre" },
  GENERAL:          { bg: "bg-indigo-100",  text: "text-indigo-700",  label: "General" },
  SPECIAL_INTEREST: { bg: "bg-purple-100",  text: "text-purple-700",  label: "Special Interest" },
};

const statusConfig = {
  PENDING:  { bg: "bg-amber-100",  text: "text-amber-700",  label: "Pending" },
  APPROVED: { bg: "bg-green-100",  text: "text-green-700",  label: "Approved" },
  REJECTED: { bg: "bg-red-100",    text: "text-red-700",    label: "Rejected" },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ─── Reject Modal ─────────────────────────────────────────────────────────────
function RejectModal({ fort, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const presets = [
    "Duplicate fort already exists",
    "Content violates community guidelines",
    "Insufficient description",
    "Inappropriate name or topic",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <Card className="relative w-full max-w-md border border-indigo-100 bg-gradient-to-br from-white via-indigo-50/20 to-purple-50/20 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-red-400 via-pink-500 to-rose-500" />
        <div className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg shadow-red-500/25">
              <XCircle className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Reject Fort</h3>
              <p className="text-sm text-gray-500">"{fort.displayName || fort.name}"</p>
            </div>
          </div>
          <p className="text-sm font-medium text-gray-700 mb-3">Select a reason:</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {presets.map((p) => (
              <button
                key={p}
                onClick={() => setReason(p)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all duration-200 ${
                  reason === p
                    ? "bg-gradient-to-r from-red-500 to-pink-600 text-white border-transparent shadow-sm"
                    : "bg-white text-gray-600 border-indigo-200 hover:border-pink-300 hover:text-pink-600"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Or write a custom reason..."
            rows={3}
            className="w-full border border-indigo-200 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent resize-none bg-white/80"
          />
          <div className="flex gap-3 mt-4">
            <Button variant="outline" onClick={onCancel} className="flex-1 border-2 border-indigo-200 text-gray-600 hover:bg-indigo-50 hover:border-indigo-300">
              Cancel
            </Button>
            <Button
              onClick={() => reason.trim() && onConfirm(reason)}
              disabled={!reason.trim()}
              className="flex-1 bg-gradient-to-r from-red-500 to-pink-600 text-white hover:from-red-600 hover:to-pink-700 shadow-lg shadow-red-500/25 hover:scale-105 transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              Reject Fort
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─── Fort Card ────────────────────────────────────────────────────────────────
function FortReviewCard({ fort, onApprove, onReject, isProcessing, showActions }) {
  const type = fortTypeColors[fort.fortType] || fortTypeColors.GENERAL;
  const status = statusConfig[fort.status] || statusConfig.PENDING;

  return (
    <Card className={`group relative border border-indigo-100 bg-white/90 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-xl overflow-hidden ${isProcessing ? "opacity-50 pointer-events-none" : ""}`}>
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/0 to-pink-50/0 group-hover:from-indigo-50/40 group-hover:to-pink-50/20 transition-all duration-300 pointer-events-none" />
      <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="relative p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-500/25 group-hover:scale-110 transition-transform duration-300">
              {(fort.displayName || fort.name).charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base leading-tight">{fort.displayName || fort.name}</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                by <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent font-medium">{fort.creatorName}</span>
                {" · "}{timeAgo(fort.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${type.bg} ${type.text}`}>{type.label}</span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap ${status.bg} ${status.text}`}>{status.label}</span>
          </div>
        </div>

        <p className="text-sm text-gray-600 leading-relaxed mb-4 line-clamp-2">{fort.description}</p>

        <div className="flex items-center gap-4 mb-4 text-xs text-gray-400">
          <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {fort.memberCount ?? 0} members</span>
          <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" /> {fort.postCount ?? 0} posts</span>
        </div>

        {/* Only show approve/reject on pending forts */}
        {showActions && fort.status === "PENDING" && (
          <div className="flex gap-2">
            <Button
              onClick={() => onApprove(fort.id)}
              className="flex-1 h-10 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-semibold shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:scale-105 transition-all duration-300 text-sm gap-1.5"
            >
              <CheckCircle className="h-4 w-4" /> Approve
            </Button>
            <Button
              onClick={() => onReject(fort)}
              variant="outline"
              className="flex-1 h-10 border-2 border-red-200 text-red-500 hover:bg-red-50 hover:border-red-300 font-semibold transition-all duration-300 text-sm gap-1.5"
            >
              <XCircle className="h-4 w-4" /> Reject
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <Card className="border border-indigo-100 overflow-hidden animate-pulse">
      <div className="h-1 w-full bg-gradient-to-r from-indigo-200 via-purple-200 to-pink-200" />
      <div className="p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-indigo-100" />
          <div className="space-y-1.5 flex-1">
            <div className="h-4 bg-indigo-100 rounded-lg w-2/3" />
            <div className="h-3 bg-gray-100 rounded-lg w-1/3" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-3 bg-gray-100 rounded-lg w-full" />
          <div className="h-3 bg-gray-100 rounded-lg w-4/5" />
        </div>
        <div className="flex gap-2 pt-1">
          <div className="flex-1 h-10 bg-indigo-100 rounded-lg" />
          <div className="flex-1 h-10 bg-red-50 rounded-lg" />
        </div>
      </div>
    </Card>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-semibold ${type === "success" ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-indigo-500/25" : "bg-gradient-to-r from-red-500 to-pink-600 shadow-red-500/25"}`}>
      {type === "success" ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
      {message}
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100 text-xs">✕</button>
    </div>
  );
}

// ─── Status Tabs ──────────────────────────────────────────────────────────────
const STATUS_TABS = [
  { key: null,       label: "All Forts",  icon: LayoutGrid },
  { key: "PENDING",  label: "Pending",    icon: Clock },
  { key: "APPROVED", label: "Approved",   icon: CheckCircle },
  { key: "REJECTED", label: "Rejected",   icon: XCircle },
];

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminFortsPage() {
  const [forts, setForts] = useState([]);
  const [stats, setStats] = useState({ totalPending: 0, approvedToday: 0, rejectedToday: 0, totalApproved: 0, totalRejected: 0 });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [processing, setProcessing] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState("PENDING");
  const [pagination, setPagination] = useState({ page: 0, totalPages: 1 });

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fortService.getAdminStats();
      setStats(res.data);
    } catch (err) {
      console.error("Stats error:", err);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadForts = useCallback(async (status, page = 0) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fortService.getAdminForts({ status: status || undefined, page, size: 20 });
      const pageData = res.data;
      setForts(pageData.content);
      setPagination({ page: pageData.number, totalPages: pageData.totalPages });
    } catch (err) {
      console.error("loadForts error:", err);
      setError("Failed to load forts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadForts(activeTab === "ALL" ? null : activeTab, 0);
  }, [activeTab, loadForts]);

  async function handleApprove(fortId) {
    setProcessing(fortId);
    try {
      await fortService.approveFort(fortId);
      setForts((prev) => prev.filter((f) => f.id !== fortId));
      setToast({ message: "Fort approved!", type: "success" });
      loadStats();
    } catch {
      setToast({ message: "Failed to approve fort.", type: "error" });
    } finally {
      setProcessing(null);
    }
  }

  async function handleRejectConfirm(reason) {
    const fort = rejectTarget;
    setRejectTarget(null);
    setProcessing(fort.id);
    try {
      await fortService.rejectFort(fort.id, reason);
      setForts((prev) => prev.filter((f) => f.id !== fort.id));
      setToast({ message: `"${fort.displayName || fort.name}" rejected.`, type: "error" });
      loadStats();
    } catch {
      setToast({ message: "Failed to reject fort.", type: "error" });
    } finally {
      setProcessing(null);
    }
  }

  function handleRefresh() {
    loadStats();
    loadForts(activeTab === "ALL" ? null : activeTab, pagination.page);
  }

  return (
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      {rejectTarget && <RejectModal fort={rejectTarget} onConfirm={handleRejectConfirm} onCancel={() => setRejectTarget(null)} />}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <main className="flex-1">
        {/* Hero header */}
        <section className="relative overflow-hidden px-4 pb-10 pt-12 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[400px] w-[400px] rounded-full bg-gradient-to-br from-indigo-400/20 via-purple-400/15 to-pink-400/10 blur-3xl" />
            <div className="absolute bottom-[-20%] left-[-10%] h-[400px] w-[400px] rounded-full bg-gradient-to-br from-blue-400/20 via-indigo-400/15 to-purple-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200/50 bg-indigo-50/50 px-4 py-1.5 text-xs font-medium text-indigo-700 backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-indigo-500" />
              Admin Dashboard
            </div>

            <div className="flex items-end justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
                  <span className="block">Fort</span>
                  <span className="block bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">Management</span>
                </h1>
                <p className="mt-2 text-lg text-gray-600">Review, approve and manage all community forts</p>
              </div>
              <Button onClick={handleRefresh} variant="outline" className="h-11 border-2 border-indigo-200 bg-white px-6 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 transition-all duration-300 gap-2">
                <RefreshCw className="h-4 w-4" /> Refresh
              </Button>
            </div>

            {/* Real stats from backend */}
            <div className="mt-8 flex items-center gap-6 flex-wrap">
              {[
                { label: "Pending Review",  value: stats.totalPending,   gradient: "from-indigo-600 to-purple-600" },
                { label: "Approved Today",  value: stats.approvedToday,  gradient: "from-purple-600 to-pink-600" },
                { label: "Rejected Today",  value: stats.rejectedToday,  gradient: "from-red-500 to-pink-600" },
                { label: "Total Approved",  value: stats.totalApproved,  gradient: "from-green-500 to-teal-600" },
                { label: "Total Rejected",  value: stats.totalRejected,  gradient: "from-orange-500 to-red-500" },
              ].map((stat, i, arr) => (
                <div key={stat.label} className="flex items-center gap-6">
                  <div className="text-center">
                    <div className={`text-3xl font-bold bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                      {statsLoading ? "—" : stat.value}
                    </div>
                    <div className="text-sm text-gray-600">{stat.label}</div>
                  </div>
                  {i < arr.length - 1 && <div className="h-12 w-px bg-gradient-to-b from-transparent via-indigo-200 to-transparent" />}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Content section */}
        <section className="relative border-t border-indigo-100 bg-gradient-to-b from-white via-indigo-50/20 to-purple-50/20 px-4 py-10 sm:px-6 lg:px-8 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/4 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-200/15 to-purple-200/15 blur-3xl" />
            <div className="absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-gradient-to-br from-purple-200/15 to-pink-200/15 blur-3xl" />
          </div>

          <div className="relative mx-auto max-w-7xl">
            {/* Status tabs */}
            <div className="flex gap-2 mb-8 overflow-x-auto pb-1">
              {STATUS_TABS.map(({ key, label, icon: Icon }) => {
                const isActive = activeTab === (key ?? "ALL");
                return (
                  <button
                    key={key ?? "ALL"}
                    onClick={() => setActiveTab(key ?? "ALL")}
                    className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
                      isActive
                        ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-lg shadow-indigo-500/25 scale-105"
                        : "bg-white border-2 border-indigo-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                    {key === "PENDING" && stats.totalPending > 0 && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${isActive ? "bg-white/20 text-white" : "bg-amber-100 text-amber-700"}`}>
                        {stats.totalPending}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Error */}
            {error && (
              <Card className="mb-6 border border-red-200 bg-red-50/50 p-4 flex items-center justify-between">
                <p className="text-sm text-red-600 font-medium">{error}</p>
                <Button variant="outline" onClick={handleRefresh} className="text-xs border-red-200 text-red-500 hover:bg-red-50">Retry</Button>
              </Card>
            )}

            {/* Grid */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {loading ? (
                [1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)
              ) : forts.length > 0 ? (
                forts.map((fort) => (
                  <FortReviewCard
                    key={fort.id}
                    fort={fort}
                    onApprove={handleApprove}
                    onReject={setRejectTarget}
                    isProcessing={processing === fort.id}
                    showActions={activeTab === "PENDING" || activeTab === "ALL"}
                  />
                ))
              ) : (
                <div className="col-span-3 py-20 text-center">
                  <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                    <CheckCircle className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">
                    {activeTab === "PENDING" ? "All caught up!" : "No forts found"}
                  </h3>
                  <p className="text-gray-500">
                    {activeTab === "PENDING" ? "No pending forts to review." : `No ${activeTab?.toLowerCase() ?? ""} forts yet.`}
                  </p>
                </div>
              )}
            </div>

            {/* Pagination */}
            {!loading && pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-10">
                <Button variant="outline" disabled={pagination.page === 0} onClick={() => loadForts(activeTab === "ALL" ? null : activeTab, pagination.page - 1)} className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <span className="text-sm text-gray-500 font-medium">Page {pagination.page + 1} of {pagination.totalPages}</span>
                <Button variant="outline" disabled={pagination.page + 1 >= pagination.totalPages} onClick={() => loadForts(activeTab === "ALL" ? null : activeTab, pagination.page + 1)} className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}