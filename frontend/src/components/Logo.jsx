import React from 'react';
import { Link } from 'react-router-dom';

const Logo = ({ className = '', size = 'default' }) => {
  const sizes = {
    sm: 'text-lg',
    default: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <Link to="/" className={`group flex items-center ${className}`}>
      <span className={`font-bold tracking-tight ${sizes[size]}`}>
        <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
          fortread
        </span>
      </span>
    </Link>
  );
};

export default Logo;
