import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import authService from '@/services/authService';
import { cn } from '@/lib/utils';
import {
  ArrowRight, Search, Target, Users, MessageSquare,
  BarChart3, Trophy, BookOpen, Star, Castle,
  ChevronDown, LogOut, User, Compass, Library, Quote
} from 'lucide-react';

/* ═══════════════════════════════════════════════
   fortread — Complete Landing Page
   Aesthetic: worn literary journal × modern web
   Palette: ink navy + warm cream + terracotta
   Fonts: Playfair Display + DM Sans
═══════════════════════════════════════════════ */

const NAV_LINKS = [
  { to: '/library',  label: 'Home',     icon: Library  },
  { to: '/discover', label: 'Discover', icon: Compass  },
  { to: '/forts',    label: 'Forts',    icon: Castle   },
  { to: '/my-forts', label: 'My Forts', icon: BookOpen },
];

const FEATURES = [
  {
    icon: Search,        num: '01',
    title: 'Smart Discovery',
    body: 'AI-powered recommendations that understand your reading DNA. No generic bestsellers — just books that actually match your vibe.',
    tag: 'AI-powered',
  },
  {
    icon: Target,        num: '02',
    title: 'Goal Filtering',
    body: 'Set reading goals and filter your shelf by mood, genre, or length. Your shelf, your rules.',
    tag: 'Customisable',
  },
  {
    icon: Castle,        num: '03',
    title: 'Forts & My Forts',
    body: 'Create or join reading forts — curated spaces where your tribe gathers, recommends, and celebrates books together.',
    tag: 'Community',
  },
  {
    icon: MessageSquare, num: '04',
    title: 'Deep Discussions',
    body: 'Dive into conversations with readers who actually read. Share thoughts, debate themes, and geek out without the noise.',
    tag: 'Social',
  },
  {
    icon: BarChart3,     num: '05',
    title: 'Reading Analytics',
    body: 'See your patterns, genres explored, and reading velocity over time. Data that helps you understand your habits.',
    tag: 'Insights',
  },
  {
    icon: Trophy,        num: '06',
    title: 'Streaks & Milestones',
    body: 'Track your reading streak and hit milestones. Because consistency in reading deserves recognition.',
    tag: 'Gamified',
  },
];

const STATS = [
  { val: '10K+', label: 'Active readers'  },
  { val: '50K+', label: 'Books tracked'   },
  { val: '20+',  label: 'Reading circles' },
];

const TESTIMONIALS = [
  {
    initials: 'SC', name: 'Sarah Chen', role: 'Avid Reader',
    quote: 'fortread has completely transformed how I track my reading. The interface is beautiful and the community is genuinely wonderful.',
  },
  {
    initials: 'MR', name: 'Marcus Reed', role: 'Book Club Host',
    quote: 'Forts changed everything. Our book club finally has a home that feels as literary as the books we love.',
  },
  {
    initials: 'AK', name: 'Ananya K.', role: 'Self-taught Reader',
    quote: "The streak feature got me from 4 books a year to 40. I didn't know accountability could feel this good.",
  },
];

/* ─── Embedded Header ─── */
function Header({ variant = 'solid' }) {
  const location = useLocation();
  const isAuth   = authService.isAuthenticated();
  const user     = authService.getCurrentUser();
  const userName = user?.userName || 'U';

  const [scrolled,     setScrolled]     = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen,   setMobileOpen]   = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(path);

  const navLinkStyle = (active) => ({
    position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '6px 12px', fontSize: 14,
    fontWeight: active ? 500 : 400,
    color: active ? '#1a1612' : '#7a6e62',
    textDecoration: 'none', borderRadius: 4,
    fontFamily: "'DM Sans', sans-serif",
    transition: 'color 0.2s, background 0.2s',
  });

  return (
    <>
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
        fontFamily: "'DM Sans', sans-serif",
        transition: 'background 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease',
        borderBottom: (scrolled || variant === 'solid')
          ? '1px solid rgba(26,22,18,.1)' : '1px solid transparent',
        background: scrolled
          ? 'rgba(245,240,232,.94)'
          : variant === 'solid' ? 'rgba(245,240,232,.97)' : 'transparent',
        backdropFilter: scrolled ? 'blur(18px)' : 'none',
        boxShadow: scrolled ? '0 1px 0 rgba(26,22,18,.08)' : 'none',
      }}>
        <div style={{
          maxWidth: 1280, margin: '0 auto', padding: '0 48px',
          height: 68, display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', gap: 24,
        }}>

          {/* Logo */}
          <Link to="/" style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 21, fontWeight: 700, color: '#1a1612',
            textDecoration: 'none', letterSpacing: '-0.02em', flexShrink: 0,
          }}>
            fort<span style={{ color: '#c0614a' }}>read</span>
          </Link>

          {/* Desktop nav */}
          {isAuth && (
            <nav style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {NAV_LINKS.map(({ to, label, icon: Icon }) => {
                const active = isActive(to);
                return (
                  <Link key={to} to={to} style={navLinkStyle(active)}
                    onMouseEnter={e => { if (!active) { e.currentTarget.style.color = '#1a1612'; e.currentTarget.style.background = 'rgba(26,22,18,.05)'; }}}
                    onMouseLeave={e => { if (!active) { e.currentTarget.style.color = '#7a6e62'; e.currentTarget.style.background = 'transparent'; }}}
                  >
                    <Icon size={14} />
                    {label}
                    {active && (
                      <span style={{
                        position: 'absolute', bottom: -1, left: 12, right: 12,
                        height: 2, background: '#c0614a', borderRadius: '2px 2px 0 0',
                      }} />
                    )}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            {!isAuth ? (
              <>
                <Link to="/login" className="hdr-ghost-link">Log in</Link>
                <Link to="/login" className="hdr-cta-link">Get started</Link>
              </>
            ) : (
              <div style={{ position: 'relative' }} ref={dropdownRef}>
                <button onClick={() => setDropdownOpen(o => !o)} className="hdr-avatar-btn">
                  <div className="hdr-avatar">{userName.charAt(0).toUpperCase()}</div>
                  <span className="hdr-avatar-name">{userName}</span>
                  <ChevronDown size={14} color="#7a6e62"
                    style={{ transition: 'transform 0.2s', transform: dropdownOpen ? 'rotate(180deg)' : 'none' }} />
                </button>
                {dropdownOpen && (
                  <div className="hdr-dropdown">
                    <div style={{ padding: '12px 16px 10px', borderBottom: '1px solid rgba(26,22,18,.1)' }}>
                      <p style={{ fontSize: 13, fontWeight: 500, color: '#1a1612', margin: 0 }}>{userName}</p>
                      <span style={{ fontSize: 11, color: '#7a6e62' }}>Reader</span>
                    </div>
                    <Link to="/profile" className="hdr-dd-item" onClick={() => setDropdownOpen(false)}>
                      <User size={14} color="#7a6e62" /> Profile
                    </Link>
                    <button className="hdr-dd-item danger"
                      onClick={() => { authService.logout(); setDropdownOpen(false); }}>
                      <LogOut size={14} /> Log out
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Hamburger */}
            <button onClick={() => setMobileOpen(o => !o)} className="hdr-hamburger" aria-label="Toggle menu">
              {[0,1,2].map(i => (
                <span key={i} style={{
                  display: 'block', width: 20, height: 1.5, background: '#1a1612',
                  borderRadius: 2, transition: 'transform 0.25s, opacity 0.25s',
                  ...(mobileOpen && i===0 ? {transform:'translateY(6.5px) rotate(45deg)'} : {}),
                  ...(mobileOpen && i===1 ? {opacity:0, transform:'scaleX(0)'} : {}),
                  ...(mobileOpen && i===2 ? {transform:'translateY(-6.5px) rotate(-45deg)'} : {}),
                }} />
              ))}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="hdr-drawer">
          {isAuth
            ? NAV_LINKS.map(({ to, label, icon: Icon }) => (
                <Link key={to} to={to} className={cn('hdr-mob-link', isActive(to) && 'active')}>
                  <Icon size={16} /> {label}
                </Link>
              ))
            : <div style={{display:'flex',gap:10,marginTop:4}}>
                <Link to="/login" className="hdr-mob-plain">Log in</Link>
                <Link to="/login" className="hdr-mob-solid">Get started</Link>
              </div>
          }
        </div>
      )}
    </>
  );
}

/* ─── Main Page ─── */
export default function LandingPage() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,700;0,900;1,400;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --ink:    #1a1612;
          --ink2:   #3d352d;
          --cream:  #f5f0e8;
          --cream2: #ede6d6;
          --cream3: #e0d6c2;
          --terra:  #c0614a;
          --terra2: #a04e3b;
          --gold:   #c49a3c;
          --muted:  #7a6e62;
          --bdr:    rgba(26,22,18,.1);
          --ffs:    'Playfair Display', Georgia, serif;
          --ffb:    'DM Sans', system-ui, sans-serif;
        }
        body { background:var(--cream); color:var(--ink); font-family:var(--ffb); -webkit-font-smoothing:antialiased; overflow-x:hidden; }

        /* Keyframes */
        @keyframes fadeUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        @keyframes drift  { 0%,100%{transform:translateY(0) rotate(0deg)} 40%{transform:translateY(-10px) rotate(.4deg)} 70%{transform:translateY(5px) rotate(-.3deg)} }
        @keyframes ticker { from{transform:translateX(0)} to{transform:translateX(-50%)} }
        @keyframes dropIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes drawerD{ from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        .fu{animation:fadeUp .8s cubic-bezier(.16,1,.3,1) both}
        .d1{animation-delay:.05s}.d2{animation-delay:.15s}.d3{animation-delay:.25s}
        .d4{animation-delay:.38s}.d5{animation-delay:.52s}

        /* ── Header helpers ── */
        .hdr-ghost-link{display:inline-flex;align-items:center;padding:8px 16px;font-size:14px;font-weight:400;color:#7a6e62;text-decoration:none;border-radius:4px;transition:color .2s}
        .hdr-ghost-link:hover{color:#1a1612}
        .hdr-cta-link{display:inline-flex;align-items:center;gap:6px;padding:9px 18px;font-size:13px;font-weight:500;color:#fff;background:#1a1612;border-radius:4px;text-decoration:none;letter-spacing:.01em;transition:background .2s,transform .15s}
        .hdr-cta-link:hover{background:#c0614a;transform:translateY(-1px)}
        .hdr-avatar-btn{display:flex;align-items:center;gap:8px;background:none;border:none;padding:4px 6px 4px 4px;border-radius:6px;cursor:pointer;font-family:var(--ffb);transition:background .2s}
        .hdr-avatar-btn:hover{background:rgba(26,22,18,.06)}
        .hdr-avatar{width:32px;height:32px;border-radius:50%;background:#c0614a;display:flex;align-items:center;justify-content:center;font-family:var(--ffs);font-size:14px;font-weight:700;color:#fff;flex-shrink:0}
        .hdr-avatar-name{font-size:14px;font-weight:500;color:#1a1612;max-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .hdr-dropdown{position:absolute;top:calc(100% + 8px);right:0;min-width:180px;background:var(--cream);border:1px solid var(--bdr);border-radius:8px;box-shadow:0 12px 40px rgba(26,22,18,.12);overflow:hidden;animation:dropIn .18s ease;z-index:300}
        .hdr-dd-item{display:flex;align-items:center;gap:10px;width:100%;padding:10px 16px;font-family:var(--ffb);font-size:13px;color:#3d352d;background:none;border:none;text-decoration:none;cursor:pointer;text-align:left;transition:background .15s}
        .hdr-dd-item:hover{background:var(--cream2)}
        .hdr-dd-item.danger{color:#c0614a}
        .hdr-dd-item.danger:hover{background:rgba(192,97,74,.08)}
        .hdr-hamburger{display:none;flex-direction:column;gap:5px;background:none;border:none;padding:6px;cursor:pointer;border-radius:4px;transition:background .15s}
        .hdr-hamburger:hover{background:rgba(26,22,18,.06)}
        .hdr-drawer{position:fixed;top:68px;left:0;right:0;background:var(--cream);border-bottom:1px solid var(--bdr);box-shadow:0 16px 40px rgba(26,22,18,.1);z-index:199;padding:16px 24px 24px;animation:drawerD .22s ease}
        .hdr-mob-link{display:flex;align-items:center;gap:12px;padding:13px 0;font-size:16px;font-weight:400;color:#7a6e62;text-decoration:none;border-bottom:1px solid var(--bdr);transition:color .2s}
        .hdr-mob-link.active{color:#1a1612;font-weight:500}
        .hdr-mob-plain{flex:1;text-align:center;padding:10px 16px;font-size:14px;color:#1a1612;border:1px solid rgba(26,22,18,.15);border-radius:4px;text-decoration:none}
        .hdr-mob-solid{flex:1;text-align:center;padding:10px 16px;font-size:14px;color:#fff;background:#1a1612;border-radius:4px;text-decoration:none}

        /* ── Ticker ── */
        .ticker{background:var(--ink);overflow:hidden;padding:10px 0;margin-top:68px}
        .ticker-track{display:flex;width:max-content;animation:ticker 30s linear infinite}
        .ticker-item{display:flex;align-items:center;gap:12px;padding:0 24px;font-size:11px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;color:var(--cream);white-space:nowrap}
        .ticker-dot{width:4px;height:4px;background:var(--terra);border-radius:50%;flex-shrink:0}

        /* ── Rule ── */
        .rule{display:flex;align-items:center;gap:24px;max-width:1280px;margin:0 auto;padding:0 48px}
        .rule-line{flex:1;height:1px;background:var(--bdr)}
        .rule-label{font-size:11px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}

        /* ── Hero ── */
        .hero{min-height:92vh;max-width:1280px;margin:0 auto;padding:80px 48px;display:grid;grid-template-columns:1fr 420px;gap:0;align-items:center;position:relative}
        .hero::before{content:'';position:absolute;top:60px;right:460px;width:1px;height:calc(100% - 120px);background:var(--bdr)}
        .hero-left{padding-right:72px;display:flex;flex-direction:column;gap:32px}
        .eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:11px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;color:var(--terra)}
        .eyebrow::before{content:'';display:block;width:24px;height:1px;background:var(--terra)}
        .hero-h1{font-family:var(--ffs);font-size:clamp(50px,6vw,84px);font-weight:900;line-height:1.0;letter-spacing:-.025em;color:var(--ink)}
        .hero-h1 em{font-style:italic;font-weight:400;color:var(--terra)}
        .hero-sub{max-width:440px;font-size:17px;font-weight:300;line-height:1.65;color:var(--ink2);border-left:2px solid var(--terra);padding-left:20px}
        .hero-actions{display:flex;align-items:center;gap:16px;flex-wrap:wrap}

        .btn-primary{display:inline-flex;align-items:center;gap:8px;padding:14px 28px;background:var(--terra);color:#fff;font-family:var(--ffb);font-size:14px;font-weight:500;letter-spacing:.02em;border:none;border-radius:4px;text-decoration:none;cursor:pointer;transition:background .2s,transform .15s,box-shadow .2s;box-shadow:0 4px 20px rgba(192,97,74,.28)}
        .btn-primary:hover{background:var(--terra2);transform:translateY(-2px);box-shadow:0 8px 28px rgba(192,97,74,.35)}
        .btn-primary svg{transition:transform .2s}
        .btn-primary:hover svg{transform:translateX(3px)}
        .btn-ghost{display:inline-flex;align-items:center;padding:14px 0;background:none;color:var(--muted);font-size:14px;font-weight:400;border:none;text-decoration:none;cursor:pointer;border-bottom:1px solid var(--cream3);transition:color .2s,border-color .2s}
        .btn-ghost:hover{color:var(--ink);border-color:var(--ink)}

        .hero-stats{display:flex;gap:36px;padding-top:8px;align-items:center}
        .stat-sep{width:1px;height:40px;background:var(--bdr)}
        .stat-val{font-family:var(--ffs);font-size:28px;font-weight:700;color:var(--ink);letter-spacing:-.02em}
        .stat-label{font-size:11px;color:var(--muted);letter-spacing:.04em;margin-top:2px}

        /* Book stack */
        .hero-right{display:flex;align-items:center;justify-content:center;padding-left:60px;position:relative}
        .book-stack{position:relative;width:300px;height:460px;animation:drift 10s ease-in-out infinite}
        .book{position:absolute;left:0;right:0;border-radius:3px 10px 10px 3px;box-shadow:4px 6px 24px rgba(26,22,18,.18);overflow:hidden;border-left:6px solid}
        .b1{top:0;height:110px;background:#1a1612;border-color:var(--terra);transform:rotate(-1.5deg) translateX(-8px);z-index:1}
        .b2{top:93px;height:128px;background:#2b3a4a;border-color:var(--gold);transform:rotate(.8deg) translateX(4px);z-index:2}
        .b3{top:200px;height:135px;background:#4a3728;border-color:#8fb5a0;transform:rotate(-.5deg) translateX(-4px);z-index:3}
        .b4{top:312px;height:115px;background:var(--cream2);border-color:var(--ink);transform:rotate(1.2deg) translateX(6px);z-index:4}
        .book-body{padding:14px 16px;height:100%;display:flex;flex-direction:column;justify-content:space-between}
        .book-genre{font-size:9px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;opacity:.55}
        .book-title{font-family:var(--ffs);font-size:14px;font-weight:700;line-height:1.2}
        .b1 .book-genre,.b2 .book-genre,.b3 .book-genre{color:#fff}
        .b1 .book-title,.b2 .book-title,.b3 .book-title{color:#fff}
        .b4 .book-genre{color:var(--ink);opacity:.45}.b4 .book-title{color:var(--ink)}
        .prog-row{display:flex;align-items:center;gap:8px}
        .prog-bar{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden}
        .prog-fill{height:100%;background:var(--terra);border-radius:2px}
        .b4 .prog-bar{background:var(--cream3)}
        .prog-pct{font-size:10px;opacity:.65;color:#fff}
        .b4 .prog-pct{color:var(--muted)}
        .streak-badge{position:absolute;bottom:24px;right:-24px;background:var(--cream);border:1px solid var(--bdr);border-radius:10px;padding:12px 16px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 32px rgba(26,22,18,.1);z-index:10;min-width:188px}
        .streak-icon{width:36px;height:36px;background:var(--terra);border-radius:6px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
        .streak-badge p{font-size:13px;font-weight:500;color:var(--ink);margin:0}
        .streak-badge span{font-size:11px;color:var(--muted)}

        /* ── Marquee ── */
        .marquee{overflow:hidden;padding:32px 0;border-top:1px solid var(--bdr);border-bottom:1px solid var(--bdr);background:var(--cream2)}
        .marquee-track{display:flex;width:max-content;animation:ticker 42s linear infinite}
        .mword{padding:0 20px;font-family:var(--ffs);font-size:clamp(28px,4vw,48px);font-weight:900;letter-spacing:-.02em;white-space:nowrap;color:var(--cream3)}
        .mword.hl{color:var(--terra);font-style:italic}

        /* ── Features ── */
        .feats-wrap{padding:96px 48px;max-width:1280px;margin:0 auto}
        .feats-head{display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:end;margin-bottom:56px}
        .feats-h2{font-family:var(--ffs);font-size:clamp(36px,4vw,52px);font-weight:900;line-height:1.05;letter-spacing:-.02em;color:var(--ink)}
        .feats-h2 em{font-style:italic;color:var(--terra)}
        .feats-sub{font-size:16px;font-weight:300;line-height:1.6;color:var(--muted)}
        .feats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--bdr);border:1px solid var(--bdr);border-radius:8px;overflow:hidden}
        .feat{background:var(--cream);padding:36px 32px;display:flex;flex-direction:column;gap:14px;transition:background .25s;cursor:default;position:relative;overflow:hidden}
        .feat::after{content:attr(data-n);position:absolute;top:12px;right:18px;font-family:var(--ffs);font-size:60px;font-weight:900;color:var(--bdr);line-height:1;transition:color .25s;pointer-events:none}
        .feat:hover{background:var(--ink)}
        .feat:hover::after{color:rgba(255,255,255,.05)}
        .feat:hover .fi{background:var(--terra)}
        .feat:hover .fi svg{color:#fff}
        .feat:hover .fn{color:var(--terra)}
        .feat:hover .ft{color:#fff}
        .feat:hover .fb{color:rgba(255,255,255,.55)}
        .feat:hover .ftag{background:rgba(192,97,74,.18);color:var(--terra)}
        .fi{width:42px;height:42px;background:var(--cream2);border-radius:6px;display:flex;align-items:center;justify-content:center;transition:background .25s;flex-shrink:0}
        .fi svg{width:18px;height:18px;color:var(--ink);transition:color .25s}
        .fn{font-size:11px;font-weight:500;letter-spacing:.1em;color:var(--muted);transition:color .25s}
        .ft{font-family:var(--ffs);font-size:19px;font-weight:700;color:var(--ink);line-height:1.2;transition:color .25s}
        .fb{font-size:14px;font-weight:300;line-height:1.6;color:var(--muted);transition:color .25s}
        .ftag{display:inline-block;padding:4px 10px;background:var(--cream2);border-radius:20px;font-size:11px;font-weight:500;letter-spacing:.06em;color:var(--muted);width:fit-content;transition:background .25s,color .25s}

        /* ── Shelf ── */
        .shelf{background:var(--ink);padding:80px 48px;overflow:hidden}
        .shelf-inner{max-width:1280px;margin:0 auto}
        .shelf-top{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:48px}
        .shelf-h2{font-family:var(--ffs);font-size:clamp(28px,3.5vw,42px);font-weight:900;color:var(--cream);letter-spacing:-.02em;line-height:1.1}
        .shelf-h2 em{font-style:italic;color:var(--terra)}
        .shelf-sub{font-size:15px;font-weight:300;color:rgba(245,240,232,.5);max-width:320px;line-height:1.6}
        .shelf-row{display:flex;gap:16px;overflow-x:auto;padding-bottom:8px;scrollbar-width:none}
        .shelf-row::-webkit-scrollbar{display:none}
        .sbook{flex-shrink:0;width:140px;border-radius:6px;overflow:hidden;border-left:5px solid;cursor:pointer;transition:transform .25s,box-shadow .25s}
        .sbook:hover{transform:translateY(-6px);box-shadow:0 16px 40px rgba(0,0,0,.4)}
        .sbook-body{padding:16px 12px;height:190px;display:flex;flex-direction:column;justify-content:space-between}
        .sg{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.4);font-weight:500}
        .st{font-family:var(--ffs);font-size:13px;font-weight:700;color:#fff;line-height:1.25}
        .sa{font-size:11px;color:rgba(255,255,255,.4)}

        /* ── Testimonials ── */
        .testi-wrap{padding:96px 48px;max-width:1280px;margin:0 auto}
        .testi-hd{text-align:center;margin-bottom:56px}
        .testi-h2{font-family:var(--ffs);font-size:clamp(32px,4vw,48px);font-weight:900;letter-spacing:-.02em;color:var(--ink)}
        .testi-h2 em{font-style:italic;color:var(--terra)}
        .testi-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
        .tcard{background:var(--cream2);border:1px solid var(--bdr);border-radius:8px;padding:32px;display:flex;flex-direction:column;gap:20px;transition:transform .25s,box-shadow .25s}
        .tcard:hover{transform:translateY(-4px);box-shadow:0 12px 40px rgba(26,22,18,.1)}
        .tcard-qi{color:var(--terra);opacity:.5}
        .tcard-txt{font-family:var(--ffs);font-size:17px;font-weight:400;font-style:italic;line-height:1.55;color:var(--ink);flex:1}
        .tcard-per{display:flex;align-items:center;gap:12px}
        .tcard-av{width:40px;height:40px;border-radius:50%;background:var(--terra);display:flex;align-items:center;justify-content:center;font-family:var(--ffs);font-size:14px;font-weight:700;color:#fff;flex-shrink:0}
        .tcard-nm{font-size:14px;font-weight:500;color:var(--ink)}
        .tcard-rl{font-size:12px;color:var(--muted)}
        .stars{display:flex;gap:2px;margin-bottom:2px}
        .stars svg{width:12px;height:12px;color:var(--gold);fill:var(--gold)}

        /* ── CTA ── */
        .cta-wrap{padding:80px 48px 96px;max-width:1280px;margin:0 auto}
        .cta-card{background:var(--ink);border-radius:12px;padding:80px 72px;display:grid;grid-template-columns:1fr auto;gap:64px;align-items:center;position:relative;overflow:hidden}
        .cta-card::before{content:'"';position:absolute;top:-20px;right:80px;font-family:var(--ffs);font-size:240px;font-weight:900;color:rgba(255,255,255,.03);line-height:1;pointer-events:none}
        .cta-h3{font-family:var(--ffs);font-size:clamp(32px,4vw,52px);font-weight:900;line-height:1.05;letter-spacing:-.02em;color:var(--cream)}
        .cta-h3 em{font-style:italic;color:var(--terra)}
        .cta-sub{font-size:16px;font-weight:300;color:rgba(245,240,232,.5);line-height:1.6;margin-top:16px;max-width:480px}
        .cta-rt{display:flex;flex-direction:column;gap:12px;align-items:flex-start;flex-shrink:0}
        .cta-note{font-size:12px;color:rgba(245,240,232,.35);letter-spacing:.02em}
        .btn-light{display:inline-flex;align-items:center;gap:8px;padding:14px 28px;background:var(--cream);color:var(--ink);font-family:var(--ffb);font-size:14px;font-weight:500;border:none;border-radius:4px;text-decoration:none;cursor:pointer;transition:background .2s,transform .15s,box-shadow .2s;box-shadow:0 4px 16px rgba(0,0,0,.2)}
        .btn-light:hover{background:var(--cream2);transform:translateY(-2px);box-shadow:0 8px 28px rgba(0,0,0,.3)}

        /* ── Footer ── */
        .footer{border-top:1px solid var(--bdr);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px;max-width:1280px;margin:0 auto;padding:32px 48px}
        .footer-logo{font-family:var(--ffs);font-size:18px;font-weight:700;color:var(--ink);text-decoration:none}
        .footer-logo span{color:var(--terra)}
        .footer-links{display:flex;gap:24px}
        .footer-links a{font-size:13px;color:var(--muted);text-decoration:none}
        .footer-links a:hover{color:var(--ink)}
        .footer-copy{font-size:12px;color:var(--muted)}

        /* ── Responsive ── */
        @media(max-width:1024px){
          .hero{grid-template-columns:1fr;padding:48px 24px 64px}.hero::before{display:none}
          .hero-left{padding-right:0}.hero-right{display:none}
          .feats-grid{grid-template-columns:1fr 1fr}.feats-head{grid-template-columns:1fr;gap:20px}
          .testi-grid{grid-template-columns:1fr;max-width:520px;margin:0 auto}
          .cta-card{grid-template-columns:1fr;gap:32px;padding:48px 36px}
          .shelf-top{flex-direction:column;align-items:flex-start;gap:16px}
        }
        @media(max-width:640px){
          .feats-grid{grid-template-columns:1fr}.hero-h1{font-size:42px}
          .feats-wrap,.cta-wrap,.testi-wrap{padding:64px 24px}
          .shelf{padding:64px 24px}.rule{padding:0 24px}
          .footer{flex-direction:column;align-items:flex-start;padding:28px 24px}
          .hdr-hamburger{display:flex !important}
          .hdr-avatar-name{display:none}
        }
        @media(min-width:641px){
          .hdr-hamburger{display:none !important}
        }
      `}</style>

      <Header variant="transparent" />

      {/* Ticker */}
      <div className="ticker">
        <div className="ticker-track">
          {[...Array(2)].flatMap((_, ri) =>
            ['Track your reading','Discover new books','Build your reading fort','Streak every day','Reach your goals','Share your thoughts'].map(t => (
              <span key={`${ri}-${t}`} className="ticker-item"><span className="ticker-dot" />{t}</span>
            ))
          )}
        </div>
      </div>

      {/* Hero */}
      <section className="hero">
        <div className="hero-left">
          <span className="eyebrow fu d1">Your reading companion</span>
          <h1 className="hero-h1 fu d2">Discover,<br />organise &<br /><em>discuss</em> books</h1>
          <p className="hero-sub fu d3">Your personal reading companion. Track your progress, save your thoughts, and connect with a community of genuine book lovers.</p>
          <div className="hero-actions fu d4">
            <Link to="/login" className="btn-primary">Get started free <ArrowRight size={15} /></Link>
            <a href="#features" className="btn-ghost">See how it works</a>
          </div>
          <div className="hero-stats fu d5">
            {STATS.map((s, i) => (
              <React.Fragment key={s.val}>
                {i > 0 && <div className="stat-sep" />}
                <div><div className="stat-val">{s.val}</div><div className="stat-label">{s.label}</div></div>
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="hero-right">
          <div className="book-stack">
            <div className="book b1"><div className="book-body"><div><p className="book-genre">Literary Fiction</p><p className="book-title">The Midnight Library</p></div><div className="prog-row"><div className="prog-bar"><div className="prog-fill" style={{width:'78%'}} /></div><span className="prog-pct">78%</span></div></div></div>
            <div className="book b2"><div className="book-body"><div><p className="book-genre">Non-Fiction</p><p className="book-title">Thinking, Fast and Slow</p></div><div className="prog-row"><div className="prog-bar"><div className="prog-fill" style={{width:'42%'}} /></div><span className="prog-pct">42%</span></div></div></div>
            <div className="book b3"><div className="book-body"><div><p className="book-genre">Fantasy</p><p className="book-title">Piranesi</p></div><div className="prog-row"><div className="prog-bar"><div className="prog-fill" style={{width:'100%'}} /></div><span className="prog-pct">Done ✓</span></div></div></div>
            <div className="book b4"><div className="book-body"><div><p className="book-genre">Want to Read</p><p className="book-title">Tomorrow & Tomorrow & Tomorrow</p></div><div className="prog-row"><div className="prog-bar"><div className="prog-fill" style={{width:'0%'}} /></div><span className="prog-pct" style={{color:'var(--muted)'}}>Up next</span></div></div></div>
            <div className="streak-badge">
              <div className="streak-icon"><BookOpen size={16} color="#fff" /></div>
              <div><p>12-day streak 🔥</p><span>Keep it going</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee quote */}
      <div className="marquee">
        <div className="marquee-track">
          {[...Array(2)].flatMap((_, ri) =>
            ['Read','·','Track','·','Discover','·','Connect','·','Grow','·'].map((w,wi) => (
              <span key={`${ri}-${wi}`} className={`mword ${w==='Read'||w==='Discover'?'hl':''}`}>{w}</span>
            ))
          )}
        </div>
      </div>

      {/* Rule */}
      <div style={{padding:'48px 0 0'}}>
        <div className="rule"><div className="rule-line" /><span className="rule-label" id="features">Features</span><div className="rule-line" /></div>
      </div>

      {/* Features */}
      <section className="feats-wrap">
        <div className="feats-head">
          <h2 className="feats-h2">Everything you need<br />to <em>read better</em></h2>
          <p className="feats-sub">Powerful tools designed to make reading more enjoyable, organised, and social — without the complexity.</p>
        </div>
        <div className="feats-grid">
          {FEATURES.map(f => {
            const Icon = f.icon;
            return (
              <div key={f.num} className="feat" data-n={f.num}>
                <div className="fi"><Icon /></div>
                <span className="fn">{f.num}</span>
                <h3 className="ft">{f.title}</h3>
                <p className="fb">{f.body}</p>
                <span className="ftag">{f.tag}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reading shelf */}
      <section className="shelf">
        <div className="shelf-inner">
          <div className="shelf-top">
            <h2 className="shelf-h2">Your next<br /><em>great read</em> awaits</h2>
            <p className="shelf-sub">Browse what readers in your forts are loving right now.</p>
          </div>
          <div className="shelf-row">
            {[
              {c:'#2b3a4a',bc:['var(--gold)'],   g:'Sci-Fi',     t:'Project Hail Mary',         a:'Andy Weir'},
              {c:'#3d2b2b',bc:['#e07070'],        g:'Romance',    t:'Beach Read',                a:'Emily Henry'},
              {c:'#1e2e22',bc:['#7fb87f'],        g:'History',    t:'Sapiens',                   a:'Yuval Noah Harari'},
              {c:'#2e2535',bc:['#b090d0'],        g:'Philosophy', t:'The Alchemist',             a:'Paulo Coelho'},
              {c:'#2a2418',bc:['var(--terra)'],   g:'Fiction',    t:'Normal People',             a:'Sally Rooney'},
              {c:'#162030',bc:['#6090c0'],        g:'Mystery',    t:'The Thursday Murder Club',  a:'Richard Osman'},
              {c:'#2b1e1e',bc:['#d09060'],        g:'Memoir',     t:'Educated',                  a:'Tara Westover'},
              {c:'#1e2830',bc:['#80b0c0'],        g:'Thriller',   t:'The Woman in the Window',   a:'A.J. Finn'},
            ].map((b, i) => (
              <div key={i} className="sbook" style={{background:b.c,borderColor:b.bc[0]}}>
                <div className="sbook-body">
                  <span className="sg">{b.g}</span>
                  <div><p className="st">{b.t}</p><p className="sa">{b.a}</p></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rule */}
      <div style={{padding:'48px 0 0'}}>
        <div className="rule"><div className="rule-line" /><span className="rule-label">From our readers</span><div className="rule-line" /></div>
      </div>

      {/* Testimonials */}
      <section className="testi-wrap">
        <div className="testi-hd"><h2 className="testi-h2">Loved by <em>real readers</em></h2></div>
        <div className="testi-grid">
          {TESTIMONIALS.map(t => (
            <div key={t.name} className="tcard">
              <Quote size={24} className="tcard-qi" />
              <p className="tcard-txt">{t.quote}</p>
              <div className="tcard-per">
                <div className="tcard-av">{t.initials}</div>
                <div>
                  <div className="stars">{[...Array(5)].map((_,i)=><Star key={i}/>)}</div>
                  <p className="tcard-nm">{t.name}</p>
                  <p className="tcard-rl">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="cta-wrap">
        <div className="cta-card">
          <div>
            <h3 className="cta-h3">Ready to start your<br /><em>reading journey?</em></h3>
            <p className="cta-sub">Join thousands of readers already using fortread to enhance their reading experience. Free forever, no credit card needed.</p>
          </div>
          <div className="cta-rt">
            <Link to="/login" className="btn-light" style={{padding:'16px 36px',fontSize:'15px'}}>
              Get started free <ArrowRight size={16} />
            </Link>
            <span className="cta-note">No credit card · Free plan always available</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <div className="footer">
          <a href="/" className="footer-logo">fort<span>read</span></a>
          <div className="footer-links">
            <a href="/mission">Mission</a>
            <a href="/pricing">Pricing</a>
            <a href="/blog">Blog</a>
            <a href="/privacy">Privacy</a>
          </div>
          <span className="footer-copy">© 2026 fortread</span>
        </div>
      </footer>
    </>
  );
}