import React, { useState, useEffect } from 'react';
import { Castle, TrendingUp } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FortCard from '../components/forts/FortCard';
import CreateFortDialog from '../components/forts/CreateFortDialog';
import fortService from '../services/fortService';

const MyFortsPage = () => {
  const [forts, setForts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadMyForts();
  }, [page]);

  const loadMyForts = async () => {
    setLoading(true);
    try {
      const response = await fortService.getMyJoinedForts({ page, size: 12 });
      setForts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error loading forts:', error);
      toast.error('Failed to load your forts');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveFort = async (fortName) => {
    try {
      await fortService.leaveFort(fortName);
      toast.success('Left fort successfully');
      loadMyForts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to leave fort');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-12 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 shadow-lg">
                <Castle className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-5xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  My Forts
                </h1>
                <p className="text-xl text-gray-700">
                  Your joined communities
                </p>
              </div>
            </div>

            <div className="mt-6">
              <CreateFortDialog onFortCreated={loadMyForts} />
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {loading ? (
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-64 rounded-lg" />
                ))}
              </div>
            ) : forts.length === 0 ? (
              <div className="text-center py-20">
                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 mx-auto">
                  <TrendingUp className="h-12 w-12 text-indigo-600" />
                </div>
                <h3 className="mb-3 text-2xl font-bold text-gray-900">
                  You haven't joined any forts yet
                </h3>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  Discover communities of passionate readers and join the conversation!
                </p>
                <div className="flex gap-4 justify-center">
                  <Button
                    onClick={() => window.location.href = '/forts'}
                    className="gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-lg hover:scale-105 font-semibold transition-all duration-300"
                  >
                    Explore Forts
                  </Button>
                  <CreateFortDialog onFortCreated={loadMyForts} />
                </div>
              </div>
            ) : (
              <>
                <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {forts.map((fort) => (
                    <FortCard
                      key={fort.id}
                      fort={fort}
                      onJoin={null}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <Button
                      variant="outline"
                      onClick={() => setPage(p => Math.max(0, p - 1))}
                      disabled={page === 0}
                      className="rounded-lg"
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-gray-600 px-4">
                      Page {page + 1} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={page === totalPages - 1}
                      className="rounded-lg"
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default MyFortsPage;