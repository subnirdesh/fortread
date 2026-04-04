import React, { useState, useEffect } from 'react';
import { Castle, TrendingUp, Settings, Shield, Users, FileText, LogOut, Plus, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CreateFortDialog from '../components/forts/CreateFortDialog';
import fortService from '../services/fortService';

/* ═══════════════════════════════════════════════════════
   fortread — MyFortsPage (Crisp Archive Aesthetic)
   Ink navy + warm cream + terracotta
   Fonts: Lora (Serif) + Inter (Sans)
════════════════════════════════════════════════════════ */

const MyFortCard = ({ fort, onLeave }) => {
  const navigate = useNavigate();
  const isCreator = fort.isCreator;
  const isModerator = fort.isModerator;

  return (
    <div className="group relative flex bg-white border border-[#1a1612]/10 rounded-sm hover:shadow-[0_12px_32px_rgba(26,22,18,0.06)] hover:border-[#1a1612]/20 transition-all duration-300 overflow-hidden">
      {/* Side Status Bar (The Spine) */}
      <div className={`w-1.5 shrink-0 ${isCreator ? 'bg-[#c0614a]' : isModerator ? 'bg-[#c49a3c]' : 'bg-[#1a1612]/10'}`} />

      <div className="p-6 flex-1 flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate(`/forts/${fort.name}`)}>
            <div className="h-10 w-10 rounded-sm bg-[#1a1612] flex items-center justify-center text-[#f5f0e8] font-serif font-bold text-lg shadow-sm group-hover:bg-[#c0614a] transition-colors">
              {fort.displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-serif font-bold text-[#1a1612] text-lg leading-tight group-hover:text-[#c0614a] transition-colors">
                {fort.displayName}
              </h3>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] mt-0.5 opacity-60">f/{fort.name}</p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            {isCreator && (
              <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 bg-[#c0614a] text-white rounded-sm">
                Creator
              </span>
            )}
            {isModerator && !isCreator && (
              <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 border border-[#c49a3c] text-[#9a7320] rounded-sm">
                Moderator
              </span>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-[13px] text-[#7a6e62] leading-relaxed mb-6 line-clamp-2 italic font-serif">
          "{fort.description}"
        </p>

        {/* Stats */}
        <div className="flex items-center gap-5 mb-6 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62]/60">
          <span className="flex items-center gap-1.5">
            <Users className="h-3 w-3" /> {fort.memberCount?.toLocaleString() || 0} Members
          </span>
          <span className="flex items-center gap-1.5">
            <FileText className="h-3 w-3" /> {fort.postCount?.toLocaleString() || 0} Dispatches
          </span>
        </div>

        {/* Actions Container */}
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
              className="px-4 h-9 border border-[#1a1612]/20 text-[#1a1612] hover:bg-[#faf8f5] text-[10px] font-bold uppercase tracking-widest rounded-sm transition-all"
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
              Leave the Fort
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const MyFortsPage = () => {
  const [forts, setForts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => { loadMyForts(); }, [page]);

  const loadMyForts = async () => {
    setLoading(true);
    try {
      const response = await fortService.getMyJoinedForts({ page, size: 12 });
      setForts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      toast.error('Failed to retrieve your joined communities.');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveFort = async (fortName) => {
    if (!window.confirm('Strike your name from the registry of this fort?')) return;
    try {
      await fortService.leaveFort(fortName);
      toast.success('Registry updated.');
      loadMyForts();
    } catch (error) {
      toast.error('Action failed.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans text-[#1a1612]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap');
        .catalogue-line {
          display: flex; align-items: center; gap: 20px;
          font-size: 11px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase; color: #c0614a;
          margin-bottom: 32px; opacity: 0.8;
        }
        .catalogue-line::before, .catalogue-line::after { content: ''; flex: 1; height: 1px; background: rgba(26,22,18,.1); }
      `}</style>
      <Header variant="solid" />

      <main className="flex-1 mt-16 py-12 px-6">
        <div className="max-w-7xl mx-auto">
          
          {/* Page Header */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 bg-[#1a1612] flex items-center justify-center rounded-sm">
                <Castle size={20} className="text-[#f5f0e8]" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7a6e62]">Personal Registry</span>
            </div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <h1 className="font-serif text-4xl md:text-5xl font-black text-[#1a1612] tracking-tight">
                  My <em>Forts</em>
                </h1>
                <p className="text-lg text-[#7a6e62] mt-2 font-serif italic">Your curated collection of reading circles.</p>
              </div>
              <CreateFortDialog onFortCreated={loadMyForts} />
            </div>
          </div>

          <div className="catalogue-line">Joined Communities</div>

          {/* Content */}
          {loading ? (
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-64 rounded-sm bg-[#ede6d6]" />)}
            </div>
          ) : forts.length === 0 ? (
            <div className="text-center py-24 bg-[#ede6d6]/50 rounded-sm border border-dashed border-[#1a1612]/20">
              <TrendingUp className="mx-auto h-12 w-12 text-[#c0614a] opacity-40 mb-4" />
              <h3 className="font-serif text-2xl font-bold text-[#1a1612] mb-2">The registry is empty</h3>
              <p className="text-[#7a6e62] mb-8 max-w-sm mx-auto font-medium">You haven't joined any reading forts yet. Explore the directory to find your tribe.</p>
              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => window.location.href = '/forts'}
                  className="px-8 h-12 bg-[#1a1612] text-white text-[11px] font-bold uppercase tracking-widest rounded-sm hover:bg-[#c0614a] transition-colors"
                >
                  Explore Directory
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {forts.map((fort) => (
                  <MyFortCard key={fort.id} fort={fort} onLeave={handleLeaveFort} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#1a1612]/10 mt-12 pt-8">
                  <Button variant="outline" onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0} className="rounded-sm border-[#1a1612]/20 text-[#1a1612] hover:bg-[#ede6d6] text-[10px] font-bold uppercase tracking-widest">
                    Earlier Pages
                  </Button>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7a6e62]">Folio {page + 1} of {totalPages}</span>
                  <Button variant="outline" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page === totalPages - 1} className="rounded-sm border-[#1a1612]/20 text-[#1a1612] hover:bg-[#ede6d6] text-[10px] font-bold uppercase tracking-widest">
                    Next Folio
                  </Button>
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