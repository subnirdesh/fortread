import React from 'react';
import { Users, FileText, Shield } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';

const FortCard = ({ fort, onJoin }) => {
  const navigate = useNavigate();

  const getFortTypeColor = (type) => {
    const colors = {
      BOOK: 'bg-blue-100 text-blue-700 border-blue-200',
      GENRE: 'bg-purple-100 text-purple-700 border-purple-200',
      GENERAL: 'bg-green-100 text-green-700 border-green-200',
      TOPIC: 'bg-orange-100 text-orange-700 border-orange-200',
    };
    return colors[type] || colors.GENERAL;
  };

  const getFortTypeLabel = (type) => {
    return type?.replace('_', ' ').toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <Card className="group border border-indigo-100 bg-white/80 backdrop-blur-sm hover:shadow-xl hover:border-indigo-300 transition-all duration-300 overflow-hidden">
      {/* Banner/Icon */}
      <div className="h-24 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 relative">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-400/30 via-purple-400/30 to-pink-400/30 backdrop-blur-sm" />
        
        {/* Fort Type Badge */}
        <div className="absolute top-3 right-3">
          <Badge className={`${getFortTypeColor(fort.fortType)} font-semibold`}>
            {getFortTypeLabel(fort.fortType)}
          </Badge>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Fort Name */}
        <h3 className="text-xl font-bold mb-2 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent group-hover:from-indigo-700 group-hover:to-purple-700 transition-all">
          {fort.displayName}
        </h3>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
          {fort.description}
        </p>

        {/* Stats */}
        <div className="flex items-center gap-4 mb-4 text-sm text-gray-500">
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4 text-indigo-500" />
            <span className="font-medium">
              {fort.memberCount?.toLocaleString() || 0}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <FileText className="h-4 w-4 text-purple-500" />
            <span className="font-medium">
              {fort.postCount?.toLocaleString() || 0}
            </span>
          </div>
          {fort.isModerator && (
            <div className="ml-auto">
              <Shield className="h-4 w-4 text-yellow-500" />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button
            onClick={() => navigate(`/forts/${fort.name}`)}
            variant="outline"
            className="flex-1 rounded-xl border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 font-semibold transition-all"
          >
            View Fort
          </Button>
          
          {!fort.isMember && onJoin && (
            <Button
              onClick={() => onJoin(fort.name)}
              className="flex-1 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white hover:shadow-lg hover:scale-105 font-semibold transition-all duration-300"
            >
              Join
            </Button>
          )}
          
          {fort.isMember && (
            <Badge className="flex-1 flex items-center justify-center bg-green-100 text-green-700 border border-green-200 rounded-xl py-2">
              ✓ Joined
            </Badge>
          )}
        </div>
      </div>
    </Card>
  );
};

export default FortCard;