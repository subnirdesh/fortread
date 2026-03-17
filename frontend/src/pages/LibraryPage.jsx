import React, { useState, useEffect } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import LibraryStats from '../components/library/LibraryStats';
import SavedBookCard from '../components/library/SavedBookCard';
import libraryService from '../services/libraryService';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';

const LibraryPage = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadLibrary();
  }, [filter, page]);

  const loadLibrary = async () => {
    setLoading(true);
    try {
      const params = { page, size: 12 };

      if (filter !== 'ALL') {
        params.status = filter;
      }

      const response = await libraryService.getLibrary(params);
      setBooks(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Failed to load library:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookUpdate = (updatedBook) => {
    setBooks(books.map(b =>
      b.googleBooksId === updatedBook.googleBooksId ? updatedBook : b
    ));
  };

  const handleBookDelete = (googleBooksId) => {
    setBooks(books.filter(b => b.googleBooksId !== googleBooksId));
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">

      <Header />

      <main className="flex-1">

        <div className="container mx-auto px-4 py-8">

          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              My Library
            </h1>
            <p className="text-gray-600">
              Manage your book collection
            </p>
          </div>

          {/* Stats */}
          <LibraryStats />

          {/* Filter Tabs */}
          <Tabs
            value={filter}
            onValueChange={(value) => {
              setFilter(value);
              setPage(0);
            }}
            className="mb-6"
          >
            <TabsList className="bg-white border border-indigo-100">
              <TabsTrigger value="ALL">All Books</TabsTrigger>
              <TabsTrigger value="WANT_TO_READ">Want to Read</TabsTrigger>
              <TabsTrigger value="READING">Reading</TabsTrigger>
              <TabsTrigger value="COMPLETED">Completed</TabsTrigger>
              <TabsTrigger value="ON_HOLD">On Hold</TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Books Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-48 rounded-lg" />
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 text-lg mb-4">
                No books found
              </p>
              <Button onClick={() => window.location.href = '/books/search'}>
                Browse Books
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {books.map(book => (
                  <SavedBookCard
                    key={book.googleBooksId}
                    book={book}
                    onUpdate={handleBookUpdate}
                    onDelete={handleBookDelete}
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
                  >
                    Previous
                  </Button>

                  <span className="text-sm text-gray-600 px-4">
                    Page {page + 1} of {totalPages}
                  </span>

                  <Button
                    variant="outline"
                    onClick={() =>
                      setPage(p => Math.min(totalPages - 1, p + 1))
                    }
                    disabled={page === totalPages - 1}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}

        </div>

      </main>

      <Footer />

    </div>
  );
};

export default LibraryPage;