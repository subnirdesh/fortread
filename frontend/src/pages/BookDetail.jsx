import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import bookService from '../services/bookSearchService';
import authService from '../services/authService';

/**
 * Book Detail Page
 * 
 * Shows detailed information about a single book
 * 
 * URL: /books/:googleBooksId
 */
const BookDetail = () => {
  const { googleBooksId } = useParams(); // Get ID from URL
  const navigate = useNavigate();
  
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Fetches book details when component mounts
   * 
   * 
   */
  useEffect(() => {
    const fetchBookDetails = async () => {
      setLoading(true);
      setError(null);

      try {
        const bookData = await bookService.getBookDetails(googleBooksId);
        setBook(bookData);
      } catch (err) {
        console.error('Error loading book:', err);
        setError('Failed to load book details');
      } finally {
        setLoading(false);
      }
    };

    fetchBookDetails();
  }, [googleBooksId]); // Re-running if ID changes

  /**
   * Formatting authors list
   */
  const formatAuthors = (authors) => {
    if (!authors || authors.length === 0) return 'Unknown Author';
    if (authors.length === 1) return authors[0];
    if (authors.length === 2) return authors.join(' and ');
    return `${authors.slice(0, -1).join(', ')}, and ${authors[authors.length - 1]}`;
  };

  /**
   * Formatting page count
   */
  const formatPageCount = (count) => {
    if (!count) return null;
    return `${count} pages`;
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-zinc-800"></div>
            <div className="absolute inset-0 rounded-full border-2 border-white border-t-transparent animate-spin"></div>
          </div>
          <p className="text-zinc-400">Loading book details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !book) {
    return (
      <div className="min-h-screen bg-[#0a0a0a]">
        <nav className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <h1 
                className="text-xl font-light text-white cursor-pointer"
                onClick={() => navigate('/dashboard')}
              >
                FortRead
              </h1>
            </div>
          </div>
        </nav>
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-light text-white mb-2">Failed to load book</h3>
          <p className="text-zinc-400 text-sm mb-6">{error || 'Something went wrong'}</p>
          <Button
            onClick={() => navigate(-1)}
            variant="outline"
            className="border-zinc-700 bg-zinc-800/50 hover:bg-zinc-800 text-white font-light"
          >
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  // Main content
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Navigation */}
      <nav className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Button
                onClick={() => navigate(-1)}
                variant="ghost"
                className="text-zinc-400 hover:text-white font-light"
              >
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </Button>
              <h1 
                className="text-xl font-light text-white cursor-pointer hover:text-zinc-300"
                onClick={() => navigate('/dashboard')}
              >
                FortRead
              </h1>
            </div>
            <Button
              onClick={authService.logout}
              variant="ghost"
              className="text-zinc-400 hover:text-white font-light"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left Column - Book Cover */}
          <div className="md:col-span-1">
            <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-4 sticky top-24">
              <div className="aspect-[2/3] bg-zinc-800 rounded-lg overflow-hidden mb-4">
                {book.coverImage ? (
                  <img
                    src={book.coverImage}
                    alt={book.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <svg
                      className="w-16 h-16 text-zinc-600"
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

              {/* Save Button - TODO */}
              <Button
                className="w-full bg-white text-black hover:bg-zinc-200 font-light mb-3"
                disabled
              >
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                Save to Library
              </Button>

              {/* Book Metadata */}
              <div className="space-y-3 text-sm">
                {book.publisher && (
                  <div>
                    <p className="text-zinc-500 text-xs mb-1">Publisher</p>
                    <p className="text-zinc-300">{book.publisher}</p>
                  </div>
                )}
                {book.publishedDate && (
                  <div>
                    <p className="text-zinc-500 text-xs mb-1">Published</p>
                    <p className="text-zinc-300">{book.publishedDate}</p>
                  </div>
                )}
                {book.pageCount && (
                  <div>
                    <p className="text-zinc-500 text-xs mb-1">Pages</p>
                    <p className="text-zinc-300">{formatPageCount(book.pageCount)}</p>
                  </div>
                )}
                {book.isbn && (
                  <div>
                    <p className="text-zinc-500 text-xs mb-1">ISBN</p>
                    <p className="text-zinc-300 font-mono text-xs">{book.isbn}</p>
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Right Column - Book Details */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Title and Author */}
            <div>
              <h1 className="text-4xl font-light text-white mb-3 leading-tight">
                {book.title}
              </h1>
              {book.authors && book.authors.length > 0 && (
                <p className="text-xl text-zinc-400 font-light">
                  by {formatAuthors(book.authors)}
                </p>
              )}
            </div>

            {/* Categories */}
            {book.categories && book.categories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {book.categories.map((category, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 text-xs bg-zinc-800 text-zinc-300 rounded-full border border-zinc-700"
                  >
                    {category}
                  </span>
                ))}
              </div>
            )}

            {/* Description */}
            {book.description && (
              <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-6">
                <h2 className="text-lg font-light text-white mb-3">Description</h2>
                <div 
                  className="text-zinc-300 text-sm leading-relaxed space-y-3"
                  dangerouslySetInnerHTML={{ __html: book.description }}
                />
              </Card>
            )}

            {/* Additional Info */}
            <Card className="border-zinc-800 bg-zinc-900/50 backdrop-blur-sm p-6">
              <h2 className="text-lg font-light text-white mb-4">Details</h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                {book.language && (
                  <div>
                    <p className="text-zinc-500 mb-1">Language</p>
                    <p className="text-zinc-300">{book.language.toUpperCase()}</p>
                  </div>
                )}
                {book.averageRating && (<div>
                    <p className="text-zinc-500 mb-1">Rating</p>
                    <p className="text-zinc-300">
                      {book.averageRating} ⭐
                      {book.ratingsCount && (
                        <span className="text-zinc-500 text-xs ml-1">
                          ({book.ratingsCount} ratings)
                        </span>
                      )}
                    </p>
                  </div>
                )}
              </div>
            </Card>
            </div>
        </div>
    </div>
    </div>
);
};


export default BookDetail;