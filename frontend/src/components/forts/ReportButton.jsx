import React, { useState, useRef, useEffect } from 'react';
import { Flag, ChevronDown, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import fortService from '../../services/fortService';

/**
 * ReportButton — inline report trigger with reason dropdown.
 * Used in PostCard and CommentSection.
 *
 * Props:
 *  targetId   — post ID or comment ID
 *  reportType — "POST" | "COMMENT"
 */

const REPORT_REASONS = [
  { value: 'SPAM',              label: 'Spam or self-promotion' },
  { value: 'HARASSMENT',       label: 'Harassment or bullying' },
  { value: 'HATE_SPEECH',      label: 'Hate speech' },
  { value: 'MISINFORMATION',   label: 'Misinformation' },
  { value: 'INAPPROPRIATE',    label: 'Inappropriate content' },
  { value: 'COPYRIGHT',        label: 'Copyright violation' },
  { value: 'OTHER',            label: 'Other' },
];

const ReportButton = ({ targetId, reportType }) => {
  const [open, setOpen]           = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted]   = useState(false);
  const [selected, setSelected]     = useState(null);
  const [details, setDetails]       = useState('');
  const dropdownRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleToggle = (e) => {
    e.stopPropagation();
    if (submitted) return;
    setOpen(v => !v);
  };

  const handleSubmit = async (e) => {
    e.stopPropagation();
    if (!selected) { toast.error('Please select a reason'); return; }
    setSubmitting(true);
    try {
      await fortService.createReport({
        targetId,
        reportType,
        reason: selected,
        details: details.trim() || null,
      });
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
      <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
        <Check className="h-3 w-3" /> Reported
      </span>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={handleToggle}
        className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors font-medium"
      >
        <Flag className="h-3 w-3" />
        Report
        <ChevronDown className={`h-3 w-3 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          onClick={e => e.stopPropagation()}
          className="absolute z-50 bottom-full mb-2 right-0 w-64 bg-white rounded-xl border border-indigo-100 shadow-xl shadow-indigo-100/40 overflow-hidden"
        >
          {/* Header */}
          <div className="px-3 py-2.5 border-b border-indigo-50 bg-indigo-50/50">
            <p className="text-xs font-semibold text-indigo-700">
              Report {reportType === 'POST' ? 'post' : 'comment'}
            </p>
          </div>

          {/* Reasons */}
          <div className="py-1">
            {REPORT_REASONS.map(reason => (
              <button
                key={reason.value}
                onClick={() => setSelected(reason.value)}
                className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between ${
                  selected === reason.value
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {reason.label}
                {selected === reason.value && (
                  <Check className="h-3 w-3 text-indigo-600 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>

          {/* Optional details */}
          <div className="px-3 pb-3 border-t border-indigo-50 pt-2">
            <textarea
              value={details}
              onChange={e => setDetails(e.target.value)}
              placeholder="Additional details (optional)"
              maxLength={500}
              rows={2}
              className="w-full text-xs rounded-lg border border-indigo-100 px-2 py-1.5 resize-none focus:outline-none focus:border-indigo-300 text-gray-700 placeholder:text-gray-400 bg-white"
            />
            <button
              onClick={handleSubmit}
              disabled={submitting || !selected}
              className="mt-2 w-full py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white text-xs font-semibold disabled:opacity-40 hover:shadow-md transition-all flex items-center justify-center gap-1"
            >
              {submitting
                ? <><Loader2 className="h-3 w-3 animate-spin" /> Submitting...</>
                : 'Submit report'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportButton;