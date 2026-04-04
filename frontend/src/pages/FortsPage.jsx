import React, { useState, useEffect } from 'react';
import { Search, TrendingUp, Grid, List, Castle } from 'lucide-react';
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
      loadForts(); // Reload to update join status
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to join fort');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-['DM_Sans'] text-[#1a1612]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,700;0,900;1,400;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');
      `}</style>

      <Header variant="solid" />

      <main className="flex-1 mt-16">
        {/* Hero Section */}
        <section className="px-6 py-12 md:py-16 max-w-7xl mx-auto border-b border-[rgba(26,22,18,0.1)]">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase text-[#c0614a] mb-4">
              <span className="w-6 h-[1px] bg-[#c0614a]"></span>
              Find your tribe
            </span>
            <h1 className="font-['Playfair_Display'] text-5xl md:text-6xl font-black text-[#1a1612] tracking-tight mb-4 leading-tight">
              Discover <em>Forts</em>
            </h1>
            <p className="text-lg text-[#7a6e62] mb-8 font-light leading-relaxed max-w-2xl">
              Join curated reading circles, connect with passionate readers, and dive into deep discussions about the books you love.
            </p>

            {/* Actions: Search & Create */}
            <div className="flex flex-col sm:flex-row gap-4 items-center">
              <div className="flex flex-1 w-full gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#7a6e62]" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="Search by title, topic, or genre..."
                    className="pl-12 h-14 bg-[#ede6d6] border-[rgba(26,22,18,0.1)] text-[#1a1612] placeholder:text-[#7a6e62] rounded shadow-inner focus-visible:ring-[#c0614a]"
                  />
                </div>
                <Button
                  onClick={handleSearch}
                  className="h-14 px-8 bg-[#1a1612] hover:bg-[#c0614a] text-white font-medium rounded transition-colors"
                >
                  Search
                </Button>
              </div>
              <div className="w-full sm:w-auto border-t sm:border-t-0 sm:border-l border-[rgba(26,22,18,0.1)] pt-4 sm:pt-0 sm:pl-4 mt-2 sm:mt-0">
                <CreateFortDialog onFortCreated={loadForts} />
              </div>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="px-6 py-12 max-w-7xl mx-auto">
          {/* Filters & View Toggle */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
            {/* Fort Type Tabs */}
            <Tabs value={filterType} onValueChange={(value) => {
              setFilterType(value);
              setPage(0);
            }} className="w-full sm:w-auto overflow-x-auto">
              <TabsList className="bg-[#ede6d6] border border-[rgba(26,22,18,0.1)] p-1 rounded h-auto w-max">
                <TabsTrigger value="ALL" className="data-[state=active]:bg-[#f5f0e8] data-[state=active]:text-[#c0614a] text-[#7a6e62] font-medium py-2 px-4 rounded-sm">All Forts</TabsTrigger>
                <TabsTrigger value="GENRE" className="data-[state=active]:bg-[#f5f0e8] data-[state=active]:text-[#c0614a] text-[#7a6e62] font-medium py-2 px-4 rounded-sm">Genre</TabsTrigger>
                <TabsTrigger value="BOOK" className="data-[state=active]:bg-[#f5f0e8] data-[state=active]:text-[#c0614a] text-[#7a6e62] font-medium py-2 px-4 rounded-sm">Books</TabsTrigger>
                <TabsTrigger value="GENERAL" className="data-[state=active]:bg-[#f5f0e8] data-[state=active]:text-[#c0614a] text-[#7a6e62] font-medium py-2 px-4 rounded-sm">General</TabsTrigger>
                <TabsTrigger value="TOPIC" className="data-[state=active]:bg-[#f5f0e8] data-[state=active]:text-[#c0614a] text-[#7a6e62] font-medium py-2 px-4 rounded-sm">Topics</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* View Mode Toggle */}
            <div className="flex gap-2 bg-[#ede6d6] p-1 rounded border border-[rgba(26,22,18,0.1)] hidden sm:flex">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-sm transition-colors ${viewMode === 'grid' ? 'bg-[#f5f0e8] text-[#c0614a] shadow-sm' : 'text-[#7a6e62] hover:text-[#1a1612]'}`}
              >
                <Grid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-sm transition-colors ${viewMode === 'list' ? 'bg-[#f5f0e8] text-[#c0614a] shadow-sm' : 'text-[#7a6e62] hover:text-[#1a1612]'}`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Forts Grid */}
          {loading ? (
            <div className={`grid gap-6 ${
              viewMode === 'grid' 
                ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' 
                : 'grid-cols-1'
            }`}>
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-64 rounded bg-[#ede6d6]" />
              ))}
            </div>
          ) : forts.length === 0 ? (
            <div className="text-center py-20 bg-[#ede6d6] rounded border border-[rgba(26,22,18,0.1)] border-dashed max-w-3xl mx-auto">
              <Castle className="mx-auto h-12 w-12 text-[#c0614a] opacity-50 mb-4" />
              <h3 className="font-['Playfair_Display'] text-[#1a1612] text-2xl font-bold mb-2">No forts found</h3>
              <p className="text-[#7a6e62] mb-6 max-w-sm mx-auto">Be the first to plant your flag and create a reading fort for this category.</p>
              <CreateFortDialog onFortCreated={loadForts} />
            </div>
          ) : (
            <>
              <div className={`grid gap-6 ${
                viewMode === 'grid' 
                  ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' 
                  : 'grid-cols-1'
              }`}>
                {forts.map((fort) => (
                  <FortCard
                    key={fort.id}
                    fort={fort}
                    onJoin={handleJoinFort}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-12 pt-8 border-t border-[rgba(26,22,18,0.1)]">
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="rounded border-[rgba(26,22,18,0.2)] text-[#1a1612] hover:bg-[#ede6d6] hover:text-[#1a1612]"
                  >
                    Previous
                  </Button>
                  <span className="text-sm font-medium text-[#7a6e62]">
                    Page {page + 1} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                    disabled={page === totalPages - 1}
                    className="rounded border-[rgba(26,22,18,0.2)] text-[#1a1612] hover:bg-[#ede6d6] hover:text-[#1a1612]"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default FortsPage;