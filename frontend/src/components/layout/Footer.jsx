import React from 'react';
import { Link } from 'react-router-dom';

/* ═══════════════════════════════════════════════
   fortread — Footer
   Design language: ink / cream / terracotta
   Fonts: Playfair Display + DM Sans
════════════════════════════════════════════════ */

const NAV_COLS = [
  {
    heading: 'Product',
    links: [
      { label: 'Overview',  to: '/'          },
      { label: 'Features',  href: '#features' },
      { label: 'Pricing',   href: '/pricing'  },
    ],
  },
  {
    heading: 'Community',
    links: [
      { label: 'Readers',     href: '#' },
      { label: 'Discussions', href: '#' },
      { label: 'Support',     href: '#' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms',   href: '/terms'   },
      { label: 'Cookies', href: '#'        },
    ],
  },
];

const Footer = () => (
  <>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');

      .fr-footer {
        background: var(--fr-ink, #1a1612);
        font-family: 'DM Sans', system-ui, sans-serif;
        position: relative;
        overflow: hidden;
      }

      /* grain */
      .fr-footer::before {
        content: '';
        position: absolute; inset: 0;
        background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
        opacity: .04; pointer-events: none;
      }

      /* decorative terracotta right gradient */
      .fr-footer::after {
        content: '';
        position: absolute;
        bottom: 0; right: 0;
        width: 320px; height: 320px;
        background: radial-gradient(circle at bottom right, rgba(192,97,74,.12) 0%, transparent 70%);
        pointer-events: none;
      }

      .fr-footer-inner {
        position: relative; z-index: 1;
        max-width: 1280px;
        margin: 0 auto;
        padding: 56px 48px 0;
        display: grid;
        grid-template-columns: 320px 1fr;
        gap: 64px;
        align-items: start;
      }

      /* ── Brand column ── */
      .fr-footer-brand {}

      .fr-footer-logo {
        font-family: 'Playfair Display', serif;
        font-size: 22px;
        font-weight: 700;
        color: #f5f0e8;
        text-decoration: none;
        letter-spacing: -0.02em;
        display: inline-block;
        margin-bottom: 16px;
      }
      .fr-footer-logo span { color: #c0614a; }

      .fr-footer-tagline {
        font-size: 13px;
        font-weight: 300;
        line-height: 1.65;
        color: rgba(245,240,232,.45);
        max-width: 260px;
        margin: 0 0 28px;
      }

      /* Literary quote */
      .fr-footer-quote {
        border-left: 2px solid rgba(192,97,74,.4);
        padding-left: 16px;
      }
      .fr-footer-quote p {
        font-family: 'Playfair Display', serif;
        font-size: 13px;
        font-style: italic;
        font-weight: 400;
        color: rgba(245,240,232,.4);
        line-height: 1.55;
        margin: 0 0 6px;
      }
      .fr-footer-quote span {
        font-size: 10px;
        color: rgba(245,240,232,.25);
        letter-spacing: 0.06em;
      }

      /* ── Nav columns ── */
      .fr-footer-nav {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 40px;
      }

      .fr-footer-col-heading {
        font-size: 9px;
        font-weight: 600;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: rgba(245,240,232,.3);
        margin: 0 0 16px;
      }

      .fr-footer-links {
        display: flex;
        flex-direction: column;
        gap: 11px;
      }

      .fr-footer-link {
        font-size: 13px;
        font-weight: 400;
        color: rgba(245,240,232,.5);
        text-decoration: none;
        transition: color .2s;
        width: fit-content;
        position: relative;
      }
      .fr-footer-link::after {
        content: '';
        position: absolute;
        bottom: -1px; left: 0; right: 0;
        height: 1px;
        background: #c0614a;
        transform: scaleX(0);
        transform-origin: left;
        transition: transform .22s ease;
      }
      .fr-footer-link:hover { color: #f5f0e8; }
      .fr-footer-link:hover::after { transform: scaleX(1); }

      /* ── Bottom bar ── */
      .fr-footer-bottom {
        position: relative; z-index: 1;
        max-width: 1280px;
        margin: 48px auto 0;
        padding: 18px 48px;
        border-top: 1px solid rgba(255,255,255,.07);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
      }

      .fr-footer-copy {
        font-size: 11px;
        color: rgba(245,240,232,.25);
        letter-spacing: 0.02em;
      }

      .fr-footer-made {
        font-size: 11px;
        font-style: italic;
        color: rgba(245,240,232,.2);
        letter-spacing: 0.02em;
      }

      /* Responsive */
      @media (max-width: 1024px) {
        .fr-footer-inner { grid-template-columns: 1fr; gap: 40px; padding: 48px 32px 0; }
        .fr-footer-bottom { padding: 18px 32px; }
      }
      @media (max-width: 640px) {
        .fr-footer-inner { padding: 40px 24px 0; }
        .fr-footer-nav { grid-template-columns: 1fr 1fr; }
        .fr-footer-bottom { padding: 16px 24px; flex-direction: column; align-items: flex-start; gap: 6px; }
        .fr-footer-made { display: none; }
      }
    `}</style>

    <footer className="fr-footer">
      <div className="fr-footer-inner">

        {/* ── Brand ── */}
        <div className="fr-footer-brand">
          <Link to="/" className="fr-footer-logo">
            fort<span>read</span>
          </Link>
          <p className="fr-footer-tagline">
            The reading companion for tracking your books, connecting with readers, and discovering your next great story.
          </p>
          <div className="fr-footer-quote">
            <p>"A reader lives a thousand lives before he dies."</p>
            <span>— George R.R. Martin</span>
          </div>
        </div>

        {/* ── Nav ── */}
        <nav className="fr-footer-nav">
          {NAV_COLS.map(col => (
            <div key={col.heading}>
              <p className="fr-footer-col-heading">{col.heading}</p>
              <div className="fr-footer-links">
                {col.links.map(({ label, to, href }) =>
                  to
                    ? <Link key={label} to={to}   className="fr-footer-link">{label}</Link>
                    : <a    key={label} href={href} className="fr-footer-link">{label}</a>
                )}
              </div>
            </div>
          ))}
        </nav>

      </div>

      {/* ── Bottom bar ── */}
      <div className="fr-footer-bottom">
        <p className="fr-footer-copy">© {new Date().getFullYear()} fortread. All rights reserved.</p>
        <p className="fr-footer-made">Made for readers, by readers.</p>
      </div>
    </footer>
  </>
);

export default Footer;