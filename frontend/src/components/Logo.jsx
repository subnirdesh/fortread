import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

const Logo = ({ className = '', size = 'default' }) => {
  const sizes = {
    sm: 'text-lg',
    default: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <Link to="/" className={`group flex items-center gap-2 ${className}`}>
      <div className="relative">
        <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-purple-500 via-pink-500 via-blue-500 to-cyan-500 opacity-90 blur-sm group-hover:opacity-100 transition-opacity animate-pulse" />
        <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 via-pink-500 via-blue-500 to-cyan-500 shadow-lg group-hover:scale-110 transition-transform">
          <BookOpen className="h-4 w-4 text-white" />
        </div>
      </div>
      <span className={`font-semibold tracking-tight ${sizes[size]}`}>
        <span className="bg-gradient-to-r from-purple-600 via-pink-500 via-blue-500 to-cyan-500 bg-clip-text text-transparent animate-gradient">
          fortread
        </span>
      </span>
    </Link>
  );
};

export default Logo;
