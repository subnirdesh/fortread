import React from 'react';
import { Users, FileText, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const FortCard = ({ fort, onJoin }) => {
  const navigate = useNavigate();

  const getFortTypeLabel = (type) => {
    return type?.replace('_', ' ').toUpperCase() || 'GENERAL';
  };

  return (
    <div 
      className="group relative flex flex-col bg-white border border-[#1a1612]/10 rounded-sm overflow-hidden hover:shadow-[0_12px_32px_rgba(26,22,18,0.08)] hover:-translate-y-1 transition-all duration-300"
    >
      {/* Animated Top Hairline (Terracotta) */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#c0614a] transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out z-10" />

      {/* Content */}
      <div className="p-6 md:p-8 flex flex-col flex-1">
        
        {/* Meta Row: Type Badge & Mod Status */}
        <div className="flex items-start justify-between mb-4 gap-2">
          <span className="inline-block text-[10px] font-bold uppercase tracking-[0.15em] text-[#c0614a] bg-[#c0614a]/5 px-2.5 py-1 rounded-sm border border-[#c0614a]/10">
            {getFortTypeLabel(fort.fortType)}
          </span>
          
          {fort.isModerator && (
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#9a7320] bg-[#9a7320]/5 px-2 py-1 rounded-sm border border-[#9a7320]/10">
              <Shield size={12} strokeWidth={2.5} />
              Mod
            </span>
          )}
        </div>

        {/* Title */}
        <h3 
          onClick={() => navigate(`/forts/${fort.name}`)}
          className="font-serif text-2xl font-bold text-[#1a1612] mb-3 line-clamp-1 cursor-pointer group-hover:text-[#c0614a] transition-colors"
        >
          {fort.displayName}
        </h3>
        
        {/* Description */}
        <p className="text-[13px] text-[#7a6e62] line-clamp-2 leading-relaxed mb-6 flex-1">
          {fort.description}
        </p>

        {/* Stats & Actions Container */}
        <div className="mt-auto pt-5 border-t border-[#1a1612]/10 flex flex-col gap-5">
          
          {/* Stats */}
          <div className="flex items-center gap-5 text-[11px] text-[#7a6e62] font-medium tracking-wide uppercase">
            <div className="flex items-center gap-1.5">
              <Users size={14} className="opacity-60" />
              <span className="text-[#1a1612] font-bold">{fort.memberCount?.toLocaleString() || 0}</span> members
            </div>
            <div className="flex items-center gap-1.5">
              <FileText size={14} className="opacity-60" />
              <span className="text-[#1a1612] font-bold">{fort.postCount?.toLocaleString() || 0}</span> posts
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/forts/${fort.name}`)}
              className="flex-1 h-10 flex items-center justify-center rounded-sm border border-[#1a1612]/20 text-[#1a1612] hover:bg-[#ede6d6] hover:border-[#1a1612]/40 text-[11px] font-bold uppercase tracking-[0.1em] transition-all"
            >
              Enter Fort
            </button>
            
            {!fort.isMember && onJoin && (
              <button
                onClick={() => onJoin(fort.name)}
                className="flex-1 h-10 flex items-center justify-center rounded-sm bg-[#1a1612] text-[#f5f0e8] hover:bg-[#c0614a] hover:text-white text-[11px] font-bold uppercase tracking-[0.1em] transition-colors shadow-sm"
              >
                Join
              </button>
            )}
            
            {fort.isMember && (
              <div className="flex-1 h-10 flex items-center justify-center rounded-sm bg-[#f5f0e8] border border-[#1a1612]/10 text-[#7a6e62] text-[11px] font-bold uppercase tracking-[0.1em] cursor-default">
                Joined
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default FortCard;