import React from 'react';
import { Link } from 'react-router-dom';
import authService from '@/services/authService';



const Login = () => {
  const handleGoogleLogin = () => {
    authService.loginWithGoogle();
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --ink:    #1a1612;
          --ink2:   #3d352d;
          --cream:  #f5f0e8;
          --cream2: #ede6d6;
          --cream3: #e0d6c2;
          --terra:  #c0614a;
          --terra2: #a04e3b;
          --muted:  #7a6e62;
          --bdr:    rgba(26,22,18,.1);
          --ffs:    'Playfair Display', Georgia, serif;
          --ffb:    'DM Sans', system-ui, sans-serif;
        }

        body {
          background: var(--cream);
          color: var(--ink);
          font-family: var(--ffb);
          -webkit-font-smoothing: antialiased;
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes rulerIn {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }

        .login-page {
          min-height: 100vh;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: var(--cream);
        }

        /* ── Left panel — decorative ── */
        .login-left {
          background: var(--ink);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 48px;
          position: relative;
          overflow: hidden;
        }
        .login-left::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          opacity: .04;
          pointer-events: none;
        }

        /* Big decorative quote mark */
        .login-left-quote {
          position: absolute;
          top: -20px; right: 32px;
          font-family: var(--ffs);
          font-size: 240px;
          font-weight: 900;
          color: rgba(255,255,255,.04);
          line-height: 1;
          pointer-events: none;
          user-select: none;
        }

        .login-left-logo {
          font-family: var(--ffs);
          font-size: 22px;
          font-weight: 700;
          color: var(--cream);
          text-decoration: none;
          letter-spacing: -0.02em;
          position: relative;
          z-index: 1;
        }
        .login-left-logo span { color: var(--terra); }

        .login-left-body {
          position: relative;
          z-index: 1;
        }

        .left-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 10px;
          font-weight: 500;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--terra);
          margin-bottom: 20px;
        }
        .left-eyebrow::before {
          content: '';
          display: block;
          width: 20px; height: 1px;
          background: var(--terra);
        }

        .left-headline {
          font-family: var(--ffs);
          font-size: clamp(32px, 3.5vw, 48px);
          font-weight: 900;
          line-height: 1.05;
          letter-spacing: -0.02em;
          color: var(--cream);
          margin-bottom: 20px;
        }
        .left-headline em {
          font-style: italic;
          font-weight: 400;
          color: var(--terra);
        }

        .left-sub {
          font-size: 15px;
          font-weight: 300;
          line-height: 1.65;
          color: rgba(245,240,232,.55);
          max-width: 340px;
          border-left: 2px solid rgba(192,97,74,.4);
          padding-left: 16px;
        }

        /* Shelf of books — decorative */
        .left-shelf {
          display: flex;
          gap: 8px;
          align-items: flex-end;
          position: relative;
          z-index: 1;
          margin-top: 40px;
        }
        .shelf-spine {
          border-radius: 3px 5px 5px 3px;
          flex-shrink: 0;
          position: relative;
        }
        .shelf-spine::after {
          content: '';
          position: absolute;
          left: 0; top: 0; bottom: 0;
          width: 4px;
          background: rgba(255,255,255,.08);
          border-radius: 3px 0 0 3px;
        }

        .left-footer-quote {
          position: relative;
          z-index: 1;
          border-top: 1px solid rgba(255,255,255,.08);
          padding-top: 24px;
          margin-top: 40px;
        }
        .left-footer-quote p {
          font-family: var(--ffs);
          font-size: 16px;
          font-weight: 400;
          font-style: italic;
          color: rgba(245,240,232,.6);
          line-height: 1.55;
          margin: 0 0 10px;
        }
        .left-footer-quote span {
          font-size: 11px;
          color: rgba(245,240,232,.3);
          letter-spacing: 0.06em;
        }

        /* ── Right panel — form ── */
        .login-right {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 48px 40px;
          position: relative;
        }

        /* Subtle paper texture lines */
        .login-right::before {
          content: '';
          position: absolute;
          top: 0; bottom: 0; left: 0;
          width: 1px;
          background: var(--bdr);
        }

        .login-form-wrap {
          width: 100%;
          max-width: 400px;
          animation: fadeUp .7s cubic-bezier(.16,1,.3,1) both;
        }

        /* Back link */
        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          color: var(--muted);
          text-decoration: none;
          margin-bottom: 40px;
          letter-spacing: 0.02em;
          transition: color .2s;
        }
        .back-link:hover { color: var(--ink); }
        .back-link svg { transition: transform .2s; }
        .back-link:hover svg { transform: translateX(-2px); }

        /* Form header */
        .form-eyebrow {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 10px;
          font-weight: 500;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--terra);
          margin-bottom: 12px;
        }
        .form-eyebrow::before {
          content: '';
          display: block;
          width: 20px; height: 1px;
          background: var(--terra);
          animation: rulerIn .6s .3s ease both;
          transform-origin: left;
        }

        .form-title {
          font-family: var(--ffs);
          font-size: clamp(28px, 4vw, 38px);
          font-weight: 900;
          line-height: 1.05;
          letter-spacing: -0.02em;
          color: var(--ink);
          margin-bottom: 8px;
        }
        .form-title em {
          font-style: italic;
          font-weight: 400;
          color: var(--terra);
        }

        .form-sub {
          font-size: 14px;
          font-weight: 300;
          color: var(--muted);
          line-height: 1.55;
          margin-bottom: 36px;
        }

        /* Google button */
        .google-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          width: 100%;
          padding: 15px 24px;
          background: var(--ink);
          color: var(--cream);
          font-family: var(--ffb);
          font-size: 15px;
          font-weight: 500;
          letter-spacing: 0.01em;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          transition: background .2s, transform .15s, box-shadow .2s;
          box-shadow: 0 4px 20px rgba(26,22,18,.2);
          position: relative;
          overflow: hidden;
          margin-bottom: 24px;
        }
        .google-btn::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0; right: 0;
          height: 2px;
          background: var(--terra);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform .25s ease;
        }
        .google-btn:hover {
          background: #2a2520;
          transform: translateY(-1px);
          box-shadow: 0 8px 28px rgba(26,22,18,.28);
        }
        .google-btn:hover::after { transform: scaleX(1); }
        .google-btn:active { transform: translateY(0); }

        .google-icon {
          width: 20px; height: 20px;
          flex-shrink: 0;
        }

        /* Divider */
        .form-divider {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 24px;
          font-size: 10px;
          font-weight: 500;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--muted);
        }
        .form-divider::before, .form-divider::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--bdr);
        }

        /* Trust list */
        .trust-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 32px;
        }
        .trust-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
        }
        .trust-check {
          width: 18px; height: 18px;
          border-radius: 4px;
          background: rgba(192,97,74,.1);
          border: 1px solid rgba(192,97,74,.2);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 1px;
        }
        .trust-check svg {
          width: 10px; height: 10px;
          color: var(--terra);
        }
        .trust-text {
          font-size: 13px;
          color: var(--ink2);
          line-height: 1.45;
          font-weight: 300;
        }

        /* Terms */
        .form-terms {
          padding-top: 20px;
          border-top: 1px solid var(--bdr);
          font-size: 11px;
          color: var(--muted);
          line-height: 1.55;
        }
        .form-terms a {
          color: var(--terra);
          text-decoration: none;
          font-weight: 500;
          transition: color .15s;
        }
        .form-terms a:hover { color: var(--terra2); }

        /* ── Responsive ── */
        @media (max-width: 768px) {
          .login-page { grid-template-columns: 1fr; }
          .login-left { display: none; }
          .login-right { padding: 32px 24px; min-height: 100vh; }
          .login-right::before { display: none; }
          /* Show logo on mobile */
          .mobile-logo-bar {
            display: flex;
            justify-content: center;
            margin-bottom: 40px;
          }
        }
        @media (min-width: 769px) {
          .mobile-logo-bar { display: none; }
        }
      `}</style>

      <div className="login-page">

        {/* ── Left panel ── */}
        <div className="login-left">
          <div className="login-left-quote">"</div>

          {/* Logo */}
          <Link to="/" className="login-left-logo">
            fort<span>read</span>
          </Link>

          {/* Body copy */}
          <div className="login-left-body">
            <span className="left-eyebrow">Welcome back</span>
            <h2 className="left-headline">
              Every great<br />reader has<br />a <em>home.</em>
            </h2>
            <p className="left-sub">
              Your library, your streaks, your forts — all exactly where you left them.
            </p>

            {/* Decorative book spines */}
            <div className="left-shelf">
              {[
                { h: 120, w: 34, bg: '#2b3a4a', bc: '#c49a3c' },
                { h: 148, w: 28, bg: '#3d2b2b', bc: '#e07070' },
                { h: 104, w: 40, bg: '#1e2e22', bc: '#7fb87f' },
                { h: 136, w: 30, bg: '#2e2535', bc: '#b090d0' },
                { h: 116, w: 36, bg: '#2a2418', bc: '#c0614a' },
                { h: 144, w: 26, bg: '#162030', bc: '#6090c0' },
                { h: 108, w: 32, bg: '#3a2020', bc: '#d09060' },
                { h: 130, w: 38, bg: '#1e2830', bc: '#80b0c0' },
              ].map((s, i) => (
                <div key={i} className="shelf-spine" style={{
                  width: s.w, height: s.h,
                  background: s.bg,
                  borderLeft: `4px solid ${s.bc}`,
                  borderRadius: '3px 5px 5px 3px',
                  opacity: 0,
                  animation: `fadeUp .5s ${i * 60}ms ease forwards`,
                }} />
              ))}
            </div>
          </div>

          {/* Footer quote */}
          <div className="left-footer-quote">
            <p>"A reader lives a thousand lives before he dies."</p>
            <span>— George R.R. Martin</span>
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="login-right">
          <div className="login-form-wrap">

            {/* Mobile logo */}
            <div className="mobile-logo-bar">
              <Link to="/" style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 22, fontWeight: 700, color: '#1a1612',
                textDecoration: 'none', letterSpacing: '-0.02em',
              }}>
                fort<span style={{ color: '#c0614a' }}>read</span>
              </Link>
            </div>

            {/* Back */}
            <Link to="/" className="back-link">
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back to home
            </Link>

            {/* Header */}
            <div className="form-eyebrow">Sign in</div>
            <h1 className="form-title">
              Welcome<br /><em>back.</em>
            </h1>
            <p className="form-sub">
              Sign in to continue your reading journey
            </p>

            {/* Google button */}
            <button onClick={handleGoogleLogin} className="google-btn">
              <svg className="google-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path fill="#EA4335" d="M5.26620003,9.76452941 C6.19878754,6.93863203 8.85444915,4.90909091 12,4.90909091 C13.6909091,4.90909091 15.2181818,5.50909091 16.4181818,6.49090909 L19.9090909,3 C17.7818182,1.14545455 15.0545455,0 12,0 C7.27006974,0 3.1977497,2.69829785 1.23999023,6.65002441 L5.26620003,9.76452941 Z"/>
                <path fill="#34A853" d="M16.0407269,18.0125889 C14.9509167,18.7163016 13.5660892,19.0909091 12,19.0909091 C8.86648613,19.0909091 6.21911939,17.076871 5.27698177,14.2678769 L1.23746264,17.3349879 C3.19279051,21.2936293 7.26500293,24 12,24 C14.9328362,24 17.7353462,22.9573905 19.834192,20.9995801 L16.0407269,18.0125889 Z"/>
                <path fill="#4A90E2" d="M19.834192,20.9995801 C21.9402769,19.1422125 23.2136984,16.422411 23.2136984,12 C23.2136984,11.2909091 23.1054545,10.5272727 22.9527273,9.81818182 L12,9.81818182 L12,14.4545455 L18.1018182,14.4545455 C17.7868722,16.0109559 16.8944931,17.2286909 16.0407269,18.0125889 L19.834192,20.9995801 Z"/>
                <path fill="#FBBC05" d="M5.27698177,14.2678769 C5.03832634,13.556323 4.90909091,12.7937589 4.90909091,12 C4.90909091,11.2182781 5.03443647,10.4668121 5.26620003,9.76452941 L1.23999023,6.65002441 C0.43658717,8.26043162 0,10.0753848 0,12 C0,13.9159072 0.444780743,15.7350653 1.23746264,17.3349879 L5.27698177,14.2678769 Z"/>
              </svg>
              Continue with Google
            </button>

            {/* Divider */}
            <div className="form-divider">What you get</div>

            {/* Trust items */}
            <div className="trust-list">
              {[
                "Your highlights and library stay private by default",
                "No spam, no marketing emails — just books",
                "Log out any time. Your library will be waiting",
              ].map((text, i) => (
                <div key={i} className="trust-item" style={{
                  animation: `fadeUp .5s ${300 + i * 80}ms cubic-bezier(.16,1,.3,1) both`,
                }}>
                  <div className="trust-check">
                    <svg fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="trust-text">{text}</p>
                </div>
              ))}
            </div>

            {/* Terms */}
            <div className="form-terms">
              By continuing, you agree to our{' '}
              <Link to="/terms">Terms of Service</Link>{' '}
              and{' '}
              <Link to="/privacy">Privacy Policy</Link>.
            </div>
          </div>
        </div>

      </div>
    </>
  );
};

export default Login;