import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BookmarkPlus, BookmarkCheck, Star,
  Calendar, BookOpen, Globe, Users, Loader2, Edit3, Trash2, X
} from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import bookService from '../services/bookSearchService';
import libraryService from '../services/libraryService';



const READING_STATUSES = [
  { value: 'WANT_TO_READ', label: 'Want to Read',       color: '#7a6e62', bg: 'rgba(122,110,98,.1)'  },
  { value: 'READING',      label: 'Currently Reading',  color: '#c0614a', bg: 'rgba(192,97,74,.1)'   },
  { value: 'COMPLETED',    label: 'Completed',           color: '#3a7a4a', bg: 'rgba(58,122,74,.1)'   },
  { value: 'ON_HOLD',      label: 'On Hold',             color: '#b07a20', bg: 'rgba(196,154,60,.12)' },
  { value: 'DNF',          label: 'Did Not Finish',      color: '#a04e3b', bg: 'rgba(160,78,59,.1)'   },
];

function formatAuthors(authors) {
  if (!authors || authors.length === 0) return 'Unknown Author';
  if (authors.length === 1) return authors[0];
  if (authors.length === 2) return authors.join(' and ');
  return `${authors.slice(0, -1).join(', ')}, and ${authors[authors.length - 1]}`;
}

const inputStyle = (focused, name) => ({
  width: '100%', padding: '10px 14px', fontSize: 14,
  fontFamily: "'DM Sans', sans-serif", color: '#1a1612',
  background: '#fff',
  border: `1px solid ${focused === name ? '#c0614a' : 'rgba(26,22,18,.15)'}`,
  borderRadius: 6, outline: 'none',
  boxShadow: focused === name ? '0 0 0 3px rgba(192,97,74,.1)' : 'none',
  transition: 'border-color .2s, box-shadow .2s', lineHeight: 1.5,
});

const labelStyle = {
  display: 'block', fontSize: 12, fontWeight: 500,
  color: '#1a1612', letterSpacing: '0.02em', marginBottom: 6,
  fontFamily: "'DM Sans', sans-serif",
};

