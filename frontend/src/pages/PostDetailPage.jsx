import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ChevronUp, ChevronDown, MessageSquare,
  Eye, Pin, Lock, Pencil, Trash2, Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CommentSection from '../components/forts/CommentSection';
import fortService from '../services/fortService';
import authService from '../services/authService';

function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  const intervals = { year: 31536000, month: 2592000, day: 86400, hour: 3600, minute: 60 };
  for (const [unit, s] of Object.entries(intervals)) {
    const i = Math.floor(seconds / s);
    if (i >= 1) return `${i}${unit.charAt(0)} ago`;
  }
  return 'just now';
}

export default function PostDetailPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);

  useEffect(() => {
    loadPost();
  }, [postId]);

  async function loadPost() {
    setLoading(true);
    try {
      const res = await fortService.getPost(postId);
      setPost(res.data);
    } catch (err) {
      toast.error('Post not found');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }

  async function handleVote(voteType) {
    if (!authService.isAuthenticated()) { toast.error('Login to vote'); return; }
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
      toast.error('Failed to vote');
    } finally {
      setVoting(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this post?')) return;
    try {
      await fortService.deletePost(post.id);
      toast.success('Post deleted');
      navigate(`/forts/${post.fortName}`);
    } catch {
      toast.error('Failed to delete post');
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl space-y-4">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!post) return null;

  const score = (post.upvoteCount || 0) - (post.downvoteCount || 0);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="flex-1">
        {/* Hero section — matches site design */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-6 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[400px] w-[400px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-4xl">
            <Button
              onClick={() => navigate(`/forts/${post.fortName}`)}
              variant="ghost"
              className="mb-2 gap-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold rounded-lg"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to {post.fortDisplayName || 'Fort'}
            </Button>
          </div>
        </section>

        {/* Post content */}
        <section className="px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">

            {/* Post card */}
            <Card className="border border-indigo-100 bg-white/90 shadow-sm overflow-hidden mb-8">
              <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              <div className="flex">

                {/* Vote column */}
                <div className="flex flex-col items-center gap-2 px-4 py-6 bg-gray-50/80 border-r border-indigo-50 min-w-[60px]">
                  <button
                    onClick={() => handleVote('UPVOTE')}
                    disabled={voting}
                    className={`p-1.5 rounded-xl transition-all duration-200 hover:scale-110 ${
                      post.userVote === 'UPVOTE'
                        ? 'text-indigo-600 bg-indigo-100'
                        : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                    }`}
                  >
                    <ChevronUp className="h-6 w-6" />
                  </button>

                  <span className={`text-base font-bold tabular-nums ${
                    post.userVote === 'UPVOTE' ? 'text-indigo-600' :
                    post.userVote === 'DOWNVOTE' ? 'text-pink-600' :
                    'text-gray-700'
                  }`}>
                    {score}
                  </span>

                  <button
                    onClick={() => handleVote('DOWNVOTE')}
                    disabled={voting}
                    className={`p-1.5 rounded-xl transition-all duration-200 hover:scale-110 ${
                      post.userVote === 'DOWNVOTE'
                        ? 'text-pink-600 bg-pink-100'
                        : 'text-gray-400 hover:text-pink-600 hover:bg-pink-50'
                    }`}
                  >
                    <ChevronDown className="h-6 w-6" />
                  </button>
                </div>

                {/* Post body */}
                <div className="flex-1 p-6">
                  {/* Meta */}
                  <div className="flex items-center gap-2 mb-3 text-sm text-gray-500">
                    <span
                      className="font-semibold text-indigo-600 hover:underline cursor-pointer"
                      onClick={() => navigate(`/forts/${post.fortName}`)}
                    >
                      {post.fortDisplayName}
                    </span>
                    <span className="text-gray-400">•</span>
                    <span>{post.isAnonymous ? post.anonymousName : `u/${post.authorName}`}</span>
                    <span className="text-gray-400">•</span>
                    <span>{timeAgo(post.createdAt)}</span>
                    {post.isEdited && <span className="italic text-gray-400">(edited)</span>}
                  </div>

                  {/* Title */}
                  <h1 className="text-2xl font-bold text-gray-900 mb-4 leading-tight">
                    {post.isPinned && <Pin className="inline h-5 w-5 text-green-600 mr-2" />}
                    {post.isLocked && <Lock className="inline h-5 w-5 text-gray-500 mr-2" />}
                    {post.title}
                  </h1>

                  {/* Content */}
                  <div className="text-gray-700 leading-relaxed whitespace-pre-wrap text-base mb-5">
                    {post.content}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-4 border-t border-indigo-50">
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="h-4 w-4" />
                        <span className="font-medium">{post.commentCount || 0} comments</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Eye className="h-4 w-4" />
                        <span className="font-medium">{post.viewCount || 0} views</span>
                      </div>
                    </div>

                    {/* Author actions */}
                    {post.isAuthor && (
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/forts/${post.fortName}/edit-post/${post.id}`)}
                          className="h-8 gap-1.5 text-xs border-indigo-200 text-indigo-600 hover:bg-indigo-50"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleDelete}
                          className="h-8 gap-1.5 text-xs border-red-200 text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* Comments */}
            <div>
              <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Comments
                </span>
                <span className="text-sm font-normal text-gray-400">
                  ({post.commentCount || 0})
                </span>
              </h2>
              <CommentSection postId={post.id} isLocked={post.isLocked} />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}