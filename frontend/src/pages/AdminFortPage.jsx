import { useState, useEffect, useCallback } from "react";
import {
  CheckCircle, XCircle, RefreshCw, Clock, ChevronLeft, ChevronRight,
  BookOpen, Users, Flag, LayoutGrid, Ban, UserCheck, Search, X
} from "lucide-react";
import fortService from "../services/fortService";
import AdminLayout from "./AdminLayout";

function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const diff  = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const TYPE_META = {
  BY_BOOK:          { label: "By Book",         color: "#5a5aaa" },
  BY_GENRE:         { label: "By Genre",         color: "#b05a7a" },
  GENRE:            { label: "Genre",            color: "#b05a7a" },
  GENERAL:          { label: "General",          color: "#7a6e62" },
  SPECIAL_INTEREST: { label: "Special Interest", color: "#c0614a" },
};
const STATUS_META = {
  PENDING:  { label: "Pending",  color: "#b07a20", bg: "rgba(196,154,60,.1)"  },
  APPROVED: { label: "Approved", color: "#3a7a4a", bg: "rgba(58,122,74,.1)"   },
  REJECTED: { label: "Rejected", color: "#a04e3b", bg: "rgba(160,78,59,.1)"   },
};
const REPORT_REASONS = {
  SPAM: "Spam", HARASSMENT: "Harassment", HATE_SPEECH: "Hate speech",
  MISINFORMATION: "Misinformation", INAPPROPRIATE: "Inappropriate",
  COPYRIGHT: "Copyright", OTHER: "Other",
};

const SECTION_TABS = [
  { key: "FORTS",   label: "Fort Management", icon: LayoutGrid },
  { key: "REPORTS", label: "Reports",          icon: Flag       },
  { key: "USERS",   label: "Banned Users",     icon: Ban        },
];
const STATUS_TABS = [
  { key: "ALL",      label: "All",      icon: LayoutGrid  },
  { key: "PENDING",  label: "Pending",  icon: Clock       },
  { key: "APPROVED", label: "Approved", icon: CheckCircle },
  { key: "REJECTED", label: "Rejected", icon: XCircle     },
];

const pill = (color, bg) => ({
  display: "inline-block", padding: "2px 9px", borderRadius: 20,
  fontSize: 11, fontWeight: 500, color,
  background: bg || `${color}14`,
  border: `1px solid ${color}28`,
  fontFamily: "inherit",
});

/* ── Toast ── */
function Toast({ message, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 500, display: "flex", alignItems: "center", gap: 10, padding: "10px 16px", borderRadius: 6, background: type === "success" ? "#1a1612" : "#a04e3b", color: "#f5f0e8", fontSize: 13, fontWeight: 500, boxShadow: "0 6px 24px rgba(26,22,18,.22)", fontFamily: "inherit" }}>
      {type === "success" ? <CheckCircle size={13} /> : <XCircle size={13} />}
      {message}
      <button onClick={onClose} style={{ marginLeft: 4, background: "none", border: "none", cursor: "pointer", color: "rgba(245,240,232,.5)", fontSize: 13 }}>✕</button>
    </div>
  );
}

/* ── Modal shell ── */
function ModalShell({ title, sub, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(26,22,18,.48)", backdropFilter: "blur(3px)" }} onClick={onClose} />
      <div style={{ position: "relative", width: "100%", maxWidth: 440, background: "#f5f0e8", borderRadius: 8, overflow: "hidden", border: "1px solid rgba(26,22,18,.12)", boxShadow: "0 20px 60px rgba(26,22,18,.2)", fontFamily: "inherit" }}>
        <div style={{ background: "#1a1612", padding: "15px 18px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#f5f0e8", margin: 0 }}>{title}</p>
            {sub && <p style={{ fontSize: 11, color: "rgba(245,240,232,.4)", margin: "2px 0 0" }}>{sub}</p>}
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,.08)", border: "none", borderRadius: 4, width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "rgba(245,240,232,.5)" }}>
            <X size={12} />
          </button>
        </div>
        <div style={{ padding: "18px 18px 20px" }}>{children}</div>
      </div>
    </div>
  );
}

