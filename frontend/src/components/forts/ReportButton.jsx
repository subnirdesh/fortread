import React, { useState, useRef, useEffect } from 'react';
import { Flag, ChevronDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import fortService from '../../services/fortService';
import authService from '../../services/authService';

const REPORT_REASONS = [
  { value: 'SPAM', label: 'Spam' },
  { value: 'HATE_SPEECH', label: 'Hate speech' },
  { value: 'SPOILERS', label: 'Unmarked spoilers' },
  { value: 'MISINFORMATION', label: 'Misinformation' },
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'OFF_TOPIC', label: 'Off topic' },
  { value: 'OTHER', label: 'Other' },
];

export default function ReportButton({ targetId, reportType, className = '' }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  async function handleSubmit() {
    if (!authService.isAuthenticated()) {
      toast.error('Log in to report content');
      return;
    }
    if (!selected) return;
    setSubmitting(true);
    try {
      await fortService.createReport({
        reportType,
        targetId,
        reason: selected,
        description: description.trim() || null,
      });
      toast.success('Report submitted — thank you');
      setOpen(false);
      setSelected(null);
      setDescription('');
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error('You have already reported this');
      } else {
        toast.error('Failed to submit report');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }}
        className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors font-medium"
      >
        <Flag className="h-3 w-3" />
        Report
      </button>

      {open && (
        <div className="absolute right-0 top-6 z-50 w-64 bg-white rounded-2xl border border-indigo-100 shadow-xl p-4"
             onClick={e => e.stopPropagation()}>
          <p className="text-sm font-semibold text-gray-800 mb-3">Why are you reporting this?</p>

          <div className="space-y-1 mb-3">
            {REPORT_REASONS.map(r => (
              <button
                key={r.value}
                onClick={() => setSelected(r.value)}
                className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all ${
                  selected === r.value
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium'
                    : 'text-gray-700 hover:bg-indigo-50'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {selected === 'OTHER' && (
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Tell us more..."
              rows={2}
              className="w-full text-xs border border-indigo-200 rounded-xl px-3 py-2 mb-3 resize-none text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 bg-white"
            />
          )}

          <div className="flex gap-2">
            <button
              onClick={() => setOpen(false)}
              className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!selected || submitting}
              className="flex-1 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-semibold hover:shadow-md transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1"
            >
              {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Submit'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}