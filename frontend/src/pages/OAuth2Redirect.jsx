import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import authService from '../services/authService';



const OAuth2Redirect = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    const success = authService.handleOAuthCallBack(searchParams);
    if (success) {
      navigate('/', { replace: true });
    } else {
      setTimeout(() => {
        setError('Authentication failed. Please try again.');
        setTimeout(() => navigate('/login'), 2000);
      }, 0);
    }
  }, [searchParams, navigate]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        :root {
          --ink:   #1a1612;
          --cream: #f5f0e8;
          --terra: #c0614a;
          --muted: #7a6e62;
        }

        body {
          background: var(--cream);
          font-family: 'DM Sans', sans-serif;
          -webkit-font-smoothing: antialiased;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: .45; }
        }
        @keyframes rulerGrow {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }

        .oauth-page {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: var(--cream);
          position: relative;
          overflow: hidden;
        }

        /* Grain texture */
        .oauth-page::before {
          content: '';
          position: fixed; inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          opacity: .025;
          pointer-events: none;
          z-index: 0;
        }

        .oauth-card {
          position: relative; z-index: 1;
          text-align: center;
          animation: fadeUp .6s cubic-bezier(.16,1,.3,1) both;
        }

        /* Logo */
        .oauth-logo {
          font-family: 'Playfair Display', serif;
          font-size: 22px;
          font-weight: 700;
          color: var(--ink);
          letter-spacing: -0.02em;
          margin-bottom: 40px;
          display: block;
        }
        .oauth-logo span { color: var(--terra); }

        /* Spinner ring */
        .spinner-wrap {
          width: 56px;
          height: 56px;
          position: relative;
          margin: 0 auto 24px;
        }
        .spinner-track {
          position: absolute; inset: 0;
          border-radius: 50%;
          border: 2px solid rgba(26,22,18,.1);
        }
        .spinner-fill {
          position: absolute; inset: 0;
          border-radius: 50%;
          border: 2px solid transparent;
          border-top-color: var(--terra);
          animation: spin .85s linear infinite;
        }
        /* Inner book icon */
        .spinner-icon {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
        }

        /* Status text */
        .oauth-heading {
          font-family: 'Playfair Display', serif;
          font-size: 22px;
          font-weight: 700;
          color: var(--ink);
          letter-spacing: -0.01em;
          margin: 0 0 8px;
        }
        .oauth-sub {
          font-size: 13px;
          font-weight: 300;
          color: var(--muted);
          letter-spacing: 0.01em;
          animation: pulse 1.8s ease-in-out infinite;
        }

        /* Terracotta rule */
        .oauth-rule {
          width: 40px;
          height: 2px;
          background: var(--terra);
          margin: 20px auto 0;
          border-radius: 2px;
          transform-origin: left;
          animation: rulerGrow .6s .3s cubic-bezier(.16,1,.3,1) both;
        }

        /* Error state */
        .oauth-error-icon {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: rgba(160,78,59,.1);
          border: 1px solid rgba(160,78,59,.25);
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
        }
        .oauth-error-heading {
          font-family: 'Playfair Display', serif;
          font-size: 22px;
          font-weight: 700;
          color: var(--ink);
          margin: 0 0 8px;
        }
        .oauth-error-msg {
          font-size: 13px;
          color: #a04e3b;
          font-weight: 400;
          margin: 0 0 6px;
        }
        .oauth-redirect-note {
          font-size: 12px;
          color: var(--muted);
          font-weight: 300;
          font-style: italic;
        }
      `}</style>

      <div className="oauth-page">

        {/* Logo */}
        <a href="/" className="oauth-logo">
          fort<span>read</span>
        </a>

        {error ? (
          /* ── Error state ── */
          <div className="oauth-card">
            <div className="oauth-error-icon">
              <svg width="20" height="20" fill="none" stroke="#a04e3b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </div>
            <p className="oauth-error-heading">Sign-in failed</p>
            <p className="oauth-error-msg">{error}</p>
            <p className="oauth-redirect-note">Redirecting you to login…</p>
            <div className="oauth-rule" style={{ background: '#a04e3b' }} />
          </div>
        ) : (
          /* ── Loading state ── */
          <div className="oauth-card">
            <div className="spinner-wrap">
              <div className="spinner-track" />
              <div className="spinner-fill" />
              <div className="spinner-icon">
                {/* Tiny book glyph */}
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#c0614a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                </svg>
              </div>
            </div>

            <p className="oauth-heading">Signing you in</p>
            <p className="oauth-sub">Completing authentication…</p>
            <div className="oauth-rule" />
          </div>
        )}

      </div>
    </>
  );
};

export default OAuth2Redirect;