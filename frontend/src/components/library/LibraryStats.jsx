import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, CheckCircle, Library, BookMarked } from 'lucide-react';
import libraryService from '../../services/libraryService';

const INK    = '#1a1612';
const CREAM2 = '#ede6d6';
const TERRA  = '#c0614a';
const MUTED  = '#7a6e62';
const BORDER = 'rgba(26,22,18,.1)';
const FF     = "'DM Sans', sans-serif";

const STAT_ACCENTS = ['#c0614a', '#b07a20', '#2a6a9a', '#3a7a4a'];

const LibraryStats = () => {
  const [stats,   setStats]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadStats(); }, []);

  const loadStats = async () => {
    try {
      const response = await libraryService.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 24 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} style={{
            background: '#fff', border: `1px solid ${BORDER}`, borderRadius: 10,
            borderLeft: `3px solid ${CREAM2}`, padding: '16px 18px',
            animation: 'sk 1.4s ease-in-out infinite',
          }}>
            <div style={{ height: 11, width: 80, background: CREAM2, borderRadius: 3, marginBottom: 14 }} />
            <div style={{ height: 28, width: 48, background: CREAM2, borderRadius: 3 }} />
          </div>
        ))}
        <style>{`@keyframes sk { 0%,100%{opacity:1} 50%{opacity:.5} }`}</style>
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    { title: 'Total Books',    value: stats.totalBooks,        icon: Library     },
    { title: 'Want to Read',   value: stats.wantToRead,        icon: Clock       },
    { title: 'Reading',        value: stats.currentlyReading,  icon: BookOpen    },
    { title: 'Completed',      value: stats.completed,         icon: CheckCircle },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
        .ls-card { transition: box-shadow .2s; }
        .ls-card:hover { box-shadow: 0 4px 18px rgba(26,22,18,.09); }
        @media (max-width: 900px) { .ls-grid { grid-template-columns: repeat(2,1fr) !important; } }
        @media (max-width: 500px) { .ls-grid { grid-template-columns: 1fr !important; } }
      `}</style>

      <div className="ls-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 24 }}>

        {statCards.map((stat, i) => (
          <div key={i} className="ls-card" style={{
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderRadius: 10,
            borderLeft: `3px solid ${STAT_ACCENTS[i]}`,
            padding: '16px 18px',
            fontFamily: FF,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED }}>
                {stat.title}
              </span>
              <stat.icon size={14} color={STAT_ACCENTS[i]} />
            </div>
            <p style={{ fontSize: 28, fontWeight: 700, color: INK, margin: 0, letterSpacing: '-0.02em', lineHeight: 1 }}>
              {stat.value ?? '—'}
            </p>
          </div>
        ))}

        {stats.totalPagesRead > 0 && (
          <div className="ls-card" style={{
            gridColumn: '1 / -1',
            background: '#fff',
            border: `1px solid ${BORDER}`,
            borderRadius: 10,
            borderLeft: `3px solid ${TERRA}`,
            padding: '16px 18px',
            fontFamily: FF,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, display: 'block', marginBottom: 6 }}>
                Total Pages Read
              </span>
              <p style={{ fontSize: 28, fontWeight: 700, color: INK, margin: 0, letterSpacing: '-0.02em', lineHeight: 1 }}>
                {stats.totalPagesRead.toLocaleString()}
              </p>
            </div>
            <BookMarked size={22} color={TERRA} style={{ opacity: 0.35 }} />
          </div>
        )}

      </div>
    </>
  );
};

export default LibraryStats;