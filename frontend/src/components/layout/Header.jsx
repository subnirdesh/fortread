import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import authService from '@/services/authService';
import { cn } from '@/lib/utils';
import { Castle, BookOpen, ChevronDown, LogOut, User, Compass, Library } from 'lucide-react';

/*
  Header — fortread
  Aesthetic: literary ink/cream/terracotta (matches landing page)
  Features:
    - Scroll-aware: starts transparent, gains solid bg on scroll
    - Active link: terracotta underline rule (not gradient pill)
    - Authenticated: avatar dropdown with smooth animation
    - Mobile: hamburger with slide-down drawer
*/

const NAV_LINKS = [
  { to: '/library',  label: 'Home',     icon: Library  },
  { to: '/discover', label: 'Discover', icon: Compass  },
  { to: '/forts',    label: 'Forts',    icon: Castle   },
  { to: '/my-forts', label: 'My Forts', icon: BookOpen },
];

export default function Header({ className, variant = 'solid' }) {
  const location  = useLocation();
  const isAuth    = authService.isAuthenticated();
  const user      = authService.getCurrentUser();
  const userName  = user?.userName || 'U';

  const [scrolled,     setScrolled]     = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen,   setMobileOpen]   = useState(false);
  const dropdownRef = useRef(null);

  // Scroll listener
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const isActive = (path) =>
    location.pathname === path || location.pathname.startsWith(path);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=DM+Sans:opsz,wght@9..40,400;9..40,500&display=swap');

        :root {
          --ink:    #1a1612;
          --cream:  #f5f0e8;
          --cream2: #ede6d6;
          --terra:  #c0614a;
          --muted:  #7a6e62;
          --border: rgba(26,22,18,.1);
        }

        /* ── Header shell ── */
        .fr-header {
          position: fixed;
          top: 0; left: 0; right: 0;
          z-index: 200;
          transition: background 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease;
          border-bottom: 1px solid transparent;
          font-family: 'DM Sans', sans-serif;
        }
        .fr-header.scrolled {
          background: rgba(245,240,232,.94);
          backdrop-filter: blur(18px);
          border-color: var(--border);
          box-shadow: 0 1px 0 var(--border);
        }
        .fr-header.top-solid {
          background: rgba(245,240,232,.97);
          border-color: var(--border);
        }
        .fr-header.top-transparent {
          background: transparent;
        }

        /* ── Inner ── */
        .fr-header-inner {
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 48px;
          height: 68px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }

        /* ── Logo ── */
        .fr-logo {
          font-family: 'Playfair Display', serif;
          font-size: 21px;
          font-weight: 700;
          color: var(--ink);
          text-decoration: none;
          letter-spacing: -0.02em;
          flex-shrink: 0;
          transition: opacity 0.15s;
        }
        .fr-logo:hover { opacity: 0.8; }
        .fr-logo span { color: var(--terra); }

        /* ── Nav ── */
        .fr-nav {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .fr-nav-link {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          font-size: 14px;
          font-weight: 400;
          color: var(--muted);
          text-decoration: none;
          border-radius: 4px;
          transition: color 0.2s, background 0.2s;
        }
        .fr-nav-link:hover {
          color: var(--ink);
          background: rgba(26,22,18,.05);
        }
        .fr-nav-link.active {
          color: var(--ink);
          font-weight: 500;
        }
        .fr-nav-link.active::after {
          content: '';
          position: absolute;
          bottom: -1px; left: 12px; right: 12px;
          height: 2px;
          background: var(--terra);
          border-radius: 2px 2px 0 0;
        }
        .fr-nav-link svg { width: 14px; height: 14px; flex-shrink: 0; }

        /* ── Right section ── */
        .fr-right {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        /* ── Ghost / CTA buttons ── */
        .fr-btn-ghost {
          display: inline-flex; align-items: center;
          padding: 8px 16px;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 400;
          color: var(--muted);
          background: none;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          text-decoration: none;
          transition: color 0.2s, background 0.2s;
          white-space: nowrap;
        }
        .fr-btn-ghost:hover { color: var(--ink); background: rgba(26,22,18,.05); }

        .fr-btn-cta {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 9px 18px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 500;
          color: #fff;
          background: var(--ink);
          border: none;
          border-radius: 4px;
          cursor: pointer;
          text-decoration: none;
          letter-spacing: 0.01em;
          transition: background 0.2s, transform 0.15s;
          white-space: nowrap;
        }
        .fr-btn-cta:hover { background: var(--terra); transform: translateY(-1px); }

        /* ── Avatar / dropdown ── */
        .fr-avatar-btn {
          display: flex; align-items: center; gap: 8px;
          background: none; border: none;
          padding: 4px 6px 4px 4px;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.2s;
          font-family: 'DM Sans', sans-serif;
        }
        .fr-avatar-btn:hover { background: rgba(26,22,18,.06); }

        .fr-avatar {
          width: 32px; height: 32px;
          border-radius: 50%;
          background: var(--terra);
          display: flex; align-items: center; justify-content: center;
          font-family: 'Playfair Display', serif;
          font-size: 14px;
          font-weight: 700;
          color: #fff;
          flex-shrink: 0;
        }
        .fr-avatar-name {
          font-size: 14px;
          font-weight: 500;
          color: var(--ink);
          max-width: 100px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .fr-chevron {
          width: 14px; height: 14px;
          color: var(--muted);
          transition: transform 0.2s;
        }
        .fr-chevron.open { transform: rotate(180deg); }

        /* ── Dropdown ── */
        .fr-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 180px;
          background: var(--cream);
          border: 1px solid var(--border);
          border-radius: 8px;
          box-shadow: 0 12px 40px rgba(26,22,18,.12);
          overflow: hidden;
          animation: dropIn 0.18s ease;
          z-index: 300;
        }
        @keyframes dropIn {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fr-dropdown-header {
          padding: 12px 16px 10px;
          border-bottom: 1px solid var(--border);
        }
        .fr-dropdown-header p { font-size: 13px; font-weight: 500; color: var(--ink); }
        .fr-dropdown-header span { font-size: 11px; color: var(--muted); }

        .fr-dropdown-item {
          display: flex; align-items: center; gap: 10px;
          width: 100%;
          padding: 10px 16px;
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 400;
          color: var(--ink-soft, #3d352d);
          background: none;
          border: none;
          text-decoration: none;
          cursor: pointer;
          transition: background 0.15s;
          text-align: left;
        }
        .fr-dropdown-item:hover { background: var(--cream2); }
        .fr-dropdown-item svg { width: 14px; height: 14px; color: var(--muted); }
        .fr-dropdown-item.danger { color: var(--terra); }
        .fr-dropdown-item.danger svg { color: var(--terra); }
        .fr-dropdown-item.danger:hover { background: rgba(192,97,74,.08); }

        /* ── Mobile hamburger ── */
        .fr-hamburger {
          display: none;
          flex-direction: column;
          gap: 5px;
          background: none; border: none;
          padding: 6px;
          cursor: pointer;
          border-radius: 4px;
          transition: background 0.15s;
        }
        .fr-hamburger:hover { background: rgba(26,22,18,.06); }
        .fr-hamburger span {
          display: block;
          width: 20px; height: 1.5px;
          background: var(--ink);
          border-radius: 2px;
          transition: transform 0.25s, opacity 0.25s;
          transform-origin: center;
        }
        .fr-hamburger.open span:nth-child(1) { transform: translateY(6.5px) rotate(45deg); }
        .fr-hamburger.open span:nth-child(2) { opacity: 0; transform: scaleX(0); }
        .fr-hamburger.open span:nth-child(3) { transform: translateY(-6.5px) rotate(-45deg); }

        /* ── Mobile drawer ── */
        .fr-mobile-drawer {
          display: none;
          position: fixed;
          top: 68px; left: 0; right: 0;
          background: var(--cream);
          border-bottom: 1px solid var(--border);
          box-shadow: 0 16px 40px rgba(26,22,18,.1);
          z-index: 199;
          padding: 16px 24px 24px;
          animation: drawerDown 0.22s ease;
        }
        .fr-mobile-drawer.show { display: block; }
        @keyframes drawerDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .fr-mobile-link {
          display: flex; align-items: center; gap: 12px;
          padding: 13px 0;
          font-size: 16px;
          font-weight: 400;
          color: var(--muted);
          text-decoration: none;
          border-bottom: 1px solid var(--border);
          transition: color 0.2s;
        }
        .fr-mobile-link:last-of-type { border-bottom: none; }
        .fr-mobile-link:hover, .fr-mobile-link.active { color: var(--ink); }
        .fr-mobile-link.active { font-weight: 500; }
        .fr-mobile-link svg { width: 16px; height: 16px; }
        .fr-mobile-actions {
          display: flex; gap: 10px; margin-top: 20px;
        }

        /* ── Responsive ── */
        @media (max-width: 768px) {
          .fr-header-inner { padding: 0 20px; }
          .fr-nav { display: none; }
          .fr-hamburger { display: flex; }
          .fr-avatar-name { display: none; }
          .fr-btn-ghost { display: none; }
        }
        @media (min-width: 769px) {
          .fr-mobile-drawer { display: none !important; }
        }
      `}</style>

      {/* ── Header ── */}
      <header
        className={cn(
          'fr-header',
          scrolled ? 'scrolled' : variant === 'solid' ? 'top-solid' : 'top-transparent',
          className
        )}
      >
        <div className="fr-header-inner">
          {/* Logo */}
          <Link to="/" className="fr-logo">
            fort<span>read</span>
          </Link>

          {/* Desktop nav — only when authenticated */}
          {isAuth && (
            <nav className="fr-nav">
              {NAV_LINKS.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className={cn('fr-nav-link', isActive(to) && 'active')}
                >
                  <Icon />
                  {label}
                </Link>
              ))}
            </nav>
          )}

          {/* Right */}
          <div className="fr-right">
            {!isAuth ? (
              <>
                <Link to="/login" className="fr-btn-ghost">Log in</Link>
                <Link to="/login" className="fr-btn-cta">Get started</Link>
              </>
            ) : (
              <div style={{ position: 'relative' }} ref={dropdownRef}>
                <button
                  className="fr-avatar-btn"
                  onClick={() => setDropdownOpen((o) => !o)}
                  aria-expanded={dropdownOpen}
                >
                  <div className="fr-avatar">
                    {userName.charAt(0).toUpperCase()}
                  </div>
                  <span className="fr-avatar-name">{userName}</span>
                  <ChevronDown className={cn('fr-chevron', dropdownOpen && 'open')} />
                </button>

                {dropdownOpen && (
                  <div className="fr-dropdown">
                    <div className="fr-dropdown-header">
                      <p>{userName}</p>
                      <span>Reader</span>
                    </div>
                    <Link
                      to="/profile"
                      className="fr-dropdown-item"
                      onClick={() => setDropdownOpen(false)}
                    >
                      <User /> Profile
                    </Link>
                    <button
                      className="fr-dropdown-item danger"
                      onClick={() => {
                        authService.logout();
                        setDropdownOpen(false);
                      }}
                    >
                      <LogOut /> Log out
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Hamburger */}
            <button
              className={cn('fr-hamburger', mobileOpen && 'open')}
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle menu"
            >
              <span /><span /><span />
            </button>
          </div>
        </div>
      </header>

      {/* ── Mobile drawer ── */}
      {isAuth && (
        <div className={cn('fr-mobile-drawer', mobileOpen && 'show')}>
          {NAV_LINKS.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={cn('fr-mobile-link', isActive(to) && 'active')}
            >
              <Icon /> {label}
            </Link>
          ))}
        </div>
      )}
      {!isAuth && mobileOpen && (
        <div className="fr-mobile-drawer show">
          <div className="fr-mobile-actions">
            <Link to="/login" className="fr-btn-ghost" style={{flex:1, justifyContent:'center', border:'1px solid var(--border)', borderRadius:4}}>
              Log in
            </Link>
            <Link to="/login" className="fr-btn-cta" style={{flex:1, justifyContent:'center'}}>
              Get started
            </Link>
          </div>
        </div>
      )}
    </>
  );
}