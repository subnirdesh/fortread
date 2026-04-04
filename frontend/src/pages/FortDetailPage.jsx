import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, FileText, Plus, LogOut, Castle, Flame, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PostCard from '../components/forts/PostCard';
import fortService from '../services/fortService';

/* ═══════════════════════════════════════════════════════
   fortread — FortDetailPage
   Design language: worn literary journal × modern web
   Ink navy + warm cream + terracotta
   Fonts: Lora (Subtle Serif) + Inter (Clean Sans)
════════════════════════════════════════════════════════ */

const FortDetailPage = () => {
  const { fortName } = useParams();
  const navigate = useNavigate();
  
  const [fort, setFort] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('new');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadFortDetails();
  }, [fortName]);

  useEffect(() => {
    loadPosts();
  }, [fortName, sortBy, page]);

  const loadFortDetails = async () => {
    setLoading(true);
    try {
      const response = await fortService.getFortDetails(fortName);
      setFort(response.data.fort);
    } catch (error) {
      console.error('Error loading fort:', error);
      toast.error('The requested fort could not be found in the archives.');
      navigate('/forts');
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async () => {
    try {
      const response = await fortService.getFortPosts(fortName, {
        sort: sortBy,
        page,
        size: 25,
      });
      setPosts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error loading posts:', error);
    }
  };

  const handleJoinLeave = async () => {
    try {
      if (fort.isMember) {
        await fortService.leaveFort(fortName);
        toast.success('You have left the fort.');
      } else {
        await fortService.joinFort(fortName);
        toast.success('Welcome to the fort.');
      }
      loadFortDetails();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    }
  };

  // ── Loading State ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans">
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap');
        `}</style>
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center animate-pulse flex flex-col items-center">
            <Castle className="mb-3 h-8 w-8 text-[#c0614a] opacity-50" />
            <p className="text-[10px] font-semibold text-[#7a6e62] tracking-widest uppercase">Opening Gates...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!fort) return null;

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans text-[#1a1612]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap');
        
        .catalogue-line {
          display: flex; align-items: center; gap: 20px;
          font-size: 11px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase; color: #c0614a;
          opacity: 0.8;
        }
        .catalogue-line::before, .catalogue-line::after { content: ''; flex: 1; height: 1px; background: rgba(26,22,18,.1); }
      `}</style>

      <Header variant="solid" />

      <main className="flex-1 mt-16">
        
        {/* ── Fort Hero Section ── */}
        <section className="bg-[#faf8f5] border-b border-[#1a1612]/10 py-12 px-6">
          <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
            
            {/* Left: Info */}
            <div className="flex-1">
              <button
                onClick={() => navigate('/forts')}
                className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#7a6e62] hover:text-[#c0614a] transition-colors mb-6"
              >
                <ArrowLeft size={14} /> Back to Directory
              </button>

              <div className="mb-6">
                <span className="inline-block text-[10px] font-bold uppercase tracking-[0.15em] text-[#c0614a] bg-[#c0614a]/5 px-2.5 py-1 rounded-sm border border-[#c0614a]/10 mb-4">
                  {fort.fortType?.replace('_', ' ') || 'GENERAL'} FORT
                </span>
                <h1 className="font-serif text-4xl md:text-5xl font-bold text-[#1a1612] leading-tight">
                  {fort.displayName}
                </h1>
              </div>

              <p className="text-[15px] text-[#7a6e62] leading-relaxed max-w-2xl mb-8">
                {fort.description}
              </p>
              
              <div className="flex items-center gap-8 border-t border-[#1a1612]/10 pt-6">
                <div className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] mb-1">
                    <Users size={12} /> Members
                  </span>
                  <span className="font-serif text-2xl font-semibold text-[#1a1612]">
                    {fort.memberCount?.toLocaleString()}
                  </span>
                </div>
                <div className="h-8 w-[1px] bg-[#1a1612]/10" />
                <div className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] mb-1">
                    <FileText size={12} /> Dispatches
                  </span>
                  <span className="font-serif text-2xl font-semibold text-[#1a1612]">
                    {fort.postCount?.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Actions Card */}
            <div className="w-full lg:w-[320px] shrink-0">
              <div className="bg-white border border-[#1a1612]/10 rounded-sm shadow-[0_4px_12px_rgba(26,22,18,0.03)] p-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#c0614a]" />
                
                <h3 className="font-serif text-lg font-semibold text-[#1a1612] mb-2">Actions</h3>
                <p className="text-[12px] text-[#7a6e62] mb-6">
                  {fort.isMember 
                    ? "You are a recognized member of this fort. You may publish new dispatches." 
                    : "Join the ranks to publish dispatches and participate in discussions."}
                </p>

                <div className="flex flex-col gap-3">
                  {fort.isMember ? (
                    <>
                      <Button
                        onClick={() => navigate(`/forts/${fortName}/new-post`)}
                        className="w-full h-11 rounded-sm bg-[#1a1612] hover:bg-[#c0614a] text-white font-medium tracking-wide transition-colors"
                      >
                        <Plus className="h-4 w-4 mr-2" /> Publish Dispatch
                      </Button>
                      <Button
                        onClick={handleJoinLeave}
                        variant="outline"
                        className="w-full h-11 rounded-sm border-[rgba(192,97,74,0.3)] text-[#c0614a] hover:bg-[#f5f0e8] transition-colors"
                      >
                        <LogOut className="h-4 w-4 mr-2" /> Leave Fort
                      </Button>
                    </>
                  ) : (
                    <Button
                      onClick={handleJoinLeave}
                      className="w-full h-11 rounded-sm bg-[#1a1612] hover:bg-[#c0614a] text-white font-medium tracking-wide transition-colors shadow-sm"
                    >
                      Request Entry
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Posts Section ── */}
        <section className="py-12 px-6">
          <div className="max-w-5xl mx-auto">
            
            {/* Sort Controls (Crisp Tabs) */}
            <div className="flex items-center gap-6 border-b border-[#1a1612]/10 mb-8 pb-[1px]">
              <button
                onClick={() => { setSortBy('new'); setPage(0); }}
                className={`flex items-center gap-2 pb-3 text-[11px] font-bold uppercase tracking-widest transition-colors border-b-2 ${
                  sortBy === 'new' 
                    ? 'border-[#c0614a] text-[#1a1612]' 
                    : 'border-transparent text-[#7a6e62] hover:text-[#1a1612]'
                }`}
              >
                <Clock size={14} /> Chronological
              </button>
              <button
                onClick={() => { setSortBy('hot'); setPage(0); }}
                className={`flex items-center gap-2 pb-3 text-[11px] font-bold uppercase tracking-widest transition-colors border-b-2 ${
                  sortBy === 'hot' 
                    ? 'border-[#c0614a] text-[#1a1612]' 
                    : 'border-transparent text-[#7a6e62] hover:text-[#1a1612]'
                }`}
              >
                <Flame size={14} /> Most Discussed
              </button>
            </div>

            {/* Posts List */}
            {posts.length === 0 ? (
              <div className="text-center py-20 bg-[#ede6d6] rounded-sm border border-[#1a1612]/10 border-dashed">
                <FileText className="mx-auto h-12 w-12 text-[#c0614a] opacity-40 mb-4" />
                <h3 className="font-serif text-2xl font-bold text-[#1a1612] mb-2">The archives are empty</h3>
                <p className="text-[#7a6e62] text-sm mb-6 max-w-md mx-auto">
                  No dispatches have been published in this fort yet.
                </p>
                {fort.isMember && (
                  <Button
                    onClick={() => navigate(`/forts/${fortName}/new-post`)}
                    className="rounded-sm bg-[#1a1612] hover:bg-[#c0614a] text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" /> Be the first to write
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex flex-col md:flex-row gap-12 items-start">
                
                {/* Posts Feed */}
                <div className="flex-1 space-y-6 w-full">
                  {posts.map((post) => (
                    /* 
                       Assuming PostCard exists. 
                       If PostCard has its own internal styling, it will render here. 
                       It should ideally be updated to match the crisp aesthetic later! 
                    */
                    <div key={post.id} className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <PostCard post={post} />
                    </div>
                  ))}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-[#1a1612]/10 mt-12 pt-6">
                      <Button
                        variant="outline"
                        onClick={() => setPage(p => Math.max(0, p - 1))}
                        disabled={page === 0}
                        className="rounded-sm border-[#1a1612]/20 text-[#1a1612] hover:bg-[#ede6d6]"
                      >
                        Newer Dispatches
                      </Button>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#7a6e62]">
                        Page {page + 1} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                        disabled={page === totalPages - 1}
                        className="rounded-sm border-[#1a1612]/20 text-[#1a1612] hover:bg-[#ede6d6]"
                      >
                        Older Dispatches
                      </Button>
                    </div>
                  )}
                </div>

                {/* Sidebar (Optional rules or about box) */}
                <div className="w-full md:w-[300px] shrink-0 hidden md:block">
                   <div className="bg-[#ede6d6] border border-[#1a1612]/10 rounded-sm p-6 sticky top-24">
                      <h3 className="font-serif text-lg font-bold text-[#1a1612] mb-3">About this Fort</h3>
                      <p className="text-[13px] text-[#7a6e62] leading-relaxed mb-4">
                        This space is dedicated to the discussion of {getFortTypeLabel(fort.fortType)}. 
                        Please remain respectful to your fellow readers.
                      </p>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-[#c0614a] pt-4 border-t border-[#1a1612]/10">
                        Established in the Archives
                      </div>
                   </div>
                </div>

              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );

  function getFortTypeLabel(type) {
    return type?.replace('_', ' ').toLowerCase() || 'general topics';
  }
};

export default FortDetailPage;