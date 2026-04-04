import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ChevronUp, ChevronDown, MessageSquare,
  Eye, Pin, Lock, Pencil, Trash2, Loader2, User, Clock, Share2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CommentSection from '../components/forts/CommentSection';
import fortService from '../services/fortService';
import authService from '../services/authService';

/* ═══════════════════════════════════════════════════════
   fortread — PostDetailPage (Compact & Crisp)
   Ink navy + warm cream + terracotta
   Fonts: Lora (Serif) + Inter (Sans)
════════════════════════════════════════════════════════ */

function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  const intervals = { y: 31536000, m: 2592000, d: 86400, h: 3600, min: 60 };
  for (const [unit, s] of Object.entries(intervals)) {
    const i = Math.floor(seconds / s);
    if (i >= 1) return `${i}${unit}`;
  }
  return 'now';
}

export default function PostDetailPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);

  useEffect(() => { loadPost(); }, [postId]);

  async function loadPost() {
    setLoading(true);
    try {
      const res = await fortService.getPost(postId);
      setPost(res.data);
    } catch (err) {
      toast.error('Dispatch not found.');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }

  async function handleVote(voteType) {
    if (!authService.isAuthenticated()) { toast.error('Identify yourself to vote'); return; }
    if (voting) return;
    setVoting(true);
    try {
      const res = await fortService.votePost(post.id, { voteType });
      setPost(prev => ({ ...prev, upvoteCount: res.data.upvoteCount, downvoteCount: res.data.downvoteCount, userVote: res.data.userVote }));
    } catch {
      toast.error('Vote failed');
    } finally {
      setVoting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Strike this from the records?')) return;
    try {
      await fortService.deletePost(post.id);
      navigate(`/forts/${post.fortName}`);
    } catch {
      toast.error('Action failed');
    }
  }

  if (loading) return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans">
      <Header variant="solid" />
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#c0614a]" />
      </div>
    </div>
  );

  if (!post) return null;
  const score = (post.upvoteCount || 0) - (post.downvoteCount || 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans text-[#1a1612]">
      <Header variant="solid" />

      <main className="flex-1 mt-16">
        
        {/* Simple Breadcrumb */}
        <div className="max-w-3xl mx-auto pt-8 px-6">
          <button
            onClick={() => navigate(`/forts/${post.fortName}`)}
            className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#7a6e62] hover:text-[#c0614a] transition-colors"
          >
            <ArrowLeft size={12} /> {post.fortDisplayName}
          </button>
        </div>

        <section className="py-6 px-6">
          <div className="mx-auto max-w-3xl">

            {/* Compact Dispatch Card */}
            <div className="bg-white border border-[#1a1612]/10 rounded-sm shadow-sm overflow-hidden mb-10">
              
              <div className="flex">
                {/* Slim Vote Column */}
                <div className="flex flex-col items-center gap-1.5 px-3 py-6 bg-[#faf8f5] border-r border-[#1a1612]/5 min-w-[52px]">
                  <button
                    onClick={() => handleVote('UPVOTE')}
                    disabled={voting}
                    className={`p-1 transition-all ${post.userVote === 'UPVOTE' ? 'text-[#c0614a]' : 'text-[#7a6e62] hover:text-[#c0614a]'}`}
                  >
                    <ChevronUp size={20} strokeWidth={3} />
                  </button>
                  <span className={`text-xs font-bold tabular-nums ${post.userVote === 'UPVOTE' ? 'text-[#c0614a]' : 'text-[#1a1612]'}`}>
                    {score}
                  </span>
                  <button
                    onClick={() => handleVote('DOWNVOTE')}
                    disabled={voting}
                    className={`p-1 transition-all ${post.userVote === 'DOWNVOTE' ? 'text-[#1a1612]' : 'text-[#7a6e62] hover:text-[#1a1612]'}`}
                  >
                    <ChevronDown size={20} strokeWidth={3} />
                  </button>
                </div>

                {/* Content Body */}
                <div className="flex-1 p-6 md:p-8">
                  
                  {/* Meta Header */}
                  <div className="flex items-center gap-3 mb-4 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62]">
                    <span className="flex items-center gap-1.5">
                       <User size={12} className="opacity-60" />
                       {post.isAnonymous ? 'Anonymous' : post.authorName}
                    </span>
                    <span className="opacity-30">•</span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={12} className="opacity-60" />
                      {timeAgo(post.createdAt)}
                    </span>
                    {post.isEdited && <span className="italic normal-case font-serif opacity-40 lowercase">(revised)</span>}
                  </div>

                  {/* Title - Reduced size for "Crispness" */}
                  <h1 className="font-serif text-2xl md:text-3xl font-bold text-[#1a1612] mb-6 leading-snug">
                    {post.isPinned && <Pin size={18} className="inline text-[#c0614a] mr-2" />}
                    {post.isLocked && <Lock size={18} className="inline text-[#7a6e62] mr-2" />}
                    {post.title}
                  </h1>

                  {/* Body Text */}
                  <div className="font-sans text-[15px] leading-relaxed text-[#3d352d] whitespace-pre-wrap mb-8">
                    {post.content}
                  </div>

                  {/* Action Row */}
                  <div className="flex flex-wrap items-center justify-between pt-6 border-t border-[#1a1612]/5 gap-4">
                    
                    <div className="flex items-center gap-5 text-[10px] font-bold uppercase tracking-widest text-[#7a6e62]">
                      <div className="flex items-center gap-1.5">
                        <MessageSquare size={14} className="opacity-60" />
                        <span>{post.commentCount || 0} Notes</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Eye size={14} className="opacity-60" />
                        <span>{post.viewCount || 0} Views</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {post.isAuthor ? (
                        <>
                          <Button
                            variant="ghost"
                            onClick={() => navigate(`/forts/${post.fortName}/edit-post/${post.id}`)}
                            className="h-8 px-3 text-[#c0614a] hover:bg-[#c0614a]/5 text-[10px] font-bold uppercase tracking-widest"
                          >
                            <Pencil size={12} className="mr-2" /> Edit
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={handleDelete}
                            className="h-8 px-3 text-red-600 hover:bg-red-50 text-[10px] font-bold uppercase tracking-widest"
                          >
                            <Trash2 size={12} className="mr-2" /> Delete
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          className="h-8 px-4 border-[#c0614a]/30 text-[#c0614a] hover:bg-[#c0614a] hover:text-white text-[10px] font-bold uppercase tracking-widest transition-colors rounded-sm"
                        >
                          <Share2 size={12} className="mr-2" /> Share Dispatch
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Comments Section */}
            <div className="mt-4">
               <CommentSection postId={post.id} isLocked={post.isLocked} />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}