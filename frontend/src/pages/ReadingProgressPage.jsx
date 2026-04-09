import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import libraryService from '../services/libraryService';

// ─── Tiny bar chart (no library needed) ──────────────────────────────────────
function MonthlyChart({ data }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="flex items-end gap-1.5 h-28 w-full">
      {data.map((d, i) => {
        const height = d.count === 0 ? 4 : Math.max((d.count / max) * 100, 8);
        const isRecent = d.count > 0;
        return (
          <div key={i} className="flex flex-col items-center gap-1 flex-1 group relative">
            {/* Tooltip */}
            {d.count > 0 && (
              <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#1a1612] text-[#f5f0e8] text-xs px-2 py-1 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
                {d.count} book{d.count !== 1 ? "s" : ""}
              </div>
            )}
            <div
              className="w-full rounded-sm transition-all duration-300 group-hover:opacity-80"
              style={{
                height: `${height}%`,
                background: isRecent
                  ? "linear-gradient(to top, #c0614a, #d4856e)"
                  : "rgba(26,22,18,0.08)",
                minHeight: "4px",
              }}
            />
            <span
              className="text-[9px] leading-none"
              style={{ color: "rgba(26,22,18,0.4)" }}
            >
              {d.month.split(" ")[0]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Donut chart ─────────────────────────────────────────────────────────────
const GENRE_COLORS = [
  "#c0614a", "#c49a3c", "#4a7c9e", "#5a8a5a",
  "#7a5a8a", "#8a6a4a", "#4a8a7a", "#8a4a5a",
];

function DonutChart({ data }) {
  if (!data || data.length === 0) return (
    <div className="flex items-center justify-center h-40 text-sm" style={{ color: "rgba(26,22,18,0.4)" }}>
      No genre data yet
    </div>
  );

  const total = data.reduce((s, d) => s + d.count, 0);
  let cumulative = 0;
  const radius = 60;
  const cx = 80;
  const cy = 80;
  const circumference = 2 * Math.PI * radius;

  const segments = data.map((d, i) => {
    const pct = d.count / total;
    const offset = circumference * (1 - cumulative);
    cumulative += pct;
    return {
      ...d,
      pct,
      dasharray: `${circumference * pct} ${circumference * (1 - pct)}`,
      offset,
      color: GENRE_COLORS[i % GENRE_COLORS.length],
    };
  });

  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 160 160" className="w-32 h-32 flex-shrink-0 -rotate-90">
        {segments.map((s, i) => (
          <circle
            key={i}
            cx={cx} cy={cy} r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth="20"
            strokeDasharray={s.dasharray}
            strokeDashoffset={-s.offset}
            className="transition-all duration-500"
          />
        ))}
        <circle cx={cx} cy={cy} r={50} fill="#faf8f5" />
      </svg>
      <div className="flex flex-col gap-2 flex-1 min-w-0">
        {segments.map((s, i) => (
          <div key={i} className="flex items-center gap-2 min-w-0">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
            <span className="text-xs truncate" style={{ color: "#3d352d" }}>{s.genre}</span>
            <span className="text-xs ml-auto flex-shrink-0 font-medium" style={{ color: "#1a1612" }}>
              {Math.round(s.pct * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Milestone badge ──────────────────────────────────────────────────────────
function MilestoneBadge({ milestone }) {
  return (
    <div
      className="flex flex-col items-center gap-2 p-3 rounded-xl text-center transition-all duration-200"
      style={{
        background: milestone.unlocked ? "#fff" : "rgba(26,22,18,0.04)",
        border: milestone.unlocked
          ? "1.5px solid rgba(192,97,74,0.3)"
          : "1.5px solid rgba(26,22,18,0.08)",
        opacity: milestone.unlocked ? 1 : 0.5,
      }}
      title={milestone.description}
    >
      <span className="text-2xl" style={{ filter: milestone.unlocked ? "none" : "grayscale(1)" }}>
        {milestone.icon}
      </span>
      <div>
        <p className="text-xs font-semibold leading-tight" style={{ color: "#1a1612", fontFamily: "'Playfair Display', serif" }}>
          {milestone.title}
        </p>
        {milestone.unlocked && milestone.unlockedAt && (
          <p className="text-[10px] mt-0.5" style={{ color: "#c0614a" }}>
            {milestone.unlockedAt}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Year-in-review card ──────────────────────────────────────────────────────
function YearInReview({ data }) {
  if (!data || data.booksRead === 0) return (
    <div className="p-6 rounded-2xl text-center" style={{ background: "rgba(26,22,18,0.04)", border: "1.5px solid rgba(26,22,18,0.08)" }}>
      <p className="text-sm" style={{ color: "rgba(26,22,18,0.4)" }}>
        Complete your first book in {data?.year || new Date().getFullYear()} to unlock your Year in Review.
      </p>
    </div>
  );

  const stats = [
    { label: "Books Read", value: data.booksRead },
    { label: "Pages Turned", value: data.pagesRead?.toLocaleString() },
    { label: "Top Genre", value: data.topGenre || "—" },
    { label: "Best Month", value: data.mostProductiveMonth || "—" },
  ];

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: "linear-gradient(135deg, #1a1612 0%, #2d2520 50%, #3d2d25 100%)" }}
    >
      {/* Header */}
      <div className="px-6 pt-6 pb-4 border-b" style={{ borderColor: "rgba(255,255,255,0.08)" }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">✨</span>
          <div>
            <p className="text-xs font-medium tracking-widest uppercase" style={{ color: "rgba(196,154,60,0.8)" }}>
              Your {data.year}
            </p>
            <h3 className="text-xl font-bold" style={{ color: "#f5f0e8", fontFamily: "'Playfair Display', serif" }}>
              Year in Review
            </h3>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-px" style={{ background: "rgba(255,255,255,0.06)" }}>
        {stats.map((s, i) => (
          <div key={i} className="p-4" style={{ background: "rgba(26,22,18,0.6)" }}>
            <p className="text-xs" style={{ color: "rgba(245,240,232,0.4)" }}>{s.label}</p>
            <p className="text-lg font-bold mt-1 leading-tight" style={{ color: "#f5f0e8", fontFamily: "'Playfair Display', serif" }}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Book highlights */}
      {(data.longestBookTitle || data.topAuthors?.length > 0) && (
        <div className="px-6 py-4 space-y-3">
          {data.longestBookTitle && (
            <div>
              <p className="text-xs" style={{ color: "rgba(245,240,232,0.4)" }}>Longest read · {data.longestBook} pages</p>
              <p className="text-sm font-medium mt-0.5 line-clamp-1" style={{ color: "#f5f0e8" }}>
                {data.longestBookTitle}
              </p>
            </div>
          )}
          {data.topAuthors?.length > 0 && (
            <div>
              <p className="text-xs" style={{ color: "rgba(245,240,232,0.4)" }}>
                {data.topAuthors.length > 1 ? "Favourite authors" : "Favourite author"}
              </p>
              <p className="text-sm font-medium mt-0.5" style={{ color: "#c49a3c" }}>
                {data.topAuthors.join(" · ")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub }) {
  return (
    <div
      className="p-4 rounded-xl flex items-start gap-3"
      style={{
        background: "#fff",
        border: "1.5px solid rgba(26,22,18,0.08)",
      }}
    >
      <span className="text-xl mt-0.5">{icon}</span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-none" style={{ color: "#1a1612", fontFamily: "'Playfair Display', serif" }}>
          {value}
        </p>
        <p className="text-xs mt-1" style={{ color: "#7a6e62" }}>{label}</p>
        {sub && <p className="text-xs mt-0.5" style={{ color: "rgba(26,22,18,0.35)" }}>{sub}</p>}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function ReadingProgressPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    libraryService.getAnalytics()
      .then(setAnalytics)
      .catch(() => setError("Could not load your reading analytics."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-4"
        style={{ background: "#f5f0e8" }}
      >
        <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: "#c0614a", borderTopColor: "transparent" }} />
        <p style={{ color: "#7a6e62", fontFamily: "'DM Sans', sans-serif" }}>Loading your reading journey…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#f5f0e8" }}>
        <p style={{ color: "#c0614a" }}>{error}</p>
      </div>
    );
  }

  const { currentStreak, longestStreak, lastReadMonth,
          totalBooksRead, totalPagesRead, totalBooksWantToRead,
          totalBooksReading, genresExplored, booksThisYear,
          pagesThisYear, monthlyBooks, genreBreakdown,
          milestones, yearInReview } = analytics;

  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  return (
    <div
      className="min-h-screen"
      style={{
        background: "#f5f0e8",
        fontFamily: "'DM Sans', sans-serif",
        color: "#1a1612",
      }}
    >
      {/* Google Fonts */}
      <link
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@400;500;600&display=swap"
        rel="stylesheet"
      />

      {/* ── Header ── */}
      <div style={{ background: "#faf8f5", borderBottom: "1px solid rgba(26,22,18,0.08)" }}>
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => navigate("/library")}
            className="flex items-center gap-1.5 text-sm transition-opacity hover:opacity-60"
            style={{ color: "#7a6e62" }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Library
          </button>
          <span style={{ color: "rgba(26,22,18,0.2)" }}>·</span>
          <span className="text-sm font-medium" style={{ color: "#1a1612" }}>Reading Progress</span>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">

        {/* ── Hero: streak + title ── */}
        <div className="text-center py-4">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium mb-4"
            style={{ background: "rgba(192,97,74,0.1)", color: "#c0614a" }}
          >
            🔥 {currentStreak} month{currentStreak !== 1 ? "s" : ""} streak
          </div>
          <h1
            className="text-3xl font-bold mb-1"
            style={{ fontFamily: "'Playfair Display', serif", color: "#1a1612" }}
          >
            Your Reading Journey
          </h1>
          {lastReadMonth && (
            <p className="text-sm" style={{ color: "#7a6e62" }}>
              Last read · {lastReadMonth}
            </p>
          )}
        </div>

        {/* ── Stats grid ── */}
        <div>
          <h2 className="text-xs font-semibold tracking-widest uppercase mb-3" style={{ color: "rgba(26,22,18,0.4)" }}>
            All Time
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <StatCard icon="📚" label="Books completed" value={totalBooksRead} />
            <StatCard icon="📄" label="Pages read" value={totalPagesRead.toLocaleString()} />
            <StatCard icon="🗺️" label="Genres explored" value={genresExplored} />
            <StatCard icon="👑" label="Best streak" value={`${longestStreak}mo`} sub="consecutive months" />
          </div>
        </div>

        {/* ── This year ── */}
        <div>
          <h2 className="text-xs font-semibold tracking-widest uppercase mb-3" style={{ color: "rgba(26,22,18,0.4)" }}>
            {new Date().getFullYear()}
          </h2>
          <div className="grid grid-cols-3 gap-3">
            <StatCard icon="✅" label="Books read" value={booksThisYear} />
            <StatCard icon="📖" label="Currently reading" value={totalBooksReading} />
            <StatCard icon="🔖" label="Want to read" value={totalBooksWantToRead} />
          </div>
        </div>

        {/* ── Monthly timeline ── */}
        <div
          className="p-5 rounded-2xl"
          style={{ background: "#fff", border: "1.5px solid rgba(26,22,18,0.08)" }}
        >
          <h2
            className="text-base font-semibold mb-4"
            style={{ fontFamily: "'Playfair Display', serif", color: "#1a1612" }}
          >
            Books Per Month
          </h2>
          <MonthlyChart data={monthlyBooks} />
        </div>

        {/* ── Genre breakdown ── */}
        <div
          className="p-5 rounded-2xl"
          style={{ background: "#fff", border: "1.5px solid rgba(26,22,18,0.08)" }}
        >
          <h2
            className="text-base font-semibold mb-4"
            style={{ fontFamily: "'Playfair Display', serif", color: "#1a1612" }}
          >
            Genre Breakdown
          </h2>
          <DonutChart data={genreBreakdown} />
        </div>

        {/* ── Milestones ── */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2
              className="text-base font-semibold"
              style={{ fontFamily: "'Playfair Display', serif", color: "#1a1612" }}
            >
              Milestones
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: "rgba(192,97,74,0.1)", color: "#c0614a" }}>
              {unlockedCount} / {milestones.length} unlocked
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {milestones.map((m) => (
              <MilestoneBadge key={m.id} milestone={m} />
            ))}
          </div>
        </div>

        {/* ── Year in review ── */}
        <div>
          <h2
            className="text-base font-semibold mb-3"
            style={{ fontFamily: "'Playfair Display', serif", color: "#1a1612" }}
          >
            Year in Review
          </h2>
          <YearInReview data={yearInReview} />
        </div>

        {/* ── Footer nudge ── */}
        <div className="pb-8 text-center">
          <button
            onClick={() => navigate("/books/search")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all hover:shadow-md hover:scale-105"
            style={{
              background: "#c0614a",
              color: "#fff",
            }}
          >
            Find your next book →
          </button>
        </div>

      </div>
    </div>
  );
}