/* ─── Edit Dialog ─────────────────────────────── */
function EditDialog({ open, onClose, book, formData, onChange, onSubmit, saving }) {
  const [focused, setFocused] = useState(null);
  if (!open) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(26,22,18,.55)', backdropFilter: 'blur(4px)' }} onClick={onClose} />
      <div style={{
        position: 'relative', width: '100%', maxWidth: 480,
        background: '#f5f0e8', borderRadius: 12, overflow: 'hidden',
        border: '1px solid rgba(26,22,18,.12)',
        boxShadow: '0 24px 80px rgba(26,22,18,.2)',
        fontFamily: "'DM Sans', sans-serif",
        animation: 'modalIn .2s ease',
        maxHeight: '90vh', overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{ background: '#1a1612', padding: '20px 24px 18px', borderBottom: '1px solid rgba(255,255,255,.07)', position: 'sticky', top: 0, zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, color: '#f5f0e8', margin: 0 }}>Update book details</p>
              <p style={{ fontSize: 11, color: 'rgba(245,240,232,.45)', margin: '2px 0 0', fontStyle: 'italic' }}>Track your reading progress</p>
            </div>
            <button onClick={onClose} style={{ background: 'rgba(255,255,255,.08)', border: 'none', borderRadius: 5, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(245,240,232,.6)' }}>
              <X size={13} />
            </button>
          </div>
        </div>

        <form onSubmit={onSubmit} style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Status */}
          <div>
            <label style={labelStyle}>Reading status</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {READING_STATUSES.map(s => (
                <button key={s.value} type="button" onClick={() => onChange({ ...formData, readingStatus: s.value })} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
                  background: formData.readingStatus === s.value ? s.bg : '#fff',
                  border: `1px solid ${formData.readingStatus === s.value ? s.color : 'rgba(26,22,18,.12)'}`,
                  borderLeft: `3px solid ${formData.readingStatus === s.value ? s.color : 'transparent'}`,
                  borderRadius: 6, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
                  fontSize: 13, color: formData.readingStatus === s.value ? s.color : '#3d352d',
                  fontWeight: formData.readingStatus === s.value ? 500 : 400,
                  transition: 'all .15s', textAlign: 'left',
                }}>{s.label}</button>
              ))}
            </div>
          </div>

          {/* Current page */}
          <div>
            <label style={labelStyle} htmlFor="bd-page">
              Current page {book.pageCount ? `(of ${book.pageCount})` : ''}
            </label>
            <input
              id="bd-page" type="number" min="0" max={book.pageCount || undefined}
              value={formData.currentPage}
              onChange={e => onChange({ ...formData, currentPage: e.target.value })}
              placeholder="Enter current page"
              onFocus={() => setFocused('page')} onBlur={() => setFocused(null)}
              style={inputStyle(focused, 'page')}
            />
          </div>

          {/* Rating */}
          <div>
            <label style={labelStyle}>Your rating</label>
            <div style={{ display: 'flex', gap: 6 }}>
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button"
                  onClick={() => onChange({ ...formData, rating: formData.rating === String(n) ? '' : String(n) })}
                  style={{
                    width: 40, height: 40, borderRadius: 6, border: `1px solid ${Number(formData.rating) >= n ? '#c49a3c' : 'rgba(26,22,18,.12)'}`,
                    background: Number(formData.rating) >= n ? 'rgba(196,154,60,.1)' : '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: 'pointer', transition: 'all .15s',
                  }}>
                  <Star size={16} color={Number(formData.rating) >= n ? '#c49a3c' : '#c0b8b0'}
                    fill={Number(formData.rating) >= n ? '#c49a3c' : 'none'} />
                </button>
              ))}
              {formData.rating && (
                <button type="button" onClick={() => onChange({ ...formData, rating: '' })} style={{
                  fontSize: 11, color: '#7a6e62', background: 'none', border: 'none',
                  cursor: 'pointer', padding: '0 4px', fontFamily: "'DM Sans', sans-serif",
                }}>clear</button>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <label style={{ ...labelStyle, marginBottom: 0 }} htmlFor="bd-notes">Notes</label>
              <span style={{ fontSize: 11, color: formData.notes.length > 1800 ? '#c0614a' : '#7a6e62', fontFamily: "'DM Sans', sans-serif" }}>
                {formData.notes.length}/2000
              </span>
            </div>
            <textarea
              id="bd-notes" rows={4} maxLength={2000}
              value={formData.notes}
              onChange={e => onChange({ ...formData, notes: e.target.value })}
              placeholder="Your thoughts about this book…"
              onFocus={() => setFocused('notes')} onBlur={() => setFocused(null)}
              style={{ ...inputStyle(focused, 'notes'), resize: 'vertical', minHeight: 96 }}
            />
          </div>

          <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
            <button type="button" onClick={onClose} style={{
              flex: 1, padding: '11px', fontSize: 13, color: '#7a6e62',
              background: '#fff', border: '1px solid rgba(26,22,18,.15)', borderRadius: 6,
              cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
            }}>Cancel</button>
            <button type="submit" disabled={saving} style={{
              flex: 1, padding: '11px', fontSize: 13, fontWeight: 500,
              color: '#f5f0e8', background: saving ? '#c0b8b0' : '#1a1612',
              border: 'none', borderRadius: 6, cursor: saving ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              fontFamily: "'DM Sans', sans-serif", transition: 'background .2s',
            }}>
              {saving ? <><Loader2 size={13} style={{ animation: 'spin .8s linear infinite' }} /> Saving…</> : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Stars ──────────────────────────────────── */
function Stars({ rating, size = 16, color = '#c49a3c' }) {
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {[...Array(5)].map((_, i) => (
        <Star key={i} size={size}
          color={i < Math.floor(rating) ? color : '#e0d6c2'}
          fill={i < Math.floor(rating) ? color : 'none'} />
      ))}
    </div>
  );
}

/* ─── Progress bar ───────────────────────────── */
function ProgressBar({ value }) {
  return (
    <div style={{ height: 4, borderRadius: 2, background: 'rgba(26,22,18,.1)', overflow: 'hidden', marginTop: 6 }}>
      <div style={{ height: '100%', width: `${value}%`, background: '#c0614a', borderRadius: 2, transition: 'width .4s ease' }} />
    </div>
  );
}

/* ─── Status pill ────────────────────────────── */
function StatusPill({ status }) {
  const s = READING_STATUSES.find(r => r.value === status);
  if (!s) return null;
  return (
    <span style={{
      display: 'inline-block', padding: '4px 12px', borderRadius: 20, fontSize: 11,
      fontWeight: 600, letterSpacing: '0.04em', fontFamily: "'DM Sans', sans-serif",
      color: s.color, background: s.bg, border: `1px solid ${s.color}30`,
    }}>{s.label}</span>
  );
}

/* ─── Meta row ───────────────────────────────── */
function MetaRow({ icon: Icon, label, value, accent }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
      <div style={{
        width: 32, height: 32, borderRadius: 6, background: 'rgba(26,22,18,.06)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <Icon size={14} color={accent || '#c0614a'} />
      </div>
      <div>
        <p style={{ fontSize: 10, color: '#7a6e62', margin: '0 0 2px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>{label}</p>
        <p style={{ fontSize: 13, color: '#1a1612', margin: 0, fontWeight: 400 }}>{value}</p>
      </div>
    </div>
  );
}

/* ══════════ MAIN PAGE ══════════ */
const BookDetail = () => {
  const { googleBooksId } = useParams();
  const navigate = useNavigate();

  const [book,           setBook]           = useState(null);
  const [loading,        setLoading]        = useState(true);
  const [error,          setError]          = useState(null);
  const [isSaved,        setIsSaved]        = useState(false);
  const [savedBookData,  setSavedBookData]  = useState(null);
  const [savingBook,     setSavingBook]     = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [editOpen,       setEditOpen]       = useState(false);
  const [editFormData,   setEditFormData]   = useState({ readingStatus: 'WANT_TO_READ', notes: '', currentPage: '', rating: '' });

  useEffect(() => { fetchBookDetails(); }, [googleBooksId]);
  useEffect(() => { if (book) checkIfSaved(); }, [book]);

  async function fetchBookDetails() {
    setLoading(true); setError(null);
    try { setBook(await bookService.getBookDetails(googleBooksId)); }
    catch { setError('Failed to load book details'); }
    finally { setLoading(false); }
  }

  async function checkIfSaved() {
    const token = localStorage.getItem('accessToken');
    if (!token) { setCheckingStatus(false); setIsSaved(false); return; }
    setCheckingStatus(true);
    try {
      const res = await libraryService.isBookSaved(googleBooksId);
      setIsSaved(res.data);
      if (res.data) {
        const saved = await libraryService.getSavedBook(googleBooksId);
        setSavedBookData(saved.data);
        setEditFormData({
          readingStatus: saved.data.readingStatus || 'WANT_TO_READ',
          notes: saved.data.notes || '',
          currentPage: saved.data.currentPage || '',
          rating: saved.data.rating || '',
        });
      }
    } catch { setIsSaved(false); setSavedBookData(null); }
    finally { setCheckingStatus(false); }
  }

  async function handleSaveBook() {
    setSavingBook(true);
    try {
      await libraryService.saveBook(googleBooksId, book, { initialStatus: 'WANT_TO_READ' });
      setIsSaved(true);
      toast.success('Book added to your library');
      await checkIfSaved();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save book'); }
    finally { setSavingBook(false); }
  }

  async function handleUnsaveBook() {
    setSavingBook(true);
    try { await libraryService.unsaveBook(googleBooksId); setIsSaved(false); setSavedBookData(null); toast.success('Book removed from library'); }
    catch { toast.error('Failed to remove book'); }
    finally { setSavingBook(false); }
  }

  async function handleUpdateBook(e) {
    e.preventDefault(); setSavingBook(true);
    try {
      await libraryService.updateSavedBook(googleBooksId, {
        readingStatus: editFormData.readingStatus,
        notes: editFormData.notes || null,
        currentPage: editFormData.currentPage ? parseInt(editFormData.currentPage) : null,
        rating: editFormData.rating ? parseInt(editFormData.rating) : null,
      });
      toast.success('Book updated successfully');
      setEditOpen(false);
      await checkIfSaved();
    } catch { toast.error('Failed to update book'); }
    finally { setSavingBook(false); }
  }

  /* ── Loading ── */
  if (loading) return (
    <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column', background: '#f5f0e8', fontFamily: "'DM Sans', sans-serif" }}>
      <Header />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, borderRadius: '50%', border: '3px solid rgba(192,97,74,.2)', borderTopColor: '#c0614a', animation: 'spin .8s linear infinite', margin: '0 auto 14px' }} />
          <p style={{ fontSize: 13, color: '#7a6e62' }}>Loading book details…</p>
        </div>
      </div>
    </div>
  );

  /* ── Error ── */
  if (error || !book) return (
    <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column', background: '#f5f0e8', fontFamily: "'DM Sans', sans-serif" }}>
      <Header />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px' }}>
        <div style={{ width: 56, height: 56, borderRadius: 10, background: '#1a1612', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <BookOpen size={24} color='#c0614a' />
        </div>
        <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: '#1a1612', margin: '0 0 6px' }}>Failed to load book</p>
        <p style={{ fontSize: 13, color: '#7a6e62', margin: '0 0 24px' }}>{error || 'Something went wrong'}</p>
        <button onClick={() => navigate(-1)} style={{
          display: 'inline-flex', alignItems: 'center', gap: 7, padding: '11px 22px',
          fontSize: 13, fontWeight: 500, color: '#f5f0e8', background: '#1a1612',
          border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: "'DM Sans', sans-serif",
        }}><ArrowLeft size={14} /> Go back</button>
      </div>
    </div>
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        :root { --ink:#1a1612;--cream:#f5f0e8;--cream2:#ede6d6;--terra:#c0614a;--muted:#7a6e62;--bdr:rgba(26,22,18,.1); }
        body { background: var(--cream); font-family: 'DM Sans', sans-serif; -webkit-font-smoothing: antialiased; color: var(--ink); }
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes modalIn { from { opacity:0;transform:scale(.96); } to { opacity:1;transform:scale(1); } }
        @keyframes fadeUp  { from { opacity:0;transform:translateY(16px); } to { opacity:1;transform:translateY(0); } }
        .bd-main { animation: fadeUp .6s cubic-bezier(.16,1,.3,1) both; }

        /* Description prose */
        .bd-description p   { margin-bottom: 12px; }
        .bd-description b,
        .bd-description strong { font-weight: 500; }
        .bd-description a   { color: var(--terra); text-decoration: none; }

        @media(max-width:768px) {
          .bd-layout { grid-template-columns: 1fr !important; }
          .bd-sticky { position: static !important; }
        }
      `}</style>

      <EditDialog
        open={editOpen} onClose={() => setEditOpen(false)}
        book={book} formData={editFormData}
        onChange={setEditFormData} onSubmit={handleUpdateBook} saving={savingBook}
      />

      <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column', background: '#f5f0e8' }}>
        <Header />

        <main style={{ flex: 1 }}>

          {/* ── Ink strip hero ── */}
          <div style={{
            background: '#1a1612', paddingTop: 88, paddingBottom: 48,
            paddingLeft: 48, paddingRight: 48, position: 'relative', overflow: 'hidden',
          }}>
            {/* Grain */}
            <div style={{
              position: 'absolute', inset: 0, opacity: .04, pointerEvents: 'none',
              backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }} />

            <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative' }}>
              <button onClick={() => navigate(-1)} style={{
                display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 32,
                fontSize: 12, color: 'rgba(245,240,232,.5)', background: 'none', border: 'none',
                cursor: 'pointer', fontFamily: "'DM Sans', sans-serif", transition: 'color .2s',
                padding: 0, letterSpacing: '0.02em',
              }}
                onMouseEnter={e => e.currentTarget.style.color = '#f5f0e8'}
                onMouseLeave={e => e.currentTarget.style.color = 'rgba(245,240,232,.5)'}
              >
                <ArrowLeft size={13} /> Back
              </button>

              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 32 }}>
                {/* Cover thumb */}
                <div style={{
                  width: 90, flexShrink: 0, aspectRatio: '2/3',
                  borderRadius: '4px 8px 8px 4px',
                  overflow: 'hidden', boxShadow: '6px 8px 32px rgba(0,0,0,.4)',
                  borderLeft: '5px solid #c0614a', background: '#2a2520',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {book.coverImage
                    ? <img src={book.coverImage} alt={book.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <BookOpen size={28} color='rgba(192,97,74,.5)' />
                  }
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    fontSize: 10, fontWeight: 500, letterSpacing: '0.12em',
                    textTransform: 'uppercase', color: '#c0614a', marginBottom: 10,
                  }}>
                    <span style={{ display: 'block', width: 16, height: 1, background: '#c0614a' }} />
                    Book details
                  </span>
                  <h1 style={{
                    fontFamily: "'Playfair Display', serif",
                    fontSize: 'clamp(26px,4vw,48px)', fontWeight: 900,
                    lineHeight: 1.05, letterSpacing: '-0.02em', color: '#f5f0e8',
                    margin: '0 0 10px',
                    overflow: 'hidden', textOverflow: 'ellipsis',
                    display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
                  }}>{book.title}</h1>
                  {book.authors?.length > 0 && (
                    <p style={{ fontSize: 15, color: 'rgba(245,240,232,.6)', margin: '0 0 14px', fontWeight: 300 }}>
                      by <span style={{ color: '#c0614a', fontWeight: 500, fontStyle: 'italic' }}>{formatAuthors(book.authors)}</span>
                    </p>
                  )}
                  {book.averageRating && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Stars rating={book.averageRating} color='#c49a3c' />
                      <span style={{ fontSize: 14, fontWeight: 500, color: '#f5f0e8' }}>{book.averageRating}</span>
                      {book.ratingsCount && <span style={{ fontSize: 12, color: 'rgba(245,240,232,.4)' }}>({book.ratingsCount.toLocaleString()} ratings)</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Content grid ── */}
          <div style={{ maxWidth: 1100, margin: '0 auto', padding: '40px 48px 80px' }}>
            <div className="bd-layout" style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 40, alignItems: 'start' }}>

              {/* ── Left: sidebar ── */}
              <div className="bd-sticky" style={{ position: 'sticky', top: 88 }}>

                {/* Large cover */}
                <div style={{
                  aspectRatio: '2/3', borderRadius: '4px 10px 10px 4px',
                  overflow: 'hidden', boxShadow: '4px 6px 28px rgba(26,22,18,.18)',
                  borderLeft: '6px solid #c0614a', background: '#ede6d6',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 20,
                }}>
                  {book.coverImage
                    ? <img src={book.coverImage} alt={book.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <BookOpen size={40} color='rgba(192,97,74,.4)' />
                  }
                </div>

                {/* Library actions */}
                {checkingStatus ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px', background: '#fff', border: '1px solid rgba(26,22,18,.1)', borderRadius: 6, marginBottom: 14, color: '#7a6e62', fontSize: 13 }}>
                    <Loader2 size={14} style={{ animation: 'spin .8s linear infinite' }} /> Checking…
                  </div>
                ) : !isSaved ? (
                  <button onClick={handleSaveBook} disabled={savingBook} style={{
                    width: '100%', padding: '12px', marginBottom: 14, fontSize: 13, fontWeight: 500,
                    color: '#f5f0e8', background: savingBook ? '#c0b8b0' : '#c0614a',
                    border: 'none', borderRadius: 6, cursor: savingBook ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    fontFamily: "'DM Sans', sans-serif",
                    boxShadow: '0 4px 16px rgba(192,97,74,.25)', transition: 'background .2s, box-shadow .2s',
                  }}
                    onMouseEnter={e => { if (!savingBook) e.currentTarget.style.background = '#a04e3b'; }}
                    onMouseLeave={e => { if (!savingBook) e.currentTarget.style.background = '#c0614a'; }}
                  >
                    {savingBook
                      ? <><Loader2 size={13} style={{ animation: 'spin .8s linear infinite' }} /> Saving…</>
                      : <><BookmarkPlus size={14} /> Save to library</>}
                  </button>
                ) : (
                  <div style={{ marginBottom: 14 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px',
                      background: 'rgba(58,122,74,.08)', border: '1px solid rgba(58,122,74,.25)',
                      borderRadius: 6, marginBottom: 10,
                    }}>
                      <BookmarkCheck size={15} color='#3a7a4a' />
                      <span style={{ fontSize: 13, fontWeight: 500, color: '#3a7a4a', fontFamily: "'DM Sans', sans-serif" }}>In your library</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => setEditOpen(true)} style={{
                        flex: 1, padding: '9px', fontSize: 12, fontWeight: 500, color: '#1a1612',
                        background: '#fff', border: '1px solid rgba(26,22,18,.15)', borderRadius: 6,
                        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        fontFamily: "'DM Sans', sans-serif", transition: 'border-color .2s',
                      }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = '#c0614a'}
                        onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(26,22,18,.15)'}
                      ><Edit3 size={12} /> Edit</button>
                      <button onClick={handleUnsaveBook} disabled={savingBook} style={{
                        width: 38, padding: '9px', fontSize: 12, color: '#a04e3b',
                        background: '#fff', border: '1px solid rgba(160,78,59,.25)', borderRadius: 6,
                        cursor: savingBook ? 'not-allowed' : 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'background .15s',
                      }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(160,78,59,.06)'}
                        onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                      ><Trash2 size={13} /></button>
                    </div>
                  </div>
                )}

                {/* Saved book progress */}
                {isSaved && savedBookData && (
                  <div style={{ background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 8, padding: '16px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                      <p style={{ fontSize: 10, color: '#7a6e62', margin: '0 0 6px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>Status</p>
                      <StatusPill status={savedBookData.readingStatus} />
                    </div>
                    {savedBookData.readingProgress > 0 && (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                          <p style={{ fontSize: 10, color: '#7a6e62', margin: 0, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>Progress</p>
                          <span style={{ fontSize: 11, fontWeight: 600, color: '#c0614a' }}>{savedBookData.readingProgress}%</span>
                        </div>
                        <ProgressBar value={savedBookData.readingProgress} />
                        {savedBookData.currentPage && book.pageCount && (
                          <p style={{ fontSize: 11, color: '#7a6e62', margin: '5px 0 0' }}>p. {savedBookData.currentPage} of {book.pageCount}</p>
                        )}
                      </div>
                    )}
                    {savedBookData.rating && (
                      <div>
                        <p style={{ fontSize: 10, color: '#7a6e62', margin: '0 0 6px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>Your rating</p>
                        <Stars rating={savedBookData.rating} size={14} color='#c49a3c' />
                      </div>
                    )}
                    {savedBookData.notes && (
                      <div>
                        <p style={{ fontSize: 10, color: '#7a6e62', margin: '0 0 6px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>Your notes</p>
                        <p style={{ fontSize: 12, color: '#3d352d', lineHeight: 1.55, margin: 0, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {savedBookData.notes}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Metadata */}
                <div style={{ background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 8, padding: '16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {book.publisher    && <MetaRow icon={BookOpen}  label="Publisher" value={book.publisher} />}
                  {book.publishedDate&& <MetaRow icon={Calendar}  label="Published" value={book.publishedDate} />}
                  {book.pageCount    && <MetaRow icon={BookOpen}  label="Pages"     value={`${book.pageCount} pages`} />}
                  {book.language     && <MetaRow icon={Globe}     label="Language"  value={book.language.toUpperCase()} />}
                  {book.ratingsCount && <MetaRow icon={Users}     label="Readers"   value={book.ratingsCount.toLocaleString()} />}
                  {book.isbn         && (
                    <div>
                      <p style={{ fontSize: 10, color: '#7a6e62', margin: '0 0 3px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 500 }}>ISBN</p>
                      <p style={{ fontSize: 12, fontFamily: 'monospace', color: '#1a1612', margin: 0 }}>{book.isbn}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* ── Right: book info ── */}
              <div className="bd-main" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

                {/* Categories */}
                {book.categories?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {book.categories.map((cat, i) => (
                      <span key={i} style={{
                        fontSize: 11, fontWeight: 500, padding: '4px 12px', borderRadius: 20,
                        background: 'rgba(26,22,18,.05)', border: '1px solid rgba(26,22,18,.1)',
                        color: '#3d352d', fontFamily: "'DM Sans', sans-serif",
                      }}>{cat}</span>
                    ))}
                  </div>
                )}

                {/* Description */}
                {book.description && (
                  <div style={{ background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 8, padding: '24px 28px', borderLeft: '3px solid #c0614a' }}>
                    <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: '#1a1612', margin: '0 0 14px' }}>
                      About this book
                    </h2>
                    <div
                      className="bd-description"
                      style={{ fontSize: 14, color: '#3d352d', lineHeight: 1.7, fontWeight: 300 }}
                      dangerouslySetInnerHTML={{ __html: book.description }}
                    />
                  </div>
                )}

                {/* Details card */}
                <div style={{ background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 8, padding: '24px 28px' }}>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: '#1a1612', margin: '0 0 18px' }}>
                    Book details
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px,1fr))', gap: 16 }}>
                    {book.language     && <MetaRow icon={Globe}  label="Language" value={book.language.toUpperCase()} />}
                    {book.ratingsCount && <MetaRow icon={Users}  label="Readers"  value={book.ratingsCount.toLocaleString()} />}
                    {book.pageCount    && <MetaRow icon={BookOpen} label="Pages"  value={`${book.pageCount} pages`} />}
                    {book.publisher    && <MetaRow icon={BookOpen} label="Publisher" value={book.publisher} />}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default BookDetail;