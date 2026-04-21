import React, { useState, useRef, useEffect } from 'react';
import { Flag, ChevronDown, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import fortService from '../../services/fortService';

const INK    = '#1a1612';
const CREAM  = '#f5f0e8';
const CREAM2 = '#ede6d6';
const TERRA  = '#c0614a';
const MUTED  = '#7a6e62';
const BORDER = 'rgba(26,22,18,.1)';
const FF     = "'DM Sans', sans-serif";

const REPORT_REASONS = [
  { value: 'SPAM',            label: 'Spam or self-promotion'  },
  { value: 'HARASSMENT',     label: 'Harassment or bullying'  },
  { value: 'HATE_SPEECH',    label: 'Hate speech'             },
  { value: 'MISINFORMATION', label: 'Misinformation'          },
  { value: 'INAPPROPRIATE',  label: 'Inappropriate content'   },
  { value: 'COPYRIGHT',      label: 'Copyright violation'     },
  { value: 'OTHER',          label: 'Other'                   },
];

const ReportButton = ({ targetId, reportType }) => {
  const [open,       setOpen]       = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted,  setSubmitted]  = useState(false);
  const [selected,   setSelected]   = useState(null);
  const [details,    setDetails]    = useState('');
  const [focused,    setFocused]    = useState(false);
  const [dropPos,    setDropPos]    = useState({});
  const triggerRef = useRef(null);
  const dropRef    = useRef(null);

  // Close on outside click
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

  // Position the fixed dropdown relative to the trigger button
  // This escapes any parent overflow:hidden
  useEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect             = triggerRef.current.getBoundingClientRect();
    const DROPDOWN_H       = 390;
    const spaceBelow       = window.innerHeight - rect.bottom;
    const openUpward       = spaceBelow < DROPDOWN_H && rect.top > DROPDOWN_H;

    if (openUpward) {
      setDropPos({
        bottom: window.innerHeight - rect.top + 6,
        right:  window.innerWidth  - rect.right,
        top:    'auto',
      });
    } else {
      setDropPos({
        top:    rect.bottom + 6,
        right:  window.innerWidth - rect.right,
        bottom: 'auto',
      });
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.stopPropagation();
    if (!selected) { toast.error('Please select a reason'); return; }
    setSubmitting(true);
    try {
      await fortService.createReport({ targetId, reportType, reason: selected, details: details.trim() || null });
      setSubmitted(true);
      setOpen(false);
      toast.success('Report submitted — thank you');
    } catch {
      toast.error('Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 500, color: '#3a7a4a', fontFamily: FF }}>
        <Check size={11} /> Reported
      </span>
    );
  }

  return (
    <>
      <style>{`
        @keyframes dropIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:translateY(0); } }
        @keyframes spin   { to { transform: rotate(360deg); } }
      `}</style>

      {/* Trigger */}
      <button
        ref={triggerRef}
        onClick={(e) => { e.stopPropagation(); if (!submitted) setOpen(v => !v); }}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: 11, fontWeight: 500, color: open ? TERRA : MUTED,
          background: 'none', border: 'none', cursor: 'pointer',
          fontFamily: FF, padding: 0, transition: 'color .15s',
        }}
        onMouseEnter={e => e.currentTarget.style.color = TERRA}
        onMouseLeave={e => { if (!open) e.currentTarget.style.color = MUTED; }}
      >
        <Flag size={11} />
        Report
        <ChevronDown size={10} style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' }} />
      </button>

      {/* Dropdown — rendered with position:fixed to escape overflow:hidden parents */}
      {open && (
        <div
          ref={dropRef}
          onClick={e => e.stopPropagation()}
          style={{
            position: 'fixed',
            ...dropPos,
            width: 240,
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderRadius: 10,
            boxShadow: '0 8px 32px rgba(26,22,18,.18)',
            overflow: 'hidden',
            zIndex: 9999,
            animation: 'dropIn .15s ease',
            fontFamily: FF,
          }}
        >
          {/* Header */}
          <div style={{ padding: '10px 14px 8px', background: CREAM2, borderBottom: `1px solid ${BORDER}` }}>
            <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: TERRA, margin: 0 }}>
              Report {reportType === 'POST' ? 'post' : 'comment'}
            </p>
          </div>

          {/* Reason list */}
          <div>
            {REPORT_REASONS.map((reason, i) => {
              const isSelected = selected === reason.value;
              return (
                <button
                  key={reason.value}
                  onClick={() => setSelected(reason.value)}
                  style={{
                    width: '100%', textAlign: 'left',
                    padding: '8px 14px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: isSelected ? CREAM : '#fff',
                    border: 'none',
                    borderBottom: i < REPORT_REASONS.length - 1 ? `1px solid ${BORDER}` : 'none',
                    cursor: 'pointer', fontFamily: FF,
                    fontSize: 12, fontWeight: isSelected ? 600 : 400,
                    color: isSelected ? INK : '#3d352d',
                    transition: 'background .1s',
                  }}
                  onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = CREAM; }}
                  onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = '#fff'; }}
                >
                  {reason.label}
                  {isSelected && <Check size={11} color={TERRA} style={{ flexShrink: 0 }} />}
                </button>
              );
            })}
          </div>

          {/* Details + submit */}
          <div style={{ padding: '10px 14px 12px', borderTop: `1px solid ${BORDER}`, background: '#faf8f5' }}>
            <textarea
              value={details}
              onChange={e => setDetails(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Additional details (optional)"
              maxLength={500}
              rows={2}
              style={{
                width: '100%', fontSize: 12, fontFamily: FF, fontWeight: 400,
                color: INK, background: '#fff', resize: 'none',
                border: `1px solid ${focused ? TERRA : BORDER}`,
                borderRadius: 6, padding: '7px 10px',
                outline: 'none', lineHeight: 1.5,
                boxShadow: focused ? '0 0 0 3px rgba(192,97,74,.1)' : 'none',
                transition: 'border-color .15s, box-shadow .15s',
                marginBottom: 8,
                boxSizing: 'border-box',
              }}
            />
            <button
              onClick={handleSubmit}
              disabled={submitting || !selected}
              style={{
                width: '100%', padding: '8px',
                fontSize: 12, fontWeight: 600, fontFamily: FF,
                color: '#fff',
                background: submitting || !selected ? CREAM2 : INK,
                border: 'none', borderRadius: 6,
                cursor: submitting || !selected ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                transition: 'background .15s',
              }}
              onMouseEnter={e => { if (!submitting && selected) e.currentTarget.style.background = TERRA; }}
              onMouseLeave={e => { if (!submitting && selected) e.currentTarget.style.background = INK; }}
            >
              {submitting
                ? <><Loader2 size={12} style={{ animation: 'spin .8s linear infinite' }} /> Submitting…</>
                : 'Submit report'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ReportButton;