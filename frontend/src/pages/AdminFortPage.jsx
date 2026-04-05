import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle, XCircle, RefreshCw, Clock, ChevronLeft, ChevronRight,
  BookOpen, Users, Sparkles, LayoutGrid, Flag, ShieldAlert,
  AlertTriangle, Ban, UserCheck, Search
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import fortService from "../services/fortService";
import AdminLayout from './AdminLayout';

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

const reportStatusConfig = {
  PENDING:  { bg: "bg-amber-100",  text: "text-amber-700",  label: "Pending" },
  RESOLVED: { bg: "bg-green-100",  text: "text-green-700",  label: "Resolved" },
  DISMISSED:{ bg: "bg-gray-100",   text: "text-gray-600",   label: "Dismissed" },
};

const reportReasonLabels = {
  SPAM:           "Spam",
  HARASSMENT:     "Harassment",
  HATE_SPEECH:    "Hate speech",
  MISINFORMATION: "Misinformation",
  INAPPROPRIATE:  "Inappropriate",
  COPYRIGHT:      "Copyright",
  OTHER:          "Other",
};

function timeAgo(dateStr) {
  if (!dateStr) return "—";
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
              <button key={p} onClick={() => setReason(p)}
                className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-all duration-200 ${
                  reason === p
                    ? "bg-gradient-to-r from-red-500 to-pink-600 text-white border-transparent shadow-sm"
                    : "bg-white text-gray-600 border-indigo-200 hover:border-pink-300 hover:text-pink-600"
                }`}>
                {p}
              </button>
            ))}
          </div>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="Or write a custom reason..." rows={3}
            className="w-full border border-indigo-200 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-300 resize-none bg-white/80" />
          <div className="flex gap-3 mt-4">
            <Button variant="outline" onClick={onCancel} className="flex-1 border-2 border-indigo-200 text-gray-600 hover:bg-indigo-50">Cancel</Button>
            <Button onClick={() => reason.trim() && onConfirm(reason)} disabled={!reason.trim()}
              className="flex-1 bg-gradient-to-r from-red-500 to-pink-600 text-white hover:scale-105 transition-all disabled:opacity-40 disabled:hover:scale-100">
              Reject Fort
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─── Ban Modal ────────────────────────────────────────────────────────────────
function BanModal({ user, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const [permanent, setPermanent] = useState(false);
  const [durationDays, setDurationDays] = useState(7);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <Card className="relative w-full max-w-md border border-indigo-100 bg-white shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-red-400 via-pink-500 to-rose-500" />
        <div className="p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center">
              <Ban className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Platform Ban</h3>
              <p className="text-sm text-gray-500">{user?.userName || user?.email}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-2">Ban reason</label>
              <textarea value={reason} onChange={e => setReason(e.target.value)}
                placeholder="Reason for platform ban..." rows={3}
                className="w-full border border-indigo-200 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-300 resize-none" />
            </div>

            <div className="flex items-center gap-3">
              <input type="checkbox" id="permanent" checked={permanent}
                onChange={e => setPermanent(e.target.checked)}
                className="rounded border-indigo-300" />
              <label htmlFor="permanent" className="text-sm text-gray-700 font-medium">Permanent ban</label>
            </div>

            {!permanent && (
              <div>
                <label className="text-sm font-medium text-gray-700 block mb-2">Duration (days)</label>
                <input type="number" min={1} max={365} value={durationDays}
                  onChange={e => setDurationDays(Number(e.target.value))}
                  className="w-full border border-indigo-200 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-300" />
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-5">
            <Button variant="outline" onClick={onCancel} className="flex-1 border-2 border-indigo-200 text-gray-600">Cancel</Button>
            <Button onClick={() => reason.trim() && onConfirm({ reason, permanent, durationDays })}
              disabled={!reason.trim()}
              className="flex-1 bg-gradient-to-r from-red-500 to-pink-600 text-white hover:scale-105 transition-all disabled:opacity-40">
              Ban User
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─── Fort Card ────────────────────────────────────────────────────────────────
function FortReviewCard({ fort, onApprove, onReject, isProcessing, showActions }) {
  const type   = fortTypeColors[fort.fortType] || fortTypeColors.GENERAL;
  const status = statusConfig[fort.status]     || statusConfig.PENDING;
  return (
    <Card className={`group relative border border-indigo-100 bg-white/90 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-xl overflow-hidden ${isProcessing ? "opacity-50 pointer-events-none" : ""}`}>
      <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="relative p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-500/25 group-hover:scale-110 transition-transform">
              {(fort.displayName || fort.name).charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-base leading-tight">{fort.displayName || fort.name}</h3>
              <p className="text-xs text-gray-400 mt-0.5">by <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent font-medium">{fort.creatorName}</span>{" · "}{timeAgo(fort.createdAt)}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${type.bg} ${type.text}`}>{type.label}</span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${status.bg} ${status.text}`}>{status.label}</span>
          </div>
        </div>
        <p className="text-sm text-gray-600 leading-relaxed mb-4 line-clamp-2">{fort.description}</p>
        <div className="flex items-center gap-4 mb-4 text-xs text-gray-400">
          <span className="flex items-center gap-1"><Users className="h-3 w-3" />{fort.memberCount ?? 0} members</span>
          <span className="flex items-center gap-1"><BookOpen className="h-3 w-3" />{fort.postCount ?? 0} posts</span>
        </div>
        {showActions && fort.status === "PENDING" && (
          <div className="flex gap-2">
            <Button onClick={() => onApprove(fort.id)}
              className="flex-1 h-10 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all text-sm gap-1.5">
              <CheckCircle className="h-4 w-4" /> Approve
            </Button>
            <Button onClick={() => onReject(fort)} variant="outline"
              className="flex-1 h-10 border-2 border-red-200 text-red-500 hover:bg-red-50 hover:border-red-300 font-semibold transition-all text-sm gap-1.5">
              <XCircle className="h-4 w-4" /> Reject
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

// ─── Report Card ──────────────────────────────────────────────────────────────
function ReportCard({ report, onResolve, onDismiss, processing }) {
  const statusStyle = reportStatusConfig[report.status] || reportStatusConfig.PENDING;
  return (
    <Card className={`border border-indigo-100 bg-white/90 overflow-hidden transition-all duration-200 hover:shadow-md ${processing ? "opacity-50 pointer-events-none" : ""}`}>
      <div className="h-1 w-full bg-gradient-to-r from-orange-400 via-red-400 to-pink-500" />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center flex-shrink-0">
              <Flag className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {reportReasonLabels[report.reason] || report.reason}
              </p>
              <p className="text-xs text-gray-400">{timeAgo(report.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusStyle.bg} ${statusStyle.text}`}>
              {statusStyle.label}
            </span>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              report.reportType === 'POST'
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-purple-100 text-purple-700'
            }`}>
              {report.reportType}
            </span>
          </div>
        </div>

        <div className="space-y-2 mb-4">
          <div className="text-xs text-gray-500">
            <span className="font-medium text-gray-700">Reporter:</span>{" "}
            {report.reporterName || report.reporterEmail || "Anonymous"}
          </div>
          {report.targetTitle && (
            <div className="text-xs text-gray-500">
              <span className="font-medium text-gray-700">Content:</span>{" "}
              <span className="line-clamp-1">{report.targetTitle}</span>
            </div>
          )}
          {report.details && (
            <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2 mt-1">
              <span className="font-medium text-gray-700">Details:</span>{" "}
              {report.details}
            </div>
          )}
        </div>

        {report.status === "PENDING" && (
          <div className="flex gap-2">
            <Button onClick={() => onResolve(report.id)} size="sm"
              className="flex-1 h-8 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold hover:scale-105 transition-all gap-1">
              <CheckCircle className="h-3.5 w-3.5" /> Resolve
            </Button>
            <Button onClick={() => onDismiss(report.id)} size="sm" variant="outline"
              className="flex-1 h-8 border border-gray-200 text-gray-500 hover:bg-gray-50 text-xs font-semibold gap-1">
              <XCircle className="h-3.5 w-3.5" /> Dismiss
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

// ─── User Row ─────────────────────────────────────────────────────────────────
function UserRow({ ban, onUnban, processing }) {
  return (
    <div className={`flex items-center justify-between gap-4 p-4 rounded-xl border border-indigo-100 bg-white/80 hover:border-indigo-200 transition-all ${processing ? "opacity-50 pointer-events-none" : ""}`}>
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-red-400 to-pink-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
          {(ban.userName || ban.userEmail || "?").charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">
            {ban.userName || ban.userEmail}
          </p>
          <p className="text-xs text-gray-400 truncate">{ban.userEmail}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="text-right hidden sm:block">
          <p className="text-xs text-gray-500 line-clamp-1 max-w-[180px]">{ban.reason}</p>
          <p className="text-xs text-gray-400">
            {ban.isPermanent ? "Permanent" : `Until ${new Date(ban.expiresAt).toLocaleDateString()}`}
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-red-100 text-red-700 whitespace-nowrap">
          {ban.isPermanent ? "Permanent" : "Temp ban"}
        </span>
        <Button onClick={() => onUnban(ban.userId)} size="sm" variant="outline"
          className="h-8 border border-green-200 text-green-600 hover:bg-green-50 text-xs gap-1 whitespace-nowrap">
          <UserCheck className="h-3.5 w-3.5" /> Unban
        </Button>
      </div>
    </div>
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
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-semibold ${type === "success" ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-indigo-500/25" : "bg-gradient-to-r from-red-500 to-pink-600 shadow-red-500/25"}`}>
      {type === "success" ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
      {message}
      <button onClick={onClose} className="ml-1 opacity-70 hover:opacity-100 text-xs">✕</button>
    </div>
  );
}

