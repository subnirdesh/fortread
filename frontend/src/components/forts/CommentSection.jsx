import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Reply, Pencil, Trash2, Loader2, User, Send } from 'lucide-react';
import ReportButton from './ReportButton';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import fortService from '../../services/fortService';
import authService from '../../services/authService';

/* ═══════════════════════════════════════════════════════
   fortread — CommentSection (Compact & Focused)
   Ink navy + warm cream + terracotta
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

function CommentItem({ comment, postId, depth = 0 }) {
  const [showReply, setShowReply] = useState(false);
  const [voting, setVoting] = useState(false);
  const [localComment, setLocalComment] = useState(comment);
  const isLoggedIn = authService.isAuthenticated();
  const score = (localComment.upvoteCount || 0) - (localComment.downvoteCount || 0);

  async function handleVote(voteType) {
    if (!isLoggedIn) { toast.error('Identify yourself to vote'); return; }
    if (voting) return;
    setVoting(true);
    try {
      await fortService.voteComment(localComment.id, { voteType });
      const isSame = localComment.userVote === voteType;
      setLocalComment(prev => ({
        ...prev,
        upvoteCount: voteType === 'UPVOTE' ? prev.upvoteCount + (isSame ? -1 : 1) : prev.upvoteCount - (prev.userVote === 'UPVOTE' ? 1 : 0),
        downvoteCount: voteType === 'DOWNVOTE' ? prev.downvoteCount + (isSame ? -1 : 1) : prev.downvoteCount - (prev.userVote === 'DOWNVOTE' ? 1 : 0),
        userVote: isSame ? null : voteType,
      }));
    } catch { toast.error('Vote failed'); } finally { setVoting(false); }
  }

  const indentClass = depth === 0 ? "border-t border-[#1a1612]/5 py-4" : "ml-4 md:ml-8 border-l border-[#1a1612]/10 pl-4 md:pl-6 mt-2";

  return (
    <div className={indentClass}>
      <div className="group relative">
        {/* Author Header */}
        <div className="flex items-center gap-2 mb-1.5">
          <div className="h-5 w-5 rounded-sm bg-[#1a1612] flex items-center justify-center text-[#f5f0e8] text-[9px] font-bold">
            {localComment.isAnonymous ? '?' : (localComment.authorName || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="flex items-center gap-2 text-[12px]">
            <span className={`font-bold ${localComment.isAuthor ? 'text-[#c0614a]' : 'text-[#1a1612]'}`}>
              {localComment.isAnonymous ? localComment.anonymousName : localComment.authorName}
            </span>
            <span className="text-[#7a6e62] opacity-40 font-medium text-[11px]">{timeAgo(localComment.createdAt)}</span>
          </div>
        </div>

        {/* Content */}
        <div className="pl-7">
          <p className="font-serif text-[14px] leading-relaxed text-[#3d352d] mb-2">
            {localComment.content}
          </p>

          {/* Action Row */}
          <div className="flex items-center gap-4 text-[9px] font-bold uppercase tracking-widest text-[#7a6e62]">
            <div className="flex items-center bg-[#faf8f5] border border-[#1a1612]/5 rounded-sm">
               <button onClick={() => handleVote('UPVOTE')} className={`p-1 transition-colors ${localComment.userVote === 'UPVOTE' ? 'text-[#c0614a]' : 'hover:text-[#c0614a]'}`}>
                 <ChevronUp size={12} strokeWidth={3} />
               </button>
               <span className="px-0.5 tabular-nums text-[#1a1612]">{score}</span>
               <button onClick={() => handleVote('DOWNVOTE')} className={`p-1 transition-colors ${localComment.userVote === 'DOWNVOTE' ? 'text-[#1a1612]' : 'hover:text-[#1a1612]'}`}>
                 <ChevronDown size={12} strokeWidth={3} />
               </button>
            </div>

            <button onClick={() => setShowReply(!showReply)} className="hover:text-[#c0614a] transition-colors flex items-center gap-1">
              <Reply size={10} /> Reply
            </button>

            {!localComment.isAuthor && isLoggedIn && (
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <ReportButton targetId={localComment.id} reportType="COMMENT" />
              </div>
            )}
          </div>
        </div>

        {/* Reply Input (Slim) */}
        {showReply && (
          <div className="pl-7 mt-3 animate-in fade-in slide-in-from-top-1 duration-200">
             <div className="flex flex-col gap-2 p-3 bg-white border border-[#c0614a]/20 rounded-sm">
                <Textarea 
                  placeholder="Write a response..." 
                  className="min-h-[60px] text-xs border-none focus-visible:ring-0 p-0 resize-none bg-transparent"
                  autoFocus
                />
                <div className="flex justify-between items-center pt-2 border-t border-[#1a1612]/5">
                  <div className="flex items-center gap-2">
                    <Checkbox id="anon-reply" className="h-3 w-3" />
                    <label className="text-[9px] font-bold uppercase tracking-widest text-[#7a6e62]">Anon</label>
                  </div>
                  <Button size="sm" className="bg-[#1a1612] text-white h-7 text-[9px] uppercase tracking-widest rounded-sm px-3">Reply</Button>
                </div>
             </div>
          </div>
        )}
      </div>

      {localComment.replies?.map(reply => (
        <CommentItem key={reply.id} comment={reply} postId={postId} depth={depth + 1} />
      ))}
    </div>
  );
}

