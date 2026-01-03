import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import authService from '../services/authService';

const OAuth2Redirect = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    const success = authService.handleOAuthCallBack(searchParams);

    if (success) {
      navigate('/dashboard', { replace: true });
    } else {
      setTimeout(() => {
        setError('Authentication failed. Please try again.');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }, 0);
    }
  }, [searchParams, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">
            <svg
              className="w-6 h-6 text-red-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
          <p className="text-red-400 text-lg font-light">{error}</p>
          <p className="text-zinc-500 text-sm">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
      <div className="text-center space-y-4">
        <div className="relative w-12 h-12 mx-auto">
          <div className="absolute inset-0 rounded-full border-2 border-zinc-800"></div>
          <div className="absolute inset-0 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
        </div>
        <p className="text-zinc-400 text-sm font-light">Completing sign in...</p>
      </div>
    </div>
  );
};

export default OAuth2Redirect;