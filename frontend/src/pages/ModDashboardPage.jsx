import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Flag, Shield, Ban, BookOpen, ClipboardList,
  ChevronLeft, ChevronRight, CheckCircle, XCircle,
  AlertTriangle, Users, Loader2, X
} from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import fortService from '../services/fortService';

/* ═══════════════════════════════════════════════
   fortread — ModDashboardPage
   Design language: ink / cream / terracotta
   Fonts: Playfair Display + DM Sans
════════════════════════════════════════════════ */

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

const STATUS_META = {
  OPEN:         { color: '#b07a20', bg: 'rgba(196,154,60,.12)'  },
  UNDER_REVIEW: { color: '#2a6a9a', bg: 'rgba(42,106,154,.1)'   },
  RESOLVED:     { color: '#3a7a4a', bg: 'rgba(58,122,74,.1)'    },
  DISMISSED:    { color: '#7a6e62', bg: 'rgba(122,110,98,.1)'   },
};

const ACTION_COLORS = {
  REMOVE_POST: '#a04e3b',  REMOVE_COMMENT: '#a04e3b',
  LOCK_POST: '#b07a20',    PIN_POST: '#3a7a4a',
  WARN_USER: '#b07a20',    STRIKE_USER: '#b05a20',
  BAN_USER_FROM_FORT: '#a04e3b', UNBAN_USER_FROM_FORT: '#3a7a4a',
  DISMISS_REPORT: '#7a6e62', RESOLVE_REPORT: '#3a7a4a',
  APPOINT_MODERATOR: '#7c5cbf', REMOVE_MODERATOR: '#7a6e62',
};

/* ── Shared helpers ─────────────────────────── */
const pill = (color, bg, extra = {}) => ({
  display: 'inline-block', padding: '3px 10px', borderRadius: 20,
  fontSize: 11, fontWeight: 600, letterSpacing: '0.04em',
  color, background: bg, border: `1px solid ${color}28`,
  fontFamily: "'DM Sans', sans-serif",
  ...extra,
});

const inputBase = (focused, name) => ({
  width: '100%', padding: '10px 14px', fontSize: 13,
  fontFamily: "'DM Sans', sans-serif", color: '#1a1612', background: '#fff',
  border: `1px solid ${focused === name ? '#c0614a' : 'rgba(26,22,18,.15)'}`,
  borderRadius: 6, outline: 'none', lineHeight: 1.5,
  boxShadow: focused === name ? '0 0 0 3px rgba(192,97,74,.1)' : 'none',
  transition: 'border-color .2s, box-shadow .2s',
});

/* ── Skeleton ────────────────────────────────── */
function Skeleton({ h = 80 }) {
  return (
    <div style={{ height: h, borderRadius: 8, background: 'rgba(26,22,18,.06)', animation: 'pulse 1.4s ease-in-out infinite' }} />
  );
}

