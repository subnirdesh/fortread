import React, { useEffect, useState } from 'react';
import { BookOpen, Clock, CheckCircle, Library, BookMarked } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import libraryService from '../../services/libraryService';

const LibraryStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await libraryService.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <Card
            key={i}
            className="bg-white/80 backdrop-blur-sm border border-indigo-100 shadow-sm"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-[100px] bg-gray-200" />
              <Skeleton className="h-4 w-4 bg-gray-200" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-[60px] bg-gray-200" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    {
      title: 'Total Books',
      value: stats.totalBooks,
      icon: Library,
    },
    {
      title: 'Want to Read',
      value: stats.wantToRead,
      icon: Clock,
    },
    {
      title: 'Reading',
      value: stats.currentlyReading,
      icon: BookOpen,
    },
    {
      title: 'Completed',
      value: stats.completed,
      icon: CheckCircle,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
      {statCards.map((stat, index) => (
        <Card
          key={index}
          className="bg-white/80 backdrop-blur-sm border border-indigo-100 shadow-sm hover:shadow-md transition-all"
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-700">
              {stat.title}
            </CardTitle>
            <stat.icon className="h-4 w-4 text-indigo-500" />
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {stat.value}
            </div>
          </CardContent>
        </Card>
      ))}

      {stats.totalPagesRead > 0 && (
        <Card className="md:col-span-2 lg:col-span-4 bg-white/80 backdrop-blur-sm border border-indigo-100 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-700">
              Total Pages Read
            </CardTitle>
            <BookMarked className="h-4 w-4 text-indigo-500" />
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold text-gray-900">
              {stats.totalPagesRead.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LibraryStats;