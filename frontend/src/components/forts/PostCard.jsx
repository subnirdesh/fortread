import React, { useState } from 'react';
import { MessageSquare, Eye, Pin, Lock, ChevronUp, ChevronDown, Clock, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import fortService from '../../services/fortService';
import authService from '../../services/authService';
import ReportButton from './ReportButton';

/* ═══════════════════════════════════════════════════════
   fortread — PostCard (Refined Archive Aesthetic)
   Ink navy + warm cream + terracotta
   Fonts: Lora (Serif) + Inter (Sans)
════════════════════════════════════════════════════════ */

const PostCard = ({ post: initialPost }) => {
  const navigate = useNavigate();
  const [post, setPost] = useState(initialPost);
  const [voting, setVoting] = useState(false);

  const formatTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    const intervals = { y: 31536000, m: 2592000, w: 604800, d: 86400, h: 3600, min: 60 };
    for (const [unit, s] of Object.entries(intervals)) {
      const i = Math.floor(seconds / s);
      if (i >= 1) return `${i}${unit}`;
    }
    return 'now';
  };

  const handleVote = async (e, voteType) => {
    e.stopPropagation();
    if (!authService.isAuthenticated()) { toast.error('Identity required to vote'); return; }
    if (voting) return;
    setVoting(true);
    try {
      const res = await fortService.votePost(post.id, { voteType });
      setPost(prev => ({
        ...prev,
        upvoteCount: res.data.upvoteCount,
        downvoteCount: res.data.downvoteCount,
        userVote: res.data.userVote,
      }));
    } catch {
      toast.error('The archive failed to record your vote');
    } finally {
      setVoting(false);
    }
  };

  const score = (post.upvoteCount || 0) - (post.downvoteCount || 0);

  return (
    <div
      className="group relative flex bg-white border border-[#1a1612]/10 rounded-sm hover:shadow-[0_8px_24px_rgba(26,22,18,0.06)] hover:border-[#1a1612]/20 transition-all duration-300 cursor-pointer overflow-hidden"
      onClick={() => navigate(`/forts/posts/${post.id}`)}
    >
      {/* Subtle Side Accent (Book Spine Effect) */}
      <div className={`w-1 transition-colors duration-300 ${post.isPinned ? 'bg-[#c0614a]' : 'bg-[#1a1612]/5 group-hover:bg-[#1a1612]/20'}`} />

      {/* Vote column */}
      <div
        className="flex flex-col items-center gap-1 px-3 py-6 bg-[#faf8f5]/50 border-r border-[#1a1612]/5 min-w-[56px]"
        onClick={e => e.stopPropagation()}
      >
        <button
          onClick={(e) => handleVote(e, 'UPVOTE')}
          disabled={voting}
          className={`p-1 transition-all ${
            post.userVote === 'UPVOTE' ? 'text-[#c0614a]' : 'text-[#7a6e62] hover:text-[#c0614a]'
          }`}
        >
          <ChevronUp size={20} strokeWidth={post.userVote === 'UPVOTE' ? 3 : 2} />
        </button>

        <span className={`text-xs font-bold tabular-nums tracking-tighter ${
          post.userVote === 'UPVOTE' ? 'text-[#c0614a]' :
          post.userVote === 'DOWNVOTE' ? 'text-[#1a1612]' : 'text-[#1a1612]'
        }`}>{score}</span>

        <button
          onClick={(e) => handleVote(e, 'DOWNVOTE')}
          disabled={voting}
          className={`p-1 transition-all ${
            post.userVote === 'DOWNVOTE' ? 'text-[#1a1612]' : 'text-[#7a6e62] hover:text-[#1a1612]'
          }`}
        >
          <ChevronDown size={20} strokeWidth={post.userVote === 'DOWNVOTE' ? 3 : 2} />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 p-5 md:p-6">
        
        {/* Meta Header */}
        <div className="flex items-center gap-3 mb-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#7a6e62]">
          <span
            className="text-[#c0614a] hover:underline cursor-pointer"
            onClick={(e) => { e.stopPropagation(); navigate(`/forts/${post.fortName}`); }}
          >
            {post.fortDisplayName}
          </span>
          <span className="opacity-30">/</span>
          <span className="flex items-center gap-1">
            <User size={10} className="opacity-60" />
            {post.isAnonymous ? 'Anonymous' : post.authorName}
          </span>
          <span className="opacity-30">/</span>
          <span className="flex items-center gap-1 font-medium">
            <Clock size={10} className="opacity-60" />
            {formatTimeAgo(post.createdAt)}
          </span>
        </div>

        {/* Title */}
        <h3 className="font-serif text-xl md:text-2xl font-bold text-[#1a1612] group-hover:text-[#c0614a] transition-colors line-clamp-2 mb-3 leading-tight">
          {post.isPinned && <Pin size={16} className="inline text-[#c0614a] mr-2 mb-1" />}
          {post.isLocked && <Lock size={16} className="inline text-[#7a6e62] mr-2 mb-1" />}
          {post.title}
        </h3>

        {/* Content Snippet */}
        <p className="text-[14px] leading-relaxed text-[#3d352d] line-clamp-2 mb-5 font-normal">
          {post.content}
        </p>

        {/* Footer info */}
        <div
          className="flex items-center gap-6 pt-4 border-t border-[#1a1612]/5 text-[11px] font-semibold uppercase tracking-widest text-[#7a6e62]"
          onClick={e => e.stopPropagation()}
        >
          <div
            className="flex items-center gap-2 hover:text-[#c0614a] transition-colors"
            onClick={() => navigate(`/forts/posts/${post.id}`)}
          >
            <MessageSquare size={14} className="opacity-60" />
            <span>{post.commentCount || 0} Discussions</span>
          </div>

          <div className="flex items-center gap-2">
            <Eye size={14} className="opacity-60" />
            <span>{post.viewCount || 0} Readings</span>
          </div>

          {post.isEdited && (
            <span className="italic normal-case font-serif opacity-60 text-[10px]">Revised</span>
          )}

          {/* Report pushed right */}
          {authService.isAuthenticated() && (
            <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
              <ReportButton targetId={post.id} reportType="POST" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PostCard;