import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import authService from '@/services/authService';
import { cn } from '@/lib/utils';
import Logo from '@/components/Logo';
import { LogOut } from 'lucide-react';
import { Castle } from "lucide-react";

const Header = ({ className, variant = 'solid' }) => {
  const location = useLocation();
  const isAuthenticated = authService.isAuthenticated();

  const baseStyles = 'w-full border-b z-40 transition-all';
  
  const variants = {
    solid: 'bg-white border-indigo-100',
    transparent: 'bg-white/80 backdrop-blur-md border-indigo-100/50',
  };

  // Helper to check if link is active
  const isActiveLink = (path) => {
    return location.pathname === path || location.pathname.startsWith(path);
  };

  return (
    <header className={cn(baseStyles, variants[variant], className)}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo size="default" />

          {/* Navigation Links */}
          {isAuthenticated && (
            <nav className="hidden md:flex items-center gap-1">
              <Link to="/library">
                <Button
                  variant="ghost"
                  className={cn(
                    "text-sm font-semibold transition-all duration-300 rounded-lg",
                    isActiveLink('/dashboard')
                      ? "text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-lg hover:shadow-indigo-500/25 hover:scale-105"
                      : "text-gray-700 hover:text-indigo-600 hover:bg-indigo-50"
                  )}
                >
                  Home
                </Button>
              </Link>

              <Link to="/books/search">
                <Button
                  variant="ghost"
                  className={cn(
                    "text-sm font-semibold transition-all duration-300 rounded-lg",
                    isActiveLink('/books/search') || isActiveLink('/books/')
                      ? "text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-lg hover:shadow-indigo-500/25 hover:scale-105"
                      : "text-gray-700 hover:text-indigo-600 hover:bg-indigo-50"
                  )}
                >
                  Discover
                </Button>
              </Link>
              
              <Link to="/forts">
              <Button
                variant="ghost"
                className={cn(
                  "text-sm font-semibold transition-all duration-300 rounded-lg flex items-center gap-2",
                  isActiveLink('/forts')
                    ? "text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-lg hover:shadow-indigo-500/25 hover:scale-105"
                    : "text-gray-700 hover:text-indigo-600 hover:bg-indigo-50"
                )}
              >
                <Castle className="h-4 w-4" />
                Forts
              </Button>
            </Link>


            <Link to="/my-forts">
            <Button
              variant="ghost"
              className={cn(
                "text-sm font-semibold transition-all duration-300 rounded-lg",
                isActiveLink('/my-forts')
                  ? "text-white bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-lg hover:shadow-indigo-500/25 hover:scale-105"
                  : "text-gray-700 hover:text-indigo-600 hover:bg-indigo-50"
              )}
            >
              My Forts
            </Button>
          </Link>

            </nav>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!isAuthenticated && (
            <>
              <Link to="/login">
                <Button
                  variant="ghost"
                  className="hidden text-gray-700 hover:text-indigo-600 hover:bg-indigo-50 font-semibold sm:inline-flex rounded-lg transition-all"
                >
                  Log in
                </Button>
              </Link>
              <Link to="/login">
                <Button className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-lg text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 hover:scale-105 transition-all duration-300">
                  Get started
                </Button>
              </Link>
            </>
          )}

          {isAuthenticated && (
            <Button
              onClick={authService.logout}
              variant="outline"
              className="group h-9 gap-2 rounded-lg border-2 border-indigo-200 bg-white text-sm font-semibold text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 hover:scale-105 transition-all duration-300"
            >
              <LogOut className="h-4 w-4 transition-transform group-hover:-rotate-12" />
              Sign out
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;