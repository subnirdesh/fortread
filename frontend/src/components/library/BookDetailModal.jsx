import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { 
  BookmarkPlus, BookmarkCheck, Star, Calendar, 
  BookOpen, Globe, Users, Loader2, Edit3, Trash2 
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import bookService from '@/services/bookSearchService';
import libraryService from '@/services/libraryService';

const READING_STATUSES = [
  { value: 'WANT_TO_READ', label: 'Want to Read' },
  { value: 'READING', label: 'Currently Reading' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'DNF', label: 'Did Not Finish' },
];

const BookDetailModal = ({ googleBooksId, isOpen, onOpenChange, onLibraryChange }) => {
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [savedBookData, setSavedBookData] = useState(null);
  const [savingBook, setSavingBook] = useState(false);
  const [editFormData, setEditFormData] = useState({
    readingStatus: 'WANT_TO_READ',
    notes: '',
    currentPage: '',
    rating: '',
  });

  useEffect(() => {
    if (googleBooksId && isOpen) {
      fetchData();
    }
  }, [googleBooksId, isOpen]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const bookData = await bookService.getBookDetails(googleBooksId);
      setBook(bookData);
      
      const savedStatus = await libraryService.isBookSaved(googleBooksId);
      setIsSaved(savedStatus.data);
      
      if (savedStatus.data) {
        const saved = await libraryService.getSavedBook(googleBooksId);
        setSavedBookData(saved.data);
        setEditFormData({
          readingStatus: saved.data.readingStatus || 'WANT_TO_READ',
          notes: saved.data.notes || '',
          currentPage: saved.data.currentPage || '',
          rating: saved.data.rating || '',
        });
      }
    } catch (err) {
      toast.error("Failed to load book details");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSavingBook(true);
    try {
      await libraryService.saveBook(googleBooksId, book, { initialStatus: 'WANT_TO_READ' });
      setIsSaved(true);
      toast.success('Added to library');
      fetchData();
      if (onLibraryChange) onLibraryChange();
    } catch (error) {
      toast.error('Failed to save book');
    } finally {
      setSavingBook(false);
    }
  };

  const handleUpdate = async (e) => {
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
      toast.success('Updated successfully');
      fetchData();
      if (onLibraryChange) onLibraryChange();
    } catch (error) {
      toast.error('Update failed');
    } finally {
      setSavingBook(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      {/* 
        BUG FIX: bg-[#f5f0e8] forces the cream background, fixing the black card issue. 
        text-[#1a1612] ensures text defaults to ink.
      */}
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-[#f5f0e8] border border-[rgba(26,22,18,0.1)] text-[#1a1612] font-['DM_Sans'] shadow-2xl">
        <DialogHeader className="hidden">
          <DialogTitle>Book Details</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#c0614a]" />
          </div>
        ) : book && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
            
            {/* Left Column: Cover & Actions */}
            <div className="space-y-6">
              <div className="aspect-[2/3] rounded-sm overflow-hidden border-l-[6px] border-[#c0614a] shadow-[4px_6px_24px_rgba(26,22,18,0.18)]">
                {book.coverImage ? (
                  <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-[#1a1612] flex items-center justify-center">
                    <BookOpen className="h-12 w-12 text-[#c0614a]" />
                  </div>
                )}
              </div>
              
              {!isSaved ? (
                <Button 
                  onClick={handleSave} 
                  disabled={savingBook} 
                  className="w-full bg-[#c0614a] hover:bg-[#a04e3b] text-white font-medium rounded shadow-[0_4px_20px_rgba(192,97,74,0.28)] transition-all hover:-translate-y-[2px]"
                >
                  {savingBook ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BookmarkPlus className="mr-2 h-4 w-4" />}
                  Add to Library
                </Button>
              ) : (
                <div className="p-5 bg-[#ede6d6] rounded border border-[rgba(26,22,18,0.1)] space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="bg-[#f5f0e8] text-[#1a1612] border-[rgba(26,22,18,0.1)] font-medium">
                      {editFormData.readingStatus.replace(/_/g, ' ')}
                    </Badge>
                    <span className="text-sm font-bold text-[#c0614a]">{savedBookData?.readingProgress || 0}%</span>
                  </div>
                  <Progress 
                    value={savedBookData?.readingProgress || 0} 
                    className="h-2 bg-[rgba(26,22,18,0.05)] [&>div]:bg-[#c0614a]" 
                  />
                </div>
              )}
            </div>

            {/* Right Column: Info & Edit Form */}
            <div className="md:col-span-2 space-y-6">
              <div>
                <p className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#7a6e62] mb-2">
                  {book.categories?.[0] || 'Book Detail'}
                </p>
                <h2 className="font-['Playfair_Display'] text-4xl font-bold text-[#1a1612] leading-tight mb-2">
                  {book.title}
                </h2>
                <p className="text-[#c0614a] text-lg font-medium italic font-['Playfair_Display']">
                  by {book.authors?.join(', ')}
                </p>
              </div>

              {isSaved ? (
                <form onSubmit={handleUpdate} className="grid grid-cols-2 gap-5 bg-[#ede6d6] border border-[rgba(26,22,18,0.1)] p-6 rounded">
                   <div className="col-span-2">
                     <Label className="text-[#3d352d] font-semibold mb-2 block">Your Notes</Label>
                     <Textarea 
                      value={editFormData.notes} 
                      onChange={e => setEditFormData({...editFormData, notes: e.target.value})}
                      className="bg-[#f5f0e8] border-[rgba(26,22,18,0.1)] text-[#1a1612] placeholder:text-[#7a6e62] focus-visible:ring-[#c0614a]"
                      placeholder="Jot down your thoughts..."
                     />
                   </div>
                   
                   <div>
                     <Label className="text-[#3d352d] font-semibold mb-2 block">Reading Status</Label>
                     <Select value={editFormData.readingStatus} onValueChange={v => setEditFormData({...editFormData, readingStatus: v})}>
                        <SelectTrigger className="bg-[#f5f0e8] border-[rgba(26,22,18,0.1)] text-[#1a1612]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#f5f0e8] border-[rgba(26,22,18,0.1)] text-[#1a1612]">
                          {READING_STATUSES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                        </SelectContent>
                     </Select>
                   </div>

                   <div className="flex items-end">
                     <Button 
                      type="submit" 
                      disabled={savingBook} 
                      className="w-full bg-[#1a1612] hover:bg-[#c0614a] text-white transition-colors"
                     >
                       {savingBook ? 'Saving...' : 'Update Progress'}
                     </Button>
                   </div>
                </form>
              ) : (
                <div 
                  className="prose prose-sm max-h-56 overflow-y-auto text-[#3d352d] font-light leading-relaxed scrollbar-thin scrollbar-thumb-[rgba(26,22,18,0.2)]" 
                  dangerouslySetInnerHTML={{ __html: book.description || 'No description available.' }} 
                />
              )}
              
              <div className="grid grid-cols-3 gap-4 text-sm pt-6 border-t border-[rgba(26,22,18,0.1)]">
                <div><span className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#7a6e62]">Pages</span> <span className="font-semibold text-[#1a1612]">{book.pageCount || 'Unknown'}</span></div>
                <div><span className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#7a6e62]">Published</span> <span className="font-semibold text-[#1a1612]">{book.publishedDate || 'Unknown'}</span></div>
                <div><span className="block text-[11px] font-medium tracking-[0.1em] uppercase text-[#7a6e62]">Rating</span> <span className="font-semibold text-[#1a1612]">{book.averageRating ? `${book.averageRating}/5` : 'Unrated'}</span></div>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default BookDetailModal;