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

const FORT_TYPES = [
  { value: 'GENERAL', label: 'General',       desc: 'Open reading discussions' },
  { value: 'GENRE',   label: 'Genre-Based',   desc: 'Specific literary genre'  },
  { value: 'BOOK',    label: 'Book-Specific', desc: 'One particular title'     },
  { value: 'TOPIC',   label: 'Topic',         desc: 'Theme or reading habit'   },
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
    padding: '9px 12px',
    fontSize: 13,
    fontFamily: "'DM Sans', sans-serif",
    color: '#1a1612',
    background: '#ffffff',
    border: `1px solid ${focused === name ? '#c0614a' : 'rgba(26,22,18,.18)'}`,
    borderRadius: 6,
    outline: 'none',
    boxShadow: focused === name ? '0 0 0 3px rgba(192,97,74,.1)' : 'none',
    transition: 'border-color .2s, box-shadow .2s',
    lineHeight: 1.5,
  });

  const labelStyle = {
    display: 'block',
    fontSize: 11,
    fontWeight: 600,
    color: '#3d352d',
    letterSpacing: '0.06em',
    marginBottom: 5,
    fontFamily: "'DM Sans', sans-serif",
    textTransform: 'uppercase',
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');

        .cfd-trigger {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 10px 20px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px; font-weight: 500;
          color: #f5f0e8; background: #1a1612;
          border: none; border-radius: 6px; cursor: pointer;
          transition: background .2s, transform .15s;
          box-shadow: 0 3px 12px rgba(26,22,18,.2);
          position: relative; overflow: hidden;
        }
        .cfd-trigger::after {
          content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 2px;
          background: #c0614a; transform: scaleX(0); transform-origin: left; transition: transform .25s ease;
        }
        .cfd-trigger:hover { background: #2a2520; transform: translateY(-1px); }
        .cfd-trigger:hover::after { transform: scaleX(1); }

        /* ── Force Radix dialog cream — override dark theme CSS vars ── */
        [data-radix-dialog-overlay] {
          background: rgba(26,22,18,.6) !important;
          backdrop-filter: blur(4px) !important;
        }
        [data-radix-dialog-content] {
          --background: 45 33% 93% !important;
          --foreground: 24 18% 10% !important;
          --card: 0 0% 100% !important;
          --card-foreground: 24 18% 10% !important;
          background: #f5f0e8 !important;
          color: #1a1612 !important;
          border: 1px solid rgba(26,22,18,.14) !important;
          border-radius: 12px !important;
          box-shadow: 0 24px 80px rgba(26,22,18,.22) !important;
          max-width: 780px !important;
          width: 90vw !important;
          padding: 0 !important;
          overflow: hidden !important;
        }

        .cfd-body { background: #f5f0e8; padding: 20px 28px 22px; display: flex; flex-direction: column; gap: 16px; }

        .cfd-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .cfd-full { grid-column: 1 / -1; }

        .fort-type-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 7px; }
        .fort-type-card {
          padding: 10px 10px 9px; background: #fff;
          border: 1px solid rgba(26,22,18,.14); border-radius: 6px; cursor: pointer;
          transition: border-color .2s, background .2s, box-shadow .2s; text-align: left;
          font-family: 'DM Sans', sans-serif;
        }
        .fort-type-card:hover { border-color: rgba(192,97,74,.4); background: rgba(192,97,74,.03); }
        .fort-type-card.selected { border-color: #c0614a; background: rgba(192,97,74,.07); box-shadow: 0 0 0 2px rgba(192,97,74,.13); }
        .ftc-row { display: flex; align-items: center; gap: 5px; margin-bottom: 4px; }
        .ftc-dot { width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid #c0b8b0; flex-shrink: 0; transition: background .15s, border-color .15s; }
        .fort-type-card.selected .ftc-dot { background: #c0614a; border-color: #c0614a; }
        .ftc-label { font-size: 12px; font-weight: 600; color: #1a1612; }
        .ftc-desc  { font-size: 10px; color: #7a6e62; line-height: 1.35; }

        .cfd-cancel {
          flex: 1; padding: 10px 20px; font-family: 'DM Sans', sans-serif;
          font-size: 13px; font-weight: 400; color: #7a6e62; background: #fff;
          border: 1px solid rgba(26,22,18,.18); border-radius: 6px; cursor: pointer;
          transition: color .2s, border-color .2s;
        }
        .cfd-cancel:hover { color: #1a1612; border-color: rgba(26,22,18,.35); }

        .cfd-submit {
          flex: 2; padding: 10px 20px; font-family: 'DM Sans', sans-serif;
          font-size: 13px; font-weight: 500; color: #f5f0e8; background: #1a1612;
          border: none; border-radius: 6px; cursor: pointer; transition: background .2s;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          position: relative; overflow: hidden;
        }
        .cfd-submit::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 2px; background: #c0614a; transform: scaleX(0); transform-origin: left; transition: transform .25s ease; }
        .cfd-submit:hover:not(:disabled) { background: #2a2520; }
        .cfd-submit:hover:not(:disabled)::after { transform: scaleX(1); }
        .cfd-submit:disabled { opacity: .55; cursor: not-allowed; }

        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { animation: spin .8s linear infinite; }

        .char-counter { font-size: 11px; color: #7a6e62; font-variant-numeric: tabular-nums; font-family: 'DM Sans', sans-serif; }
        .char-counter.warn { color: #c0614a; }

        @media (max-width: 600px) {
          .cfd-grid { grid-template-columns: 1fr; }
          .fort-type-grid { grid-template-columns: 1fr 1fr; }
        }
      `}</style>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button className="cfd-trigger"><Plus size={14} /> Create Fort</button>
        </DialogTrigger>

        <DialogContent>

          {/* ── Dark header ── */}
          <div style={{
            background: '#1a1612', padding: '20px 28px',
            display: 'flex', alignItems: 'center', gap: 16,
            position: 'relative', overflow: 'hidden',
          }}>
            <span style={{
              position: 'absolute', top: -14, right: 20,
              fontFamily: "'Playfair Display', serif",
              fontSize: 90, fontWeight: 900, lineHeight: 1,
              color: 'rgba(255,255,255,.04)', pointerEvents: 'none', userSelect: 'none',
            }}>⚑</span>

            <div style={{ width: 36, height: 36, borderRadius: 8, background: '#c0614a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Castle size={17} color="#fff" />
            </div>

            <div>
              <p style={{ fontSize: 9, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c0614a', margin: '0 0 4px', fontFamily: "'DM Sans', sans-serif" }}>New fort</p>
              <DialogTitle style={{ margin: 0 }}>
                <span style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 900, color: '#f5f0e8', lineHeight: 1.1, letterSpacing: '-0.02em' }}>
                  Build your <em style={{ fontStyle: 'italic', fontWeight: 400, color: '#c0614a' }}>reading community</em>
                </span>
              </DialogTitle>
            </div>

            <p style={{ marginLeft: 'auto', fontSize: 12, color: 'rgba(245,240,232,.4)', fontFamily: "'DM Sans', sans-serif", fontWeight: 300, maxWidth: 180, textAlign: 'right', lineHeight: 1.4, flexShrink: 0 }}>
              Reviewed by admins before going live
            </p>
          </div>

          {/* ── Light cream form body ── */}
          <div className="cfd-body">
            <form onSubmit={handleSubmit} style={{ display: 'contents' }}>
              <div className="cfd-grid">

                {/* Fort URL name */}
                <div>
                  <label style={labelStyle} htmlFor="fort-name">Fort name <span style={{ color: '#c0614a' }}>*</span></label>
                  <div style={{ display: 'flex' }}>
                    <span style={{
                      padding: '9px 10px', fontSize: 12, color: '#5a5048',
                      background: '#e6dece',
                      border: `1px solid ${focused === 'name' ? '#c0614a' : 'rgba(26,22,18,.18)'}`,
                      borderRight: 'none', borderRadius: '6px 0 0 6px',
                      fontFamily: 'monospace', lineHeight: 1.5, flexShrink: 0, transition: 'border-color .2s',
                    }}>fort /</span>
                    <input
                      id="fort-name" type="text"
                      value={formData.name}
                      onChange={e => set('name', e.target.value)}
                      onFocus={() => setFocused('name')}
                      onBlur={() => setFocused(null)}
                      placeholder="fantasy-books"
                      pattern="^[a-z0-9\-]+$"
                      required minLength={3} maxLength={30}
                      style={{ ...inputStyle('name'), borderRadius: '0 6px 6px 0', flex: 1 }}
                    />
                  </div>
                  <p style={{ fontSize: 10, color: '#7a6e62', marginTop: 4, fontFamily: "'DM Sans', sans-serif", fontStyle: 'italic' }}>Lowercase, numbers, hyphens only</p>
                </div>

                {/* Display name */}
                <div>
                  <label style={labelStyle} htmlFor="fort-display">Display name <span style={{ color: '#c0614a' }}>*</span></label>
                  <input
                    id="fort-display" type="text"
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
                <div className="cfd-full">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                    <label style={{ ...labelStyle, marginBottom: 0 }} htmlFor="fort-desc">Description <span style={{ color: '#c0614a' }}>*</span></label>
                    <span className={`char-counter ${formData.description.length > 450 ? 'warn' : ''}`}>{formData.description.length} / 500</span>
                  </div>
                  <textarea
                    id="fort-desc"
                    value={formData.description}
                    onChange={e => set('description', e.target.value)}
                    onFocus={() => setFocused('description')}
                    onBlur={() => setFocused(null)}
                    placeholder="Discuss epic fantasy novels, world-building, and magic systems…"
                    required minLength={10} maxLength={500}
                    rows={2}
                    style={{ ...inputStyle('description'), resize: 'vertical', minHeight: 68 }}
                  />
                </div>

                {/* Fort type */}
                <div className="cfd-full">
                  <label style={labelStyle}>Fort type</label>
                  <div className="fort-type-grid">
                    {FORT_TYPES.map(t => (
                      <button key={t.value} type="button"
                        className={`fort-type-card ${formData.fortType === t.value ? 'selected' : ''}`}
                        onClick={() => set('fortType', t.value)}>
                        <div className="ftc-row">
                          <span className="ftc-dot" />
                          <span className="ftc-label">{t.label}</span>
                        </div>
                        <span className="ftc-desc">{t.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 10, paddingTop: 2 }}>
                <button type="button" className="cfd-cancel" onClick={() => setOpen(false)}>Cancel</button>
                <button type="submit" className="cfd-submit" disabled={loading}>
                  {loading ? <><Loader2 size={13} className="spin" /> Creating…</> : 'Create fort'}
                </button>
              </div>
            </form>
          </div>

        </DialogContent>
      </Dialog>
    </>
  );
};

export default CreateFortDialog;