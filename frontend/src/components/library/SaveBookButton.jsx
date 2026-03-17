import React, { useState } from 'react';
import { Bookmark, BookmarkCheck, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import libraryService from '../services/libraryService';

const SaveBookButton = ({ googleBooksId, isSaved: initialSaved, onSaveChange, variant = "default" }) => {
  const [isSaved, setIsSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);

  const handleToggleSave = async () => {
    setLoading(true);
    try {
      if (isSaved) {
        await libraryService.unsaveBook(googleBooksId);
        setIsSaved(false);
        toast.success("Book removed from your library");
      } else {
        await libraryService.saveBook(googleBooksId, {
          initialStatus: 'WANT_TO_READ'
        });
        setIsSaved(true);
        toast.success("Book added to your library");
      }
      
      if (onSaveChange) {
        onSaveChange(!isSaved);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update library');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleToggleSave}
      disabled={loading}
      variant={isSaved ? "default" : variant}
      className="gap-2"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : isSaved ? (
        <BookmarkCheck className="h-4 w-4" />
      ) : (
        <Bookmark className="h-4 w-4" />
      )}
      <span>{isSaved ? 'Saved' : 'Save to Library'}</span>
    </Button>
  );
};

export default SaveBookButton;