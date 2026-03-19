import React, { useState } from 'react';
import { MessageSquare, Eye, Pin, Lock, ChevronUp, ChevronDown } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import fortService from '../../services/fortService';
import authService from '../../services/authService';
import ReportButton from './ReportButton';

const PostCard = ({ post: initialPost }) => {
  const navigate = useNavigate();
  const [post, setPost] = useState(initialPost);
  const [voting, setVoting] = useState(false);

  const formatTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    const intervals = { year: 31536000, month: 2592000, week: 604800, day: 86400, hour: 3600, minute: 60 };
    for (const [unit, s] of Object.entries(intervals)) {
      const i = Math.floor(seconds / s);
      if (i >= 1) return `${i}${unit.charAt(0)} ago`;
    }
    return 'just now';
  };

  const handleVote = async (e, voteType) => {
    e.stopPropagation();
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
  };

  const score = (post.upvoteCount || 0) - (post.downvoteCount || 0);

  return (
    <Card
      className="group border border-indigo-100 bg-white/80 backdrop-blur-sm hover:shadow-lg hover:border-indigo-300 transition-all duration-200 cursor-pointer overflow-hidden"
      onClick={() => navigate(`/forts/posts/${post.id}`)}
    >
      <div className="flex">
        {/* Vote column */}
        <div
          className="flex flex-col items-center gap-1 px-3 py-4 bg-gray-50/80 border-r border-indigo-50 min-w-[52px]"
          onClick={e => e.stopPropagation()}
        >
          <button
            onClick={(e) => handleVote(e, 'UPVOTE')}
            disabled={voting}
            className={`p-1 rounded-lg transition-all duration-200 hover:scale-110 ${
              post.userVote === 'UPVOTE' ? 'text-indigo-600 bg-indigo-100' : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
            }`}
          >
            <ChevronUp className="h-5 w-5" />
          </button>

          <span className={`text-sm font-bold tabular-nums ${
            post.userVote === 'UPVOTE' ? 'text-indigo-600' :
            post.userVote === 'DOWNVOTE' ? 'text-pink-600' : 'text-gray-700'
          }`}>{score}</span>

          <button
            onClick={(e) => handleVote(e, 'DOWNVOTE')}
            disabled={voting}
            className={`p-1 rounded-lg transition-all duration-200 hover:scale-110 ${
              post.userVote === 'DOWNVOTE' ? 'text-pink-600 bg-pink-100' : 'text-gray-400 hover:text-pink-600 hover:bg-pink-50'
            }`}
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-4">
          {/* Fort & Author */}
          <div className="flex items-center gap-2 mb-2 text-sm">
            <span
              className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
              onClick={(e) => { e.stopPropagation(); navigate(`/forts/${post.fortName}`); }}
            >
              {post.fortDisplayName}
            </span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-600">{post.isAnonymous ? post.anonymousName : `u/${post.authorName}`}</span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-500">{formatTimeAgo(post.createdAt)}</span>
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-700 transition-colors line-clamp-2 mb-2">
            {post.isPinned && <Pin className="inline h-4 w-4 text-green-600 mr-1" />}
            {post.isLocked && <Lock className="inline h-4 w-4 text-gray-500 mr-1" />}
            {post.title}
          </h3>

          {/* Content Preview */}
          <p className="text-sm text-gray-600 line-clamp-2 mb-3">{post.content}</p>

          {/* ── Footer row ── */}
          <div
            className="flex items-center gap-4 text-sm text-gray-500"
            onClick={e => e.stopPropagation()}
          >
            <div
              className="flex items-center gap-1 hover:text-indigo-600 transition-colors cursor-pointer"
              onClick={() => navigate(`/forts/posts/${post.id}`)}
            >
              <MessageSquare className="h-4 w-4" />
              <span className="font-medium">{post.commentCount || 0} comments</span>
            </div>

            <div className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              <span className="font-medium">{post.viewCount || 0}</span>
            </div>

            {post.isEdited && <Badge variant="outline" className="text-xs">edited</Badge>}

            {/* ── Report button — pushed to the right ── */}
            {authService.isAuthenticated() && (
              <div className="ml-auto">
                <ReportButton targetId={post.id} reportType="POST" />
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default PostCard;