export default function CommentSection({ postId, isLocked }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAnon, setIsAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => { loadComments(); }, [postId]);

  async function loadComments() {
    setLoading(true);
    try {
      const res = await fortService.getComments(postId);
      setComments(res.data || []);
    } finally { setLoading(false); }
  }

  async function handleSubmit() {
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      const res = await fortService.createComment(postId, { content: newComment, isAnonymous: isAnon });
      setComments(prev => [res.data, ...prev]);
      setNewComment('');
      setIsExpanded(false);
      toast.success('Recorded.');
    } finally { setSubmitting(false); }
  }

  return (
    <div className="max-w-3xl mx-auto py-6">
      {/* Slim Header */}
      <div className="flex items-center justify-between mb-6 border-b border-[#1a1612]/10 pb-4">
        <h3 className="font-serif text-lg font-bold text-[#1a1612]">Discussion</h3>
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#c0614a]">{comments.length} Entries</span>
      </div>

      {/* Slim Scribe Input Area */}
      {!isLocked && authService.isAuthenticated() && (
        <div className={`mb-10 transition-all duration-300 ${isExpanded ? 'bg-white border-[#c0614a]/30 p-4 shadow-md' : 'bg-[#ede6d6]/40 border-transparent p-2'} border rounded-sm`}>
           {!isExpanded ? (
             <div 
               onClick={() => setIsExpanded(true)}
               className="flex items-center gap-3 cursor-text text-[#7a6e62] hover:text-[#1a1612] transition-colors"
             >
                <div className="h-8 w-8 bg-white border border-[#1a1612]/10 flex items-center justify-center rounded-sm">
                   <Pencil size={14} className="opacity-40" />
                </div>
                <span className="text-sm font-medium italic">Add a note to the margin...</span>
             </div>
           ) : (
             <div className="animate-in fade-in duration-200">
                <Textarea 
                  placeholder="Write your contribution..."
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  className="min-h-[100px] border-none focus-visible:ring-0 p-0 text-sm mb-4 resize-none bg-transparent shadow-none"
                  autoFocus
                />
                <div className="flex items-center justify-between pt-3 border-t border-[#1a1612]/10">
                   <div className="flex items-center gap-2">
                     <Checkbox id="anon-main" checked={isAnon} onCheckedChange={setIsAnon} className="h-3.5 w-3.5" />
                     <label htmlFor="anon-main" className="text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] cursor-pointer">Anonymous</label>
                   </div>
                   <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setIsExpanded(false)} className="text-[10px] uppercase font-bold tracking-widest">Discard</Button>
                      <Button onClick={handleSubmit} disabled={submitting} className="bg-[#c0614a] hover:bg-[#a04e3b] text-white h-9 px-6 text-[10px] uppercase font-bold tracking-widest rounded-sm">
                        {submitting ? <Loader2 className="animate-spin" size={14} /> : <><Send size={12} className="mr-2"/> Publish</>}
                      </Button>
                   </div>
                </div>
             </div>
           )}
        </div>
      )}

      {/* Discussion List */}
      <div className="divide-y divide-[#1a1612]/5">
        {loading ? (
          <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-[#c0614a]" size={20} /></div>
        ) : (
          comments.map(c => <CommentItem key={c.id} comment={c} postId={postId} />)
        )}
      </div>
    </div>
  );
}