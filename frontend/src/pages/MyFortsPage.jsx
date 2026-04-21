import React, { useState, useEffect } from 'react';
import { Castle, TrendingUp, Settings, Shield, Users, FileText, Plus, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CreateFortDialog from '../components/forts/CreateFortDialog';
import fortService from '../services/fortService';

/* Overlays removed — all card states (pending, rejected, approved) are fully visible */

/* RejectedOverlay removed — rejected cards are now fully visible */

/* ── Fort Card ── */
const MyFortCard = ({ fort, onLeave }) => {
  const navigate    = useNavigate();
  const isCreator   = fort.isCreator;
  const isModerator = fort.isModerator;
  const status      = fort.status || 'APPROVED';
  const isPending   = status === 'PENDING';
  const isRejected  = status === 'REJECTED';
  // Pending hides actions (fort not live yet). Rejected is fully visible.
  const isFrozen    = isPending;

  const spineColor = isRejected ? 'bg-red-300'
    : isPending    ? 'bg-[#c49a3c]'
    : isCreator    ? 'bg-[#c0614a]'
    : isModerator  ? 'bg-[#c49a3c]'
    : 'bg-[#1a1612]/10';

  return (
    <div className={`group relative flex bg-white border rounded-sm overflow-hidden transition-all duration-300 ${
      isRejected
        ? 'border-red-200 hover:shadow-[0_8px_24px_rgba(160,78,59,0.08)] hover:border-red-300'
        : isPending
          ? 'border-[#c49a3c]/30 hover:shadow-[0_8px_24px_rgba(196,154,60,0.1)] hover:border-[#c49a3c]/50'
          : 'border-[#1a1612]/10 hover:shadow-[0_12px_32px_rgba(26,22,18,0.06)] hover:border-[#1a1612]/20'
    }`}>
      {/* No overlays — all states fully visible */}

      <div className={`w-1.5 shrink-0 ${spineColor}`} />

      <div className="p-6 flex-1 flex flex-col">

        {/* Pending banner */}
        {isPending && (
          <div className="flex items-start gap-2 mb-4 p-3 bg-[#fdf8ec] border border-[#c49a3c]/30 rounded-sm">
            <Clock size={13} className="text-[#c49a3c] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#9a7320] mb-0.5">Awaiting Approval</p>
              <p className="text-[12px] text-[#7a6e62] leading-snug">
                Your fort is under review. Actions will be available once an admin approves it.
              </p>
            </div>
          </div>
        )}

        {/* Rejected reason banner */}
        {isRejected && (
          <div className="flex items-start gap-2 mb-4 p-3 bg-red-50 border border-red-200 rounded-sm">
            <XCircle size={13} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-0.5">Not Approved</p>
              {fort.rejectionReason
                ? <p className="text-[12px] text-[#7a6e62] leading-snug">{fort.rejectionReason}</p>
                : <p className="text-[12px] text-[#7a6e62]/60 italic">No reason provided. Contact an admin to appeal.</p>
              }
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => !isPending && !isRejected && navigate(`/forts/${fort.name}`)}
          >
            <div className={`h-10 w-10 rounded-sm flex items-center justify-center text-[#f5f0e8] font-sans font-bold text-lg shadow-sm transition-colors ${
              isRejected  ? 'bg-red-300 group-hover:bg-red-400'
              : isPending ? 'bg-[#c49a3c]/70'
              : 'bg-[#1a1612] group-hover:bg-[#c0614a]'
            }`}>
              {fort.displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className={`font-sans font-bold text-base leading-tight transition-colors ${
                isRejected  ? 'text-[#1a1612] group-hover:text-red-500'
                : isPending ? 'text-[#1a1612]'
                : 'text-[#1a1612] group-hover:text-[#c0614a]'
              }`}>
                {fort.displayName}
              </h3>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] mt-0.5 opacity-60">
                f/{fort.name}
              </p>
            </div>
          </div>

          {/* Role / status badge */}
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            {isPending && (
              <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 border border-[#c49a3c] text-[#9a7320] rounded-sm flex items-center gap-1">
                <Clock size={8} /> Pending
              </span>
            )}
            {isRejected && (
              <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 border border-red-300 text-red-400 rounded-sm flex items-center gap-1">
                <XCircle size={8} /> Rejected
              </span>
            )}
            {!isFrozen && !isRejected && isCreator && (
              <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 bg-[#c0614a] text-white rounded-sm">
                Creator
              </span>
            )}
            {!isFrozen && !isRejected && isModerator && !isCreator && (
              <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 border border-[#c49a3c] text-[#9a7320] rounded-sm">
                Moderator
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-[13px] leading-relaxed mb-5 line-clamp-2 text-[#7a6e62]">
          {fort.description}
        </p>

        {/* Stats */}
        <div className="flex items-center gap-5 mb-5 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62]/60">
          <span className="flex items-center gap-1.5">
            <Users className="h-3 w-3" /> {fort.memberCount?.toLocaleString() || 0} Members
          </span>
          <span className="flex items-center gap-1.5">
            <FileText className="h-3 w-3" /> {fort.postCount?.toLocaleString() || 0} Posts
          </span>
        </div>

        {/* Actions — approved forts */}
        {!isFrozen && !isRejected && (
          <div className="mt-auto space-y-2">
            <div className="flex gap-2">
              <button
                onClick={() => navigate(`/forts/${fort.name}`)}
                className="flex-1 h-9 bg-[#1a1612] text-[#f5f0e8] hover:bg-[#c0614a] text-[10px] font-bold uppercase tracking-widest rounded-sm transition-colors"
              >
                Enter Fort
              </button>
              <button
                onClick={() => navigate(`/forts/${fort.name}/new-post`)}
                className="px-4 h-9 border border-[#1a1612]/20 text-[#1a1612] hover:bg-[#faf8f5] text-[10px] font-bold uppercase tracking-widest rounded-sm transition-all flex items-center justify-center"
              >
                <Plus size={14} />
              </button>
            </div>

            {(isCreator || isModerator) && (
              <div className="flex gap-2">
                <button
                  onClick={() => navigate(`/forts/${fort.name}/manage`)}
                  className="flex-1 h-8 border border-[#1a1612]/10 text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#faf8f5] text-[9px] font-bold uppercase tracking-widest rounded-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <Settings size={12} /> Manage
                </button>
                <button
                  onClick={() => navigate(`/forts/${fort.name}/mod`)}
                  className="flex-1 h-8 border border-[#1a1612]/10 text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#faf8f5] text-[9px] font-bold uppercase tracking-widest rounded-sm flex items-center justify-center gap-1.5 transition-all"
                >
                  <Shield size={12} /> Mod Panel
                </button>
              </div>
            )}

            {!isCreator && (
              <button
                onClick={() => onLeave(fort.name)}
                className="w-full py-1 text-[9px] font-bold uppercase tracking-widest text-[#7a6e62] hover:text-red-600 transition-colors"
              >
                Leave Fort
              </button>
            )}
          </div>
        )}

        {isPending && (
          <div className="mt-auto pt-3 border-t border-[#c49a3c]/20">
            <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#9a7320]/50 text-center">
              Actions available after approval
            </p>
          </div>
        )}

        {isRejected && (
          <div className="mt-auto pt-3 border-t border-red-100">
            <button
              onClick={() => onLeave(fort.name)}
              className="w-full py-1.5 text-[9px] font-bold uppercase tracking-widest text-red-400 hover:text-red-600 transition-colors"
            >
              Remove from registry
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ── Section divider ── */
const SectionLabel = ({ color = 'terra', children }) => {
  const colors = {
    terra:  { line: 'rgba(192,97,74,.2)',  text: '#c0614a' },
    gold:   { line: 'rgba(196,154,60,.25)', text: '#9a7320' },
    muted:  { line: 'rgba(26,22,18,.1)',    text: '#9a8f84' },
  };
  const c = colors[color] || colors.terra;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
      textTransform: 'uppercase', color: c.text,
      marginBottom: 24, fontFamily: "'DM Sans', sans-serif",
    }}>
      <div style={{ flex: 1, height: 1, background: c.line }} />
      {children}
      <div style={{ flex: 1, height: 1, background: c.line }} />
    </div>
  );
};

/* ── Page ── */
const MyFortsPage = () => {
  const [forts,      setForts]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [page,       setPage]       = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => { loadMyForts(); }, [page]);

  const loadMyForts = async () => {
    setLoading(true);
    try {
      const response = await fortService.getMyJoinedForts({ page, size: 12 });
      setForts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch {
      toast.error('Failed to retrieve your joined communities.');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveFort = async (fortName) => {
    if (!window.confirm('Leave this fort?')) return;
    try {
      await fortService.leaveFort(fortName);
      toast.success('Left the fort.');
      loadMyForts();
    } catch {
      toast.error('Action failed.');
    }
  };

  const approved = forts.filter(f => (f.status || 'APPROVED') === 'APPROVED');
  const pending  = forts.filter(f => f.status === 'PENDING');
  const rejected = forts.filter(f => f.status === 'REJECTED');

  // Split approved into role-based groups
  const myCommunities   = approved.filter(f => f.isCreator || f.isModerator);
  const joinedCommunities = approved.filter(f => !f.isCreator && !f.isModerator);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans text-[#1a1612]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
      `}</style>

      <Header variant="solid" />

      <main className="flex-1 mt-16 py-12 px-6">
        <div className="max-w-7xl mx-auto">

          {/* Page header */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 bg-[#1a1612] flex items-center justify-center rounded-sm">
                <Castle size={20} className="text-[#f5f0e8]" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7a6e62]">Personal Registry</span>
            </div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h1 className="font-sans text-4xl md:text-5xl font-bold text-[#1a1612] tracking-tight leading-tight">
                  My Forts
                </h1>
                <p className="text-base text-[#7a6e62] mt-2">
                  Your curated collection of reading circles.
                </p>
              </div>
              <CreateFortDialog onFortCreated={loadMyForts} />
            </div>
          </div>

          {/* Loading */}
          {loading ? (
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} style={{ height: 240, background: '#ede6d6', borderRadius: 4, animation: 'sk 1.4s ease-in-out infinite' }} />
              ))}
              <style>{`@keyframes sk{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
            </div>

          ) : forts.length === 0 ? (
            <div className="text-center py-24 bg-[#ede6d6]/50 border border-dashed border-[#1a1612]/20 rounded-sm">
              <TrendingUp className="mx-auto h-12 w-12 text-[#c0614a] opacity-40 mb-4" />
              <h3 className="font-sans text-2xl font-bold text-[#1a1612] mb-2">No forts yet</h3>
              <p className="text-[#7a6e62] mb-8 max-w-sm mx-auto">
                You haven't joined any reading forts yet. Explore the directory to find your tribe.
              </p>
              <button
                onClick={() => window.location.href = '/forts'}
                className="px-8 h-12 bg-[#1a1612] text-white text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-[#c0614a] transition-colors"
              >
                Explore Directory
              </button>
            </div>

          ) : (
            <>
              {/* ── My Communities (creator / moderator) ── */}
              {myCommunities.length > 0 && (
                <div className="mb-12">
                  <SectionLabel color="terra">My Communities</SectionLabel>
                  <p className="text-[11px] text-[#7a6e62] uppercase tracking-widest font-semibold mb-5 -mt-4">
                    Forts where you are a creator or moderator
                  </p>
                  <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {myCommunities.map(fort => (
                      <MyFortCard key={fort.id} fort={fort} onLeave={handleLeaveFort} />
                    ))}
                  </div>
                </div>
              )}

              {/* ── Joined Communities (plain member) ── */}
              {joinedCommunities.length > 0 && (
                <div className="mb-12">
                  <SectionLabel color={myCommunities.length > 0 ? 'muted' : 'terra'}>
                    Joined Communities
                  </SectionLabel>
                  <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {joinedCommunities.map(fort => (
                      <MyFortCard key={fort.id} fort={fort} onLeave={handleLeaveFort} />
                    ))}
                  </div>
                </div>
              )}

              {/* ── Pending ── */}
              {pending.length > 0 && (
                <div className="mb-12">
                  <SectionLabel color="gold">Awaiting Approval — {pending.length}</SectionLabel>
                  <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {pending.map(fort => (
                      <MyFortCard key={fort.id} fort={fort} onLeave={handleLeaveFort} />
                    ))}
                  </div>
                </div>
              )}

              {/* ── Rejected ── */}
              {rejected.length > 0 && (
                <div className="mb-12">
                  <SectionLabel color="muted">Not Approved</SectionLabel>
                  <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                    {rejected.map(fort => (
                      <MyFortCard key={fort.id} fort={fort} onLeave={handleLeaveFort} />
                    ))}
                  </div>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#1a1612]/10 mt-4 pt-8">
                  <button
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="px-6 h-10 border border-[#1a1612]/20 text-[#1a1612] hover:bg-[#ede6d6] text-[10px] font-bold uppercase tracking-widest rounded-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7a6e62]">
                    Page {page + 1} of {totalPages}
                  </span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page === totalPages - 1}
                    className="px-6 h-10 border border-[#1a1612]/20 text-[#1a1612] hover:bg-[#ede6d6] text-[10px] font-bold uppercase tracking-widest rounded-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default MyFortsPage;