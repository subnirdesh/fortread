import React, { useState, useRef, useEffect } from 'react';
import { Star, Trash2, ExternalLink, ChevronDown, Check, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import libraryService from '@/services/libraryService';

const INK    = '#1a1612';
const CREAM  = '#f5f0e8';
const CREAM2 = '#ede6d6';
const TERRA  = '#c0614a';
const MUTED  = '#7a6e62';
const BORDER = 'rgba(26,22,18,.1)';
const FF     = "'DM Sans', sans-serif";

const READING_STATUSES = [
  { value: 'WANT_TO_READ', label: 'Want to Read'      },
  { value: 'READING',      label: 'Currently Reading' },
  { value: 'COMPLETED',    label: 'Completed'          },
  { value: 'ON_HOLD',      label: 'On Hold'            },
  { value: 'DNF',          label: 'Did Not Finish'     },
];

const STATUS_ACCENT = {
  WANT_TO_READ: '#7a6e62',
  READING:      '#c0614a',
  COMPLETED:    '#3a7a4a',
  ON_HOLD:      '#b07a20',
  DNF:          '#9a8f84',
};

/* ── Custom status select ── */
function StatusSelect({ value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [pos,  setPos]  = useState({});
  const triggerRef = useRef(null);
  const dropRef    = useRef(null);
  const current = READING_STATUSES.find(s => s.value === value);
  const accent  = STATUS_ACCENT[value] || MUTED;

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        triggerRef.current && !triggerRef.current.contains(e.target) &&
        dropRef.current    && !dropRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setPos({
      top:   rect.bottom + 4,
      left:  rect.left,
      width: rect.width,
    });
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); if (!disabled) setOpen(o => !o); }}
        disabled={disabled}
        style={{
          display: 'flex', alignItems: 'center', gap: 7,
          padding: '5px 10px', background: CREAM2,
          border: `1px solid ${BORDER}`, borderRadius: 6,
          cursor: disabled ? 'not-allowed' : 'pointer',
          fontFamily: FF, fontSize: 12, fontWeight: 500, color: INK,
          opacity: disabled ? 0.6 : 1, minWidth: 160,
          transition: 'border-color .15s',
        }}
        onMouseEnter={e => { if (!disabled) e.currentTarget.style.borderColor = TERRA; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = BORDER; }}
      >
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: accent, flexShrink: 0 }} />
        <span style={{ flex: 1, textAlign: 'left' }}>{current?.label || value}</span>
        <ChevronDown size={11} color={MUTED} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s', flexShrink: 0 }} />
      </button>

      {open && (
        <div
          ref={dropRef}
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}
          style={{
            position: 'fixed', ...pos,
            background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 8,
            boxShadow: '0 8px 24px rgba(26,22,18,.14)', zIndex: 9999, overflow: 'hidden',
          }}
        >
          {READING_STATUSES.map((s, i) => (
            <button key={s.value} onClick={(e) => { e.stopPropagation(); e.preventDefault(); onChange(s.value); setOpen(false); }}
              style={{
                width: '100%', textAlign: 'left', padding: '9px 12px',
                display: 'flex', alignItems: 'center', gap: 8,
                background: s.value === value ? CREAM2 : '#fff',
                border: 'none',
                borderBottom: i < READING_STATUSES.length - 1 ? `1px solid ${BORDER}` : 'none',
                cursor: 'pointer', fontFamily: FF, fontSize: 12,
                fontWeight: s.value === value ? 600 : 400,
                color: s.value === value ? INK : '#3d352d',
              }}
              onMouseEnter={e => { if (s.value !== value) e.currentTarget.style.background = CREAM; }}
              onMouseLeave={e => { if (s.value !== value) e.currentTarget.style.background = '#fff'; }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: STATUS_ACCENT[s.value] || MUTED, flexShrink: 0 }} />
              {s.label}
              {s.value === value && <Check size={11} color={TERRA} style={{ marginLeft: 'auto' }} />}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/* ── Delete confirm modal ── */
function DeleteConfirm({ title, onConfirm, onCancel, deleting }) {
  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={e => e.stopPropagation()}
    >
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(26,22,18,.5)', backdropFilter: 'blur(4px)' }} onClick={(e) => { e.stopPropagation(); onCancel(); }} />
      <div style={{
        position: 'relative', width: '100%', maxWidth: 380,
        background: CREAM, border: `1px solid ${BORDER}`, borderRadius: 10,
        overflow: 'hidden', boxShadow: '0 20px 60px rgba(26,22,18,.2)', fontFamily: FF,
      }}>
        <div style={{ background: INK, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: '#f5f0e8', margin: 0 }}>Remove from library?</p>
          <button onClick={(e) => { e.stopPropagation(); onCancel(); }} style={{ background: 'rgba(255,255,255,.08)', border: 'none', borderRadius: 4, width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(245,240,232,.5)' }}>
            <X size={12} />
          </button>
        </div>
        <div style={{ padding: '16px 18px 18px' }}>
          <p style={{ fontSize: 13, color: MUTED, margin: '0 0 16px', lineHeight: 1.55 }}>
            This will remove <strong style={{ color: INK }}>"{title}"</strong> from your library permanently.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={(e) => { e.stopPropagation(); onCancel(); }}
              disabled={deleting}
              style={{ flex: 1, padding: '8px', fontSize: 13, color: MUTED, background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 6, cursor: 'pointer', fontFamily: FF }}
            >
              Cancel
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); e.preventDefault(); onConfirm(); }}
              disabled={deleting}
              style={{
                flex: 1, padding: '8px', fontSize: 13, fontWeight: 500,
                color: '#fff', background: deleting ? '#c0b8b0' : TERRA,
                border: 'none', borderRadius: 6, cursor: deleting ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontFamily: FF,
              }}
            >
              {deleting ? <><Loader2 size={12} style={{ animation: 'spin .8s linear infinite' }} /> Removing…</> : 'Remove'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   SavedBookCard
══════════════════════════════════════════ */
const SavedBookCard = ({ book, onUpdate, onDelete }) => {
  const [isUpdating,  setIsUpdating]  = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting,    setDeleting]    = useState(false);

  const handleStatusChange = async (newStatus) => {
    setIsUpdating(true);
    try {
      const response = await libraryService.updateSavedBook(book.googleBooksId, { readingStatus: newStatus });
      toast.success('Reading status updated');
      if (onUpdate) onUpdate(response.data);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await libraryService.unsaveBook(book.googleBooksId);
      toast.success('Book removed from library');
      if (onDelete) onDelete(book.googleBooksId);
    } catch {
      toast.error('Failed to remove book');
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  };

  const progress = book.readingProgress || 0;
  const accent   = STATUS_ACCENT[book.readingStatus] || MUTED;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        .sbc-root { transition: box-shadow .2s; }
        .sbc-root:hover { box-shadow: 0 6px 24px rgba(26,22,18,.09); }
      `}</style>

      {showConfirm && (
        <DeleteConfirm
          title={book.title}
          onConfirm={handleDelete}
          onCancel={() => setShowConfirm(false)}
          deleting={deleting}
        />
      )}

      <div className="sbc-root" style={{
        background: '#fff',
        border: `1px solid ${BORDER}`,
        borderRadius: 10,
        borderLeft: `3px solid ${accent}`,
        padding: '16px',
        display: 'flex',
        gap: 16,
        fontFamily: FF,
      }}>

        {/* Cover */}
        <div style={{
          flexShrink: 0, width: 72, height: 108,
          borderRadius: 6, overflow: 'hidden',
          background: CREAM2,
          boxShadow: '2px 2px 8px rgba(26,22,18,.1)',
        }}>
          {book.coverImage
            ? <img src={book.coverImage} alt={book.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, opacity: .25 }}>📖</div>
          }
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0 }}>

          {/* Title */}
          <h3 style={{
            fontSize: 14, fontWeight: 700, color: INK,
            margin: '0 0 2px', lineHeight: 1.3, letterSpacing: '-0.01em',
            overflow: 'hidden', textOverflow: 'ellipsis',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          }}>
            {book.title}
          </h3>

          {/* Author */}
          <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, margin: '0 0 10px' }}>
            {book.authors?.join(', ') || 'Unknown Author'}
          </p>

          {/* Status select */}
          <div style={{ marginBottom: 10 }}>
            <StatusSelect value={book.readingStatus} onChange={handleStatusChange} disabled={isUpdating} />
          </div>

          {/* Progress bar */}
          {progress > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED }}>Progress</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: TERRA }}>{progress}%</span>
              </div>
              <div style={{ height: 4, background: CREAM2, borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progress}%`, background: TERRA, borderRadius: 2, transition: 'width .3s' }} />
              </div>
            </div>
          )}

          {/* Stars */}
          {book.rating && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 2, marginBottom: 8 }}>
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={12} style={{
                  color:  i < book.rating ? '#c49a3c' : 'rgba(26,22,18,.15)',
                  fill:   i < book.rating ? '#c49a3c' : 'rgba(26,22,18,.1)',
                }} />
              ))}
            </div>
          )}

          {/* Notes */}
          {book.notes && (
            <p style={{
              fontSize: 12, color: MUTED, margin: '0 0 8px', lineHeight: 1.5,
              borderLeft: `2px solid ${BORDER}`, paddingLeft: 8,
              overflow: 'hidden', textOverflow: 'ellipsis',
              display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            }}>
              {book.notes}
            </p>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 'auto', paddingTop: 8 }}>
            <button
              onClick={() => window.location.href = `/books/${book.googleBooksId}`}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 11, fontWeight: 500, color: MUTED, fontFamily: FF,
                padding: 0, transition: 'color .15s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = INK}
              onMouseLeave={e => e.currentTarget.style.color = MUTED}
            >
              <ExternalLink size={12} /> View details
            </button>

            <button
              onClick={(e) => { e.stopPropagation(); e.preventDefault(); setShowConfirm(true); }}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 11, fontWeight: 500, color: MUTED, fontFamily: FF,
                padding: 0, transition: 'color .15s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = TERRA}
              onMouseLeave={e => e.currentTarget.style.color = MUTED}
            >
              <Trash2 size={12} /> Remove
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default SavedBookCard;