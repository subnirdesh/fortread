import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Flame, Trophy, Compass, Clock } from "lucide-react";
import Header from "@/components/layout/Header";
import libraryService from '../services/libraryService';

/* ── Design tokens ── */
const INK   = "#1a1612";
const CREAM = "#f5f0e8";
const TERRA = "#c0614a";
const GOLD  = "#c49a3c";
const MUTED = "#7a6e62";
const FF    = "'DM Sans', sans-serif";

const GENRE_COLORS = ["#c0614a","#c49a3c","#4a7c9e","#5a8a5a","#7a5a8a","#8a6a4a","#4a8a7a","#9a5a4a"];

/* ── Animated counter ── */
function AnimatedNumber({ value, duration = 1200 }) {
  const [display, setDisplay] = useState(0);
  const start = useRef(null);
  const raf   = useRef(null);

  useEffect(() => {
    const target = parseInt(String(value).replace(/,/g, "")) || 0;
    start.current = null;
    const step = (ts) => {
      if (!start.current) start.current = ts;
      const progress = Math.min((ts - start.current) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.floor(eased * target));
      if (progress < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration]);

  return <span>{display.toLocaleString()}</span>;
}

/* ── Horizontal bar chart ── */
function BarChart({ data }) {
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {data.map((d, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: MUTED, width: 28, textAlign: "right", flexShrink: 0 }}>
            {d.month.slice(0, 3)}
          </span>
          <div style={{ flex: 1, height: 8, background: "rgba(26,22,18,.07)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{
              height: "100%",
              width: d.count === 0 ? "0%" : `${Math.max((d.count / max) * 100, 3)}%`,
              background: `linear-gradient(90deg, ${TERRA}, #d4856e)`,
              borderRadius: 2,
              transition: `width 0.8s cubic-bezier(.16,1,.3,1) ${i * 60}ms`,
            }} />
          </div>
          {d.count > 0 && (
            <span style={{ fontSize: 11, fontWeight: 700, color: TERRA, width: 20, flexShrink: 0 }}>{d.count}</span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── Donut chart ── */
function DonutChart({ data }) {
  const [hovered, setHovered] = useState(null);
  if (!data?.length) return (
    <p style={{ textAlign: "center", color: MUTED, fontSize: 13, padding: "24px 0" }}>No genre data yet</p>
  );

  const total = data.reduce((s, d) => s + d.count, 0);
  const radius = 54, cx = 70, cy = 70;
  const circ = 2 * Math.PI * radius;
  let cum = 0;

  const segments = data.map((d, i) => {
    const pct = d.count / total;
    const offset = circ * (1 - cum);
    cum += pct;
    return { ...d, pct, dasharray: `${circ * pct} ${circ * (1 - pct)}`, offset, color: GENRE_COLORS[i % GENRE_COLORS.length] };
  });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
      <div style={{ position: "relative", flexShrink: 0 }}>
        <svg viewBox="0 0 140 140" style={{ width: 120, height: 120, transform: "rotate(-90deg)" }}>
          {segments.map((s, i) => (
            <circle key={i} cx={cx} cy={cy} r={radius} fill="none"
              stroke={s.color} strokeWidth={hovered === i ? 22 : 18}
              strokeDasharray={s.dasharray} strokeDashoffset={-s.offset}
              style={{ cursor: "pointer", transition: "stroke-width .2s, opacity .2s", opacity: hovered !== null && hovered !== i ? 0.4 : 1 }}
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}
            />
          ))}
          <circle cx={cx} cy={cy} r={36} fill={CREAM} />
        </svg>
        {hovered !== null && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
            <span style={{ fontSize: 18, fontWeight: 700, color: INK, fontFamily: FF }}>{Math.round(segments[hovered].pct * 100)}%</span>
          </div>
        )}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
        {segments.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", opacity: hovered !== null && hovered !== i ? 0.4 : 1, transition: "opacity .2s" }}
            onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color, flexShrink: 0 }} />
            <span style={{ fontSize: 12, color: "#3d352d", flex: 1, fontFamily: FF, fontWeight: 400 }}>{s.genre}</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: INK, fontFamily: FF }}>{Math.round(s.pct * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Streak ring ── */
function StreakRing({ current, longest }) {
  const pct = Math.min(current / Math.max(longest, 1), 1);
  const r = 44, circ = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: 110, height: 110, flexShrink: 0 }}>
      <svg viewBox="0 0 110 110" style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
        <circle cx={55} cy={55} r={r} fill="none" stroke="rgba(26,22,18,.08)" strokeWidth={10} />
        <circle cx={55} cy={55} r={r} fill="none" stroke={TERRA}
          strokeWidth={10} strokeLinecap="round"
          strokeDasharray={`${circ * pct} ${circ}`}
          style={{ transition: "stroke-dasharray 1.2s cubic-bezier(.16,1,.3,1)" }}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <Flame size={14} color={TERRA} />
        <span style={{ fontSize: 22, fontWeight: 800, color: INK, fontFamily: FF, lineHeight: 1.1 }}>{current}</span>
        <span style={{ fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: MUTED }}>mo</span>
      </div>
    </div>
  );
}

/* ── Milestone card with hover tooltip ── */
function Milestone({ m, index }) {
  const [hovered, setHovered] = useState(false);

  const ICONS = {
    "First Page Turned":  "①",
    "The Bookworm":       "◈",
    "Double Digits":      "⬡",
    "Quarter Century":    "◎",
    "Half Century":       "◇",
    "The Centurion":      "◉",
    "Genre Explorer":     "◑",
    "Genre Master":       "◆",
    "Consistent Reader":  "▲",
    "Half-Year Habit":    "◈",
    "Year-Round Reader":  "★",
    "A Thousand Pages":   "▣",
    "Ten Thousand Pages": "⬟",
    // fallback for any other names
    "First Book":         "①",
    "Bookworm":           "◈",
    "Century Reader":     "⬡",
    "Speed Reader":       "◇",
    "Night Owl":          "◑",
    "Completionist":      "◉",
  };
  const symbol = ICONS[m.title] || "◆";

  return (
    <div style={{ position: "relative" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div style={{
        padding: "16px 10px 12px",
        background: m.unlocked ? "#fff" : "rgba(26,22,18,.03)",
        border: `1px solid ${m.unlocked ? "rgba(192,97,74,.3)" : BORDER}`,
        borderRadius: 10,
        opacity: m.unlocked ? 1 : 0.55,
        textAlign: "center",
        transition: "transform .2s, box-shadow .2s",
        cursor: "pointer",
        animation: `fadeUp .5s ${index * 50}ms ease both`,
        transform: hovered ? "translateY(-3px)" : "none",
        boxShadow: hovered ? "0 8px 24px rgba(26,22,18,.12)" : "none",
      }}>
        <div style={{ fontSize: 20, color: m.unlocked ? TERRA : MUTED, marginBottom: 6, lineHeight: 1 }}>
          {symbol}
        </div>
        <p style={{ fontSize: 10, fontWeight: 600, color: INK, margin: "0 0 2px", fontFamily: FF, lineHeight: 1.25 }}>{m.title}</p>
        {m.unlocked && m.unlockedAt
          ? <p style={{ fontSize: 9, color: TERRA, margin: 0, fontFamily: FF }}>{m.unlockedAt}</p>
          : <p style={{ fontSize: 9, color: MUTED, margin: 0, fontFamily: FF }}>Locked</p>
        }
      </div>

      {/* Hover tooltip — shows how to achieve */}
      {hovered && (
        <div style={{
          position: "absolute", bottom: "calc(100% + 10px)", left: "50%",
          transform: "translateX(-50%)",
          background: INK, borderRadius: 8,
          padding: "10px 13px",
          fontSize: 11, fontFamily: FF, lineHeight: 1.5,
          boxShadow: "0 8px 28px rgba(26,22,18,.28)",
          zIndex: 100, pointerEvents: "none",
          animation: "fadeUp .15s ease both",
          width: 180, textAlign: "center",
        }}>
          <p style={{ fontSize: 9, color: "rgba(245,240,232,.45)", margin: "0 0 5px", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: 700 }}>
            {m.unlocked ? "✓ Achieved" : "How to unlock"}
          </p>
          <p style={{ margin: 0, color: m.unlocked ? GOLD : "#f5f0e8", fontWeight: 500 }}>
            {m.description}
          </p>
          {/* Arrow */}
          <div style={{
            position: "absolute", top: "100%", left: "50%",
            transform: "translateX(-50%)",
            borderLeft: "6px solid transparent",
            borderRight: "6px solid transparent",
            borderTop: `6px solid ${INK}`,
          }} />
        </div>
      )}
    </div>
  );
}

/* ── Year in Review ── */
function YearInReview({ data }) {
  if (!data || data.booksRead === 0) return (
    <div style={{ padding: "28px", textAlign: "center", background: "rgba(26,22,18,.03)", border: `1px solid ${BORDER}`, borderRadius: 10 }}>
      <p style={{ fontSize: 13, color: MUTED, fontFamily: FF }}>Complete your first book in {data?.year || new Date().getFullYear()} to unlock Year in Review.</p>
    </div>
  );

  return (
    <div style={{ background: INK, borderRadius: 12, overflow: "hidden", position: "relative" }}>
      {/* Grain */}
      <div style={{ position: "absolute", inset: 0, opacity: .04, pointerEvents: "none",
        backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

      <div style={{ padding: "24px 24px 0", position: "relative" }}>
        <p style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: GOLD, margin: "0 0 4px", fontFamily: FF }}>{data.year} · Year in Review</p>
        <h3 style={{ fontSize: 22, fontWeight: 800, color: "#f5f0e8", margin: 0, fontFamily: FF, letterSpacing: "-0.02em" }}>Your reading year</h3>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, margin: "20px 0 0", background: "rgba(255,255,255,.06)" }}>
        {[
          { label: "Books read",    value: data.booksRead },
          { label: "Pages turned",  value: data.pagesRead?.toLocaleString() },
          { label: "Top genre",     value: data.topGenre || "—" },
          { label: "Best month",    value: data.mostProductiveMonth || "—" },
        ].map((s, i) => (
          <div key={i} style={{ padding: "18px 20px", background: "rgba(26,22,18,.55)" }}>
            <p style={{ fontSize: 10, color: "rgba(245,240,232,.4)", margin: "0 0 6px", fontFamily: FF, letterSpacing: "0.06em", textTransform: "uppercase" }}>{s.label}</p>
            <p style={{ fontSize: 20, fontWeight: 800, color: "#f5f0e8", margin: 0, fontFamily: FF, letterSpacing: "-0.02em", lineHeight: 1 }}>{s.value}</p>
          </div>
        ))}
      </div>

      {(data.longestBookTitle || data.topAuthors?.length > 0) && (
        <div style={{ padding: "18px 24px 24px", position: "relative" }}>
          {data.longestBookTitle && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: 10, color: "rgba(245,240,232,.35)", margin: "0 0 3px", fontFamily: FF }}>Longest read · {data.longestBook} pages</p>
              <p style={{ fontSize: 14, fontWeight: 600, color: "#f5f0e8", margin: 0, fontFamily: FF }}>{data.longestBookTitle}</p>
            </div>
          )}
          {data.topAuthors?.length > 0 && (
            <div>
              <p style={{ fontSize: 10, color: "rgba(245,240,232,.35)", margin: "0 0 3px", fontFamily: FF }}>Favourite author{data.topAuthors.length > 1 ? "s" : ""}</p>
              <p style={{ fontSize: 14, fontWeight: 600, color: GOLD, margin: 0, fontFamily: FF }}>{data.topAuthors.join(" · ")}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const BORDER = "rgba(26,22,18,.1)";

/* ══════════════════════════════════════════════
   Main Page
══════════════════════════════════════════════ */
export default function ReadingProgressPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    libraryService.getAnalytics()
      .then(setAnalytics)
      .catch(() => setError("Could not load your reading analytics."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ minHeight: "100vh", background: CREAM, display: "flex", flexDirection: "column" }}>
      <Header variant="solid" />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", border: `2px solid ${TERRA}`, borderTopColor: "transparent", animation: "spin .8s linear infinite" }} />
        <p style={{ fontSize: 13, color: MUTED, fontFamily: FF }}>Loading your reading journey…</p>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: "100vh", background: CREAM, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <p style={{ color: TERRA, fontFamily: FF }}>{error}</p>
    </div>
  );

  const {
    currentStreak, longestStreak, lastReadMonth,
    totalBooksRead, totalPagesRead, totalBooksWantToRead,
    totalBooksReading, genresExplored, booksThisYear,
    monthlyBooks, genreBreakdown, milestones, yearInReview,
  } = analytics;

  const unlockedCount = milestones.filter(m => m.unlocked).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700;9..40,800&display=swap');
        *, *::before, *::after { box-sizing: border-box; }
        body { background: ${CREAM}; font-family: ${FF}; -webkit-font-smoothing: antialiased; color: ${INK}; }
        @keyframes spin   { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        @keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
        .rp-section { animation: fadeUp .6s ease both; }
        .stat-big:hover .stat-inner { transform: scale(1.02); }
        .stat-inner { transition: transform .2s; }
      `}</style>

      <div style={{ minHeight: "100vh", background: CREAM, color: INK, fontFamily: FF }}>
        <Header variant="solid" />

        {/* ── Hero header ── */}
        <div style={{ background: INK, marginTop: 68, position: "relative", overflow: "hidden" }}>
          {/* Grain overlay */}
          <div style={{ position: "absolute", inset: 0, opacity: .05, pointerEvents: "none",
            backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />

          {/* Large decorative number */}
          <div style={{ position: "absolute", right: -20, top: -10, fontSize: 200, fontWeight: 800, color: "rgba(255,255,255,.03)", lineHeight: 1, fontFamily: FF, userSelect: "none", pointerEvents: "none" }}>
            {totalBooksRead}
          </div>

          <div style={{ maxWidth: 720, margin: "0 auto", padding: "36px 24px 40px", position: "relative" }}>
            <button onClick={() => navigate("/library")} style={{
              display: "inline-flex", alignItems: "center", gap: 6, marginBottom: 28,
              fontSize: 11, color: "rgba(245,240,232,.4)", background: "none", border: "none",
              cursor: "pointer", fontFamily: FF, padding: 0, letterSpacing: "0.04em",
              transition: "color .15s",
            }}
              onMouseEnter={e => e.currentTarget.style.color = "rgba(245,240,232,.8)"}
              onMouseLeave={e => e.currentTarget.style.color = "rgba(245,240,232,.4)"}
            >
              <ArrowLeft size={12} /> Library
            </button>

            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24, flexWrap: "wrap" }}>
              <div>
                <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: TERRA, margin: "0 0 8px" }}>Reading Progress</p>
                <h1 style={{ fontSize: "clamp(28px,5vw,44px)", fontWeight: 800, color: "#f5f0e8", margin: 0, lineHeight: 1.05, letterSpacing: "-0.03em" }}>
                  Your Journey
                </h1>
                {lastReadMonth && (
                  <p style={{ fontSize: 13, color: "rgba(245,240,232,.4)", margin: "8px 0 0", fontFamily: FF }}>
                    Last read · {lastReadMonth}
                  </p>
                )}
              </div>
              <StreakRing current={currentStreak} longest={longestStreak} />
            </div>
          </div>

          {/* Wave cutoff */}
          <svg viewBox="0 0 1440 32" style={{ display: "block", width: "100%", marginBottom: -1 }} preserveAspectRatio="none">
            <path d="M0,32 C360,0 1080,32 1440,16 L1440,32 Z" fill={CREAM} />
          </svg>
        </div>

        {/* ── Content ── */}
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "32px 24px 80px", display: "flex", flexDirection: "column", gap: 32 }}>

          {/* ── Big stats ── */}
          <div className="rp-section" style={{ animationDelay: ".05s" }}>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: MUTED, marginBottom: 14 }}>All time</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                { icon: <BookOpen size={14} color={TERRA} />, label: "Books completed", value: totalBooksRead,             accent: TERRA   },
                { icon: <Trophy   size={14} color={GOLD}  />, label: "Pages read",       value: totalPagesRead,            accent: GOLD    },
                { icon: <Compass  size={14} color="#4a7c9e" />, label: "Genres explored", value: genresExplored,           accent: "#4a7c9e" },
                { icon: <Clock    size={14} color="#5a8a5a" />, label: "Best streak",     value: `${longestStreak} months`, accent: "#5a8a5a" },
              ].map((s, i) => (
                <div key={i} className="stat-big" style={{
                  padding: "20px", background: "#fff",
                  border: `1px solid ${BORDER}`,
                  borderRadius: 10, borderLeft: `3px solid ${s.accent}`,
                  cursor: "default",
                }}>
                  <div className="stat-inner">
                    <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 12 }}>
                      {s.icon}
                      <span style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: MUTED }}>{s.label}</span>
                    </div>
                    <p style={{ fontSize: 32, fontWeight: 800, color: INK, margin: 0, lineHeight: 1, letterSpacing: "-0.03em" }}>
                      {typeof s.value === "number" ? <AnimatedNumber value={s.value} /> : s.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── This year inline pills ── */}
          <div className="rp-section" style={{ animationDelay: ".1s" }}>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: MUTED, marginBottom: 14 }}>{new Date().getFullYear()}</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {[
                { label: "Read this year",    value: booksThisYear,        color: TERRA   },
                { label: "Currently reading", value: totalBooksReading,    color: "#4a7c9e" },
                { label: "Want to read",      value: totalBooksWantToRead, color: MUTED   },
              ].map((s, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "12px 18px", background: "#fff",
                  border: `1px solid ${BORDER}`, borderRadius: 8, flex: "1 1 auto",
                }}>
                  <span style={{ fontSize: 22, fontWeight: 800, color: s.color, letterSpacing: "-0.03em", lineHeight: 1 }}>{s.value}</span>
                  <span style={{ fontSize: 11, color: MUTED, fontWeight: 500, lineHeight: 1.3 }}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Monthly chart ── */}
          <div className="rp-section" style={{ animationDelay: ".15s", background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "24px 24px 20px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <p style={{ fontSize: 16, fontWeight: 700, color: INK, margin: 0, letterSpacing: "-0.01em" }}>Monthly reading</p>
                <p style={{ fontSize: 12, color: MUTED, margin: "3px 0 0" }}>Books completed per month</p>
              </div>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: TERRA }} />
            </div>
            <BarChart data={monthlyBooks} />
          </div>

          {/* ── Genre breakdown ── */}
          <div className="rp-section" style={{ animationDelay: ".2s", background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 12, padding: "24px" }}>
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 16, fontWeight: 700, color: INK, margin: 0, letterSpacing: "-0.01em" }}>Genre breakdown</p>
              <p style={{ fontSize: 12, color: MUTED, margin: "3px 0 0" }}>Hover to explore your reading palette</p>
            </div>
            <DonutChart data={genreBreakdown} />
          </div>

          {/* ── Milestones ── */}
          <div className="rp-section" style={{ animationDelay: ".25s" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div>
                <p style={{ fontSize: 16, fontWeight: 700, color: INK, margin: 0, letterSpacing: "-0.01em" }}>Milestones</p>
                <p style={{ fontSize: 12, color: MUTED, margin: "3px 0 0" }}>{unlockedCount} of {milestones.length} unlocked</p>
              </div>
              <div style={{ display: "flex", gap: 3 }}>
                {milestones.slice(0, 6).map((m, i) => (
                  <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: m.unlocked ? TERRA : "rgba(26,22,18,.15)" }} />
                ))}
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
              {milestones.map((m, i) => <Milestone key={m.id} m={m} index={i} />)}
            </div>
          </div>

          {/* ── Year in review ── */}
          <div className="rp-section" style={{ animationDelay: ".3s" }}>
            <p style={{ fontSize: 16, fontWeight: 700, color: INK, margin: "0 0 14px", letterSpacing: "-0.01em" }}>Year in Review</p>
            <YearInReview data={yearInReview} />
          </div>

          {/* ── CTA ── */}
          <div className="rp-section" style={{ animationDelay: ".35s", textAlign: "center", paddingTop: 8 }}>
            <button onClick={() => navigate("/discover")} style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "13px 28px", background: INK, color: CREAM,
              border: "none", borderRadius: 8, cursor: "pointer",
              fontSize: 13, fontWeight: 600, fontFamily: FF, letterSpacing: "0.01em",
              transition: "background .2s, transform .15s",
              position: "relative", overflow: "hidden",
            }}
              onMouseEnter={e => { e.currentTarget.style.background = TERRA; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = INK; e.currentTarget.style.transform = "none"; }}
            >
              <BookOpen size={14} /> Find your next book
            </button>
          </div>

        </div>
      </div>
    </>
  );
}