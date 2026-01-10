import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowLeft, BookmarkPlus, Star, Calendar, BookOpen, Globe, Users } from 'lucide-react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import bookService from '../services/bookSearchService';

/**
 * Book Detail Page
 * Shows detailed information about a single book
 */
const BookDetail = () => {
  const { googleBooksId } = useParams();
  const navigate = useNavigate();
  
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
  }, [googleBooksId]);

  const formatAuthors = (authors) => {
    if (!authors || authors.length === 0) return 'Unknown Author';
    if (authors.length === 1) return authors[0];
    if (authors.length === 2) return authors.join(' and ');
    return `${authors.slice(0, -1).join(', ')}, and ${authors[authors.length - 1]}`;
  };

  const formatPageCount = (count) => {
    if (!count) return null;
    return `${count} pages`;
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="relative mx-auto mb-4 h-16 w-16">
              <div className="absolute inset-0 rounded-full border-4 border-indigo-100"></div>
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-indigo-600"></div>
            </div>
            <p className="text-sm text-gray-600">Loading book details...</p>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !book) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <div className="flex flex-1 flex-col items-center justify-center py-20 px-4">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-red-100 to-red-200">
            <svg className="h-10 w-10 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="mb-2 text-xl font-semibold text-gray-900">Failed to load book</h3>
          <p className="mb-6 text-sm text-gray-600">{error || 'Something went wrong'}</p>
          <Button
            onClick={() => navigate(-1)}
            variant="outline"
            className="h-11 gap-2 rounded-lg border-2 border-indigo-200 bg-white px-6 font-semibold text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  // Main content
  return (
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      <Header />

      <main className="flex-1">
        {/* Hero Section with Gradient Background */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-8 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            <Button
              onClick={() => navigate(-1)}
              variant="ghost"
              className="mb-6 gap-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold rounded-lg transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Search
            </Button>
          </div>
        </section>

        {/* Content Section */}
        <section className="relative px-4 pb-20 -mt-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              
              {/* Left Column - Book Cover & Actions */}
              <div className="md:col-span-1">
                <div className="md:sticky md:top-24">
                  <Card className="border border-indigo-100 bg-white/80 backdrop-blur-sm p-6 shadow-lg">
                    {/* Cover Image */}
                    <div className="mb-6 aspect-[2/3] overflow-hidden rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50 shadow-md">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <BookOpen className="h-20 w-20 text-indigo-300" />
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <Button
                      className="group mb-4 w-full gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 hover:scale-105 transition-all duration-300"
                      disabled
                    >
                      <BookmarkPlus className="h-4 w-4" />
                      Save to Library
                    </Button>

                    {/* Metadata */}
                    <div className="space-y-4 border-t border-indigo-100 pt-4">
                      {book.publisher && (
                        <div>
                          <p className="mb-1 text-xs font-medium text-gray-500">Publisher</p>
                          <p className="text-sm text-gray-900">{book.publisher}</p>
                        </div>
                      )}
                      {book.publishedDate && (
                        <div className="flex items-start gap-2">
                          <Calendar className="mt-0.5 h-4 w-4 text-indigo-500" />
                          <div>
                            <p className="mb-1 text-xs font-medium text-gray-500">Published</p>
                            <p className="text-sm text-gray-900">{book.publishedDate}</p>
                          </div>
                        </div>
                      )}
                      {book.pageCount && (
                        <div className="flex items-start gap-2">
                          <BookOpen className="mt-0.5 h-4 w-4 text-purple-500" />
                          <div>
                            <p className="mb-1 text-xs font-medium text-gray-500">Pages</p>
                            <p className="text-sm text-gray-900">{formatPageCount(book.pageCount)}</p>
                          </div>
                        </div>
                      )}
                      {book.isbn && (
                        <div>
                          <p className="mb-1 text-xs font-medium text-gray-500">ISBN</p>
                          <p className="font-mono text-xs text-gray-900">{book.isbn}</p>
                        </div>
                      )}
                    </div>
                  </Card>
                </div>
              </div>

              {/* Right Column - Book Details */}
              <div className="md:col-span-2 space-y-6">
                
                {/* Title and Author */}
                <div>
                  <h1 className="mb-3 text-4xl font-bold leading-tight text-gray-900 sm:text-5xl">
                    {book.title}
                  </h1>
                  {book.authors && book.authors.length > 0 && (
                    <p className="text-xl text-gray-700">
                      by <span className="font-semibold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">{formatAuthors(book.authors)}</span>
                    </p>
                  )}
                </div>

                {/* Rating */}
                {book.averageRating && (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-5 w-5 ${
                            i < Math.floor(book.averageRating)
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-lg font-semibold text-gray-900">{book.averageRating}</span>
                    {book.ratingsCount && (
                      <span className="text-sm text-gray-500">
                        ({book.ratingsCount.toLocaleString()} ratings)
                      </span>
                    )}
                  </div>
                )}

                {/* Categories */}
                {book.categories && book.categories.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {book.categories.map((category, index) => (
                      <span
                        key={index}
                        className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-medium text-indigo-700"
                      >
                        {category}
                      </span>
                    ))}
                  </div>
                )}

                {/* Description */}
                {book.description && (
                  <Card className="border border-indigo-100 bg-white/80 backdrop-blur-sm p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-semibold text-gray-900">About this book</h2>
                    <div 
                      className="prose prose-sm max-w-none text-gray-700 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: book.description }}
                    />
                  </Card>
                )}

                {/* Additional Details */}
                <Card className="border border-indigo-100 bg-white/80 backdrop-blur-sm p-6 shadow-sm">
                  <h2 className="mb-4 text-lg font-semibold text-gray-900">Additional Details</h2>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {book.language && (
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 p-2 shadow-sm">
                          <Globe className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <p className="mb-1 text-xs font-medium text-gray-500">Language</p>
                          <p className="text-sm font-semibold text-gray-900">{book.language.toUpperCase()}</p>
                        </div>
                      </div>
                    )}
                    {book.ratingsCount && (
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-2 shadow-sm">
                          <Users className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          <p className="mb-1 text-xs font-medium text-gray-500">Readers</p>
                          <p className="text-sm font-semibold text-gray-900">{book.ratingsCount.toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default BookDetail;