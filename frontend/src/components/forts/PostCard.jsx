import React from 'react';
import { MessageSquare, Eye, Pin, Lock } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

const PostCard = ({ post }) => {
  const navigate = useNavigate();

  const formatTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);
    
    const intervals = {
      year: 31536000,
      month: 2592000,
      week: 604800,
      day: 86400,
      hour: 3600,
      minute: 60,
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
      const interval = Math.floor(seconds / secondsInUnit);
      if (interval >= 1) {
        return `${interval}${unit.charAt(0)} ago`;
      }
    }
    return 'just now';
  };

  return (
    <Card 
      className="group border border-indigo-100 bg-white/80 backdrop-blur-sm hover:shadow-lg hover:border-indigo-300 transition-all duration-200 cursor-pointer overflow-hidden"
      onClick={() => navigate(`/forts/posts/${post.id}`)}
    >
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            {/* Fort & Author */}
            <div className="flex items-center gap-2 mb-2 text-sm">
              <span 
                className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/forts/${post.fortName}`);
                }}
              >
                {post.fortDisplayName}
              </span>
              <span className="text-gray-400">•</span>
              <span className="text-gray-600">
                {post.isAnonymous ? post.anonymousName : `u/${post.authorName}`}
              </span>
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
            <p className="text-sm text-gray-600 line-clamp-3 mb-3">
              {post.content}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-1 hover:text-indigo-600 transition-colors">
            <MessageSquare className="h-4 w-4" />
            <span className="font-medium">{post.commentCount || 0}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <Eye className="h-4 w-4" />
            <span className="font-medium">{post.viewCount || 0}</span>
          </div>

          {post.isEdited && (
            <Badge variant="outline" className="text-xs">
              edited
            </Badge>
          )}
        </div>
      </div>
    </Card>
  );
};

export default PostCard;