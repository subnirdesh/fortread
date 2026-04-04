import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Flag, Shield, Ban, BookOpen, ClipboardList,
  ChevronLeft, ChevronRight, CheckCircle, XCircle, AlertTriangle,
  Clock, Users, Sparkles, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import fortService from '../services/fortService';

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000);
  const intervals = { y: 31536000, mo: 2592000, d: 86400, h: 3600, m: 60 };
  for (const [u, v] of Object.entries(intervals)) {
    const i = Math.floor(s / v);
    if (i >= 1) return `${i}${u} ago`;
  }
  return 'just now';
}

const REASON_LABELS = {
  SPAM: 'Spam', HATE_SPEECH: 'Hate speech', SPOILERS: 'Spoilers',
  MISINFORMATION: 'Misinformation', HARASSMENT: 'Harassment',
  OFF_TOPIC: 'Off topic', OTHER: 'Other',
};

const STATUS_COLORS = {
  OPEN: 'bg-amber-100 text-amber-700',
  UNDER_REVIEW: 'bg-blue-100 text-blue-700',
  RESOLVED: 'bg-green-100 text-green-700',
  DISMISSED: 'bg-gray-100 text-gray-600',
};

const ACTION_COLORS = {
  REMOVE_POST: 'text-red-500', REMOVE_COMMENT: 'text-red-500',
  LOCK_POST: 'text-amber-600', PIN_POST: 'text-green-600',
  WARN_USER: 'text-amber-600', STRIKE_USER: 'text-orange-600',
  BAN_USER_FROM_FORT: 'text-red-600', UNBAN_USER_FROM_FORT: 'text-green-600',
  DISMISS_REPORT: 'text-gray-500', RESOLVE_REPORT: 'text-green-600',
  APPOINT_MODERATOR: 'text-purple-600', REMOVE_MODERATOR: 'text-gray-600',
};