const inputStyle = (focused) => ({
  width: "100%", padding: "9px 12px", fontSize: 13, fontFamily: "inherit",
  color: "#1a1612", background: "#fff",
  border: `1px solid ${focused ? "#c0614a" : "rgba(26,22,18,.15)"}`,
  borderRadius: 6, outline: "none", resize: "none",
  boxShadow: focused ? "0 0 0 3px rgba(192,97,74,.08)" : "none",
  transition: "border-color .15s, box-shadow .15s",
});

/* ── Reject Modal ── */
function RejectModal({ fort, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const [focused, setFocused] = useState(false);
  const presets = ["Duplicate fort already exists", "Content violates community guidelines", "Insufficient description", "Inappropriate name or topic"];
  return (
    <ModalShell title="Reject fort" sub={`"${fort.displayName || fort.name}"`} onClose={onCancel}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {presets.map(p => (
          <button key={p} onClick={() => setReason(p)} style={{ fontSize: 12, padding: "5px 11px", borderRadius: 5, border: `1px solid ${reason === p ? "#a04e3b" : "rgba(26,22,18,.15)"}`, background: reason === p ? "#a04e3b" : "#fff", color: reason === p ? "#fff" : "#3d352d", cursor: "pointer", fontFamily: "inherit", transition: "all .12s" }}>{p}</button>
        ))}
      </div>
      <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Or write a custom reason…" rows={3}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ ...inputStyle(focused), marginBottom: 14 }} />
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onCancel} style={{ flex: 1, padding: "9px", fontSize: 13, color: "#7a6e62", background: "#fff", border: "1px solid rgba(26,22,18,.15)", borderRadius: 5, cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
        <button onClick={() => reason.trim() && onConfirm(reason)} disabled={!reason.trim()} style={{ flex: 1, padding: "9px", fontSize: 13, fontWeight: 500, color: "#fff", background: reason.trim() ? "#a04e3b" : "#c0b8b0", border: "none", borderRadius: 5, cursor: reason.trim() ? "pointer" : "not-allowed", fontFamily: "inherit" }}>Reject fort</button>
      </div>
    </ModalShell>
  );
}

/* ── Ban Modal ── */
function BanModal({ user, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const [permanent, setPermanent] = useState(false);
  const [days, setDays] = useState(7);
  const [f, setF] = useState(null);
  return (
    <ModalShell title="Platform ban" sub={user?.userName || user?.email} onClose={onCancel}>
      <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
        <div>
          <label style={{ fontSize: 11, fontWeight: 500, color: "#7a6e62", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 6 }}>Ban reason</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for platform ban…" rows={3}
            onFocus={() => setF("r")} onBlur={() => setF(null)} style={inputStyle(f === "r")} />
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, color: "#1a1612" }}>
          <input type="checkbox" checked={permanent} onChange={e => setPermanent(e.target.checked)} style={{ accentColor: "#c0614a", width: 14, height: 14 }} />
          Permanent ban
        </label>
        {!permanent && (
          <div>
            <label style={{ fontSize: 11, fontWeight: 500, color: "#7a6e62", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 6 }}>Duration (days)</label>
            <input type="number" min={1} max={365} value={days} onChange={e => setDays(Number(e.target.value))}
              onFocus={() => setF("d")} onBlur={() => setF(null)} style={inputStyle(f === "d")} />
          </div>
        )}
        <div style={{ display: "flex", gap: 8, paddingTop: 2 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: "9px", fontSize: 13, color: "#7a6e62", background: "#fff", border: "1px solid rgba(26,22,18,.15)", borderRadius: 5, cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
          <button onClick={() => reason.trim() && onConfirm({ reason, permanent, durationDays: days })} disabled={!reason.trim()}
            style={{ flex: 1, padding: "9px", fontSize: 13, fontWeight: 500, color: "#fff", background: reason.trim() ? "#a04e3b" : "#c0b8b0", border: "none", borderRadius: 5, cursor: reason.trim() ? "pointer" : "not-allowed", fontFamily: "inherit" }}>Ban user</button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ── Skeleton ── */
function Sk() {
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, padding: "16px 18px", animation: "sk 1.4s ease-in-out infinite" }}>
      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 6, background: "rgba(26,22,18,.07)" }} />
        <div style={{ flex: 1 }}>
          <div style={{ height: 13, background: "rgba(26,22,18,.07)", borderRadius: 3, width: "55%", marginBottom: 7 }} />
          <div style={{ height: 10, background: "rgba(26,22,18,.04)", borderRadius: 3, width: "35%" }} />
        </div>
      </div>
      <div style={{ height: 10, background: "rgba(26,22,18,.04)", borderRadius: 3, marginBottom: 5 }} />
      <div style={{ height: 10, background: "rgba(26,22,18,.04)", borderRadius: 3, width: "75%" }} />
    </div>
  );
}

