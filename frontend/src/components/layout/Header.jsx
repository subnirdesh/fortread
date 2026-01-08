import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import authService from '@/services/authService';
import { cn } from '@/lib/utils';
import Logo from '@/components/Logo';

const Header = ({ className, variant = 'solid' }) => {
  const location = useLocation();
  const isAuthenticated = authService.isAuthenticated();
  const isOnDashboard = location.pathname.startsWith('/dashboard');

  const baseStyles = 'w-full border-b z-40 transition-all';
  
  const variants = {
    solid: 'bg-white border-gray-200',
    transparent: 'bg-white/80 backdrop-blur-md border-gray-200/50',
  };

  return (
    <header className={cn(baseStyles, variants[variant], className)}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo size="default" />

        <div className="flex items-center gap-3">
          {!isAuthenticated && (
            <>
              <Link to="/login">
                <Button
                  variant="ghost"
                  className="hidden text-gray-600 hover:text-gray-900 hover:bg-gray-50 sm:inline-flex"
                >
                  Log in
                </Button>
              </Link>
              <Link to="/login">
                <Button className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 hover:scale-105 transition-all">
                  Get started
                </Button>
              </Link>
            </>
          )}

          {isAuthenticated && (
            <div className="flex items-center gap-2">
              {!isOnDashboard && (
                <Link to="/dashboard">
                  <Button
                    variant="ghost"
                    className="text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  >
                    Dashboard
                  </Button>
                </Link>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={authService.logout}
                className="border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Log out
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