// ─── Resolve Modal ────────────────────────────────────────────────────────────
function ResolveModal({ report, onConfirm, onCancel }) {
  const [status, setStatus] = useState('RESOLVED');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    setSubmitting(true);
    try {
      await onConfirm(report.id, { status, resolutionNote: note });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <Card className="relative w-full max-w-md border border-indigo-100 bg-white shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
        <div className="p-6">
          <h3 className="font-bold text-gray-900 text-lg mb-1">Resolve Report</h3>
          <p className="text-sm text-gray-500 mb-4">Report #{report.id} — {REASON_LABELS[report.reason]}</p>

          <div className="flex gap-2 mb-4">
            {['RESOLVED', 'DISMISSED'].map(s => (
              <button key={s} onClick={() => setStatus(s)}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold border transition-all ${
                  status === s
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-transparent'
                    : 'border-indigo-200 text-gray-600 hover:bg-indigo-50'
                }`}>
                {s === 'RESOLVED' ? '✓ Resolve' : '✕ Dismiss'}
              </button>
            ))}
          </div>

          <textarea value={note} onChange={e => setNote(e.target.value)}
            placeholder="Resolution note (optional)..."
            rows={3}
            className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-sm text-gray-700 bg-white resize-none focus:outline-none focus:ring-2 focus:ring-indigo-300 mb-4 placeholder:text-gray-400" />

          <div className="flex gap-3">
            <Button variant="outline" onClick={onCancel} className="flex-1 border-2 border-gray-200">Cancel</Button>
            <Button onClick={handleConfirm} disabled={submitting}
              className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-lg hover:scale-105 transition-all duration-300">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm'}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ModDashboardPage() {
  const { fortName } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('reports');
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [bans, setBans] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportStatus, setReportStatus] = useState('OPEN');
  const [resolveTarget, setResolveTarget] = useState(null);
  const [pagination, setPagination] = useState({ page: 0, totalPages: 1 });

  const loadStats = useCallback(async () => {
    try {
      const res = await fortService.getModStats(fortName);
      setStats(res.data);
    } catch { /* silent */ }
  }, [fortName]);

  const loadTabData = useCallback(async (tab, page = 0) => {
    setLoading(true);
    try {
      if (tab === 'reports') {
        const res = await fortService.getFortReports(fortName, reportStatus, { page, size: 20 });
        setReports(res.data?.content || []);
        setPagination({ page: res.data?.number || 0, totalPages: res.data?.totalPages || 1 });
      } else if (tab === 'bans') {
        const res = await fortService.getFortBans(fortName, { page, size: 20 });
        setBans(res.data?.content || []);
        setPagination({ page: res.data?.number || 0, totalPages: res.data?.totalPages || 1 });
      } else if (tab === 'audit') {
        const res = await fortService.getAuditLog(fortName, { page, size: 20 });
        setAuditLog(res.data?.content || []);
        setPagination({ page: res.data?.number || 0, totalPages: res.data?.totalPages || 1 });
      }
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [fortName, reportStatus]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadTabData(activeTab, 0); }, [activeTab, reportStatus]);

  async function handleResolve(reportId, data) {
    try {
      await fortService.resolveReport(reportId, data);
      toast.success('Report ' + data.status.toLowerCase());
      setResolveTarget(null);
      loadStats();
      loadTabData('reports', 0);
    } catch {
      toast.error('Failed to resolve report');
    }
  }

  async function handleUnban(userId) {
    try {
      await fortService.unbanUser(fortName, userId);
      toast.success('User unbanned');
      loadTabData('bans', 0);
    } catch {
      toast.error('Failed to unban');
    }
  }

  const TABS = [
    { key: 'reports', label: 'Reports', icon: Flag, badge: stats?.openReports },
    { key: 'bans', label: 'Bans', icon: Ban, badge: stats?.activeBans },
    { key: 'audit', label: 'Audit Log', icon: ClipboardList },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      {resolveTarget && (
        <ResolveModal report={resolveTarget}
          onConfirm={handleResolve}
          onCancel={() => setResolveTarget(null)} />
      )}
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-8 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[400px] w-[400px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-7xl">
            <Button onClick={() => navigate(`/forts/${fortName}`)} variant="ghost"
              className="mb-4 gap-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold rounded-lg">
              <ArrowLeft className="h-4 w-4" /> Back to Fort
            </Button>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200/50 bg-indigo-50/50 px-4 py-1.5 text-xs font-medium text-indigo-700">
              <Shield className="h-3 w-3 text-indigo-500" /> Moderator Dashboard
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 mb-2">
              <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                {fortName}
              </span>
            </h1>

            {/* Stats */}
            {stats && (
              <div className="mt-6 flex items-center gap-6 flex-wrap">
                {[
                  { label: 'Open Reports', value: stats.openReports, gradient: 'from-amber-500 to-orange-500' },
                  { label: 'Urgent', value: stats.urgentReports, gradient: 'from-red-500 to-pink-600' },
                  { label: 'Active Bans', value: stats.activeBans, gradient: 'from-purple-600 to-indigo-600' },
                  { label: 'Members', value: stats.totalMembers, gradient: 'from-indigo-600 to-purple-600' },
                ].map((s, i, arr) => (
                  <div key={s.label} className="flex items-center gap-6">
                    <div className="text-center">
                      <div className={`text-3xl font-bold bg-gradient-to-r ${s.gradient} bg-clip-text text-transparent`}>{s.value}</div>
                      <div className="text-sm text-gray-600">{s.label}</div>
                    </div>
                    {i < arr.length - 1 && <div className="h-12 w-px bg-gradient-to-b from-transparent via-indigo-200 to-transparent" />}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Content */}
        <section className="relative border-t border-indigo-100 bg-gradient-to-b from-white via-indigo-50/20 to-purple-50/20 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">

            {/* Tabs */}
            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              {TABS.map(({ key, label, icon: Icon, badge }) => (
                <button key={key} onClick={() => { setActiveTab(key); }}
                  className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
                    activeTab === key
                      ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-lg shadow-indigo-500/25 scale-105'
                      : 'bg-white border-2 border-indigo-200 text-gray-600 hover:border-indigo-300'
                  }`}>
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                  {badge > 0 && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                      activeTab === key ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'
                    }`}>{badge}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div>
                <div className="flex gap-2 mb-4">
                  {['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'].map(s => (
                    <button key={s} onClick={() => setReportStatus(s)}
                      className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        reportStatus === s
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-white border border-indigo-200 text-gray-600 hover:border-indigo-300'
                      }`}>
                      {s.replace('_', ' ')}
                    </button>
                  ))}
                </div>

                {loading ? (
                  <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>
                ) : reports.length === 0 ? (
                  <div className="text-center py-16">
                    <CheckCircle className="h-12 w-12 text-indigo-300 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-gray-700 mb-1">No {reportStatus.toLowerCase()} reports</h3>
                    <p className="text-gray-400 text-sm">Your community is behaving well!</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reports.map(report => (
                      <Card key={report.id} className="border border-indigo-100 bg-white/90 overflow-hidden hover:shadow-md transition-all">
                        <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
                        <div className="p-4 flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[report.status]}`}>
                                {report.status}
                              </span>
                              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700">
                                {REASON_LABELS[report.reason]}
                              </span>
                              <span className="text-xs text-gray-400">{report.reportType}</span>
                              {report.priorityScore >= 5 && (
                                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-100 text-red-600 flex items-center gap-1">
                                  <AlertTriangle className="h-3 w-3" /> Urgent
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-700 mb-1">
                              Reported by <span className="font-medium text-indigo-600">u/{report.reporterName}</span>
                              {' · '}{timeAgo(report.createdAt)}
                              {' · '}Priority: <span className="font-bold">{report.priorityScore}</span>
                            </p>
                            {report.description && (
                              <p className="text-sm text-gray-500 italic">"{report.description}"</p>
                            )}
                            {report.resolutionNote && (
                              <p className="text-sm text-gray-500 mt-1">Note: {report.resolutionNote}</p>
                            )}
                          </div>
                          {report.status === 'OPEN' || report.status === 'UNDER_REVIEW' ? (
                            <Button size="sm" onClick={() => setResolveTarget(report)}
                              className="h-8 text-xs bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-md hover:scale-105 transition-all flex-shrink-0">
                              Review
                            </Button>
                          ) : (
                            <span className="text-xs text-gray-400 flex-shrink-0">
                              by {report.resolvedByName}
                            </span>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bans Tab */}
            {activeTab === 'bans' && (
              <div>
                {loading ? (
                  <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}</div>
                ) : bans.length === 0 ? (
                  <div className="text-center py-16">
                    <Users className="h-12 w-12 text-indigo-300 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-gray-700 mb-1">No active bans</h3>
                    <p className="text-gray-400 text-sm">No users are currently banned from this fort</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {bans.map(ban => (
                      <Card key={ban.id} className="border border-indigo-100 bg-white/90 overflow-hidden">
                        <div className="p-4 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-red-400 to-pink-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                              {ban.userName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-800 text-sm">u/{ban.userName}</p>
                              <p className="text-xs text-gray-500">
                                Banned by {ban.bannedByName} · {timeAgo(ban.createdAt)}
                                {ban.expiresAt && ` · Expires ${new Date(ban.expiresAt).toLocaleDateString()}`}
                              </p>
                              <p className="text-xs text-gray-500 italic mt-0.5">"{ban.reason}"</p>
                            </div>
                          </div>
                          <Button size="sm" variant="outline"
                            onClick={() => handleUnban(ban.userId)}
                            className="h-8 text-xs border-green-200 text-green-600 hover:bg-green-50 flex-shrink-0">
                            Unban
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Audit Log Tab */}
            {activeTab === 'audit' && (
              <div>
                {loading ? (
                  <div className="space-y-2">{[1,2,3,4].map(i => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}</div>
                ) : auditLog.length === 0 ? (
                  <div className="text-center py-16">
                    <ClipboardList className="h-12 w-12 text-indigo-300 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-gray-700">No actions yet</h3>
                  </div>
                ) : (
                  <Card className="border border-indigo-100 bg-white/90 overflow-hidden">
                    <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
                    <div className="divide-y divide-indigo-50">
                      {auditLog.map(action => (
                        <div key={action.id} className="px-4 py-3 flex items-center gap-3 text-sm">
                          <span className={`font-semibold text-xs ${ACTION_COLORS[action.actionType] || 'text-gray-600'}`}>
                            {action.actionType.replace(/_/g, ' ')}
                          </span>
                          <span className="text-gray-500">by <span className="text-indigo-600 font-medium">u/{action.performedByName}</span></span>
                          <span className="text-gray-400 text-xs italic flex-1">— {action.reason}</span>
                          <span className="text-gray-300 text-xs whitespace-nowrap">{timeAgo(action.createdAt)}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </div>
            )}

            {/* Pagination */}
            {!loading && pagination.totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-8">
                <Button variant="outline" disabled={pagination.page === 0}
                  onClick={() => loadTabData(activeTab, pagination.page - 1)}
                  className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Button>
                <span className="text-sm text-gray-500">Page {pagination.page + 1} of {pagination.totalPages}</span>
                <Button variant="outline" disabled={pagination.page + 1 >= pagination.totalPages}
                  onClick={() => loadTabData(activeTab, pagination.page + 1)}
                  className="border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 disabled:opacity-40 gap-1">
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

