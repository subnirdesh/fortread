import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Save, Plus, Trash2, UserPlus, UserMinus,
  Settings, Shield, BookOpen, Image, Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import fortService from '../services/fortService';
import authService from '../services/authService';

/* ── Tiny design-system primitives ───────────────────────────────────────── */
const INK    = '#1a1612';
const CREAM  = '#f5f0e8';
const CREAM2 = '#ede6d6';
const CREAM3 = '#e0d6c2';
const TERRA  = '#c0614a';
const MUTED  = '#7a6e62';
const BORDER = 'rgba(26,22,18,.12)';

const inputCss = (focused) => ({
  width: '100%',
  padding: '9px 12px',
  fontSize: 13,
  fontFamily: "'DM Sans', sans-serif",
  color: INK,
  background: '#fff',
  border: `1px solid ${focused ? TERRA : BORDER}`,
  borderRadius: 6,
  outline: 'none',
  boxShadow: focused ? `0 0 0 3px rgba(192,97,74,.1)` : 'none',
  transition: 'border-color .2s, box-shadow .2s',
  lineHeight: 1.5,
});

const labelCss = {
  display: 'block',
  fontSize: 11,
  fontWeight: 600,
  color: '#3d352d',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  marginBottom: 5,
  fontFamily: "'DM Sans', sans-serif",
};

/* ── Section card ─────────────────────────────────────────────────────────── */
function Section({ icon: Icon, title, description, children, accent = TERRA }) {
  return (
    <div style={{
      background: '#fff',
      border: `1px solid ${BORDER}`,
      borderRadius: 10,
      overflow: 'hidden',
    }}>
      {/* Terracotta top rule */}
      <div style={{ height: 3, background: accent }} />
      <div style={{ padding: '18px 22px 14px', borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon size={14} color={accent} />
          <span style={{ fontSize: 13, fontWeight: 600, color: INK, fontFamily: "'DM Sans', sans-serif", letterSpacing: '-0.01em' }}>{title}</span>
        </div>
        {description && <p style={{ fontSize: 12, color: MUTED, margin: '4px 0 0', fontFamily: "'DM Sans', sans-serif" }}>{description}</p>}
      </div>
      <div style={{ padding: '18px 22px 20px' }}>
        {children}
      </div>
    </div>
  );
}

/* ── Field wrapper ────────────────────────────────────────────────────────── */
function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      <label style={labelCss}>{label}</label>
      {children}
    </div>
  );
}

/* ── FocusInput / FocusTextarea ───────────────────────────────────────────── */
function FocusInput({ value, onChange, placeholder, ...rest }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={inputCss(focused)}
      {...rest}
    />
  );
}