/* ── Tab bar ── */
function TabBar({ tabs, active, onChange, badge = {} }) {
  return (
    <div style={{ display: "flex", gap: 4, marginBottom: 18, overflowX: "auto", paddingBottom: 2 }}>
      {tabs.map(({ key, label, icon: Icon }) => {
        const on = active === key;
        return (
          <button key={key} onClick={() => onChange(key)} style={{
            display: "flex", alignItems: "center", gap: 6, padding: "7px 14px",
            borderRadius: 5, whiteSpace: "nowrap", fontSize: 13,
            fontWeight: on ? 500 : 400, color: on ? "#f5f0e8" : "#7a6e62",
            background: on ? "#1a1612" : "#fff",
            border: `1px solid ${on ? "#1a1612" : "rgba(26,22,18,.12)"}`,
            borderLeft: on ? "3px solid #c0614a" : "3px solid transparent",
            cursor: "pointer", fontFamily: "inherit", transition: "all .12s",
          }}
            onMouseEnter={e => { if (!on) { e.currentTarget.style.color = "#1a1612"; e.currentTarget.style.borderColor = "rgba(26,22,18,.22)"; }}}
            onMouseLeave={e => { if (!on) { e.currentTarget.style.color = "#7a6e62"; e.currentTarget.style.borderColor = "rgba(26,22,18,.12)"; }}}
          >
            <Icon size={12} />
            {label}
            {badge[key] > 0 && (
              <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 20, background: on ? "rgba(192,97,74,.3)" : "rgba(192,97,74,.1)", color: on ? "#f5f0e8" : "#c0614a" }}>{badge[key]}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ── Filter pills ── */
function FilterPills({ options, active, onChange }) {
  return (
    <div style={{ display: "flex", gap: 5, marginBottom: 14, flexWrap: "wrap" }}>
      {options.map(o => {
        const on = active === o;
        return (
          <button key={o} onClick={() => onChange(o)} style={{ padding: "4px 12px", borderRadius: 20, fontSize: 11, fontWeight: 500, color: on ? "#1a1612" : "#7a6e62", background: on ? "#ede6d6" : "#fff", border: `1px solid ${on ? "rgba(26,22,18,.2)" : "rgba(26,22,18,.1)"}`, cursor: "pointer", fontFamily: "inherit", transition: "all .12s" }}>
            {o.charAt(0) + o.slice(1).toLowerCase().replace("_", " ")}
          </button>
        );
      })}
    </div>
  );
}

/* ── Pagination ── */
function Pagination({ page, total, onPrev, onNext }) {
  if (total <= 1) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 22 }}>
      <button onClick={onPrev} disabled={page === 0} style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 13px", fontSize: 12, color: page === 0 ? "#c0b8b0" : "#1a1612", background: "#fff", border: "1px solid rgba(26,22,18,.12)", borderRadius: 5, cursor: page === 0 ? "not-allowed" : "pointer", fontFamily: "inherit" }}>
        <ChevronLeft size={12} /> Prev
      </button>
      <span style={{ fontSize: 12, color: "#7a6e62" }}>Page {page + 1} of {total}</span>
      <button onClick={onNext} disabled={page + 1 >= total} style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 13px", fontSize: 12, color: page + 1 >= total ? "#c0b8b0" : "#1a1612", background: "#fff", border: "1px solid rgba(26,22,18,.12)", borderRadius: 5, cursor: page + 1 >= total ? "not-allowed" : "pointer", fontFamily: "inherit" }}>
        Next <ChevronRight size={12} />
      </button>
    </div>
  );
}

/* ── Empty ── */
function Empty({ icon: Icon, heading, sub }) {
  return (
    <div style={{ padding: "56px 20px", textAlign: "center" }}>
      <div style={{ width: 44, height: 44, borderRadius: 7, background: "#1a1612", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
        <Icon size={18} color="#c0614a" />
      </div>
      <p style={{ fontSize: 14, fontWeight: 600, color: "#1a1612", margin: "0 0 4px" }}>{heading}</p>
      {sub && <p style={{ fontSize: 13, color: "#7a6e62", margin: 0 }}>{sub}</p>}
    </div>
  );
}

/* ── Fort card ── */
function FortCard({ fort, onApprove, onReject, isProcessing, showActions }) {
  const type   = TYPE_META[fort.fortType]  || TYPE_META.GENERAL;
  const status = STATUS_META[fort.status]  || STATUS_META.PENDING;
  const initial = (fort.displayName || fort.name || "?").charAt(0).toUpperCase();
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, overflow: "hidden", opacity: isProcessing ? .5 : 1, pointerEvents: isProcessing ? "none" : "auto" }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 14px rgba(26,22,18,.09)"}
      onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
    >
      <div style={{ padding: "15px 17px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 9 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
            <div style={{ width: 34, height: 34, borderRadius: 6, background: "#1a1612", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 600, color: "#c0614a", flexShrink: 0 }}>{initial}</div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: "#1a1612", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fort.displayName || fort.name}</p>
              <p style={{ fontSize: 11, color: "#7a6e62", margin: "2px 0 0" }}>by <span style={{ color: "#c0614a" }}>{fort.creatorName}</span> · {timeAgo(fort.createdAt)}</p>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
            <span style={pill(type.color)}>{type.label}</span>
            <span style={pill(status.color, status.bg)}>{status.label}</span>
          </div>
        </div>
        <p style={{ fontSize: 12, color: "#7a6e62", lineHeight: 1.5, margin: "0 0 9px", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{fort.description}</p>
        <div style={{ display: "flex", gap: 14, marginBottom: showActions && fort.status === "PENDING" ? 11 : 0 }}>
          <span style={{ fontSize: 11, color: "#9a8f84", display: "flex", alignItems: "center", gap: 4 }}><Users size={11} color="#c0614a" />{fort.memberCount ?? 0}</span>
          <span style={{ fontSize: 11, color: "#9a8f84", display: "flex", alignItems: "center", gap: 4 }}><BookOpen size={11} color="#c0614a" />{fort.postCount ?? 0} posts</span>
        </div>
        {showActions && fort.status === "PENDING" && (
          <div style={{ display: "flex", gap: 7 }}>
            <button onClick={() => onApprove(fort.id)} style={{ flex: 1, padding: "8px", fontSize: 12, fontWeight: 500, color: "#f5f0e8", background: "#1a1612", border: "none", borderRadius: 5, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontFamily: "inherit" }}
              onMouseEnter={e => e.currentTarget.style.background = "#3a7a4a"}
              onMouseLeave={e => e.currentTarget.style.background = "#1a1612"}
            ><CheckCircle size={12} /> Approve</button>
            <button onClick={() => onReject(fort)} style={{ flex: 1, padding: "8px", fontSize: 12, color: "#a04e3b", background: "#fff", border: "1px solid rgba(160,78,59,.22)", borderRadius: 5, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontFamily: "inherit" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(160,78,59,.05)"; e.currentTarget.style.borderColor = "#a04e3b"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.borderColor = "rgba(160,78,59,.22)"; }}
            ><XCircle size={12} /> Reject</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Report card ── */
function ReportCard({ report, onResolve, onDismiss, processing }) {
  const sm = { PENDING: { color: "#b07a20", bg: "rgba(196,154,60,.1)" }, RESOLVED: { color: "#3a7a4a", bg: "rgba(58,122,74,.1)" }, DISMISSED: { color: "#7a6e62", bg: "rgba(122,110,98,.1)" } };
  const s = sm[report.status] || sm.PENDING;
  return (
    <div style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, padding: "14px 16px", opacity: processing ? .5 : 1, pointerEvents: processing ? "none" : "auto" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 9 }}>
        <div>
          <p style={{ fontSize: 13, fontWeight: 600, color: "#1a1612", margin: 0 }}>{REPORT_REASONS[report.reason] || report.reason}</p>
          <p style={{ fontSize: 11, color: "#7a6e62", margin: "2px 0 0" }}>{timeAgo(report.createdAt)}</p>
        </div>
        <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
          <span style={pill(s.color, s.bg)}>{s.label}</span>
          <span style={pill(report.reportType === "POST" ? "#5a5aaa" : "#b05a7a")}>{report.reportType}</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 10 }}>
        <p style={{ fontSize: 12, color: "#7a6e62", margin: 0 }}><span style={{ fontWeight: 500, color: "#1a1612" }}>Reporter:</span> {report.reporterName || report.reporterEmail || "Anonymous"}</p>
        {report.targetTitle && <p style={{ fontSize: 12, color: "#7a6e62", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}><span style={{ fontWeight: 500, color: "#1a1612" }}>Content:</span> {report.targetTitle}</p>}
        {report.details && <div style={{ fontSize: 11, color: "#7a6e62", background: "rgba(26,22,18,.04)", borderRadius: 4, padding: "5px 8px" }}>{report.details}</div>}
      </div>
      {report.status === "PENDING" && (
        <div style={{ display: "flex", gap: 7 }}>
          <button onClick={() => onResolve(report.id)} style={{ flex: 1, padding: "7px", fontSize: 12, fontWeight: 500, color: "#f5f0e8", background: "#1a1612", border: "none", borderRadius: 5, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontFamily: "inherit" }}><CheckCircle size={11} /> Resolve</button>
          <button onClick={() => onDismiss(report.id)} style={{ flex: 1, padding: "7px", fontSize: 12, color: "#7a6e62", background: "#fff", border: "1px solid rgba(26,22,18,.14)", borderRadius: 5, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, fontFamily: "inherit" }}><XCircle size={11} /> Dismiss</button>
        </div>
      )}
    </div>
  );
}

/* ── User row ── */
function UserRow({ ban, onUnban, processing }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, padding: "11px 15px", background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 7, opacity: processing ? .5 : 1, pointerEvents: processing ? "none" : "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#1a1612", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 600, color: "#c0614a", flexShrink: 0 }}>{(ban.userName || ban.userEmail || "?").charAt(0).toUpperCase()}</div>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontSize: 13, fontWeight: 500, color: "#1a1612", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ban.userName || ban.userEmail}</p>
          <p style={{ fontSize: 11, color: "#7a6e62", margin: "2px 0 0" }}>{ban.userEmail}</p>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 9, flexShrink: 0 }}>
        <div style={{ textAlign: "right" }} className="ban-meta">
          <p style={{ fontSize: 11, color: "#7a6e62", margin: 0, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ban.reason}</p>
          <p style={{ fontSize: 10, color: "#9a8f84", margin: "2px 0 0" }}>{ban.isPermanent ? "Permanent" : `Until ${new Date(ban.expiresAt).toLocaleDateString()}`}</p>
        </div>
        <span style={pill(ban.isPermanent ? "#a04e3b" : "#b07a20", ban.isPermanent ? "rgba(160,78,59,.1)" : "rgba(196,154,60,.1)")}>{ban.isPermanent ? "Permanent" : "Temp"}</span>
        <button onClick={() => onUnban(ban.userId)} style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 11px", fontSize: 12, fontWeight: 500, color: "#3a7a4a", background: "#fff", border: "1px solid rgba(58,122,74,.22)", borderRadius: 5, cursor: "pointer", fontFamily: "inherit" }}
          onMouseEnter={e => { e.currentTarget.style.background = "rgba(58,122,74,.05)"; e.currentTarget.style.borderColor = "#3a7a4a"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.borderColor = "rgba(58,122,74,.22)"; }}
        ><UserCheck size={12} /> Unban</button>
      </div>
    </div>
  );
}

/* ══════════ MAIN ══════════ */
export default function AdminFortsPage() {
  const [section,  setSection]  = useState("FORTS");
  const [forts,    setForts]    = useState([]);
  const [stats,    setStats]    = useState({ totalPending: 0, approvedToday: 0, rejectedToday: 0, totalApproved: 0, totalRejected: 0 });
  const [fortsLoading,   setFortsLoading]   = useState(true);
  const [statsLoading,   setStatsLoading]   = useState(true);
  const [fortsError,     setFortsError]     = useState(null);
  const [rejectTarget,   setRejectTarget]   = useState(null);
  const [processingFort, setProcessingFort] = useState(null);
  const [activeTab,      setActiveTab]      = useState("PENDING");
  const [fortPagination, setFortPagination] = useState({ page: 0, totalPages: 1 });

  const [reports,          setReports]          = useState([]);
  const [reportsLoading,   setReportsLoading]   = useState(false);
  const [reportStatus,     setReportStatus]     = useState("PENDING");
  const [processingReport, setProcessingReport] = useState(null);
  const [reportPagination, setReportPagination] = useState({ page: 0, totalPages: 1 });

  const [bans,          setBans]          = useState([]);
  const [bansLoading,   setBansLoading]   = useState(false);
  const [processingBan, setProcessingBan] = useState(null);
  const [banTarget,     setBanTarget]     = useState(null);
  const [userSearch,    setUserSearch]    = useState("");

  const [toast, setToast] = useState(null);
  const showToast = (msg, type = "success") => setToast({ message: msg, type });

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try { const r = await fortService.getAdminStats(); setStats(r.data); }
    catch {} finally { setStatsLoading(false); }
  }, []);

  const loadForts = useCallback(async (status, page = 0) => {
    setFortsLoading(true); setFortsError(null);
    try {
      const r = await fortService.getAdminForts({ status: status === "ALL" ? undefined : status, page, size: 20 });
      setForts(r.data.content);
      setFortPagination({ page: r.data.number, totalPages: r.data.totalPages });
    } catch { setFortsError("Failed to load forts."); }
    finally { setFortsLoading(false); }
  }, []);

  const loadReports = useCallback(async (status = "PENDING", page = 0) => {
    setReportsLoading(true);
    try {
      const r = await fortService.getAllReports(status, { page, size: 20 });
      setReports(r.data?.content || r.data || []);
      setReportPagination({ page: r.data?.number ?? 0, totalPages: r.data?.totalPages ?? 1 });
    } catch { showToast("Failed to load reports", "error"); }
    finally { setReportsLoading(false); }
  }, []);

  const loadBans = useCallback(async () => {
    setBansLoading(true);
    try { const r = await fortService.getAllPlatformBans?.({ page: 0, size: 50 }); setBans(r?.data?.content || r?.data || []); }
    catch { showToast("Failed to load banned users", "error"); }
    finally { setBansLoading(false); }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { if (section === "FORTS")   loadForts(activeTab, 0); },   [activeTab, section, loadForts]);
  useEffect(() => { if (section === "REPORTS") loadReports(reportStatus, 0); }, [reportStatus, section, loadReports]);
  useEffect(() => { if (section === "USERS")   loadBans(); },                 [section, loadBans]);

  async function handleApprove(fortId) {
    setProcessingFort(fortId);
    try { await fortService.approveFort(fortId); setForts(p => p.filter(f => f.id !== fortId)); showToast("Fort approved"); loadStats(); }
    catch { showToast("Failed to approve fort", "error"); }
    finally { setProcessingFort(null); }
  }
  async function handleRejectConfirm(reason) {
    const fort = rejectTarget; setRejectTarget(null); setProcessingFort(fort.id);
    try { await fortService.rejectFort(fort.id, reason); setForts(p => p.filter(f => f.id !== fort.id)); showToast("Fort rejected", "error"); loadStats(); }
    catch { showToast("Failed to reject fort", "error"); }
    finally { setProcessingFort(null); }
  }
  async function handleResolveReport(id) {
    setProcessingReport(id);
    try { await fortService.resolveReport(id, { status: "RESOLVED" }); setReports(p => p.filter(r => r.id !== id)); showToast("Report resolved"); }
    catch { showToast("Failed to resolve", "error"); }
    finally { setProcessingReport(null); }
  }
  async function handleDismissReport(id) {
    setProcessingReport(id);
    try { await fortService.resolveReport(id, { status: "DISMISSED" }); setReports(p => p.filter(r => r.id !== id)); showToast("Report dismissed"); }
    catch { showToast("Failed to dismiss", "error"); }
    finally { setProcessingReport(null); }
  }
  async function handleBanConfirm({ reason, permanent, durationDays }) {
    const user = banTarget; setBanTarget(null);
    try { await fortService.platformBanUser(user.userId, { reason, isPermanent: permanent, durationDays: permanent ? null : durationDays }); showToast(`${user.userName || user.userEmail} banned`); loadBans(); }
    catch { showToast("Failed to ban user", "error"); }
  }
  async function handleUnban(userId) {
    setProcessingBan(userId);
    try { await fortService.platformUnbanUser(userId); setBans(p => p.filter(b => b.userId !== userId)); showToast("User unbanned"); }
    catch { showToast("Failed to unban", "error"); }
    finally { setProcessingBan(null); }
  }

  const filteredBans = bans.filter(b => !userSearch || (b.userName || b.userEmail || "").toLowerCase().includes(userSearch.toLowerCase()));
  const busy = fortsLoading || reportsLoading || bansLoading;

  return (
    <AdminLayout>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f0e8; color: #1a1612; font-family: 'DM Sans', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
        @keyframes sk   { 0%,100%{opacity:1} 50%{opacity:.5} }
        @keyframes spin { to { transform: rotate(360deg); } }
        .g3 { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; }
        @media(max-width:900px) { .g3 { grid-template-columns:1fr 1fr; } }
        @media(max-width:540px) { .g3 { grid-template-columns:1fr; } .ban-meta { display:none; } }
      `}</style>

      {rejectTarget && <RejectModal fort={rejectTarget} onConfirm={handleRejectConfirm} onCancel={() => setRejectTarget(null)} />}
      {banTarget    && <BanModal   user={banTarget}   onConfirm={handleBanConfirm}    onCancel={() => setBanTarget(null)} />}
      {toast        && <Toast {...toast} onClose={() => setToast(null)} />}

      <div style={{ maxWidth: 1060, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 20, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontSize: 19, fontWeight: 600, color: "#1a1612", margin: "0 0 3px", letterSpacing: "-0.01em" }}>Fort Management</h1>
            <p style={{ fontSize: 13, color: "#7a6e62", margin: 0 }}>Manage forts, reports and platform users</p>
          </div>
          <button onClick={() => { loadStats(); if (section === "FORTS") loadForts(activeTab, 0); if (section === "REPORTS") loadReports(reportStatus, 0); if (section === "USERS") loadBans(); }}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 13px", fontSize: 12, fontWeight: 500, color: "#1a1612", background: "#fff", border: "1px solid rgba(26,22,18,.18)", borderRadius: 5, cursor: "pointer", fontFamily: "inherit" }}>
            <RefreshCw size={12} style={{ animation: busy ? "spin .8s linear infinite" : "none" }} /> Refresh
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: 8, marginBottom: 22, flexWrap: "wrap" }}>
          {[
            { label: "Pending",        value: stats.totalPending,  accent: "#b07a20" },
            { label: "Approved today", value: stats.approvedToday, accent: "#3a7a4a" },
            { label: "Rejected today", value: stats.rejectedToday, accent: "#a04e3b" },
            { label: "Total approved", value: stats.totalApproved, accent: "#3a7a4a" },
            { label: "Total rejected", value: stats.totalRejected, accent: "#a04e3b" },
          ].map(({ label, value, accent }) => (
            <div key={label} style={{ background: "#fff", border: "1px solid rgba(26,22,18,.08)", borderRadius: 6, padding: "10px 15px", borderTop: `2px solid ${accent}`, flex: "1 1 90px" }}>
              <p style={{ fontSize: 18, fontWeight: 600, color: "#1a1612", margin: "0 0 2px", letterSpacing: "-0.01em" }}>{statsLoading ? "—" : value}</p>
              <p style={{ fontSize: 10, color: "#7a6e62", margin: 0, textTransform: "uppercase", letterSpacing: "0.07em", fontWeight: 500 }}>{label}</p>
            </div>
          ))}
        </div>

        {/* Section tabs */}
        <TabBar tabs={SECTION_TABS} active={section} onChange={setSection} badge={{ FORTS: stats.totalPending }} />

        {/* FORTS */}
        {section === "FORTS" && (
          <>
            <TabBar tabs={STATUS_TABS} active={activeTab} onChange={setActiveTab} badge={{ PENDING: stats.totalPending }} />
            {fortsError && (
              <div style={{ background: "rgba(160,78,59,.07)", border: "1px solid rgba(160,78,59,.2)", borderLeft: "3px solid #a04e3b", borderRadius: 6, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: "#a04e3b", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                {fortsError}
                <button onClick={() => loadForts(activeTab, 0)} style={{ fontSize: 12, color: "#a04e3b", background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontWeight: 500 }}>Retry</button>
              </div>
            )}
            {fortsLoading
              ? <div className="g3">{[1,2,3,4,5,6].map(i => <Sk key={i} />)}</div>
              : forts.length > 0
                ? <div className="g3">{forts.map(fort => <FortCard key={fort.id} fort={fort} onApprove={handleApprove} onReject={setRejectTarget} isProcessing={processingFort === fort.id} showActions={activeTab === "PENDING" || activeTab === "ALL"} />)}</div>
                : <Empty icon={CheckCircle} heading={activeTab === "PENDING" ? "All caught up" : "No forts found"} sub={activeTab === "PENDING" ? "No pending forts to review." : `No ${activeTab.toLowerCase()} forts yet.`} />
            }
            <Pagination page={fortPagination.page} total={fortPagination.totalPages} onPrev={() => loadForts(activeTab, fortPagination.page - 1)} onNext={() => loadForts(activeTab, fortPagination.page + 1)} />
          </>
        )}

        {/* REPORTS */}
        {section === "REPORTS" && (
          <>
            <FilterPills options={["PENDING", "RESOLVED", "DISMISSED"]} active={reportStatus} onChange={setReportStatus} />
            {reportsLoading
              ? <div className="g3">{[1,2,3].map(i => <Sk key={i} />)}</div>
              : reports.length > 0
                ? <div className="g3">{reports.map(r => <ReportCard key={r.id} report={r} onResolve={handleResolveReport} onDismiss={handleDismissReport} processing={processingReport === r.id} />)}</div>
                : <Empty icon={CheckCircle} heading={`No ${reportStatus.toLowerCase()} reports`} sub={reportStatus === "PENDING" ? "No reports waiting for review." : undefined} />
            }
            <Pagination page={reportPagination.page} total={reportPagination.totalPages} onPrev={() => loadReports(reportStatus, reportPagination.page - 1)} onNext={() => loadReports(reportStatus, reportPagination.page + 1)} />
          </>
        )}

        {/* USERS */}
        {section === "USERS" && (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <div style={{ position: "relative", flex: 1, maxWidth: 300 }}>
                <Search size={13} color="#7a6e62" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
                <input type="text" placeholder="Search banned users…" value={userSearch} onChange={e => setUserSearch(e.target.value)}
                  style={{ width: "100%", paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7, fontSize: 13, fontFamily: "inherit", color: "#1a1612", background: "#fff", border: "1px solid rgba(26,22,18,.15)", borderRadius: 5, outline: "none" }}
                  onFocus={e => e.target.style.borderColor = "#c0614a"}
                  onBlur={e => e.target.style.borderColor = "rgba(26,22,18,.15)"}
                />
              </div>
              <span style={{ fontSize: 12, color: "#7a6e62" }}>{filteredBans.length} {filteredBans.length === 1 ? "user" : "users"}</span>
            </div>
            {bansLoading
              ? <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>{[1,2,3].map(i => <Sk key={i} />)}</div>
              : filteredBans.length > 0
                ? <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>{filteredBans.map(ban => <UserRow key={ban.userId} ban={ban} onUnban={handleUnban} processing={processingBan === ban.userId} />)}</div>
                : <Empty icon={Users} heading={userSearch ? "No users match" : "No banned users"} sub={userSearch ? "Try a different search term." : "No platform bans have been issued yet."} />
            }
          </>
        )}
      </div>
    </AdminLayout>
  );
}