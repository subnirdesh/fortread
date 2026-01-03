import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import authService from '../services/authService';

const Dashboard = () => {
  const user = authService.getCurrentUser();

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Navigation */}
      <nav className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-light text-white">FortRead</h1>
            <Button
              onClick={authService.logout}
              variant="ghost"
              className="text-zinc-400 hover:text-white font-light"
            >
              Sign out
            </Button>
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-8">
          {/* Welcome Section */}
          <div className="space-y-2">
            <h2 className="text-3xl font-light text-white">
              Welcome back, {user.userName?.split(' ')[0]}
            </h2>
            <p className="text-zinc-400 text-sm">{user.email}</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-6">
              <div className="space-y-2">
                <p className="text-zinc-400 text-sm font-light">Books Read</p>
                <p className="text-3xl font-light text-white">0</p>
              </div>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-6">
              <div className="space-y-2">
                <p className="text-zinc-400 text-sm font-light">Reading Time</p>
                <p className="text-3xl font-light text-white">0h</p>
              </div>
            </Card>

            <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-6">
              <div className="space-y-2">
                <p className="text-zinc-400 text-sm font-light">Current Streak</p>
                <p className="text-3xl font-light text-white">0d</p>
              </div>
            </Card>
          </div>

          {/* Placeholder Content */}
          <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-8">
            <div className="text-center space-y-4 py-12">
              <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mx-auto">
                <svg
                  className="w-8 h-8 text-zinc-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-light text-white">Start your reading journey</h3>
                <p className="text-sm text-zinc-400">Add your first book to get started</p>
              </div>
              <Button className="bg-white text-black hover:bg-zinc-200 font-light">
                Add Book
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;