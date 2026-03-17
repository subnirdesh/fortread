import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Loader2 } from 'lucide-react';
import fortService from '@/services/fortService';

const CreateFortDialog = ({ onFortCreated }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    displayName: '',
    description: '',
    fortType: 'GENERAL',
    isPrivate: false,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fortService.createFort(formData);
      toast.success('Fort created! Awaiting admin approval.');
      setOpen(false);
      setFormData({
        name: '',
        displayName: '',
        description: '',
        fortType: 'GENERAL',
        isPrivate: false,
      });
      if (onFortCreated) onFortCreated(response.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create fort');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white hover:shadow-lg hover:scale-105 font-semibold transition-all duration-300">
          <Plus className="h-5 w-5" />
          Create Fort
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
            Create a New Fort
          </DialogTitle>
          <DialogDescription>
            Build your community! Your fort will be reviewed by admins before going live.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {/* Fort Name */}
          <div>
            <Label htmlFor="name">Fort Name (URL)</Label>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-gray-500 font-mono">fort-</span>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="fantasy-books"
                pattern="^[a-z0-9\-]+$"
                required
                minLength={3}
                maxLength={30}
                className="flex-1"
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Lowercase letters, numbers, and hyphens only
            </p>
          </div>

          {/* Display Name */}
          <div>
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              placeholder="Fantasy Books"
              required
              minLength={3}
              maxLength={100}
              className="mt-1"
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Discuss epic fantasy novels, world-building, and magic systems..."
              required
              minLength={10}
              maxLength={500}
              className="mt-1 min-h-[100px]"
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.description.length}/500 characters
            </p>
          </div>

          {/* Fort Type */}
          <div>
            <Label htmlFor="fortType">Fort Type</Label>
            <Select
              value={formData.fortType}
              onValueChange={(value) => setFormData({ ...formData, fortType: value })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="GENERAL">General Discussion</SelectItem>
                <SelectItem value="GENRE">Genre-Based</SelectItem>
                <SelectItem value="BOOK">Book-Specific</SelectItem>
                <SelectItem value="TOPIC">Topic/Interest</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:shadow-lg"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                'Create Fort'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateFortDialog;