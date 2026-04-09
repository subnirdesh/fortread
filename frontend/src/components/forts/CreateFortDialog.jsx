import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Loader2, Castle } from 'lucide-react';
import fortService from '@/services/fortService';

/* ═══════════════════════════════════════════════
   fortread — CreateFortDialog
   Design language: ink / cream / terracotta
   Fonts: Playfair Display + DM Sans
════════════════════════════════════════════════ */

const FORT_TYPES = [
  { value: 'GENERAL', label: 'General Discussion',  desc: 'Open conversations about anything reading-related' },
  { value: 'GENRE',   label: 'Genre-Based',         desc: 'Focused on a specific literary genre' },
  { value: 'BOOK',    label: 'Book-Specific',        desc: 'Deep dives into one particular title' },
  { value: 'TOPIC',   label: 'Topic / Interest',    desc: 'Centred around a theme or reading habit' },
];

const CreateFortDialog = ({ onFortCreated }) => {
  const [open,    setOpen]    = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '', displayName: '', description: '',
    fortType: 'GENERAL', isPrivate: false,
  });
  const [focused, setFocused] = useState(null);

  const set = (key, val) => setFormData(p => ({ ...p, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fortService.createFort(formData);
      toast.success('Fort created! Awaiting admin approval.');
      setOpen(false);
      setFormData({ name: '', displayName: '', description: '', fortType: 'GENERAL', isPrivate: false });
      if (onFortCreated) onFortCreated(response.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create fort');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (name) => ({
    width: '100%',
    padding: '10px 14px',
    fontSize: 14,
    fontFamily: "'DM Sans', sans-serif",
    color: '#1a1612',
    background: '#fff',
    border: `1px solid ${focused === name ? '#c0614a' : 'rgba(26,22,18,.15)'}`,
    borderRadius: 6,
    outline: 'none',
    boxShadow: focused === name ? '0 0 0 3px rgba(192,97,74,.1)' : 'none',
    transition: 'border-color .2s, box-shadow .2s',
    lineHeight: 1.5,
  });

  const labelStyle = {
    display: 'block',
    fontSize: 12,
    fontWeight: 500,
    color: '#1a1612',
    letterSpacing: '0.02em',
    marginBottom: 6,
    fontFamily: "'DM Sans', sans-serif",
  };

  const hintStyle = {
    fontSize: 11,
    color: '#7a6e62',
    marginTop: 5,
    fontFamily: "'DM Sans', sans-serif",
    fontStyle: 'italic',
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Sans:opsz,wght@9..40,400;9..40,500&display=swap');

        .cfd-trigger {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 10px 20px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px; font-weight: 500;
          color: #f5f0e8; background: #1a1612;
          border: none; border-radius: 6px; cursor: pointer;
          transition: background .2s, transform .15s, box-shadow .2s;
          box-shadow: 0 3px 12px rgba(26,22,18,.2);
          letter-spacing: 0.01em;
          position: relative; overflow: hidden;
        }
        .cfd-trigger::after {
          content: ''; position: absolute;
          bottom: 0; left: 0; right: 0; height: 2px;
          background: #c0614a;
          transform: scaleX(0); transform-origin: left;
          transition: transform .25s ease;
        }
        .cfd-trigger:hover { background: #2a2520; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(26,22,18,.25); }
        .cfd-trigger:hover::after { transform: scaleX(1); }

        /* Dialog overlay */
        [data-radix-dialog-overlay] {
          background: rgba(26,22,18,.55) !important;
          backdrop-filter: blur(4px) !important;
        }

        /* Dialog content */
        [data-radix-dialog-content] {
          background: #f5f0e8 !important;
          border: 1px solid rgba(26,22,18,.12) !important;
          border-radius: 12px !important;
          box-shadow: 0 24px 80px rgba(26,22,18,.2) !important;
          max-width: 500px !important;
          padding: 0 !important;
          overflow: hidden !important;
        }

        /* Fort type radio cards */
        .fort-type-grid {
          display: grid; grid-template-columns: 1fr 1fr; gap: 8px;
        }
        .fort-type-card {
          padding: 12px 14px;
          background: #fff;
          border: 1px solid rgba(26,22,18,.12);
          border-radius: 6px; cursor: pointer;
          transition: border-color .2s, background .2s, box-shadow .2s;
          text-align: left;
          font-family: 'DM Sans', sans-serif;
        }
        .fort-type-card:hover {
          border-color: rgba(192,97,74,.35);
          background: rgba(192,97,74,.03);
        }
        .fort-type-card.selected {
          border-color: #c0614a;
          background: rgba(192,97,74,.06);
          box-shadow: 0 0 0 2px rgba(192,97,74,.12);
        }
        .fort-type-card .ftc-label {
          font-size: 13px; font-weight: 500; color: #1a1612; display: block; margin-bottom: 3px;
        }
        .fort-type-card .ftc-desc {
          font-size: 11px; color: #7a6e62; line-height: 1.4;
        }
        .fort-type-card .ftc-dot {
          width: 8px; height: 8px; border-radius: 50%;
          border: 1.5px solid #c0b8b0;
          display: inline-block; margin-right: 6px;
          vertical-align: middle;
          transition: background .15s, border-color .15s;
        }
        .fort-type-card.selected .ftc-dot {
          background: #c0614a; border-color: #c0614a;
        }

        /* Buttons */
        .cfd-cancel {
          flex: 1; padding: 11px 20px;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px; font-weight: 400;
          color: #7a6e62;
          background: #fff;
          border: 1px solid rgba(26,22,18,.15);
          border-radius: 6px; cursor: pointer;
          transition: color .2s, border-color .2s;
        }
        .cfd-cancel:hover { color: #1a1612; border-color: rgba(26,22,18,.3); }

        .cfd-submit {
          flex: 1; padding: 11px 20px;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px; font-weight: 500;
          color: #f5f0e8;
          background: #1a1612;
          border: none; border-radius: 6px; cursor: pointer;
          transition: background .2s, box-shadow .2s;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          position: relative; overflow: hidden;
        }
        .cfd-submit::after {
          content: ''; position: absolute;
          bottom: 0; left: 0; right: 0; height: 2px;
          background: #c0614a;
          transform: scaleX(0); transform-origin: left;
          transition: transform .25s ease;
        }
        .cfd-submit:hover:not(:disabled) { background: #2a2520; box-shadow: 0 4px 16px rgba(26,22,18,.2); }
        .cfd-submit:hover:not(:disabled)::after { transform: scaleX(1); }
        .cfd-submit:disabled { opacity: .55; cursor: not-allowed; }

        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { animation: spin .8s linear infinite; }

        /* Char counter */
        .char-counter {
          font-size: 11px; color: #7a6e62;
          font-family: 'DM Sans', sans-serif;
          font-variant-numeric: tabular-nums;
        }
        .char-counter.warn { color: #c0614a; }
      `}</style>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button className="cfd-trigger">
            <Plus size={14} />
            Create Fort
          </button>
        </DialogTrigger>

        <DialogContent>
          {/* ── Header ── */}
          <div style={{
            background: '#1a1612',
            padding: '24px 28px 20px',
            borderBottom: '1px solid rgba(26,22,18,.1)',
            position: 'relative', overflow: 'hidden',
          }}>
            {/* Decorative quote mark */}
            <span style={{
              position: 'absolute', top: -10, right: 16,
              fontFamily: "'Playfair Display', serif",
              fontSize: 100, fontWeight: 900, lineHeight: 1,
              color: 'rgba(255,255,255,.04)', pointerEvents: 'none',
              userSelect: 'none',
            }}>⚑</span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, position: 'relative' }}>
              <div style={{
                width: 32, height: 32, borderRadius: 7, background: '#c0614a',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Castle size={15} color="#fff" />
              </div>
              <div style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 10, fontWeight: 500, letterSpacing: '0.12em',
                textTransform: 'uppercase', color: '#c0614a',
              }}>New fort</div>
            </div>

            <DialogTitle style={{ margin: 0 }}>
              <span style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 24, fontWeight: 900, color: '#f5f0e8',
                lineHeight: 1.1, letterSpacing: '-0.02em',
                display: 'block',
              }}>
                Build your<br />
                <em style={{ fontStyle: 'italic', fontWeight: 400, color: '#c0614a' }}>reading community</em>
              </span>
            </DialogTitle>
            <p style={{
              fontSize: 13, color: 'rgba(245,240,232,.5)',
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 300, marginTop: 8, lineHeight: 1.5,
            }}>
              Your fort will be reviewed by admins before going live.
            </p>
          </div>

          {/* ── Form ── */}
          <form onSubmit={handleSubmit} style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Fort URL name */}
            <div>
              <label style={labelStyle} htmlFor="fort-name">Fort name <span style={{ color: '#c0614a' }}>*</span></label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
                <span style={{
                  padding: '10px 12px',
                  fontSize: 13, color: '#7a6e62',
                  background: '#ede6d6',
                  border: `1px solid ${focused === 'name' ? '#c0614a' : 'rgba(26,22,18,.15)'}`,
                  borderRight: 'none',
                  borderRadius: '6px 0 0 6px',
                  fontFamily: 'monospace',
                  fontStyle: 'normal',
                  lineHeight: 1.5,
                  flexShrink: 0,
                  transition: 'border-color .2s',
                }}>
                  fort /
                </span>
                <input
                  id="fort-name"
                  type="text"
                  value={formData.name}
                  onChange={e => set('name', e.target.value)}
                  onFocus={() => setFocused('name')}
                  onBlur={() => setFocused(null)}
                  placeholder="fantasy-books"
                  pattern="^[a-z0-9\-]+$"
                  required minLength={3} maxLength={30}
                  style={{
                    ...inputStyle('name'),
                    borderRadius: '0 6px 6px 0',
                    flex: 1,
                  }}
                />
              </div>
              <p style={hintStyle}>Lowercase letters, numbers, and hyphens only</p>
            </div>

            {/* Display name */}
            <div>
              <label style={labelStyle} htmlFor="fort-display">Display name <span style={{ color: '#c0614a' }}>*</span></label>
              <input
                id="fort-display"
                type="text"
                value={formData.displayName}
                onChange={e => set('displayName', e.target.value)}
                onFocus={() => setFocused('displayName')}
                onBlur={() => setFocused(null)}
                placeholder="Fantasy Books"
                required minLength={3} maxLength={100}
                style={inputStyle('displayName')}
              />
            </div>

            {/* Description */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ ...labelStyle, marginBottom: 0 }} htmlFor="fort-desc">
                  Description <span style={{ color: '#c0614a' }}>*</span>
                </label>
                <span className={`char-counter ${formData.description.length > 450 ? 'warn' : ''}`}>
                  {formData.description.length} / 500
                </span>
              </div>
              <textarea
                id="fort-desc"
                value={formData.description}
                onChange={e => set('description', e.target.value)}
                onFocus={() => setFocused('description')}
                onBlur={() => setFocused(null)}
                placeholder="Discuss epic fantasy novels, world-building, and magic systems…"
                required minLength={10} maxLength={500}
                rows={3}
                style={{
                  ...inputStyle('description'),
                  resize: 'vertical',
                  minHeight: 88,
                }}
              />
            </div>

            {/* Fort type */}
            <div>
              <label style={labelStyle}>Fort type</label>
              <div className="fort-type-grid">
                {FORT_TYPES.map(t => (
                  <button
                    key={t.value}
                    type="button"
                    className={`fort-type-card ${formData.fortType === t.value ? 'selected' : ''}`}
                    onClick={() => set('fortType', t.value)}
                  >
                    <span className="ftc-dot" />
                    <span className="ftc-label">{t.label}</span>
                    <span className="ftc-desc">{t.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
              <button type="button" className="cfd-cancel" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="cfd-submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={14} className="spin" />
                    Creating…
                  </>
                ) : (
                  'Create fort'
                )}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CreateFortDialog;