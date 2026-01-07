import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import authService from '../services/authService';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { BookOpen, Clock, Flame } from 'lucide-react';

const Dashboard = () => {
  const user = authService.getCurrentUser();

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-8">
          {/* Welcome Section */}
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-gray-900">
              Welcome back, {user.userName?.split(' ')[0]}
            </h2>
            <p className="text-gray-600">{user.email}</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card className="border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-600">Books Read</p>
                  <p className="text-3xl font-bold text-gray-900">0</p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#635BFF] to-[#7C3AED]">
                  <BookOpen className="h-6 w-6 text-white" />
                </div>
              </div>
            </Card>

            <Card className="border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-600">Reading Time</p>
                  <p className="text-3xl font-bold text-gray-900">0h</p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#00D4FF] to-[#635BFF]">
                  <Clock className="h-6 w-6 text-white" />
                </div>
              </div>
            </Card>

            <Card className="border-gray-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-gray-600">Current Streak</p>
                  <p className="text-3xl font-bold text-gray-900">0d</p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#00D4FF]">
                  <Flame className="h-6 w-6 text-white" />
                </div>
              </div>
            </Card>
          </div>

          {/* Placeholder Content */}
          <Card className="border-gray-200 bg-gradient-to-br from-gray-50 to-white p-12 shadow-lg">
            <div className="text-center space-y-6">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[#635BFF] to-[#7C3AED] shadow-lg">
                <BookOpen className="h-10 w-10 text-white" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-gray-900">Start your reading journey</h3>
                <p className="text-gray-600">Add your first book to get started</p>
              </div>
              <Button className="h-12 rounded-lg bg-gradient-to-r from-[#635BFF] to-[#7C3AED] px-8 text-base font-medium text-white shadow-lg hover:shadow-xl transition-all">
                Add Book
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Dashboard;
