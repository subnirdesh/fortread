import React, { useState, useEffect } from 'react';
import { Search, TrendingUp, Grid, List } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FortCard from '../components/forts/FortCard';
import CreateFortDialog from '../components/forts/CreateFortDialog';
import fortService from '../services/fortService';
import { toast } from 'sonner';

const FortsPage = () => {
  const [forts, setForts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadForts();
  }, [filterType, page]);

  const loadForts = async () => {
    setLoading(true);
    try {
      const params = {
        page,
        size: 12,
        type: filterType !== 'ALL' ? filterType : undefined,
      };
      const response = await fortService.getAllForts(params);
      setForts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error loading forts:', error);
      toast.error('Failed to load forts');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadForts();
      return;
    }
    setLoading(true);
    try {
      const response = await fortService.searchForts(searchQuery, { page, size: 12 });
      setForts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinFort = async (fortName) => {
    try {
      await fortService.joinFort(fortName);
      toast.success('Joined fort successfully!');
      loadForts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to join fort');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-12 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-7xl">
            <h1 className="mb-4 text-5xl font-bold leading-tight bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Discover Forts
            </h1>
            <p className="mb-8 text-xl text-gray-700">
              Join communities of passionate readers and share your love for books
            </p>
            <div className="flex gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Search forts..."
                  className="pl-10 h-12 rounded-xl border-2 border-indigo-200 focus:border-indigo-400"
                />
              </div>
              <Button onClick={handleSearch} className="h-12 px-8 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:shadow-lg">
                Search
              </Button>
            </div>
            <div className="mt-4">
              <CreateFortDialog onFortCreated={loadForts} />
            </div>
          </div>
        </section>
        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="flex items-center justify-between mb-6">
              <Tabs value={filterType} onValueChange={(value) => { setFilterType(value); setPage(0); }}>
                <TabsList className="bg-gray-100">
                  <TabsTrigger value="ALL">All Forts</TabsTrigger>
                  <TabsTrigger value="GENRE">Genre</TabsTrigger>
                  <TabsTrigger value="BOOK">Books</TabsTrigger>
                  <TabsTrigger value="GENERAL">General</TabsTrigger>
                  <TabsTrigger value="TOPIC">Topics</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="flex gap-2">
                <Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('grid')} className="rounded-lg">
                  <Grid className="h-4 w-4" />
                </Button>
                <Button variant={viewMode === 'list' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('list')} className="rounded-lg">
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {loading ? (
              <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-64 rounded-lg" />)}
              </div>
            ) : forts.length === 0 ? (
              <div className="text-center py-16">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 mx-auto">
                  <TrendingUp className="h-10 w-10 text-indigo-600" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-gray-900">No forts found</h3>
                <p className="text-gray-600 mb-6">Be the first to create a fort for this category!</p>
                <CreateFortDialog onFortCreated={loadForts} />
              </div>
            ) : (
              <>
                <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
                  {forts.map((fort) => <FortCard key={fort.id} fort={fort} onJoin={handleJoinFort} />)}
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <Button variant="outline" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="rounded-lg">Previous</Button>
                    <span className="text-sm text-gray-600 px-4">Page {page + 1} of {totalPages}</span>
                    <Button variant="outline" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1} className="rounded-lg">Next</Button>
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

export default FortsPage;
