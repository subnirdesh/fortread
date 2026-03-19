import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Reply, Pencil, Trash2, Eye, EyeOff, Loader2 } from 'lucide-react';
import ReportButton from './ReportButton';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import fortService from '../../services/fortService';
import authService from '../../services/authService';

// ─── Time helper ──────────────────────────────────────────────────────────────
function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  const intervals = { year: 31536000, month: 2592000, day: 86400, hour: 3600, minute: 60 };
  for (const [unit, s] of Object.entries(intervals)) {
    const i = Math.floor(seconds / s);
    if (i >= 1) return `${i}${unit.charAt(0)} ago`;
  }
  return 'just now';
}

// ─── Single Comment ───────────────────────────────────────────────────────────
function CommentItem({ comment, postId, onUpdate, onDelete, depth = 0 }) {
  const [showReply, setShowReply] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [replyContent, setReplyContent] = useState('');
  const [replyAnon, setReplyAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [voting, setVoting] = useState(false);
  const [localComment, setLocalComment] = useState(comment);
  const [showReplies, setShowReplies] = useState(true);

  const isLoggedIn = authService.isAuthenticated();
  const score = (localComment.upvoteCount || 0) - (localComment.downvoteCount || 0);
  const maxDepth = 5;

  async function handleVote(voteType) {
    if (!isLoggedIn) { toast.error('Login to vote'); return; }
    if (voting) return;
    setVoting(true);
    try {
      await fortService.voteComment(localComment.id, { voteType });
      // Toggle logic — if same vote, remove it; otherwise set new
      const isSame = localComment.userVote === voteType;
      setLocalComment(prev => ({
        ...prev,
        upvoteCount: voteType === 'UPVOTE'
          ? prev.upvoteCount + (isSame ? -1 : 1)
          : prev.upvoteCount - (prev.userVote === 'UPVOTE' ? 1 : 0),
        downvoteCount: voteType === 'DOWNVOTE'
          ? prev.downvoteCount + (isSame ? -1 : 1)
          : prev.downvoteCount - (prev.userVote === 'DOWNVOTE' ? 1 : 0),
        userVote: isSame ? null : voteType,
      }));
    } catch {
      toast.error('Failed to vote');
    } finally {
      setVoting(false);
    }
  }

  async function handleEdit() {
    if (!editContent.trim()) return;
    setSubmitting(true);
    try {
      const res = await fortService.updateComment(localComment.id, { content: editContent });
      setLocalComment(prev => ({ ...prev, content: res.data.content, isEdited: true }));
      setEditing(false);
      toast.success('Comment updated');
    } catch {
      toast.error('Failed to update comment');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await fortService.deleteComment(localComment.id);
      onDelete(localComment.id);
      toast.success('Comment deleted');
    } catch {
      toast.error('Failed to delete');
    }
  }

  async function handleReply() {
    if (!replyContent.trim()) return;
    setSubmitting(true);
    try {
      const res = await fortService.createComment(postId, {
        content: replyContent,
        parentCommentId: localComment.id,
        isAnonymous: replyAnon,
      });
      onUpdate(localComment.id, res.data);
      setReplyContent('');
      setShowReply(false);
      setShowReplies(true);
      toast.success('Reply posted!');
    } catch {
      toast.error('Failed to post reply');
    } finally {
      setSubmitting(false);
    }
  }

  const indentClass = depth === 0 ? '' : 'ml-4 border-l-2 border-indigo-100 pl-4';

  return (
    <div className={indentClass}>
      <div className="py-3">
        {/* Author row */}
        <div className="flex items-center gap-2 mb-2 text-xs text-gray-500">
          <div className="h-6 w-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {localComment.isAnonymous
              ? '?'
              : (localComment.authorName || 'U').charAt(0).toUpperCase()}
          </div>
          <span className="font-semibold text-gray-700 text-sm">
            {localComment.isAnonymous
              ? localComment.anonymousName
              : `u/${localComment.authorName}`}
          </span>
          {localComment.isAuthor && (
            <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-medium">you</span>
          )}
          <span className="text-gray-400">•</span>
          <span>{timeAgo(localComment.createdAt)}</span>
          {localComment.isEdited && <span className="italic text-gray-400">(edited)</span>}
        </div>

        {/* Content or edit form */}
        {editing ? (
          <div className="space-y-2 mb-2">
            <Textarea
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
              className="min-h-[80px] rounded-xl border-2 border-indigo-200 focus:border-indigo-400 text-sm"
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleEdit}
                disabled={submitting || !editContent.trim()}
                className="h-8 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs px-3"
              >
                {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Save'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)} className="h-8 text-xs px-3">
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-800 leading-relaxed mb-2 whitespace-pre-wrap">
            {localComment.content}
          </p>
        )}

        {/* Action row */}
        <div className="flex items-center gap-3 text-xs text-gray-400">
          {/* Votes */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleVote('UPVOTE')}
              disabled={voting || !isLoggedIn}
              className={`p-1 rounded transition-all hover:scale-110 ${
                localComment.userVote === 'UPVOTE'
                  ? 'text-indigo-600 bg-indigo-50'
                  : 'hover:text-indigo-600 hover:bg-indigo-50'
              }`}
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <span className={`font-bold tabular-nums text-xs ${
              localComment.userVote === 'UPVOTE' ? 'text-indigo-600' :
              localComment.userVote === 'DOWNVOTE' ? 'text-pink-600' :
              'text-gray-600'
            }`}>{score}</span>
            <button
              onClick={() => handleVote('DOWNVOTE')}
              disabled={voting || !isLoggedIn}
              className={`p-1 rounded transition-all hover:scale-110 ${
                localComment.userVote === 'DOWNVOTE'
                  ? 'text-pink-600 bg-pink-50'
                  : 'hover:text-pink-600 hover:bg-pink-50'
              }`}
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Reply */}
          {isLoggedIn && depth < maxDepth && (
            <button
              onClick={() => setShowReply(v => !v)}
              className="flex items-center gap-1 hover:text-indigo-600 transition-colors font-medium"
            >
              <Reply className="h-3 w-3" />
              Reply
            </button>
          )}

          {/* Edit / Delete (author only) */}
          {localComment.isAuthor && (
            <>
              <button
                onClick={() => { setEditing(true); setEditContent(localComment.content); }}
                className="flex items-center gap-1 hover:text-indigo-600 transition-colors font-medium"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-1 hover:text-red-500 transition-colors font-medium"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            </>
          )}

          {/* Report — only shown for other users comments */}
          {!localComment.isAuthor && isLoggedIn && (
            <ReportButton targetId={localComment.id} reportType="COMMENT" />
          )}

          {/* Toggle replies */}
          {localComment.replies?.length > 0 && (
            <button
              onClick={() => setShowReplies(v => !v)}
              className="flex items-center gap-1 hover:text-indigo-600 transition-colors ml-auto font-medium"
            >
              {showReplies
                ? <><EyeOff className="h-3 w-3" /> Hide replies</>
                : <><Eye className="h-3 w-3" /> {localComment.replies.length} replies</>}
            </button>
          )}
        </div>

        {/* Reply box */}
        {showReply && (
          <div className="mt-3 space-y-2">
            <Textarea
              value={replyContent}
              onChange={e => setReplyContent(e.target.value)}
              placeholder="Write a reply..."
              className="min-h-[80px] rounded-xl border-2 border-indigo-200 focus:border-indigo-400 text-sm"
              autoFocus
            />
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`anon-reply-${localComment.id}`}
                  checked={replyAnon}
                  onCheckedChange={setReplyAnon}
                />
                <label htmlFor={`anon-reply-${localComment.id}`} className="text-xs text-gray-600">
                  Reply anonymously
                </label>
              </div>
              <div className="flex gap-2 ml-auto">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setShowReply(false); setReplyContent(''); }}
                  className="h-8 text-xs px-3"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleReply}
                  disabled={submitting || !replyContent.trim()}
                  className="h-8 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs px-3"
                >
                  {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Reply'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Nested replies */}
      {showReplies && localComment.replies?.length > 0 && (
        <div>
          {localComment.replies.map(reply => (
            <CommentItem
              key={reply.id}
              comment={reply}
              postId={postId}
              depth={depth + 1}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Comment Section ──────────────────────────────────────────────────────────
export default function CommentSection({ postId, isLocked }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isAnon, setIsAnon] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const isLoggedIn = authService.isAuthenticated();

  React.useEffect(() => {
    loadComments();
  }, [postId]);

  async function loadComments() {
    setLoading(true);
    try {
      const res = await fortService.getComments(postId);
      setComments(res.data || []);
    } catch {
      toast.error('Failed to load comments');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!newComment.trim()) return;
    setSubmitting(true);
    try {
      const res = await fortService.createComment(postId, {
        content: newComment,
        isAnonymous: isAnon,
      });
      setComments(prev => [res.data, ...prev]);
      setNewComment('');
      toast.success('Comment posted!');
    } catch {
      toast.error('Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  }

  // Called when a reply is added to a comment
  function handleUpdate(parentId, newReply) {
    setComments(prev => addReplyToTree(prev, parentId, newReply));
  }

  // Called when a comment is deleted
  function handleDelete(commentId) {
    setComments(prev => removeFromTree(prev, commentId));
  }

  return (
    <div>
      {/* New comment box */}
      {isLoggedIn && !isLocked && (
        <div className="mb-6 p-4 rounded-2xl border border-indigo-100 bg-white/80">
          <Textarea
            value={newComment}
            onChange={e => setNewComment(e.target.value)}
            placeholder="Share your thoughts..."
            className="min-h-[100px] rounded-xl border-2 border-indigo-200 focus:border-indigo-400 text-sm mb-3 resize-none"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Checkbox
                id="anon-comment"
                checked={isAnon}
                onCheckedChange={setIsAnon}
              />
              <label htmlFor="anon-comment" className="text-sm text-gray-600">
                Comment anonymously
              </label>
            </div>
            <Button
              onClick={handleSubmit}
              disabled={submitting || !newComment.trim()}
              className="h-9 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300 px-5 text-sm"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Comment'}
            </Button>
          </div>
        </div>
      )}

      {isLocked && (
        <div className="mb-6 p-4 rounded-2xl border border-gray-200 bg-gray-50 text-center text-sm text-gray-500">
          🔒 This post is locked — comments are disabled
        </div>
      )}

      {!isLoggedIn && (
        <div className="mb-6 p-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 text-center text-sm text-indigo-600 font-medium">
          Log in to join the discussion
        </div>
      )}

      {/* Comments list */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="animate-pulse flex gap-3">
              <div className="h-6 w-6 rounded-full bg-indigo-100 flex-shrink-0 mt-1" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-indigo-100 rounded w-1/4" />
                <div className="h-3 bg-gray-100 rounded w-full" />
                <div className="h-3 bg-gray-100 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-10 text-gray-400 text-sm">
          No comments yet. Be the first to share your thoughts!
        </div>
      ) : (
        <div className="divide-y divide-indigo-50">
          {comments.map(comment => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postId={postId}
              depth={0}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tree helpers ─────────────────────────────────────────────────────────────
function addReplyToTree(comments, parentId, newReply) {
  return comments.map(c => {
    if (c.id === parentId) {
      return { ...c, replies: [...(c.replies || []), newReply] };
    }
    if (c.replies?.length) {
      return { ...c, replies: addReplyToTree(c.replies, parentId, newReply) };
    }
    return c;
  });
}

function removeFromTree(comments, commentId) {
  return comments
    .filter(c => c.id !== commentId)
    .map(c => c.replies?.length
      ? { ...c, replies: removeFromTree(c.replies, commentId) }
      : c
    );
}