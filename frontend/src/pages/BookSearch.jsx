import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, BookOpen, Sparkles, SlidersHorizontal, ChevronDown, ChevronUp, X } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import bookService from '../services/bookSearchService';

/**
 * Book Search Page with Filters and Sorting
 */
const BookSearch = () => {
  // Search state
  const [query, setQuery] = useState('');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Filter state
  const [searchType, setSearchType] = useState('ALL');
  const [category, setCategory] = useState('');
  const [sortOrder, setSortOrder] = useState('RELEVANCE');
  const [showFilters, setShowFilters] = useState(false);

  const navigate = useNavigate();

  // Check if any filters are active
  const hasActiveFilters = searchType !== 'ALL' || category || sortOrder !== 'RELEVANCE';

  /**
   * Perform search with current filters
   */
  const handleSearch = async (page = 0) => {
    if (!query.trim()) {
      setError('Please enter a search term');
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const filters = {
        searchType: searchType,
        sortOrder: sortOrder
      };

      if (category) {
        filters.category = category;
      }

      const results = await bookService.searchBooks(query, page, 12, filters);

      setBooks(results.items || []);
      setCurrentPage(results.page);
      setTotalPages(results.totalPages);
      setTotalElements(results.totalElements);

    } catch (err) {
      console.error('Search failed:', err);
      setError('Failed to search books. Please try again.');
      setBooks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch(0);
    }
  };

  const handleResetFilters = () => {
    setSearchType('ALL');
    setCategory('');
    setSortOrder('RELEVANCE');
  };

  const handleNextPage = () => {
    if (currentPage < totalPages - 1) {
      handleSearch(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      handleSearch(currentPage - 1);
    }
  };

  const handleBookClick = (googleBooksId) => {
    navigate(`/books/${googleBooksId}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      <Header />

      <main className="flex-1">
        {/* Hero Search Section */}
        <section className="relative overflow-hidden px-4 pb-16 pt-12 sm:px-6 lg:px-8">
          {/* Gradient background */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/20 via-purple-400/15 to-pink-400/10 blur-3xl" />
            <div className="absolute bottom-[-20%] left-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-blue-400/20 via-indigo-400/15 to-purple-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            {/* Header */}
            <div className="mb-8 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/50 bg-indigo-50/50 px-4 py-1.5 text-xs font-medium text-indigo-700 backdrop-blur-sm">
                <Sparkles className="h-3 w-3 text-indigo-500" />
                Discover your next favorite book
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
                <span className="block bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Search & Explore
                </span>
              </h1>
              <p className="max-w-2xl text-lg text-gray-700">
                Search millions of books with intelligent filters and recommendations
              </p>
            </div>

            {/* Search Bar */}
            <div className="mb-4 flex gap-3 max-w-4xl">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search by title, author, ISBN..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="h-12 pl-12 text-base border-indigo-200 bg-white/80 backdrop-blur-sm focus:border-indigo-400 focus:ring-indigo-400/20 rounded-xl shadow-sm text-gray-900 placeholder:text-gray-500"
                  disabled={loading}
                />
              </div>
              <Button
                onClick={() => handleSearch(0)}
                disabled={loading || !query.trim()}
                className="group h-12 gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-6 text-base font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:hover:scale-100"
              >
                {loading ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                    <span className="text-white">Searching</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4 text-white" />
                    <span className="text-white">Search</span>
                  </>
                )}
              </Button>
            </div>

            {/* Advanced Filters Toggle */}
            <div className="max-w-4xl">
              <Button
                onClick={() => setShowFilters(!showFilters)}
                variant="ghost"
                className="group h-10 gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-all"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Advanced Filters
                {hasActiveFilters && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-xs text-white">
                    {[searchType !== 'ALL', category, sortOrder !== 'RELEVANCE'].filter(Boolean).length}
                  </span>
                )}
                {showFilters ? (
                  <ChevronUp className="h-4 w-4 transition-transform" />
                ) : (
                  <ChevronDown className="h-4 w-4 transition-transform" />
                )}
              </Button>

              {/* Filters Card - Collapsible */}
              {showFilters && (
                <Card className="mt-3 border border-indigo-100 bg-white/80 backdrop-blur-sm p-5 shadow-lg animate-in slide-in-from-top-2 duration-300">
                  <div className="space-y-4">
                    {/* Filters Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {/* Search Type Filter */}
                      <div className="space-y-2">
                        <label className="text-sm text-gray-600 font-medium">Search in</label>
                        <Select value={searchType} onValueChange={setSearchType}>
                          <SelectTrigger className="w-full h-10 border-indigo-200 bg-white text-sm rounded-lg text-gray-900">
                            <SelectValue className="text-gray-900" />
                          </SelectTrigger>
                          <SelectContent className="bg-white border-indigo-100 rounded-lg">
                            <SelectItem value="ALL" className="text-gray-900">All Fields</SelectItem>
                            <SelectItem value="TITLE" className="text-gray-900">Title</SelectItem>
                            <SelectItem value="AUTHOR" className="text-gray-900">Author</SelectItem>
                            <SelectItem value="ISBN" className="text-gray-900">ISBN</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Category Filter */}
                      <div className="space-y-2">
                        <label className="text-sm text-gray-600 font-medium">Category</label>
                        <Select value={category} onValueChange={setCategory}>
                          <SelectTrigger className="w-full h-10 border-indigo-200 bg-white text-sm rounded-lg text-gray-900">
                            <SelectValue placeholder="All Categories" className="text-gray-900" />
                          </SelectTrigger>
                          <SelectContent className="bg-white border-indigo-100 rounded-lg">
                            <SelectItem value="fiction" className="text-gray-900">Fiction</SelectItem>
                            <SelectItem value="computers" className="text-gray-900">Computers</SelectItem>
                            <SelectItem value="business" className="text-gray-900">Business</SelectItem>
                            <SelectItem value="science" className="text-gray-900">Science</SelectItem>
                            <SelectItem value="history" className="text-gray-900">History</SelectItem>
                            <SelectItem value="biography" className="text-gray-900">Biography</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Sort Order */}
                      <div className="space-y-2">
                        <label className="text-sm text-gray-600 font-medium">Sort by</label>
                        <Select value={sortOrder} onValueChange={setSortOrder}>
                          <SelectTrigger className="w-full h-10 border-indigo-200 bg-white text-sm rounded-lg text-gray-900">
                            <SelectValue className="text-gray-900" />
                          </SelectTrigger>
                          <SelectContent className="bg-white border-indigo-100 rounded-lg">
                            <SelectItem value="RELEVANCE" className="text-gray-900">Relevance</SelectItem>
                            <SelectItem value="NEWEST" className="text-gray-900">Newest First</SelectItem>
                            <SelectItem value="OLDEST" className="text-gray-900">Oldest First</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Active Filters & Reset */}
                    {hasActiveFilters && (
                      <div className="flex items-center justify-between pt-3 border-t border-indigo-100">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-gray-600 font-medium">Active filters:</span>
                          {searchType !== 'ALL' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-3 py-1 text-xs font-medium text-indigo-700">
                              {searchType}
                              <X className="h-3 w-3 cursor-pointer hover:text-indigo-900" onClick={() => setSearchType('ALL')} />
                            </span>
                          )}
                          {category && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700">
                              {category}
                              <X className="h-3 w-3 cursor-pointer hover:text-purple-900" onClick={() => setCategory('')} />
                            </span>
                          )}
                          {sortOrder !== 'RELEVANCE' && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-3 py-1 text-xs font-medium text-pink-700">
                              {sortOrder}
                              <X className="h-3 w-3 cursor-pointer hover:text-pink-900" onClick={() => setSortOrder('RELEVANCE')} />
                            </span>
                          )}
                        </div>
                        <Button
                          onClick={handleResetFilters}
                          variant="ghost"
                          className="h-9 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 text-sm font-medium rounded-lg"
                        >
                          Reset All
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              )}
            </div>
          </div>
        </section>

        {/* Results Section */}
        <section className="relative px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-8">
            
            {/* Error */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {/* Results Count */}
            {hasSearched && !loading && !error && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-600">
                  {totalElements > 0 ? (
                    <>
                      Found <span className="font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">{totalElements.toLocaleString()}</span> results
                      {query && <> for "<span className="font-medium text-gray-900">{query}</span>"</>}
                    </>
                  ) : (
                    <>No books found for "{query}"</>
                  )}
                </p>
                {totalElements > 0 && (
                  <p className="text-xs text-gray-500">
                    Page {currentPage + 1} of {totalPages}
                  </p>
                )}
              </div>
            )}

            {/* Loading */}
            {loading && (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="relative mb-4 h-16 w-16">
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-100"></div>
                  <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600"></div>
                </div>
                <p className="text-sm text-gray-600">Searching books...</p>
              </div>
            )}

            {/* Results Grid */}
            {!loading && books.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {books.map((book) => (
                    <Card
                      key={book.googleBooksId}
                      className="group cursor-pointer overflow-hidden border border-indigo-100 bg-white/80 backdrop-blur-sm p-3 transition-all duration-300 hover:scale-105 hover:shadow-xl hover:border-indigo-300"
                      onClick={() => handleBookClick(book.googleBooksId)}
                    >
                      {/* Cover */}
                      <div className="mb-3 aspect-[2/3] overflow-hidden rounded-lg bg-gradient-to-br from-indigo-50 to-purple-50">
                        {book.coverImage ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <BookOpen className="h-12 w-12 text-indigo-300" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="space-y-1">
                        <h3 className="min-h-[2.5rem] text-sm font-semibold leading-tight text-gray-900 line-clamp-2">
                          {book.title}
                        </h3>
                        {book.authors && book.authors.length > 0 && (
                          <p className="text-xs text-gray-600 line-clamp-1">
                            {book.authors.slice(0, 2).join(', ')}
                          </p>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-4 pt-4">
                    <Button
                      onClick={handlePrevPage}
                      disabled={currentPage === 0}
                      variant="outline"
                      className="h-11 gap-2 rounded-lg border-2 border-indigo-200 bg-white px-6 font-semibold text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 disabled:opacity-30 transition-all"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                      Previous
                    </Button>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <span>Page</span>
                      <span className="font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">{currentPage + 1}</span>
                      <span>of</span>
                      <span className="font-semibold text-gray-900">{totalPages}</span>
                    </div>

                    <Button
                      onClick={handleNextPage}
                      disabled={currentPage >= totalPages - 1}
                      variant="outline"
                      className="h-11 gap-2 rounded-lg border-2 border-indigo-200 bg-white px-6 font-semibold text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 disabled:opacity-30 transition-all"
                    >
                      Next
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Button>
                  </div>
                )}
              </>
            )}

            {/* Empty State */}
            {!loading && hasSearched && books.length === 0 && !error && (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-100">
                  <Search className="h-10 w-10 text-indigo-400" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-gray-900">No books found</h3>
                <p className="max-w-md text-center text-sm text-gray-600">
                  Try adjusting your filters or searching with different keywords
                </p>
              </div>
            )}

            {/* Initial State */}
            {!loading && !hasSearched && (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-lg shadow-indigo-500/25">
                  <BookOpen className="h-12 w-12 text-white" />
                </div>
                <h3 className="mb-2 text-2xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  Start exploring
                </h3>
                <p className="max-w-md text-center text-sm text-gray-700">
                  Search for your next favorite book using our advanced filters
                </p>
              </div>
            )}

          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default BookSearch;