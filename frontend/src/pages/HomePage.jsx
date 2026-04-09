import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUp, ArrowDown, MessageSquare, Pin, Lock,
  TrendingUp, Zap, Star, Clock, ChevronLeft, ChevronRight,
  BookOpen, Castle, Sparkles, Users, Eye, EyeOff,
  Newspaper, UserPlus, RefreshCw,
} from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import apiClient from '@/services/apiClient';
import browseService from '@/services/browseService';

/* ═══════════════════════════════════════════════════════
   fortread — HomePage (/home)
   Reddit-style feed: Hot / New / Top / Trending
   + NYT Trending shelf + Suggested Forts sidebar
   Design: parchment editorial (matches Library/Discover)
════════════════════════════════════════════════════════ */

// ─── API calls ────────────────────────────────────────────────────────────────

const feedApi = {
  getFeed: async (sort, page, size = 10) => {
    const res = await apiClient.get(`/feed?sort=${sort}&page=${page}&size=${size}`);
    return res.data?.data;
  },
  getSuggestedForts: async () => {
    const res = await apiClient.get('/feed/suggested-forts');
    return res.data?.data || [];
  },
};

// ─── Sort tabs ────────────────────────────────────────────────────────────────

const SORT_TABS = [
  { id: 'hot',      label: 'Hot',      icon: <TrendingUp size={13} /> },
  { id: 'new',      label: 'New',      icon: <Clock size={13} />      },
  { id: 'top',      label: 'Top',      icon: <Star size={13} />       },
  { id: 'trending', label: 'Trending', icon: <Zap size={13} />        },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr) {
  const d    = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  if (diff < 60000)    return 'just now';
  if (diff < 3600000)  return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function scoreLabel(up, down) {
  const score = up - down;
  if (score >= 1000) return `${(score / 1000).toFixed(1)}k`;
  return score.toString();
}

// ─── Post card ────────────────────────────────────────────────────────────────

function PostCard({ post }) {
  const navigate = useNavigate();
  const score    = post.upvoteCount - post.downvoteCount;

  return (
    <article
      onClick={() => navigate(`/forts/posts/${post.id}`)}
      className="bg-[#faf8f5] border border-[rgba(26,22,18,.08)] hover:border-[rgba(26,22,18,.18)] hover:bg-white cursor-pointer transition-all duration-150 group"
    >
      {/* Vote strip */}
      <div className="flex">
        <div className="flex flex-col items-center gap-1 px-3 pt-4 pb-4 bg-[#f5f0e8] border-r border-[rgba(26,22,18,.06)] min-w-[52px]">
          <button
            onClick={e => e.stopPropagation()}
            className="p-1 rounded hover:bg-[#ede6d6] transition-colors"
          >
            <ArrowUp size={16} className={post.userVote === 1 ? 'text-[#c0614a]' : 'text-[#7a6e62]'} />
          </button>
          <span className="text-[12px] font-bold text-[#1a1612]">{scoreLabel(post.upvoteCount, post.downvoteCount)}</span>
          <button
            onClick={e => e.stopPropagation()}
            className="p-1 rounded hover:bg-[#ede6d6] transition-colors"
          >
            <ArrowDown size={16} className={post.userVote === -1 ? 'text-blue-500' : 'text-[#7a6e62]'} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 min-w-0">
          {/* Fort + meta row */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Link
              to={`/forts/${post.fortName}`}
              onClick={e => e.stopPropagation()}
              className="flex items-center gap-1.5 hover:underline"
            >
              {post.fortIconUrl ? (
                <img src={post.fortIconUrl} alt="" className="w-4 h-4 rounded-full object-cover" />
              ) : (
                <div className="w-4 h-4 rounded-full bg-[#c0614a] flex items-center justify-center">
                  <Castle size={8} className="text-white" />
                </div>
              )}
              <span className="text-[11px] font-bold text-[#1a1612]">f/{post.fortDisplayName}</span>
            </Link>
            <span className="text-[#7a6e62] text-[10px]">·</span>
            <span className="text-[10px] text-[#7a6e62]">
              {post.isAnonymous ? 'Anonymous Reader' : `u/${post.authorName}`}
            </span>
            <span className="text-[#7a6e62] text-[10px]">·</span>
            <span className="text-[10px] text-[#7a6e62]">{timeAgo(post.createdAt)}</span>
            {post.isPinned && (
              <span className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded">
                <Pin size={8} /> Pinned
              </span>
            )}
            {post.isLocked && (
              <span className="flex items-center gap-0.5 text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded">
                <Lock size={8} /> Locked
              </span>
            )}
          </div>

          {/* Title */}
          <h2 className="font-['Playfair_Display'] font-bold text-[17px] text-[#1a1612] leading-snug mb-2 group-hover:text-[#c0614a] transition-colors">
            {post.title}
          </h2>

          {/* Preview */}
          {post.content && (
            <p className="text-[13px] text-[#3d352d] leading-relaxed line-clamp-3 mb-3 font-serif">
              {post.content}
            </p>
          )}

          {/* Footer */}
          <div className="flex items-center gap-4">
            <button
              onClick={e => { e.stopPropagation(); navigate(`/forts/posts/${post.id}`); }}
              className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7a6e62] hover:text-[#1a1612] transition-colors"
            >
              <MessageSquare size={13} />
              {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
            </button>
            <Link
              to={`/forts/${post.fortName}`}
              onClick={e => e.stopPropagation()}
              className="text-[11px] font-semibold text-[#7a6e62] hover:text-[#c0614a] transition-colors"
            >
              Visit fort →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

// ─── Post skeleton ────────────────────────────────────────────────────────────

function PostSkeleton() {
  return (
    <div className="bg-[#faf8f5] border border-[rgba(26,22,18,.08)] animate-pulse">
      <div className="flex">
        <div className="w-[52px] bg-[#f5f0e8] border-r border-[rgba(26,22,18,.06)]" />
        <div className="flex-1 p-4 space-y-3">
          <div className="h-3 bg-[#ede6d6] rounded w-48" />
          <div className="h-5 bg-[#ede6d6] rounded w-3/4" />
          <div className="h-3 bg-[#ede6d6] rounded w-full" />
          <div className="h-3 bg-[#ede6d6] rounded w-2/3" />
          <div className="h-3 bg-[#ede6d6] rounded w-24 mt-2" />
        </div>
      </div>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1);

  return (
    <div className="flex items-center justify-center gap-1 mt-6">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page === 0}
        className="p-2 border border-[rgba(26,22,18,.1)] rounded hover:bg-[#ede6d6] disabled:opacity-30 transition-colors"
      >
        <ChevronLeft size={14} className="text-[#1a1612]" />
      </button>

      {pages.map(p => (
        <button key={p} onClick={() => onChange(p - 1)}
          className={`w-8 h-8 text-[12px] font-semibold rounded border transition-all ${
            page === p - 1
              ? 'bg-[#1a1612] text-white border-[#1a1612]'
              : 'border-[rgba(26,22,18,.1)] text-[#7a6e62] hover:bg-[#ede6d6] hover:text-[#1a1612]'
          }`}>
          {p}
        </button>
      ))}

      {totalPages > 7 && <span className="text-[#7a6e62] text-xs px-1">…{totalPages}</span>}

      <button
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages - 1}
        className="p-2 border border-[rgba(26,22,18,.1)] rounded hover:bg-[#ede6d6] disabled:opacity-30 transition-colors"
      >
        <ChevronRight size={14} className="text-[#1a1612]" />
      </button>
    </div>
  );
}

// ─── NYT Trending sidebar shelf ───────────────────────────────────────────────

function NytSidebarShelf() {
  const [books,   setBooks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollRef             = useRef ? null : null;

  useEffect(() => {
    browseService.getNytBestsellers()
      .then(shelf => setBooks(shelf?.books || []))
      .catch(() => setBooks([]))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && books.length === 0) return null;

  return (
    <div className="bg-[#faf8f5] border border-[rgba(26,22,18,.08)] p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <Newspaper size={13} className="text-[#c0614a]" />
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#c0614a]">NYT Bestsellers</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="flex gap-2.5 animate-pulse">
              <div className="w-9 h-[52px] bg-[#ede6d6] flex-shrink-0 rounded" />
              <div className="flex-1 space-y-1.5 pt-1">
                <div className="h-2.5 bg-[#ede6d6] rounded w-full" />
                <div className="h-2 bg-[#ede6d6] rounded w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-0.5">
          {books.slice(0, 5).map((book, i) => (
            <div key={i}
              onClick={() => book.googleBooksId && (window.location.href = `/books/${book.googleBooksId}`)}
              className={`flex gap-2.5 p-2 group rounded hover:bg-[#f5f0e8] transition-colors ${book.googleBooksId ? 'cursor-pointer' : ''}`}>
              <div className="flex-shrink-0 w-9 h-[52px] bg-[#ede6d6] border-l-2 border-[#1a1612] group-hover:border-[#c0614a] transition-colors overflow-hidden rounded-sm">
                {book.coverImage ? (
                  <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen size={12} className="text-[#7a6e62] opacity-40" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0 pt-0.5">
                <p className="text-[11px] font-bold text-[#1a1612] line-clamp-2 leading-tight group-hover:text-[#c0614a] transition-colors">
                  {book.title}
                </p>
                <p className="text-[10px] text-[#7a6e62] mt-0.5 truncate">
                  {Array.isArray(book.authors) ? book.authors[0] : book.authors}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Link to="/library"
        className="block text-center text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] hover:text-[#c0614a] transition-colors mt-3 pt-3 border-t border-[rgba(26,22,18,.06)]">
        See all in Library →
      </Link>
    </div>
  );
}

// ─── Suggested forts sidebar ──────────────────────────────────────────────────

function SuggestedForts() {
  const [forts,   setForts]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    feedApi.getSuggestedForts()
      .then(data => setForts(data || []))
      .catch(() => setForts([]))
      .finally(() => setLoading(false));
  }, []);

  if (!loading && forts.length === 0) return null;

  return (
    <div className="bg-[#faf8f5] border border-[rgba(26,22,18,.08)] p-4 mb-4">
      <div className="flex items-center gap-2 mb-3">
        <Castle size={13} className="text-[#c0614a]" />
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#c0614a]">Suggested Forts</span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="flex items-center gap-2 animate-pulse">
              <div className="w-8 h-8 rounded-full bg-[#ede6d6] flex-shrink-0" />
              <div className="flex-1 space-y-1">
                <div className="h-3 bg-[#ede6d6] rounded w-24" />
                <div className="h-2 bg-[#ede6d6] rounded w-16" />
              </div>
              <div className="h-6 w-12 bg-[#ede6d6] rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {forts.map((fort) => (
            <div key={fort.id} className="flex items-center gap-2.5">
              <Link to={`/forts/${fort.name}`} className="flex-shrink-0">
                {fort.iconUrl ? (
                  <img src={fort.iconUrl} alt="" className="w-8 h-8 rounded-full object-cover border border-[rgba(26,22,18,.1)]" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#c0614a]/10 border border-[#c0614a]/20 flex items-center justify-center">
                    <Castle size={12} className="text-[#c0614a]" />
                  </div>
                )}
              </Link>
              <div className="flex-1 min-w-0">
                <Link to={`/forts/${fort.name}`}
                  className="text-[12px] font-bold text-[#1a1612] hover:text-[#c0614a] transition-colors block truncate">
                  f/{fort.displayName}
                </Link>
                <div className="flex items-center gap-1 text-[10px] text-[#7a6e62]">
                  <Users size={9} />
                  <span>{fort.memberCount?.toLocaleString()} members</span>
                </div>
              </div>
              <Link to={`/forts/${fort.name}`}
                className="flex-shrink-0 text-[10px] font-bold text-[#c0614a] border border-[#c0614a]/30 px-2.5 py-1 rounded hover:bg-[#c0614a] hover:text-white transition-all">
                Join
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Discover CTA sidebar card ────────────────────────────────────────────────

function DiscoverCta() {
  return (
    <div className="bg-[#1a1612] p-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-20 h-20 bg-[#c0614a]/10 rounded-full -translate-y-8 translate-x-8" />
      <Sparkles size={18} className="text-[#c0614a] mb-2" />
      <p className="font-['Playfair_Display'] font-bold text-white text-[15px] leading-snug mb-1">
        Find your next read
      </p>
      <p className="text-[11px] text-[#7a6e62] leading-relaxed mb-3">
        Our AI recommends books based on your mood and taste.
      </p>
      <Link to="/discover"
        className="block text-center text-[11px] font-bold uppercase tracking-widest bg-[#c0614a] text-white py-2.5 hover:bg-[#a8503b] transition-colors">
        Try Discover →
      </Link>
    </div>
  );
}

// ─── Main HomePage ────────────────────────────────────────────────────────────

export default function HomePage() {
  const [sort,       setSort]       = useState('hot');
  const [page,       setPage]       = useState(0);
  const [posts,      setPosts]      = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);

  const loadFeed = useCallback(async (s, p) => {
    setLoading(true);
    setError(null);
    try {
      const data = await feedApi.getFeed(s, p);
      setPosts(data?.content || []);
      setTotalPages(data?.totalPages || 0);
    } catch (err) {
      console.error(err);
      setError('Could not load feed. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed(sort, page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [sort, page, loadFeed]);

  const handleSort = (s) => {
    setSort(s);
    setPage(0);
  };

  return (
    <div className="min-h-screen bg-[#f5f0e8] font-['DM_Sans'] text-[#1a1612]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');
      `}</style>

      <Header variant="solid" />

      <main className="max-w-6xl mx-auto px-4 pt-24 pb-16">
        <div className="flex gap-6">

          {/* ── Feed column ── */}
          <div className="flex-1 min-w-0">

            {/* Sort tabs */}
            <div className="flex items-center gap-1 mb-4 bg-[#ede6d6] p-1 rounded w-fit">
              {SORT_TABS.map(tab => (
                <button key={tab.id} onClick={() => handleSort(tab.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 text-[11px] font-bold uppercase tracking-widest rounded transition-all ${
                    sort === tab.id
                      ? 'bg-[#1a1612] text-white'
                      : 'text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#f5f0e8]'
                  }`}>
                  {tab.icon}{tab.label}
                </button>
              ))}
              <button onClick={() => loadFeed(sort, page)}
                className="p-2 text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#f5f0e8] rounded transition-colors ml-1"
                title="Refresh">
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            {/* Posts */}
            <div className="space-y-2">
              {loading
                ? [...Array(5)].map((_, i) => <PostSkeleton key={i} />)
                : posts.length > 0
                  ? posts.map(post => <PostCard key={post.id} post={post} />)
                  : (
                    <div className="text-center py-20 bg-[#ede6d6] border border-dashed border-[rgba(26,22,18,.15)]">
                      <Castle size={36} className="text-[#c0614a] opacity-30 mx-auto mb-3" />
                      <p className="font-['Playfair_Display'] font-bold text-[#1a1612] text-xl mb-2">
                        The feed is quiet
                      </p>
                      <p className="text-[#7a6e62] text-sm mb-4">
                        No posts yet in this category. Be the first to post.
                      </p>
                      <Link to="/forts"
                        className="inline-flex items-center gap-2 bg-[#1a1612] text-white text-[11px] font-bold uppercase tracking-widest px-5 py-3 hover:bg-[#c0614a] transition-colors">
                        Browse Forts
                      </Link>
                    </div>
                  )
              }
            </div>

            {/* Pagination */}
            {!loading && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={p => setPage(p)}
              />
            )}
          </div>

          {/* ── Right sidebar ── */}
          <aside className="hidden lg:block w-72 flex-shrink-0">
            <NytSidebarShelf />
            <SuggestedForts />
            <DiscoverCta />
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}