function FocusTextarea({ value, onChange, placeholder, rows = 3 }) {
  const [focused, setFocused] = useState(false);
  return (
    <textarea
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      rows={rows}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{ ...inputCss(focused), resize: 'vertical', minHeight: rows * 24 + 16 }}
    />
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   Main page
══════════════════════════════════════════════════════════════════════════════ */
export default function FortManagePage() {
  const { fortName } = useParams();
  const navigate = useNavigate();

  const [fort,    setFort]    = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [appointUsername, setAppointUsername] = useState('');
  const [appointing, setAppointing] = useState(false);

  const [form, setForm] = useState({
    displayName: '', description: '', rulesSummary: '',
    iconUrl: '', bannerUrl: '', coverImageUrl: '', rules: [],
  });

  const currentUser = authService.getCurrentUser();

  useEffect(() => { loadFort(); }, [fortName]);

  async function loadFort() {
    setLoading(true);
    try {
      const res = await fortService.getFortDetails(fortName);
      const f = res.data;
      setFort(f);
      setForm({
        displayName:   f.displayName   || '',
        description:   f.description   || '',
        rulesSummary:  f.rulesSummary  || '',
        iconUrl:       f.iconUrl        || '',
        bannerUrl:     f.bannerUrl      || '',
        coverImageUrl: f.coverImageUrl  || '',
        rules:         f.rules          || [],
      });
      const membersRes = await fortService.getFortMembers(fortName, { size: 100 });
      setMembers(membersRes.data?.content || membersRes.data || []);
    } catch {
      toast.error('Failed to load fort');
      navigate('/my-forts');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await fortService.updateFortSettings(fortName, {
        ...form,
        rules: form.rules.map((r, i) => ({ ...r, ruleNumber: i + 1 })),
      });
      toast.success('Fort settings saved!');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleAppoint() {
    if (!appointUsername.trim()) return;
    setAppointing(true);
    try {
      await fortService.appointModerator(fortName, { username: appointUsername.trim() });
      toast.success(`${appointUsername} is now a moderator!`);
      setAppointUsername('');
      loadFort();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to appoint moderator');
    } finally {
      setAppointing(false);
    }
  }

  async function handleRemoveMod(userId, userName) {
    if (!window.confirm(`Remove ${userName} as moderator?`)) return;
    try {
      await fortService.removeModerator(fortName, userId);
      toast.success('Moderator removed');
      loadFort();
    } catch {
      toast.error('Failed to remove moderator');
    }
  }

  const setField = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const addRule  = () => setForm(f => ({ ...f, rules: [...f.rules, { title: '', description: '', ruleNumber: f.rules.length + 1 }] }));
  const updateRule = (i, field, value) => setForm(f => { const rules = [...f.rules]; rules[i] = { ...rules[i], [field]: value }; return { ...f, rules }; });
  const removeRule = (i) => setForm(f => ({ ...f, rules: f.rules.filter((_, idx) => idx !== i) }));

  const moderators = members.filter(m => m.role === 'MODERATOR');

  /* ── Loading skeleton ── */
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: CREAM, display: 'flex', flexDirection: 'column' }}>
        <Header />
        <div style={{ flex: 1, maxWidth: 780, margin: '0 auto', padding: '80px 24px 40px', width: '100%' }}>
          {[140, 110, 200, 160].map((h, i) => (
            <div key={i} style={{ height: h, background: CREAM2, borderRadius: 10, marginBottom: 16, animation: 'sk 1.4s ease-in-out infinite' }} />
          ))}
        </div>
        <style>{`@keyframes sk { 0%,100%{opacity:1} 50%{opacity:.45} }`}</style>
      </div>
    );
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; }
        body { background: ${CREAM}; font-family: 'DM Sans', sans-serif; -webkit-font-smoothing: antialiased; }

        .fmp-btn-ghost {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 14px; font-size: 13px; font-weight: 400;
          color: ${MUTED}; background: none; border: 1px solid ${BORDER};
          border-radius: 6px; cursor: pointer; font-family: 'DM Sans', sans-serif;
          transition: color .2s, border-color .2s, background .2s;
        }
        .fmp-btn-ghost:hover { color: ${INK}; border-color: rgba(26,22,18,.28); background: rgba(26,22,18,.03); }

        .fmp-btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 7px;
          padding: 10px 22px; font-size: 13px; font-weight: 500;
          color: #fff; background: ${INK}; border: none;
          border-radius: 6px; cursor: pointer; font-family: 'DM Sans', sans-serif;
          position: relative; overflow: hidden;
          transition: background .2s, transform .15s;
        }
        .fmp-btn-primary::after {
          content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 2px;
          background: ${TERRA}; transform: scaleX(0); transform-origin: left; transition: transform .25s;
        }
        .fmp-btn-primary:hover:not(:disabled) { background: #2a2520; transform: translateY(-1px); }
        .fmp-btn-primary:hover:not(:disabled)::after { transform: scaleX(1); }
        .fmp-btn-primary:disabled { opacity: .5; cursor: not-allowed; }

        .fmp-btn-danger {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 6px 12px; font-size: 12px; font-weight: 400;
          color: ${TERRA}; background: none; border: 1px solid rgba(192,97,74,.25);
          border-radius: 5px; cursor: pointer; font-family: 'DM Sans', sans-serif;
          transition: background .15s, border-color .15s;
        }
        .fmp-btn-danger:hover { background: rgba(192,97,74,.07); border-color: rgba(192,97,74,.5); }

        .fmp-btn-sm {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 7px 14px; font-size: 12px; font-weight: 500;
          color: #fff; background: ${TERRA}; border: none;
          border-radius: 5px; cursor: pointer; font-family: 'DM Sans', sans-serif;
          transition: background .2s;
        }
        .fmp-btn-sm:hover:not(:disabled) { background: #a04e3b; }
        .fmp-btn-sm:disabled { opacity: .5; cursor: not-allowed; }

        .fmp-rule-row {
          display: flex; align-items: flex-start; gap: 10px;
          padding: 12px 14px; background: ${CREAM}; border: 1px solid ${BORDER};
          border-radius: 7px;
        }
        .fmp-rule-num {
          width: 24px; height: 24px; border-radius: 50%; background: ${INK};
          display: flex; align-items: center; justify-content: center;
          font-size: 11px; font-weight: 700; color: #fff; flex-shrink: 0; margin-top: 2px;
        }
        .fmp-mod-row {
          display: flex; align-items: center; justify-content: space-between;
          padding: 10px 14px; background: ${CREAM}; border: 1px solid ${BORDER};
          border-radius: 7px;
        }
        .fmp-mod-avatar {
          width: 30px; height: 30px; border-radius: 50%; background: ${TERRA};
          display: flex; align-items: center; justify-content: center;
          font-family: 'Playfair Display', serif; font-size: 13px; font-weight: 700; color: #fff;
          flex-shrink: 0;
        }
        .fmp-badge {
          display: inline-flex; align-items: center;
          padding: 2px 8px; border-radius: 20px;
          font-size: 10px; font-weight: 500; letter-spacing: 0.05em;
          background: rgba(192,97,74,.1); color: ${TERRA};
          border: 1px solid rgba(192,97,74,.2);
          font-family: 'DM Sans', sans-serif;
        }
        .fmp-empty {
          text-align: center; padding: 24px 0;
          font-size: 13px; color: ${MUTED}; font-style: italic;
          font-family: 'DM Sans', sans-serif;
        }

        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { animation: spin .8s linear infinite; }
      `}</style>

      <div style={{ minHeight: '100vh', background: CREAM, display: 'flex', flexDirection: 'column' }}>
        <Header />

        <main style={{ flex: 1, paddingTop: 68 }}>

          {/* ── Page header ── */}
          <div style={{ background: INK, padding: '32px 0 28px', position: 'relative', overflow: 'hidden' }}>
            <span style={{
              position: 'absolute', top: -20, right: 40,
              fontFamily: "'Playfair Display', serif", fontSize: 160, fontWeight: 900,
              color: 'rgba(255,255,255,.03)', lineHeight: 1, pointerEvents: 'none', userSelect: 'none',
            }}>⚙</span>
            <div style={{ maxWidth: 780, margin: '0 auto', padding: '0 24px' }}>
              <button className="fmp-btn-ghost" style={{ color: 'rgba(245,240,232,.5)', borderColor: 'rgba(255,255,255,.12)', marginBottom: 18 }}
                onClick={() => navigate(`/forts/${fortName}`)}>
                <ArrowLeft size={13} /> Back to fort
              </button>
              <p style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', color: TERRA, margin: '0 0 8px', fontFamily: "'DM Sans', sans-serif" }}>
                Fort management
              </p>
              <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 900, color: '#f5f0e8', margin: 0, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
                {fort?.displayName}
              </h1>
            </div>
          </div>

          {/* ── Content ── */}
          <div style={{ maxWidth: 780, margin: '0 auto', padding: '32px 24px 60px', display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Basic Info */}
            <Section icon={Settings} title="Basic Info">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Field label="Display Name">
                  <FocusInput value={form.displayName} onChange={e => setField('displayName', e.target.value)} placeholder="My Reading Fort" />
                </Field>
                <Field label="Description">
                  <FocusTextarea value={form.description} onChange={e => setField('description', e.target.value)} placeholder="What is this fort about?" rows={3} />
                </Field>
                <Field label={<>Rules Summary <span style={{ color: MUTED, fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(shown on fort header)</span></>}>
                  <FocusTextarea value={form.rulesSummary} onChange={e => setField('rulesSummary', e.target.value)} placeholder="Brief rules shown to all visitors…" rows={2} />
                </Field>
              </div>
            </Section>

            {/* Images */}
            <Section icon={Image} title="Images" description="Paste image URLs — file upload coming soon">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  { key: 'iconUrl',       label: 'Icon URL'         },
                  { key: 'bannerUrl',     label: 'Banner URL'       },
                  { key: 'coverImageUrl', label: 'Cover Image URL'  },
                ].map(({ key, label }) => (
                  <Field key={key} label={label}>
                    <FocusInput value={form[key]} onChange={e => setField(key, e.target.value)} placeholder="https://…" />
                  </Field>
                ))}
              </div>
            </Section>

            {/* Fort Rules */}
            <Section
              icon={BookOpen}
              title="Fort Rules"
              description={
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Guide your community with clear expectations</span>
                  <button className="fmp-btn-sm" onClick={addRule} style={{ padding: '5px 12px', fontSize: 11 }}>
                    <Plus size={11} /> Add rule
                  </button>
                </div>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {form.rules.length === 0 && (
                  <p className="fmp-empty">No rules yet — add some to guide your community</p>
                )}
                {form.rules.map((rule, i) => (
                  <div key={i} className="fmp-rule-row">
                    <div className="fmp-rule-num">{i + 1}</div>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                      <FocusInput value={rule.title} onChange={e => updateRule(i, 'title', e.target.value)} placeholder="Rule title…" />
                      <FocusInput value={rule.description || ''} onChange={e => updateRule(i, 'description', e.target.value)} placeholder="Description (optional)…" />
                    </div>
                    <button onClick={() => removeRule(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px 6px', color: MUTED, transition: 'color .15s', flexShrink: 0 }}
                      onMouseEnter={e => e.currentTarget.style.color = TERRA}
                      onMouseLeave={e => e.currentTarget.style.color = MUTED}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </Section>

            {/* Moderators */}
            <Section icon={Shield} title="Moderators" description="Moderators can manage reports, remove content, and issue strikes">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Appoint */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <FocusInput
                    value={appointUsername}
                    onChange={e => setAppointUsername(e.target.value)}
                    placeholder="Username to appoint…"
                    onKeyDown={e => e.key === 'Enter' && handleAppoint()}
                  />
                  <button className="fmp-btn-sm" onClick={handleAppoint}
                    disabled={appointing || !appointUsername.trim()}
                    style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                    {appointing
                      ? <Loader2 size={13} className="spin" />
                      : <><UserPlus size={13} /> Appoint</>}
                  </button>
                </div>

                {/* Mod list */}
                {moderators.length === 0 ? (
                  <p className="fmp-empty">No moderators yet</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {moderators.map(mod => (
                      <div key={mod.userId} className="fmp-mod-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="fmp-mod-avatar">{(mod.userName || 'M').charAt(0).toUpperCase()}</div>
                          <div>
                            <p style={{ fontSize: 13, fontWeight: 500, color: INK, margin: '0 0 3px', fontFamily: "'DM Sans', sans-serif" }}>{mod.userName}</p>
                            <span className="fmp-badge">Moderator</span>
                          </div>
                        </div>
                        <button className="fmp-btn-danger" onClick={() => handleRemoveMod(mod.userId, mod.userName)}>
                          <UserMinus size={12} /> Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Section>

            {/* Save / Cancel */}
            <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
              <button className="fmp-btn-ghost" style={{ flex: 1, justifyContent: 'center' }}
                onClick={() => navigate(`/forts/${fortName}`)}>
                Cancel
              </button>
              <button className="fmp-btn-primary" style={{ flex: 2 }}
                onClick={handleSave} disabled={saving}>
                {saving
                  ? <><Loader2 size={14} className="spin" /> Saving…</>
                  : <><Save size={14} /> Save changes</>}
              </button>
            </div>

          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}