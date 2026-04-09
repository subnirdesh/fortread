import React, { useState, useEffect, useRef } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search, X, BookOpen, ChevronLeft, ChevronRight,
  TrendingUp, ExternalLink, Newspaper, BarChart2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import LibraryStats from '../components/library/LibraryStats';
import SavedBookCard from '../components/library/SavedBookCard';
import BookDetailModal from '../components/library/BookDetailModal';
import libraryService from '../services/libraryService';
import bookService from '../services/bookSearchService';
import browseService from '../services/browseService';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

// ─── NYT Trending Shelf ───────────────────────────────────────────────────────

function TrendingBookCard({ book, rank, onClick }) {
  const [imgError, setImgError] = useState(false);
  const cover = book.coverImage || book.thumbnail || null;

  return (
    <div
      onClick={() => book.googleBooksId && onClick(book.googleBooksId)}
      className="flex-shrink-0 w-36 group cursor-pointer"
      style={{ cursor: book.googleBooksId ? 'pointer' : 'default' }}
    >
      <div className="relative mb-3">
        <div className="absolute -top-2 -left-2 z-10 w-7 h-7 rounded-full bg-[#c0614a] flex items-center justify-center shadow-lg">
          <span className="text-white text-[10px] font-black">#{rank}</span>
        </div>

        <div className="
          w-36 h-52 rounded overflow-hidden shadow-[4px_6px_20px_rgba(26,22,18,0.25)]
          group-hover:-translate-y-2 group-hover:shadow-[6px_14px_30px_rgba(26,22,18,0.35)]
          transition-all duration-300
        ">
          {cover && !imgError ? (
            <img
              src={cover}
              alt={book.title}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full bg-[#2a2218] flex flex-col items-center justify-center gap-2 px-3">
              <BookOpen className="w-8 h-8 text-[#c0614a] opacity-60" />
              <p className="text-[#e8ddd0] text-[9px] font-medium text-center leading-tight line-clamp-3 font-['Playfair_Display']">
                {book.title}
              </p>
            </div>
          )}
        </div>

        <div className="
          absolute bottom-2 right-2 opacity-0 group-hover:opacity-100
          transition-opacity duration-200
          bg-[#1a1612]/80 backdrop-blur-sm rounded px-1.5 py-0.5
        ">
          <span className="text-[#e8ddd0] text-[8px] font-bold tracking-wider uppercase">NYT</span>
        </div>
      </div>

      <div className="px-0.5">
        <p className="font-['Playfair_Display'] text-xs font-bold text-[#1a1612] line-clamp-2 leading-snug mb-0.5
          group-hover:text-[#c0614a] transition-colors duration-200">
          {book.title}
        </p>
        <p className="text-[10px] text-[#7a6e62] truncate">
          {Array.isArray(book.authors) ? book.authors[0] : book.authors}
        </p>
      </div>
    </div>
  );
}

function TrendingShelf({ onOpenBook }) {
  const [books,   setBooks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await browseService.getShelves();
        const nytShelf = (data?.shelves || [])
          .find(s => s.shelfType === 'NYT_BESTSELLERS');
        setBooks(nytShelf?.books || []);
      } catch (err) {
        console.error('Failed to load trending shelf:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const scroll = (dir) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -320 : 320, behavior: 'smooth' });
  };

  if (error) return null;

  return (
    <section className="mb-14">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className="w-5 h-5 rounded bg-[#c0614a] flex items-center justify-center">
              <Newspaper className="w-3 h-3 text-white" />
            </div>
            <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#c0614a]">
              NYT Bestsellers
            </span>
          </div>
          <h2 className="font-['Playfair_Display'] text-2xl font-black text-[#1a1612] tracking-tight">
            Trending <em>Right Now</em>
          </h2>
        </div>

        {!loading && books.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => scroll('left')}
              className="w-8 h-8 rounded-full border border-[rgba(26,22,18,0.15)] bg-[#ede6d6]
                flex items-center justify-center hover:bg-[#c0614a] hover:border-[#c0614a]
                hover:text-white text-[#7a6e62] transition-all duration-200 shadow-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="w-8 h-8 rounded-full border border-[rgba(26,22,18,0.15)] bg-[#ede6d6]
                flex items-center justify-center hover:bg-[#c0614a] hover:border-[#c0614a]
                hover:text-white text-[#7a6e62] transition-all duration-200 shadow-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="relative -mx-6 px-6 py-8 bg-[#1a1612] rounded-xl overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `repeating-linear-gradient(
              90deg, #fff 0px, #fff 1px, transparent 1px, transparent 40px
            ), repeating-linear-gradient(
              0deg, #fff 0px, #fff 1px, transparent 1px, transparent 40px
            )`
          }}
        />

        {loading && (
          <div className="flex gap-5 overflow-hidden">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="flex-shrink-0 w-36 animate-pulse">
                <div className="w-36 h-52 rounded bg-[#2a2218] mb-3" />
                <div className="h-3 bg-[#2a2218] rounded w-28 mb-1.5" />
                <div className="h-2.5 bg-[#2a2218] rounded w-20" />
              </div>
            ))}
          </div>
        )}

        {!loading && books.length > 0 && (
          <div
            ref={scrollRef}
            className="flex gap-5 overflow-x-auto pb-2 scroll-smooth"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <style>{`::-webkit-scrollbar { display: none; }`}</style>
            {books.map((book, i) => (
              <TrendingBookCard
                key={book.googleBooksId || i}
                book={book}
                rank={i + 1}
                onClick={onOpenBook}
              />
            ))}
          </div>
        )}

        {!loading && books.length === 0 && (
          <div className="text-center py-8">
            <p className="text-[#7a6e62] text-sm">Bestsellers loading soon...</p>
          </div>
        )}

        <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-[#1a1612] to-transparent pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[#1a1612] to-transparent pointer-events-none" />
      </div>

      <p className="text-[10px] text-[#7a6e62] mt-3 text-right tracking-wide">
        Source: The New York Times Books API
      </p>
    </section>
  );
}

// ─── Main LibraryPage ─────────────────────────────────────────────────────────

const LibraryPage = () => {
  const navigate = useNavigate();

  const [books,   setBooks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('ALL');

  const [searchQuery,      setSearchQuery]      = useState('');
  const [searchResults,    setSearchResults]    = useState([]);
  const [isSearching,      setIsSearching]      = useState(false);
  const [searchingLoading, setSearchingLoading] = useState(false);

  const [selectedBookId, setSelectedBookId] = useState(null);
  const [isModalOpen,    setIsModalOpen]    = useState(false);

  useEffect(() => {
    if (!isSearching) loadLibrary();
  }, [filter, isSearching]);

  const loadLibrary = async () => {
    setLoading(true);
    try {
      const params   = filter !== 'ALL' ? { status: filter } : {};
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
      console.error('Search failed', error);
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
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,700;0,900;1,400;1,700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap');
      `}</style>

      <Header variant="solid" />

      <main className="flex-1 container mx-auto px-6 py-12 mt-16 max-w-7xl">

        {/* ── Page header + search ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6 border-b border-[rgba(26,22,18,0.1)] pb-8">

          {/* Left: title + progress button */}
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] uppercase text-[#c0614a] mb-3">
              <span className="w-6 h-[1px] bg-[#c0614a]" />
              Your Reading Companion
            </span>
            <h1 className="font-['Playfair_Display'] text-5xl font-black text-[#1a1612] tracking-tight mb-4">
              My <em>Library</em>
            </h1>

            {/* Reading Progress button — sits naturally under the title */}
            <button
              onClick={() => navigate('/progress')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wide uppercase transition-all duration-200 hover:scale-105 hover:shadow-md"
              style={{
                background: 'rgba(192,97,74,0.10)',
                color: '#c0614a',
                border: '1.5px solid rgba(192,97,74,0.25)',
                letterSpacing: '0.06em',
              }}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              Reading Progress
            </button>
          </div>

          {/* Right: search bar */}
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

        {/* ── Search results view ── */}
        {isSearching ? (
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
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-72 rounded bg-[#ede6d6]" />
                ))}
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
                        <div className="flex h-full w-full items-center justify-center">
                          <BookOpen className="text-[#c0614a] h-10 w-10" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-[10px] font-semibold tracking-[0.1em] uppercase text-[#c0614a] mb-1 truncate">
                        {book.categories?.[0] || 'Unknown'}
                      </p>
                      <p className="font-['Playfair_Display'] font-bold text-sm text-[#1a1612] line-clamp-2 leading-snug mb-1">
                        {book.title}
                      </p>
                      <p className="text-xs text-[#7a6e62] truncate">{book.authors?.[0]}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        ) : (
          /* ── Normal library view ── */
          <div className="animate-in fade-in duration-500">

            <div className="mb-10">
              <LibraryStats />
            </div>

            <TrendingShelf onOpenBook={openBookDetail} />

            <div className="flex items-center gap-4 mb-8">
              <div className="flex-1 h-px bg-[rgba(26,22,18,0.1)]" />
              <span className="text-[10px] font-bold tracking-[0.14em] uppercase text-[#7a6e62]">
                Your Shelf
              </span>
              <div className="flex-1 h-px bg-[rgba(26,22,18,0.1)]" />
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
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-48 rounded bg-[#ede6d6]" />
                ))}
              </div>
            ) : books.length === 0 ? (
              <div className="text-center py-24 bg-[#ede6d6] rounded border border-[rgba(26,22,18,0.1)] border-dashed">
                <BookOpen className="mx-auto h-12 w-12 text-[#c0614a] opacity-50 mb-4" />
                <p className="font-['Playfair_Display'] text-[#1a1612] text-2xl font-bold mb-2">
                  Your shelf is empty
                </p>
                <p className="text-[#7a6e62] mb-6 max-w-sm mx-auto">
                  Use the search bar above to discover your next great read and start building your library.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {books.map(book => (
                  <div
                    key={book.googleBooksId}
                    onClick={() => openBookDetail(book.googleBooksId)}
                    className="cursor-pointer"
                  >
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