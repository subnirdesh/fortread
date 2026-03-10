import React, { useState } from 'react';
import { Star, Trash2, ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import libraryService from '@/services/libraryService';

const READING_STATUSES = [
  { value: 'WANT_TO_READ', label: 'Want to Read' },
  { value: 'READING', label: 'Currently Reading' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'DNF', label: 'Did Not Finish' },
];

const SavedBookCard = ({ book, onUpdate, onDelete }) => {
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStatusChange = async (newStatus) => {
    setIsUpdating(true);
    try {
      const response = await libraryService.updateSavedBook(book.googleBooksId, {
        readingStatus: newStatus,
      });
      toast.success("Reading status updated successfully");
      if (onUpdate) onUpdate(response.data);
    } catch (error) {
      toast.error("Failed to update status");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    try {
      await libraryService.unsaveBook(book.googleBooksId);
      toast.success("Book removed from your library");
      if (onDelete) onDelete(book.googleBooksId);
    } catch (error) {
      toast.error("Failed to remove book");
    }
  };

  return (
    <Card className="bg-white/80 backdrop-blur-sm border border-indigo-100 hover:border-indigo-300 hover:shadow-xl transition-all duration-300">
      <CardContent className="p-4">
        <div className="flex gap-4">

          {/* Book Cover */}
          <img
            src={book.coverImage || '/placeholder-book.png'}
            alt={book.title}
            className="w-24 h-36 object-cover rounded-lg shadow-sm"
          />

          {/* Book Info */}
          <div className="flex-1 flex flex-col">

            <h3 className="font-semibold text-lg text-gray-900 mb-1 line-clamp-2">
              {book.title}
            </h3>

            <p className="text-sm text-gray-600 mb-3">
              {book.authors?.join(', ') || 'Unknown Author'}
            </p>

            {/* Reading Status */}
            <div className="mb-3">
              <Select
                value={book.readingStatus}
                onValueChange={handleStatusChange}
                disabled={isUpdating}
              >
                <SelectTrigger className="w-[200px] bg-white border-indigo-200 text-gray-900">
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

            {/* Reading Progress */}
            {book.readingProgress && book.readingProgress > 0 && (
              <div className="mb-3">
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Progress</span>
                  <span>{book.readingProgress}%</span>
                </div>
                <Progress value={book.readingProgress} className="bg-indigo-100" />
              </div>
            )}

            {/* Rating */}
            {book.rating && (
              <div className="flex items-center gap-1 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < book.rating
                        ? 'text-yellow-500 fill-yellow-500'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Notes Preview */}
            {book.notes && (
              <p className="text-sm text-gray-600 line-clamp-2 mb-3">
                "{book.notes}"
              </p>
            )}

            {/* Actions */}
            <div className="flex gap-3 mt-auto">

              <Button
                variant="link"
                size="sm"
                className="p-0 h-auto text-indigo-600 hover:text-indigo-700"
                onClick={() => window.location.href = `/books/${book.googleBooksId}`}
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                View Details
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto text-red-500 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Remove
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Remove book from library?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This will remove "{book.title}" from your library. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>
                      Remove
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

            </div>

          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SavedBookCard;