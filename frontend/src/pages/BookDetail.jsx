import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  ArrowLeft, 
  BookmarkPlus, 
  BookmarkCheck,
  Star, 
  Calendar, 
  BookOpen, 
  Globe, 
  Users,
  Loader2,
  Edit3,
  Trash2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import bookService from '../services/bookSearchService';
import libraryService from '../services/libraryService';

const READING_STATUSES = [
  { value: 'WANT_TO_READ', label: 'Want to Read', variant: 'secondary' },
  { value: 'READING', label: 'Currently Reading', variant: 'default' },
  { value: 'COMPLETED', label: 'Completed', variant: 'success' },
  { value: 'ON_HOLD', label: 'On Hold', variant: 'warning' },
  { value: 'DNF', label: 'Did Not Finish', variant: 'destructive' },
];

/**
 * Book Detail Page with Library Integration
 */
const BookDetail = () => {
  const { googleBooksId } = useParams();
  const navigate = useNavigate();
  
  // Book data
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Library state
  const [isSaved, setIsSaved] = useState(false);
  const [savedBookData, setSavedBookData] = useState(null);
  const [savingBook, setSavingBook] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  
  // Edit dialog state
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    readingStatus: 'WANT_TO_READ',
    notes: '',
    currentPage: '',
    rating: '',
  });

  useEffect(() => {
    fetchBookDetails();
  }, [googleBooksId]);

  useEffect(() => {
    if (book) {
      checkIfSaved();
    }
  }, [book]);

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

  const checkIfSaved = async () => {
    // Don't check if user is not logged in
    const token = localStorage.getItem('accessToken');
    if (!token) {
      console.log('No auth token, skipping saved status check');
      setCheckingStatus(false);
      setIsSaved(false);
      return;
    }

    setCheckingStatus(true);
    try {
      console.log('Checking if book is saved...');
      const response = await libraryService.isBookSaved(googleBooksId);
      console.log('isBookSaved response:', response);
      setIsSaved(response.data);
      
      if (response.data) {
        const savedBook = await libraryService.getSavedBook(googleBooksId);
        setSavedBookData(savedBook.data);
        setEditFormData({
          readingStatus: savedBook.data.readingStatus || 'WANT_TO_READ',
          notes: savedBook.data.notes || '',
          currentPage: savedBook.data.currentPage || '',
          rating: savedBook.data.rating || '',
        });
      }
    } catch (error) {
      console.error('Error checking saved status:', error);
      console.error('Error details:', error.response);
      // Set to false on error so button becomes clickable
      setIsSaved(false);
      setSavedBookData(null);
    } finally {
      setCheckingStatus(false); // Always set to false
      console.log('Check complete. isSaved:', isSaved, 'checkingStatus: false');
    }
  };

  const handleSaveBook = async () => {
    console.log('handleSaveBook called!');
    console.log('Book ID:', googleBooksId);
    
    setSavingBook(true);
    try {
      console.log('Calling libraryService.saveBook...');
      const response = await libraryService.saveBook(googleBooksId,
        book,
         {
        initialStatus: 'WANT_TO_READ'
      });
      console.log('Save response:', response);
      
      setIsSaved(true);
      toast.success('Book added to your library');
      await checkIfSaved();
    } catch (error) {
      console.error('Error saving book:', error);
      console.error('Error response:', error.response);
      toast.error(error.response?.data?.message || 'Failed to save book');
    } finally {
      setSavingBook(false);
    }
  };

  const handleUnsaveBook = async () => {
    setSavingBook(true);
    try {
      await libraryService.unsaveBook(googleBooksId);
      setIsSaved(false);
      setSavedBookData(null);
      toast.success('Book removed from library');
    } catch (error) {
      toast.error('Failed to remove book');
    } finally {
      setSavingBook(false);
    }
  };

  const handleUpdateBook = async (e) => {
    e.preventDefault();
    setSavingBook(true);
    
    try {
      const updateData = {
        readingStatus: editFormData.readingStatus,
        notes: editFormData.notes || null,
        currentPage: editFormData.currentPage ? parseInt(editFormData.currentPage) : null,
        rating: editFormData.rating ? parseInt(editFormData.rating) : null,
      };

      await libraryService.updateSavedBook(googleBooksId, updateData);
      toast.success('Book updated successfully');
      setEditDialogOpen(false);
      await checkIfSaved();
    } catch (error) {
      toast.error('Failed to update book');
    } finally {
      setSavingBook(false);
    }
  };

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

  const getStatusBadgeVariant = (status) => {
    const statusObj = READING_STATUSES.find(s => s.value === status);
    return statusObj?.variant || 'secondary';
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
        {/* Hero Section */}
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
                    {checkingStatus ? (
                      <Button
                        className="w-full gap-2 rounded-xl mb-4"
                        disabled
                      >
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Checking status...
                      </Button>
                    ) : !isSaved ? (
                      <Button
                        onClick={handleSaveBook}
                        disabled={savingBook}
                        className="group mb-4 w-full gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 font-semibold text-white shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 hover:scale-105 transition-all duration-300"
                      >
                        {savingBook ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-4 w-4" />
                            Save to Library
                          </>
                        )}
                      </Button>
                    ) : (
                      <div className="space-y-3 mb-4">
                        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
                          <BookmarkCheck className="h-5 w-5 text-green-600" />
                          <span className="text-sm font-semibold text-green-700">
                            In Your Library
                          </span>
                        </div>
                        
                        <div className="flex gap-2">
                          <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                            <DialogTrigger asChild>
                              <Button
                                variant="outline"
                                className="flex-1 gap-2 rounded-xl border-indigo-200 hover:bg-indigo-50"
                              >
                                <Edit3 className="h-4 w-4" />
                                Edit
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader>
                                <DialogTitle>Update Book Details</DialogTitle>
                                <DialogDescription>
                                  Update your reading progress and notes
                                </DialogDescription>
                              </DialogHeader>
                              
                              <form onSubmit={handleUpdateBook} className="space-y-4">
                                {/* Reading Status */}
                                <div>
                                  <Label htmlFor="status">Reading Status</Label>
                                  <Select
                                    value={editFormData.readingStatus}
                                    onValueChange={(value) => 
                                      setEditFormData({ ...editFormData, readingStatus: value })
                                    }
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {READING_STATUSES.map(status => (
                                        <SelectItem key={status.value} value={status.value}>
                                          {status.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>

                                {/* Current Page */}
                                <div>
                                  <Label htmlFor="currentPage">
                                    Current Page {book.pageCount && `(of ${book.pageCount})`}
                                  </Label>
                                  <Input
                                    id="currentPage"
                                    type="number"
                                    min="0"
                                    max={book.pageCount || undefined}
                                    value={editFormData.currentPage}
                                    onChange={(e) => 
                                      setEditFormData({ ...editFormData, currentPage: e.target.value })
                                    }
                                    placeholder="Enter current page"
                                    className="mt-1"
                                  />
                                </div>

                                {/* Rating */}
                                <div>
                                  <Label htmlFor="rating">Your Rating (1-5)</Label>
                                  <Select
                                    value={editFormData.rating}
                                    onValueChange={(value) => 
                                      setEditFormData({ ...editFormData, rating: value })
                                    }
                                  >
                                    <SelectTrigger className="mt-1">
                                      <SelectValue placeholder="Select rating" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="">No rating</SelectItem>
                                      <SelectItem value="1">⭐ 1 Star</SelectItem>
                                      <SelectItem value="2">⭐⭐ 2 Stars</SelectItem>
                                      <SelectItem value="3">⭐⭐⭐ 3 Stars</SelectItem>
                                      <SelectItem value="4">⭐⭐⭐⭐ 4 Stars</SelectItem>
                                      <SelectItem value="5">⭐⭐⭐⭐⭐ 5 Stars</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>

                                {/* Notes */}
                                <div>
                                  <Label htmlFor="notes">Notes</Label>
                                  <Textarea
                                    id="notes"
                                    value={editFormData.notes}
                                    onChange={(e) => 
                                      setEditFormData({ ...editFormData, notes: e.target.value })
                                    }
                                    placeholder="Your thoughts about this book..."
                                    className="mt-1 min-h-[100px]"
                                    maxLength={2000}
                                  />
                                  <p className="text-xs text-muted-foreground mt-1">
                                    {editFormData.notes.length}/2000 characters
                                  </p>
                                </div>

                                <div className="flex gap-2 pt-4">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setEditDialogOpen(false)}
                                    className="flex-1"
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="submit"
                                    disabled={savingBook}
                                    className="flex-1"
                                  >
                                    {savingBook ? (
                                      <>
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                        Saving...
                                      </>
                                    ) : (
                                      'Save Changes'
                                    )}
                                  </Button>
                                </div>
                              </form>
                            </DialogContent>
                          </Dialog>
                          
                          <Button
                            onClick={handleUnsaveBook}
                            disabled={savingBook}
                            variant="outline"
                            className="gap-2 rounded-xl border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Saved Book Info */}
                    {isSaved && savedBookData && (
                      <div className="space-y-4 border-t border-indigo-100 pt-4 mb-4">
                        {/* Reading Status */}
                        <div>
                          <p className="mb-2 text-xs font-medium text-gray-500">Status</p>
                          <Badge variant={getStatusBadgeVariant(savedBookData.readingStatus)}>
                            {READING_STATUSES.find(s => s.value === savedBookData.readingStatus)?.label}
                          </Badge>
                        </div>

                        {/* Reading Progress */}
                        {savedBookData.readingProgress > 0 && (
                          <div>
                            <div className="flex justify-between mb-2">
                              <p className="text-xs font-medium text-gray-500">Progress</p>
                              <p className="text-xs font-semibold text-indigo-600">
                                {savedBookData.readingProgress}%
                              </p>
                            </div>
                            <Progress value={savedBookData.readingProgress} />
                            {savedBookData.currentPage && book.pageCount && (
                              <p className="text-xs text-gray-500 mt-1">
                                Page {savedBookData.currentPage} of {book.pageCount}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Your Rating */}
                        {savedBookData.rating && (
                          <div>
                            <p className="mb-2 text-xs font-medium text-gray-500">Your Rating</p>
                            <div className="flex items-center gap-1">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-4 w-4 ${
                                    i < savedBookData.rating
                                      ? 'fill-yellow-400 text-yellow-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Notes Preview */}
                        {savedBookData.notes && (
                          <div>
                            <p className="mb-2 text-xs font-medium text-gray-500">Your Notes</p>
                            <p className="text-sm text-gray-700 line-clamp-3">
                              {savedBookData.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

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