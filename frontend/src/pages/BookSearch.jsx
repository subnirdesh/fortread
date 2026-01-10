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
import bookService from '../services/bookSearchService';
import authService from '../services/authService';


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

  const navigate = useNavigate();

  /**
   * Perform search with current filters
   */
  const handleSearch = async (page = 0) => {
    // Validation
    if (!query.trim()) {
      setError('Please enter a search term');
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      // Build filters object
      const filters = {
        searchType: searchType,
        sortOrder: sortOrder
      };

      // Add category only if selected
      if (category) {
        filters.category = category;
      }

      // Call API with filters
      const results = await bookService.searchBooks(query, page, 12, filters);

      // Update state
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

  /**
   * Handle Enter key in search box
   */
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch(0);
    }
  };

  /**
   * Reset filters to defaults
   */
  const handleResetFilters = () => {
    setSearchType('ALL');
    setCategory('');
    setSortOrder('RELEVANCE');
  };

  /**
   * Navigate to next page
   */
  const handleNextPage = () => {
    if (currentPage < totalPages - 1) {
      handleSearch(currentPage + 1);
    }
  };

  /**
   * Navigate to previous page
   */
  const handlePrevPage = () => {
    if (currentPage > 0) {
      handleSearch(currentPage - 1);
    }
  };

  /**
   * Navigate to book detail page
   */
  const handleBookClick = (googleBooksId) => {
    navigate(`/books/${googleBooksId}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Navigation Bar */}
      <nav className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 
              className="text-xl font-light text-white cursor-pointer hover:text-zinc-300 transition"
              onClick={() => navigate('/dashboard')}
            >
              FortRead
            </h1>
            <div className="flex items-center gap-4">
              <Button
                onClick={() => navigate('/dashboard')}
                variant="ghost"
                className="text-zinc-400 hover:text-white font-light"
              >
                My Library
              </Button>
              <Button
                onClick={authService.logout}
                variant="ghost"
                className="text-zinc-400 hover:text-white font-light"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-8">
          
          {/* Search Header */}
          <div className="space-y-4">
            <div>
              <h2 className="text-4xl font-light text-white mb-2">Discover Books</h2>
              <p className="text-zinc-400 text-sm">
                Search millions of books with advanced filters
              </p>
            </div>

            {/* Search Bar */}
            <div className="flex gap-3 max-w-3xl">
              <Input
                type="text"
                placeholder="Search by title, author, ISBN..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500 h-12 text-base"
                disabled={loading}
              />
              <Button
                onClick={() => handleSearch(0)}
                disabled={loading || !query.trim()}
                className="bg-white text-black hover:bg-zinc-200 font-light h-12 px-8 disabled:opacity-50"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                    Searching...
                  </div>
                ) : (
                  'Search'
                )}
              </Button>
            </div>

            {/* Filters Row */}
            <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="text-sm text-zinc-400 font-light">Filters:</div>

                {/* Search Type Filter */}
                <div className="flex items-center gap-2">
                  <label className="text-sm text-zinc-500">Search in:</label>
                  <Select value={searchType} onValueChange={setSearchType}>
                    <SelectTrigger className="w-32 h-9 bg-zinc-800 border-zinc-700 text-white text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700">
                      <SelectItem value="ALL" className="text-white hover:bg-zinc-700">
                        All Fields
                      </SelectItem>
                      <SelectItem value="TITLE" className="text-white hover:bg-zinc-700">
                        Title
                      </SelectItem>
                      <SelectItem value="AUTHOR" className="text-white hover:bg-zinc-700">
                        Author
                      </SelectItem>
                      <SelectItem value="ISBN" className="text-white hover:bg-zinc-700">
                        ISBN
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Category Filter */}
                <div className="flex items-center gap-2">
                  <label className="text-sm text-zinc-500">Category:</label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="w-40 h-9 bg-zinc-800 border-zinc-700 text-white text-sm">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700">
                      <SelectItem value="fiction" className="text-white hover:bg-zinc-700">
                        Fiction
                      </SelectItem>
                      <SelectItem value="computers" className="text-white hover:bg-zinc-700">
                        Computers
                      </SelectItem>
                      <SelectItem value="business" className="text-white hover:bg-zinc-700">
                        Business
                      </SelectItem>
                      <SelectItem value="science" className="text-white hover:bg-zinc-700">
                        Science
                      </SelectItem>
                      <SelectItem value="history" className="text-white hover:bg-zinc-700">
                        History
                      </SelectItem>
                      <SelectItem value="biography" className="text-white hover:bg-zinc-700">
                        Biography
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Sort Order */}
                <div className="flex items-center gap-2">
                  <label className="text-sm text-zinc-500">Sort by:</label>
                  <Select value={sortOrder} onValueChange={setSortOrder}>
                    <SelectTrigger className="w-36 h-9 bg-zinc-800 border-zinc-700 text-white text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-800 border-zinc-700">
                      <SelectItem value="RELEVANCE" className="text-white hover:bg-zinc-700">
                        Relevance
                      </SelectItem>
                      <SelectItem value="NEWEST" className="text-white hover:bg-zinc-700">
                        Newest First
                      </SelectItem>
                      <SelectItem value="OLDEST" className="text-white hover:bg-zinc-700">
                        Oldest First
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Reset Filters Button */}
                {(searchType !== 'ALL' || category || sortOrder !== 'RELEVANCE') && (
                  <Button
                    onClick={handleResetFilters}
                    variant="ghost"
                    className="h-9 text-zinc-400 hover:text-white text-sm font-light"
                  >
                    Reset Filters
                  </Button>
                )}
              </div>
            </Card>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Results Count */}
          {hasSearched && !loading && !error && (
            <div className="flex items-center justify-between">
              <p className="text-zinc-400 text-sm">
                {totalElements > 0 ? (
                  <>
                    Found <span className="text-white font-medium">{totalElements.toLocaleString()}</span> results
                    {query && <> for "<span className="text-white">{query}</span>"</>}
                  </>
                ) : (
                  <>No books found for "{query}"</>
                )}
              </p>
              {totalElements > 0 && (
                <p className="text-zinc-500 text-xs">
                  Page {currentPage + 1} of {totalPages}
                </p>
              )}
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="relative w-16 h-16 mb-4">
                <div className="absolute inset-0 rounded-full border-2 border-zinc-800"></div>
                <div className="absolute inset-0 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
              </div>
              <p className="text-zinc-400 text-sm">Searching books...</p>
            </div>
          )}

          {/* Results Grid */}
          {!loading && books.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                {books.map((book) => (
                  <Card
                    key={book.googleBooksId}
                    className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-3 cursor-pointer hover:bg-zinc-800/70 transition-all duration-200 group"
                    onClick={() => handleBookClick(book.googleBooksId)}
                  >
                    {/* Book Cover */}
                    <div className="aspect-[2/3] mb-3 bg-zinc-800 rounded-md overflow-hidden">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg
                            className="w-12 h-12 text-zinc-600"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1}
                              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                            />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Book Info */}
                    <div className="space-y-1">
                      <h3 className="text-white text-sm font-light line-clamp-2 leading-tight min-h-[2.5rem]">
                        {book.title}
                      </h3>
                      {book.authors && book.authors.length > 0 && (
                        <p className="text-zinc-500 text-xs line-clamp-1">
                          {book.authors.slice(0, 2).join(', ')}
                        </p>
                      )}
                    </div>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 pt-4">
                  <Button
                    onClick={handlePrevPage}
                    disabled={currentPage === 0}
                    variant="outline"
                    className="border-zinc-700 bg-zinc-800/50 hover:bg-zinc-800 text-white font-light disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </Button>
                  
                  <div className="flex items-center gap-2 text-zinc-400 text-sm">
                    <span>Page</span>
                    <span className="text-white font-medium">{currentPage + 1}</span>
                    <span>of</span>
                    <span className="text-white font-medium">{totalPages}</span>
                  </div>

                  <Button
                    onClick={handleNextPage}
                    disabled={currentPage >= totalPages - 1}
                    variant="outline"
                    className="border-zinc-700 bg-zinc-800/50 hover:bg-zinc-800 text-white font-light disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Next
                    <svg className="w-4 h-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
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
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-light text-white mb-2">No books found</h3>
              <p className="text-zinc-400 text-sm text-center max-w-md">
                Try adjusting your filters or searching with different keywords
              </p>
            </div>
          )}

          {/* Initial State */}
          {!loading && !hasSearched && (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-20 h-20 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
                <svg
                  className="w-10 h-10 text-zinc-600"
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
              <h3 className="text-2xl font-light text-white mb-2">Start exploring</h3>
              <p className="text-zinc-400 text-sm text-center max-w-md">
                Search for your next favorite book using our advanced filters
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default BookSearch;