/* ── Resolve Modal ───────────────────────────── */
function ResolveModal({ report, onConfirm, onCancel }) {
  const [status,     setStatus]     = useState('RESOLVED');
  const [note,       setNote]       = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [focused,    setFocused]    = useState(null);

  async function handleConfirm() {
    setSubmitting(true);
    try { await onConfirm(report.id, { status, resolutionNote: note }); }
    finally { setSubmitting(false); }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(26,22,18,.55)', backdropFilter: 'blur(4px)' }} onClick={onCancel} />
      <div style={{
        position: 'relative', width: '100%', maxWidth: 460,
        background: '#f5f0e8', borderRadius: 12, overflow: 'hidden',
        border: '1px solid rgba(26,22,18,.12)',
        boxShadow: '0 24px 80px rgba(26,22,18,.2)',
        fontFamily: "'DM Sans', sans-serif",
        animation: 'modalIn .2s ease',
      }}>
        {/* Header */}
        <div style={{ background: '#1a1612', padding: '20px 24px 18px', borderBottom: '1px solid rgba(255,255,255,.07)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, color: '#f5f0e8', margin: 0 }}>
                Resolve report
              </p>
              <p style={{ fontSize: 11, color: 'rgba(245,240,232,.4)', margin: '3px 0 0', fontStyle: 'italic' }}>
                #{report.id} — {REASON_LABELS[report.reason] || report.reason}
              </p>
            </div>
            <button onClick={onCancel} style={{ background: 'rgba(255,255,255,.08)', border: 'none', borderRadius: 5, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(245,240,232,.5)' }}>
              <X size={13} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Status picker */}
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { key: 'RESOLVED',  label: '✓ Resolve', color: '#3a7a4a', bg: 'rgba(58,122,74,.1)'  },
              { key: 'DISMISSED', label: '✕ Dismiss', color: '#7a6e62', bg: 'rgba(122,110,98,.1)' },
            ].map(s => (
              <button key={s.key} onClick={() => setStatus(s.key)} style={{
                flex: 1, padding: '10px', fontSize: 13, fontWeight: 500,
                color: status === s.key ? '#f5f0e8' : s.color,
                background: status === s.key ? '#1a1612' : s.bg,
                border: `1px solid ${status === s.key ? '#1a1612' : s.color + '40'}`,
                borderRadius: 6, cursor: 'pointer',
                fontFamily: "'DM Sans', sans-serif", transition: 'all .15s',
              }}>{s.label}</button>
            ))}
          </div>

          {/* Note */}
          <div>
            <label style={{ fontSize: 11, fontWeight: 500, color: '#7a6e62', letterSpacing: '0.06em', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
              Resolution note (optional)
            </label>
            <textarea value={note} onChange={e => setNote(e.target.value)}
              placeholder="Add a note about this resolution…" rows={3}
              onFocus={() => setFocused('note')} onBlur={() => setFocused(null)}
              style={{ ...inputBase(focused, 'note'), resize: 'none' }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onCancel} style={{ flex: 1, padding: '11px', fontSize: 13, color: '#7a6e62', background: '#fff', border: '1px solid rgba(26,22,18,.15)', borderRadius: 6, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif" }}>
              Cancel
            </button>
            <button onClick={handleConfirm} disabled={submitting} style={{
              flex: 1, padding: '11px', fontSize: 13, fontWeight: 500,
              color: '#f5f0e8', background: submitting ? '#c0b8b0' : '#1a1612',
              border: 'none', borderRadius: 6, cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              fontFamily: "'DM Sans', sans-serif", transition: 'background .2s',
            }}
              onMouseEnter={e => { if (!submitting) e.currentTarget.style.background = '#c0614a'; }}
              onMouseLeave={e => { if (!submitting) e.currentTarget.style.background = '#1a1612'; }}
            >
              {submitting ? <Loader2 size={13} style={{ animation: 'spin .8s linear infinite' }} /> : 'Confirm'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Tab bar ─────────────────────────────────── */
function TabBar({ tabs, active, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 6, marginBottom: 24, overflowX: 'auto', paddingBottom: 2 }}>
      {tabs.map(({ key, label, icon: Icon, badge }) => {
        const isActive = active === key;
        return (
          <button key={key} onClick={() => onChange(key)} style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '8px 16px', borderRadius: 5, whiteSpace: 'nowrap',
            fontSize: 13, fontWeight: isActive ? 500 : 400,
            color: isActive ? '#f5f0e8' : '#7a6e62',
            background: isActive ? '#1a1612' : '#fff',
            border: `1px solid ${isActive ? '#1a1612' : 'rgba(26,22,18,.12)'}`,
            borderLeft: isActive ? '3px solid #c0614a' : '3px solid transparent',
            cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
            transition: 'all .15s',
          }}
            onMouseEnter={e => { if (!isActive) { e.currentTarget.style.borderColor = 'rgba(26,22,18,.25)'; e.currentTarget.style.color = '#1a1612'; }}}
            onMouseLeave={e => { if (!isActive) { e.currentTarget.style.borderColor = 'rgba(26,22,18,.12)'; e.currentTarget.style.color = '#7a6e62'; }}}
          >
            <Icon size={13} />
            {label}
            {badge > 0 && (
              <span style={{
                fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 20,
                background: isActive ? 'rgba(192,97,74,.3)' : 'rgba(192,97,74,.12)',
                color: isActive ? '#f5f0e8' : '#c0614a',
              }}>{badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ── Status sub-tabs ─────────────────────────── */
function StatusTabs({ statuses, active, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 6, marginBottom: 20, flexWrap: 'wrap' }}>
      {statuses.map(s => {
        const m = STATUS_META[s] || STATUS_META.DISMISSED;
        const isActive = active === s;
        return (
          <button key={s} onClick={() => onChange(s)} style={{
            padding: '5px 14px', borderRadius: 20, fontSize: 11, fontWeight: 600,
            letterSpacing: '0.05em',
            color: isActive ? m.color : '#7a6e62',
            background: isActive ? m.bg : '#fff',
            border: `1px solid ${isActive ? m.color + '40' : 'rgba(26,22,18,.12)'}`,
            cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", transition: 'all .15s',
          }}>
            {s.replace('_', ' ')}
          </button>
        );
      })}
    </div>
  );
}

/* ── Pagination ──────────────────────────────── */
function Pagination({ page, totalPages, onPrev, onNext }) {
  if (totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 28, fontFamily: "'DM Sans', sans-serif" }}>
      <button onClick={onPrev} disabled={page === 0} style={{
        display: 'flex', alignItems: 'center', gap: 5, padding: '8px 16px',
        fontSize: 13, color: page === 0 ? '#c0b8b0' : '#1a1612',
        background: '#fff', border: '1px solid rgba(26,22,18,.12)', borderRadius: 5,
        cursor: page === 0 ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans', sans-serif",
      }}><ChevronLeft size={13} /> Prev</button>
      <span style={{ fontSize: 12, color: '#7a6e62' }}>Page {page + 1} of {totalPages}</span>
      <button onClick={onNext} disabled={page + 1 >= totalPages} style={{
        display: 'flex', alignItems: 'center', gap: 5, padding: '8px 16px',
        fontSize: 13, color: page + 1 >= totalPages ? '#c0b8b0' : '#1a1612',
        background: '#fff', border: '1px solid rgba(26,22,18,.12)', borderRadius: 5,
        cursor: page + 1 >= totalPages ? 'not-allowed' : 'pointer', fontFamily: "'DM Sans', sans-serif",
      }}>Next <ChevronRight size={13} /></button>
    </div>
  );
}

/* ── Empty state ─────────────────────────────── */
function Empty({ icon: Icon, heading, sub }) {
  return (
    <div style={{ padding: '64px 20px', textAlign: 'center' }}>
      <div style={{ width: 52, height: 52, borderRadius: 10, background: '#1a1612', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
        <Icon size={22} color='#c0614a' />
      </div>
      <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: '#1a1612', margin: '0 0 5px' }}>{heading}</p>
      {sub && <p style={{ fontSize: 13, color: '#7a6e62', margin: 0, fontWeight: 300 }}>{sub}</p>}
    </div>
  );
}

/* ── Stat card ───────────────────────────────── */
function StatCard({ label, value, accent }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid rgba(26,22,18,.08)',
      borderRadius: 8, padding: '14px 20px',
      borderLeft: `3px solid ${accent || '#c0614a'}`,
    }}>
      <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 26, fontWeight: 700, color: '#1a1612', margin: '0 0 3px', letterSpacing: '-0.02em' }}>{value ?? '—'}</p>
      <p style={{ fontSize: 10, color: '#7a6e62', margin: 0, letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 500 }}>{label}</p>
    </div>
  );
}

/* ══════════ MAIN PAGE ══════════ */
export default function ModDashboardPage() {
  const { fortName } = useParams();
  const navigate = useNavigate();

  const [activeTab,     setActiveTab]     = useState('reports');
  const [stats,         setStats]         = useState(null);
  const [reports,       setReports]       = useState([]);
  const [bans,          setBans]          = useState([]);
  const [auditLog,      setAuditLog]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [reportStatus,  setReportStatus]  = useState('OPEN');
  const [resolveTarget, setResolveTarget] = useState(null);
  const [pagination,    setPagination]    = useState({ page: 0, totalPages: 1 });

  const loadStats = useCallback(async () => {
    try { const r = await fortService.getModStats(fortName); setStats(r.data); } catch {}
  }, [fortName]);

  const loadTabData = useCallback(async (tab, page = 0) => {
    setLoading(true);
    try {
      if (tab === 'reports') {
        const r = await fortService.getFortReports(fortName, reportStatus, { page, size: 20 });
        setReports(r.data?.content || []);
        setPagination({ page: r.data?.number || 0, totalPages: r.data?.totalPages || 1 });
      } else if (tab === 'bans') {
        const r = await fortService.getFortBans(fortName, { page, size: 20 });
        setBans(r.data?.content || []);
        setPagination({ page: r.data?.number || 0, totalPages: r.data?.totalPages || 1 });
      } else if (tab === 'audit') {
        const r = await fortService.getAuditLog(fortName, { page, size: 20 });
        setAuditLog(r.data?.content || []);
        setPagination({ page: r.data?.number || 0, totalPages: r.data?.totalPages || 1 });
      }
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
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
    } catch { toast.error('Failed to resolve report'); }
  }

  async function handleUnban(userId) {
    try { await fortService.unbanUser(fortName, userId); toast.success('User unbanned'); loadTabData('bans', 0); }
    catch { toast.error('Failed to unban'); }
  }

  const TABS = [
    { key: 'reports', label: 'Reports',   icon: Flag,          badge: stats?.openReports },
    { key: 'bans',    label: 'Bans',      icon: Ban,           badge: stats?.activeBans  },
    { key: 'audit',   label: 'Audit Log', icon: ClipboardList                             },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root { --ink:#1a1612;--cream:#f5f0e8;--cream2:#ede6d6;--terra:#c0614a;--muted:#7a6e62;--bdr:rgba(26,22,18,.1); }
        body { background: var(--cream); font-family: 'DM Sans', sans-serif; -webkit-font-smoothing: antialiased; color: var(--ink); }
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes modalIn { from { opacity:0; transform:scale(.96); } to { opacity:1; transform:scale(1); } }
        @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:.5} }
        @keyframes fadeUp  { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .mod-stats-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
        @media(max-width:900px)  { .mod-stats-grid{grid-template-columns:repeat(2,1fr)} }
        @media(max-width:540px)  { .mod-stats-grid{grid-template-columns:1fr 1fr} }
      `}</style>

      {resolveTarget && (
        <ResolveModal report={resolveTarget} onConfirm={handleResolve} onCancel={() => setResolveTarget(null)} />
      )}

      <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column', background: '#f5f0e8' }}>
        <Header />

        <main style={{ flex: 1 }}>

          {/* ── Ink hero ── */}
          <div style={{
            background: '#1a1612', paddingTop: 88, paddingBottom: 40,
            padding: '88px 48px 40px', position: 'relative', overflow: 'hidden',
          }}>
            {/* grain */}
            <div style={{ position: 'absolute', inset: 0, opacity: .04, pointerEvents: 'none',
              backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }} />

            <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative' }}>
              <button onClick={() => navigate(`/forts/${fortName}`)} style={{
                display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 28,
                fontSize: 12, color: 'rgba(245,240,232,.5)', background: 'none', border: 'none',
                cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", padding: 0,
                letterSpacing: '0.02em', transition: 'color .2s',
              }}
                onMouseEnter={e => e.currentTarget.style.color = '#f5f0e8'}
                onMouseLeave={e => e.currentTarget.style.color = 'rgba(245,240,232,.5)'}
              ><ArrowLeft size={13} /> Back to fort</button>

              {/* Eyebrow */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 26, height: 26, borderRadius: 6, background: '#c0614a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Shield size={13} color="#fff" />
                </div>
                <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c0614a' }}>
                  Moderator dashboard
                </span>
              </div>

              <h1 style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 'clamp(28px,4vw,44px)', fontWeight: 900,
                lineHeight: 1.05, letterSpacing: '-0.02em', color: '#f5f0e8',
                margin: '0 0 6px',
              }}>
                <em style={{ fontStyle: 'italic', fontWeight: 400, color: '#c0614a' }}>f/</em>{fortName}
              </h1>
              <p style={{ fontSize: 13, color: 'rgba(245,240,232,.4)', margin: 0, fontWeight: 300, fontStyle: 'italic' }}>
                Moderate your reading community
              </p>
            </div>
          </div>

          {/* ── Stats ── */}
          {stats && (
            <div style={{ background: '#ede6d6', borderBottom: '1px solid rgba(26,22,18,.1)', padding: '20px 48px' }}>
              <div style={{ maxWidth: 1100, margin: '0 auto' }}>
                <div className="mod-stats-grid">
                  <StatCard label="Open Reports"  value={stats.openReports}   accent="#b07a20" />
                  <StatCard label="Urgent"         value={stats.urgentReports} accent="#a04e3b" />
                  <StatCard label="Active Bans"    value={stats.activeBans}    accent="#7c5cbf" />
                  <StatCard label="Members"        value={stats.totalMembers}  accent="#c0614a" />
                </div>
              </div>
            </div>
          )}

          {/* ── Content ── */}
          <div style={{ maxWidth: 1100, margin: '0 auto', padding: '36px 48px 80px' }}>

            <TabBar tabs={TABS} active={activeTab} onChange={setActiveTab} />

            {/* ══ REPORTS ══ */}
            {activeTab === 'reports' && (
              <>
                <StatusTabs
                  statuses={['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED']}
                  active={reportStatus}
                  onChange={setReportStatus}
                />

                {loading ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[1,2,3].map(i => <Skeleton key={i} h={90} />)}
                  </div>
                ) : reports.length === 0 ? (
                  <Empty icon={CheckCircle} heading={`No ${reportStatus.toLowerCase().replace('_',' ')} reports`} sub="Your community is behaving well!" />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {reports.map(report => {
                      const sm = STATUS_META[report.status] || STATUS_META.DISMISSED;
                      const canReview = report.status === 'OPEN' || report.status === 'UNDER_REVIEW';
                      return (
                        <div key={report.id} style={{
                          background: '#fff', border: '1px solid rgba(26,22,18,.08)',
                          borderRadius: 8, overflow: 'hidden',
                        }}>
                          {/* Terracotta top rule on urgent */}
                          {report.priorityScore >= 5 && (
                            <div style={{ height: 2, background: '#a04e3b' }} />
                          )}
                          <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              {/* Badges */}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                                <span style={pill(sm.color, sm.bg)}>{report.status.replace('_',' ')}</span>
                                <span style={pill('#c0614a', 'rgba(192,97,74,.1)')}>{REASON_LABELS[report.reason] || report.reason}</span>
                                <span style={pill('#7a6e62', 'rgba(122,110,98,.08)')}>{report.reportType}</span>
                                {report.priorityScore >= 5 && (
                                  <span style={{ ...pill('#a04e3b', 'rgba(160,78,59,.1)'), display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <AlertTriangle size={10} /> Urgent
                                  </span>
                                )}
                              </div>
                              {/* Meta */}
                              <p style={{ fontSize: 12, color: '#7a6e62', margin: '0 0 5px' }}>
                                Reported by{' '}
                                <span style={{ color: '#c0614a', fontWeight: 500 }}>u/{report.reporterName}</span>
                                {' · '}{timeAgo(report.createdAt)}
                                {' · '}Priority:{' '}
                                <span style={{ fontWeight: 700, color: '#1a1612' }}>{report.priorityScore}</span>
                              </p>
                              {report.description && (
                                <p style={{ fontSize: 12, color: '#7a6e62', fontStyle: 'italic', margin: '0 0 4px', borderLeft: '2px solid rgba(26,22,18,.1)', paddingLeft: 10 }}>
                                  "{report.description}"
                                </p>
                              )}
                              {report.resolutionNote && (
                                <p style={{ fontSize: 11, color: '#7a6e62', margin: '4px 0 0' }}>
                                  <span style={{ fontWeight: 500, color: '#1a1612' }}>Note:</span> {report.resolutionNote}
                                </p>
                              )}
                            </div>
                            {canReview ? (
                              <button onClick={() => setResolveTarget(report)} style={{
                                flexShrink: 0, padding: '8px 14px', fontSize: 12, fontWeight: 500,
                                color: '#f5f0e8', background: '#1a1612', border: 'none', borderRadius: 5,
                                cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", transition: 'background .2s',
                              }}
                                onMouseEnter={e => e.currentTarget.style.background = '#c0614a'}
                                onMouseLeave={e => e.currentTarget.style.background = '#1a1612'}
                              >Review</button>
                            ) : (
                              <span style={{ flexShrink: 0, fontSize: 11, color: '#7a6e62', fontStyle: 'italic' }}>
                                by {report.resolvedByName}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* ══ BANS ══ */}
            {activeTab === 'bans' && (
              loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{[1,2,3].map(i => <Skeleton key={i} h={72} />)}</div>
              ) : bans.length === 0 ? (
                <Empty icon={Users} heading="No active bans" sub="No users are currently banned from this fort" />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {bans.map(ban => (
                    <div key={ban.id} style={{
                      background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 8,
                      padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: '50%', background: '#1a1612',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontFamily: "'Playfair Display', serif", fontSize: 14, fontWeight: 700,
                          color: '#c0614a', flexShrink: 0,
                        }}>{ban.userName.charAt(0).toUpperCase()}</div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontSize: 13, fontWeight: 500, color: '#1a1612', margin: 0 }}>u/{ban.userName}</p>
                          <p style={{ fontSize: 11, color: '#7a6e62', margin: '2px 0 0' }}>
                            Banned by {ban.bannedByName} · {timeAgo(ban.createdAt)}
                            {ban.expiresAt && ` · Expires ${new Date(ban.expiresAt).toLocaleDateString()}`}
                          </p>
                          <p style={{ fontSize: 11, color: '#7a6e62', margin: '2px 0 0', fontStyle: 'italic' }}>
                            "{ban.reason}"
                          </p>
                        </div>
                      </div>
                      <button onClick={() => handleUnban(ban.userId)} style={{
                        flexShrink: 0, padding: '7px 14px', fontSize: 12, fontWeight: 500,
                        color: '#3a7a4a', background: '#fff',
                        border: '1px solid rgba(58,122,74,.3)', borderRadius: 5,
                        cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", transition: 'all .15s',
                      }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(58,122,74,.06)'; e.currentTarget.style.borderColor = '#3a7a4a'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = 'rgba(58,122,74,.3)'; }}
                      >Unban</button>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* ══ AUDIT LOG ══ */}
            {activeTab === 'audit' && (
              loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{[1,2,3,4].map(i => <Skeleton key={i} h={52} />)}</div>
              ) : auditLog.length === 0 ? (
                <Empty icon={ClipboardList} heading="No actions yet" sub="Moderation actions will appear here" />
              ) : (
                <div style={{ background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 8, overflow: 'hidden', borderLeft: '3px solid #c0614a' }}>
                  {auditLog.map((action, i) => (
                    <div key={action.id} style={{
                      padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 12,
                      borderBottom: i < auditLog.length - 1 ? '1px solid rgba(26,22,18,.06)' : 'none',
                      fontFamily: "'DM Sans', sans-serif",
                    }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: ACTION_COLORS[action.actionType] || '#7a6e62', flexShrink: 0, letterSpacing: '0.04em' }}>
                        {action.actionType.replace(/_/g, ' ')}
                      </span>
                      <span style={{ fontSize: 12, color: '#7a6e62', flexShrink: 0 }}>
                        by <span style={{ color: '#c0614a', fontWeight: 500 }}>u/{action.performedByName}</span>
                      </span>
                      <span style={{ fontSize: 11, color: '#7a6e62', fontStyle: 'italic', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        — {action.reason}
                      </span>
                      <span style={{ fontSize: 11, color: '#c0b8b0', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                        {timeAgo(action.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )
            )}

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPrev={() => loadTabData(activeTab, pagination.page - 1)}
              onNext={() => loadTabData(activeTab, pagination.page + 1)}
            />
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}