// ─── Section Tabs (top level) ─────────────────────────────────────────────────
const SECTION_TABS = [
  { key: "FORTS",   label: "Fort Management", icon: LayoutGrid },
  { key: "REPORTS", label: "Reports",          icon: Flag },
  { key: "USERS",   label: "Banned Users",     icon: Ban },
];

// ─── Fort status tabs ─────────────────────────────────────────────────────────
const STATUS_TABS = [
  { key: "ALL",      label: "All Forts",  icon: LayoutGrid },
  { key: "PENDING",  label: "Pending",    icon: Clock },
  { key: "APPROVED", label: "Approved",   icon: CheckCircle },
  { key: "REJECTED", label: "Rejected",   icon: XCircle },
];

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminFortsPage() {
  // ── Section ────────────────────────────────────────────────────────────────
  const [section, setSection] = useState("FORTS");

  // ── Fort state ─────────────────────────────────────────────────────────────
  const [forts, setForts]           = useState([]);
  const [stats, setStats]           = useState({ totalPending: 0, approvedToday: 0, rejectedToday: 0, totalApproved: 0, totalRejected: 0 });
  const [fortsLoading, setFortsLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [fortsError, setFortsError] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [processingFort, setProcessingFort] = useState(null);
  const [activeTab, setActiveTab]   = useState("PENDING");
  const [fortPagination, setFortPagination] = useState({ page: 0, totalPages: 1 });

  // ── Reports state ──────────────────────────────────────────────────────────
  const [reports, setReports]           = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportStatus, setReportStatus] = useState("PENDING");
  const [processingReport, setProcessingReport] = useState(null);
  const [reportPagination, setReportPagination] = useState({ page: 0, totalPages: 1 });

  // ── Users/Bans state ───────────────────────────────────────────────────────
  const [bans, setBans]               = useState([]);
  const [bansLoading, setBansLoading] = useState(false);
  const [processingBan, setProcessingBan] = useState(null);
  const [banTarget, setBanTarget]     = useState(null);
  const [userSearch, setUserSearch]   = useState("");

  // ── Shared ─────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => setToast({ message, type });

  // ── Fort loaders ───────────────────────────────────────────────────────────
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
    setFortsLoading(true);
    setFortsError(null);
    try {
      const res = await fortService.getAdminForts({ status: status === "ALL" ? undefined : status, page, size: 20 });
      const pageData = res.data;
      setForts(pageData.content);
      setFortPagination({ page: pageData.number, totalPages: pageData.totalPages });
    } catch {
      setFortsError("Failed to load forts.");
    } finally {
      setFortsLoading(false);
    }
  }, []);

  // ── Report loaders ─────────────────────────────────────────────────────────
  const loadReports = useCallback(async (status = "PENDING", page = 0) => {
    setReportsLoading(true);
    try {
      const res = await fortService.getAllReports(status, { page, size: 20 });
      const pageData = res.data;
      setReports(pageData.content || pageData || []);
      setReportPagination({
        page: pageData.number ?? 0,
        totalPages: pageData.totalPages ?? 1,
      });
    } catch {
      showToast("Failed to load reports", "error");
    } finally {
      setReportsLoading(false);
    }
  }, []);

  // ── Ban loaders ────────────────────────────────────────────────────────────
  const loadBans = useCallback(async () => {
    setBansLoading(true);
    try {
      const res = await fortService.getAllPlatformBans?.({ page: 0, size: 50 });
      setBans(res?.data?.content || res?.data || []);
    } catch {
      showToast("Failed to load banned users", "error");
    } finally {
      setBansLoading(false);
    }
  }, []);

  // ── Effects ────────────────────────────────────────────────────────────────
  useEffect(() => { loadStats(); }, [loadStats]);

  useEffect(() => {
    if (section === "FORTS") loadForts(activeTab, 0);
  }, [activeTab, section, loadForts]);

  useEffect(() => {
    if (section === "REPORTS") loadReports(reportStatus, 0);
  }, [reportStatus, section, loadReports]);

  useEffect(() => {
    if (section === "USERS") loadBans();
  }, [section, loadBans]);

  // ── Fort actions ───────────────────────────────────────────────────────────
  async function handleApprove(fortId) {
    setProcessingFort(fortId);
    try {
      await fortService.approveFort(fortId);
      setForts(prev => prev.filter(f => f.id !== fortId));
      showToast("Fort approved!");
      loadStats();
    } catch {
      showToast("Failed to approve fort", "error");
    } finally {
      setProcessingFort(null);
    }
  }

  async function handleRejectConfirm(reason) {
    const fort = rejectTarget;
    setRejectTarget(null);
    setProcessingFort(fort.id);
    try {
      await fortService.rejectFort(fort.id, reason);
      setForts(prev => prev.filter(f => f.id !== fort.id));
      showToast(`"${fort.displayName || fort.name}" rejected`, "error");
      loadStats();
    } catch {
      showToast("Failed to reject fort", "error");
    } finally {
      setProcessingFort(null);
    }
  }

  // ── Report actions ─────────────────────────────────────────────────────────
  async function handleResolveReport(reportId) {
    setProcessingReport(reportId);
    try {
      await fortService.resolveReport(reportId, { status: "RESOLVED" });
      setReports(prev => prev.filter(r => r.id !== reportId));
      showToast("Report resolved");
    } catch {
      showToast("Failed to resolve report", "error");
    } finally {
      setProcessingReport(null);
    }
  }

  async function handleDismissReport(reportId) {
    setProcessingReport(reportId);
    try {
      await fortService.resolveReport(reportId, { status: "DISMISSED" });
      setReports(prev => prev.filter(r => r.id !== reportId));
      showToast("Report dismissed");
    } catch {
      showToast("Failed to dismiss report", "error");
    } finally {
      setProcessingReport(null);
    }
  }

  // ── Ban actions ────────────────────────────────────────────────────────────
  async function handleBanConfirm({ reason, permanent, durationDays }) {
    const user = banTarget;
    setBanTarget(null);
    try {
      await fortService.platformBanUser(user.userId, {
        reason,
        isPermanent: permanent,
        durationDays: permanent ? null : durationDays,
      });
      showToast(`${user.userName || user.userEmail} banned`);
      loadBans();
    } catch {
      showToast("Failed to ban user", "error");
    }
  }

  async function handleUnban(userId) {
    setProcessingBan(userId);
    try {
      await fortService.platformUnbanUser(userId);
      setBans(prev => prev.filter(b => b.userId !== userId));
      showToast("User unbanned");
    } catch {
      showToast("Failed to unban user", "error");
    } finally {
      setProcessingBan(null);
    }
  }

  function handleRefresh() {
    loadStats();
    if (section === "FORTS")   loadForts(activeTab, 0);
    if (section === "REPORTS") loadReports(reportStatus, 0);
    if (section === "USERS")   loadBans();
  }

  const filteredBans = bans.filter(b =>
    !userSearch || (b.userName || b.userEmail || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <AdminLayout>
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      {rejectTarget && <RejectModal fort={rejectTarget} onConfirm={handleRejectConfirm} onCancel={() => setRejectTarget(null)} />}
      {banTarget    && <BanModal   user={banTarget}   onConfirm={handleBanConfirm}    onCancel={() => setBanTarget(null)} />}
      {toast        && <Toast {...toast} onClose={() => setToast(null)} />}

      <main className="flex-1">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden px-4 pb-10 pt-12 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[400px] w-[400px] rounded-full bg-gradient-to-br from-indigo-400/20 via-purple-400/15 to-pink-400/10 blur-3xl" />
            <div className="absolute bottom-[-20%] left-[-10%] h-[400px] w-[400px] rounded-full bg-gradient-to-br from-blue-400/20 via-indigo-400/15 to-purple-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200/50 bg-indigo-50/50 px-4 py-1.5 text-xs font-medium text-indigo-700 backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-indigo-500" /> Admin Dashboard
            </div>

            <div className="flex items-end justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
                  <span className="block">Admin</span>
                  <span className="block bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">Dashboard</span>
                </h1>
                <p className="mt-2 text-lg text-gray-600">Manage forts, reports and platform users</p>
              </div>
              <Button onClick={handleRefresh} variant="outline"
                className="h-11 border-2 border-indigo-200 bg-white px-6 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 transition-all gap-2">
                <RefreshCw className="h-4 w-4" /> Refresh
              </Button>
            </div>

            {/* Stats row */}
            <div className="mt-8 flex items-center gap-6 flex-wrap">
              {[
                { label: "Pending Review",  value: stats.totalPending,  gradient: "from-indigo-600 to-purple-600" },
                { label: "Approved Today",  value: stats.approvedToday, gradient: "from-purple-600 to-pink-600" },
                { label: "Rejected Today",  value: stats.rejectedToday, gradient: "from-red-500 to-pink-600" },
                { label: "Total Approved",  value: stats.totalApproved, gradient: "from-green-500 to-teal-600" },
                { label: "Total Rejected",  value: stats.totalRejected, gradient: "from-orange-500 to-red-500" },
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

        {/* ── Content ── */}
        <section className="relative border-t border-indigo-100 bg-gradient-to-b from-white via-indigo-50/20 to-purple-50/20 px-4 py-10 sm:px-6 lg:px-8">
          <div className="relative mx-auto max-w-7xl">

            {/* Section tabs */}
            <div className="flex gap-2 mb-8 overflow-x-auto pb-1">
              {SECTION_TABS.map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setSection(key)}
                  className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
                    section === key
                      ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-lg shadow-indigo-500/25 scale-105"
                      : "bg-white border-2 border-indigo-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600"
                  }`}>
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* ══ FORTS SECTION ══ */}
            {section === "FORTS" && (
              <>
                <div className="flex gap-2 mb-8 overflow-x-auto pb-1">
                  {STATUS_TABS.map(({ key, label, icon: Icon }) => (
                    <button key={key} onClick={() => setActiveTab(key)}
                      className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
                        activeTab === key
                          ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-lg shadow-indigo-500/25 scale-105"
                          : "bg-white border-2 border-indigo-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600"
                      }`}>
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                      {key === "PENDING" && stats.totalPending > 0 && (
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === key ? "bg-white/20 text-white" : "bg-amber-100 text-amber-700"}`}>
                          {stats.totalPending}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {fortsError && (
                  <Card className="mb-6 border border-red-200 bg-red-50/50 p-4 flex items-center justify-between">
                    <p className="text-sm text-red-600 font-medium">{fortsError}</p>
                    <Button variant="outline" onClick={handleRefresh} className="text-xs border-red-200 text-red-500">Retry</Button>
                  </Card>
                )}

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {fortsLoading
                    ? [1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)
                    : forts.length > 0
                      ? forts.map(fort => (
                          <FortReviewCard key={fort.id} fort={fort}
                            onApprove={handleApprove} onReject={setRejectTarget}
                            isProcessing={processingFort === fort.id}
                            showActions={activeTab === "PENDING" || activeTab === "ALL"} />
                        ))
                      : (
                        <div className="col-span-3 py-20 text-center">
                          <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                            <CheckCircle className="h-8 w-8 text-white" />
                          </div>
                          <h3 className="text-xl font-bold text-gray-900 mb-1">
                            {activeTab === "PENDING" ? "All caught up!" : "No forts found"}
                          </h3>
                          <p className="text-gray-500">
                            {activeTab === "PENDING" ? "No pending forts to review." : `No ${activeTab.toLowerCase()} forts yet.`}
                          </p>
                        </div>
                      )
                  }
                </div>

                {!fortsLoading && fortPagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-10">
                    <Button variant="outline" disabled={fortPagination.page === 0}
                      onClick={() => loadForts(activeTab, fortPagination.page - 1)}
                      className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </Button>
                    <span className="text-sm text-gray-500 font-medium">
                      Page {fortPagination.page + 1} of {fortPagination.totalPages}
                    </span>
                    <Button variant="outline" disabled={fortPagination.page + 1 >= fortPagination.totalPages}
                      onClick={() => loadForts(activeTab, fortPagination.page + 1)}
                      className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}

            {/* ══ REPORTS SECTION ══ */}
            {section === "REPORTS" && (
              <>
                <div className="flex gap-2 mb-8 overflow-x-auto pb-1">
                  {["PENDING", "RESOLVED", "DISMISSED"].map(s => (
                    <button key={s} onClick={() => setReportStatus(s)}
                      className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${
                        reportStatus === s
                          ? "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-lg scale-105"
                          : "bg-white border-2 border-indigo-200 text-gray-600 hover:border-indigo-300 hover:text-indigo-600"
                      }`}>
                      {s.charAt(0) + s.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>

                {reportsLoading ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
                  </div>
                ) : reports.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {reports.map(report => (
                      <ReportCard key={report.id} report={report}
                        onResolve={handleResolveReport}
                        onDismiss={handleDismissReport}
                        processing={processingReport === report.id} />
                    ))}
                  </div>
                ) : (
                  <div className="py-20 text-center">
                    <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center shadow-lg">
                      <CheckCircle className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-1">No {reportStatus.toLowerCase()} reports</h3>
                    <p className="text-gray-500">
                      {reportStatus === "PENDING" ? "No reports waiting for review." : `No ${reportStatus.toLowerCase()} reports found.`}
                    </p>
                  </div>
                )}

                {!reportsLoading && reportPagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-10">
                    <Button variant="outline" disabled={reportPagination.page === 0}
                      onClick={() => loadReports(reportStatus, reportPagination.page - 1)}
                      className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </Button>
                    <span className="text-sm text-gray-500 font-medium">
                      Page {reportPagination.page + 1} of {reportPagination.totalPages}
                    </span>
                    <Button variant="outline" disabled={reportPagination.page + 1 >= reportPagination.totalPages}
                      onClick={() => loadReports(reportStatus, reportPagination.page + 1)}
                      className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}

            {/* ══ USERS / BANS SECTION ══ */}
            {section === "USERS" && (
              <>
                <div className="flex items-center gap-3 mb-6">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input type="text" placeholder="Search banned users..."
                      value={userSearch} onChange={e => setUserSearch(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-indigo-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-indigo-400 bg-white" />
                  </div>
                  <div className="text-sm text-gray-500 font-medium">
                    {filteredBans.length} banned {filteredBans.length === 1 ? "user" : "users"}
                  </div>
                </div>

                {bansLoading ? (
                  <div className="space-y-3">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
                    ))}
                  </div>
                ) : filteredBans.length > 0 ? (
                  <div className="space-y-3">
                    {filteredBans.map(ban => (
                      <UserRow key={ban.userId} ban={ban}
                        onUnban={handleUnban}
                        processing={processingBan === ban.userId} />
                    ))}
                  </div>
                ) : (
                  <div className="py-20 text-center">
                    <div className="mx-auto mb-4 h-16 w-16 rounded-2xl bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center shadow-lg">
                      <Users className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-1">
                      {userSearch ? "No users match your search" : "No banned users"}
                    </h3>
                    <p className="text-gray-500">
                      {userSearch ? "Try a different search term." : "No platform bans have been issued yet."}
                    </p>
                  </div>
                )}
              </>
            )}

          </div>
        </section>
      </main>
    </div>
    </AdminLayout>
  );
}