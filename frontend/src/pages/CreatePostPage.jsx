import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import fortService from '../services/fortService';

const CreatePostPage = () => {
  const { fortName } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    googleBooksId: '',
    isAnonymous: false,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fortService.createPost(fortName, formData);
      toast.success('Post created successfully!');
      navigate(`/forts/posts/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="flex-1">
        {/* Header Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-8 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-4xl">
            <Button
              onClick={() => navigate(`/forts/${fortName}`)}
              variant="ghost"
              className="mb-4 gap-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold rounded-lg"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Fort
            </Button>

            <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Create a Post
            </h1>
            <p className="mt-2 text-gray-600">
              Share your thoughts with the community
            </p>
          </div>
        </section>

        {/* Form Section */}
        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            <Card className="border-indigo-100 bg-white/80 backdrop-blur-sm p-8 shadow-lg">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Title */}
                <div>
                  <Label htmlFor="title" className="text-base font-semibold">
                    Title
                  </Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="What's on your mind?"
                    required
                    minLength={3}
                    maxLength={300}
                    className="mt-2 h-12 rounded-xl border-2 border-indigo-200 focus:border-indigo-400"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {formData.title.length}/300 characters
                  </p>
                </div>

                {/* Content */}
                <div>
                  <Label htmlFor="content" className="text-base font-semibold">
                    Content
                  </Label>
                  <Textarea
                    id="content"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    placeholder="Share your thoughts, insights, or questions..."
                    required
                    minLength={1}
                    maxLength={40000}
                    className="mt-2 min-h-[300px] rounded-xl border-2 border-indigo-200 focus:border-indigo-400"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {formData.content.length}/40,000 characters
                  </p>
                </div>

                {/* Book Reference (Optional) */}
                <div>
                  <Label htmlFor="googleBooksId" className="text-base font-semibold flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-indigo-600" />
                    Book Reference (Optional)
                  </Label>
                  <Input
                    id="googleBooksId"
                    value={formData.googleBooksId}
                    onChange={(e) => setFormData({ ...formData, googleBooksId: e.target.value })}
                    placeholder="Google Books ID"
                    className="mt-2 rounded-xl border-2 border-indigo-200 focus:border-indigo-400"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Add a book reference to your post
                  </p>
                </div>

                {/* Anonymous Posting */}
                <div className="flex items-center space-x-2 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <Checkbox
                    id="anonymous"
                    checked={formData.isAnonymous}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, isAnonymous: checked })
                    }
                  />
                  <label
                    htmlFor="anonymous"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Post anonymously
                  </label>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(`/forts/${fortName}`)}
                    className="flex-1 h-12 rounded-xl border-2 border-gray-200 hover:bg-gray-50"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="flex-1 h-12 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-xl hover:scale-105 font-semibold transition-all duration-300"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin mr-2" />
                        Posting...
                      </>
                    ) : (
                      'Create Post'
                    )}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default CreatePostPage;