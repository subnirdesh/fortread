import React, { useState, useEffect } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, X, BookOpen } from 'lucide-react';
import LibraryStats from '../components/library/LibraryStats';
import SavedBookCard from '../components/library/SavedBookCard';
import BookDetailModal from '../components/library/BookDetailModal'; 
import libraryService from '../services/libraryService';
import bookService from '../services/bookSearchService';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const LibraryPage = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchingLoading, setSearchingLoading] = useState(false);
  
  // Detail Modal state
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!isSearching) {
      loadLibrary();
    }
  }, [filter, isSearching]);

  const loadLibrary = async () => {
    setLoading(true);
    try {
      const params = filter !== 'ALL' ? { status: filter } : {};
      const response = await libraryService.getLibrary(params);
      setBooks(response.data.content);
    } catch (error) {
      console.error('Failed to load library:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    setSearchingLoading(true);
    try {
      const results = await bookService.searchBooks(searchQuery);
      setSearchResults(results.items);
    } catch (error) {
      console.error("Search failed", error);
    } finally {
      setSearchingLoading(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setIsSearching(false);
  };

  const openBookDetail = (id) => {
    setSelectedBookId(id);
    setIsModalOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-['DM_Sans'] text-[#1a1612]">
      {/* 
        Add Font imports directly in the component to ensure they load on this page 
        (Though ideally, put these in your index.html)
      */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,700;0,900;1,400;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');
      `}</style>

      <Header variant="solid" />

      <main className="flex-1 container mx-auto px-6 py-12 mt-16 max-w-7xl">
        
        {/* Header & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6 border-b border-[rgba(26,22,18,0.1)] pb-8">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase text-[#c0614a] mb-3">
              <span className="w-6 h-[1px] bg-[#c0614a]"></span>
              Your Reading Companion
            </span>
            <h1 className="font-['Playfair_Display'] text-5xl font-black text-[#1a1612] tracking-tight">
              My <em>Library</em>
            </h1>
          </div>
          
          <form onSubmit={handleSearch} className="relative w-full md:w-[400px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7a6e62]" />
            <Input 
              placeholder="Search for new books to add..." 
              className="pl-12 pr-10 py-6 bg-[#ede6d6] border-[rgba(26,22,18,0.1)] text-[#1a1612] placeholder:text-[#7a6e62] focus-visible:ring-[#c0614a] rounded shadow-inner"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {isSearching && (
              <button 
                type="button" 
                onClick={clearSearch}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#7a6e62] hover:text-[#1a1612] transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </form>
        </div>

        {isSearching ? (
          /* Search Results View */
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
              <h2 className="font-['Playfair_Display'] text-2xl font-bold text-[#1a1612]">
                Results for "<em>{searchQuery}</em>"
              </h2>
              <Button 
                variant="ghost" 
                onClick={clearSearch}
                className="text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#ede6d6]"
              >
                Back to Shelf
              </Button>
            </div>
            
            {searchingLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-72 rounded bg-[#ede6d6]" />)}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
                {searchResults.map(book => (
                  <div 
                    key={book.googleBooksId} 
                    onClick={() => openBookDetail(book.googleBooksId)}
                    className="cursor-pointer group relative bg-[#ede6d6] border border-[rgba(26,22,18,0.1)] rounded overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_12px_40px_rgba(26,22,18,0.12)]"
                  >
                    <div className="aspect-[2/3] overflow-hidden border-b border-[rgba(26,22,18,0.1)] bg-[#1a1612]">
                       {book.coverImage ? (
                          <img src={book.coverImage} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt="" />
                       ) : (
                          <div className="flex h-full w-full items-center justify-center"><BookOpen className="text-[#c0614a] h-10 w-10"/></div>
                       )}
                    </div>
                    <div className="p-4">
                      <p className="text-[10px] font-semibold tracking-[0.1em] uppercase text-[#c0614a] mb-1 truncate">
                        {book.categories?.[0] || 'Unknown'}
                      </p>
                      <p className="font-['Playfair_Display'] font-bold text-sm text-[#1a1612] line-clamp-2 leading-snug mb-1">
                        {book.title}
                      </p>
                      <p className="text-xs text-[#7a6e62] truncate">
                        {book.authors?.[0]}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Normal Library View */
          <div className="animate-in fade-in duration-500">
            <div className="mb-10">
              <LibraryStats />
            </div>

            <Tabs value={filter} onValueChange={setFilter} className="mb-8">
              <TabsList className="bg-[#ede6d6] border border-[rgba(26,22,18,0.1)] p-1 rounded h-auto">
                {['ALL', 'WANT_TO_READ', 'READING', 'COMPLETED', 'ON_HOLD'].map(s => (
                  <TabsTrigger 
                    key={s} 
                    value={s}
                    className="data-[state=active]:bg-[#f5f0e8] data-[state=active]:text-[#c0614a] data-[state=active]:shadow-sm text-[#7a6e62] font-medium py-2 px-4 rounded-sm transition-all"
                  >
                    {s.replace(/_/g, ' ')}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48 rounded bg-[#ede6d6]" />)}
              </div>
            ) : books.length === 0 ? (
              <div className="text-center py-24 bg-[#ede6d6] rounded border border-[rgba(26,22,18,0.1)] border-dashed">
                <BookOpen className="mx-auto h-12 w-12 text-[#c0614a] opacity-50 mb-4" />
                <p className="font-['Playfair_Display'] text-[#1a1612] text-2xl font-bold mb-2">Your shelf is empty</p>
                <p className="text-[#7a6e62] mb-6 max-w-sm mx-auto">Use the search bar above to discover your next great read and start building your library.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {books.map(book => (
                  <div key={book.googleBooksId} onClick={() => openBookDetail(book.googleBooksId)} className="cursor-pointer">
                    {/* Make sure SavedBookCard respects the new colors! */}
                    <SavedBookCard 
                      book={book} 
                      onUpdate={loadLibrary} 
                      onDelete={loadLibrary}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Global Detail Modal */}
        <BookDetailModal 
          googleBooksId={selectedBookId}
          isOpen={isModalOpen}
          onOpenChange={setIsModalOpen}
          onLibraryChange={loadLibrary}
        />
      </main>
      <Footer />
    </div>
  );
};

export default LibraryPage;