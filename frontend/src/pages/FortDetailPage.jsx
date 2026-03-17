import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, FileText, Plus, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PostCard from '../components/forts/PostCard';
import fortService from '../services/fortService';

const FortDetailPage = () => {
  const { fortName } = useParams();
  const navigate = useNavigate();
  
  const [fort, setFort] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('new');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadFortDetails();
  }, [fortName]);

  useEffect(() => {
    loadPosts();
  }, [fortName, sortBy, page]);

  const loadFortDetails = async () => {
    setLoading(true);
    try {
      const response = await fortService.getFortDetails(fortName);
      setFort(response.data.fort);
    } catch (error) {
      console.error('Error loading fort:', error);
      toast.error('Fort not found');
      navigate('/forts');
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async () => {
    try {
      const response = await fortService.getFortPosts(fortName, {
        sort: sortBy,
        page,
        size: 25,
      });
      setPosts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error loading posts:', error);
    }
  };

  const handleJoinLeave = async () => {
    try {
      if (fort.isMember) {
        await fortService.leaveFort(fortName);
        toast.success('Left fort');
      } else {
        await fortService.joinFort(fortName);
        toast.success('Joined fort!');
      }
      loadFortDetails();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <Skeleton className="h-64 w-full max-w-4xl" />
        </div>
      </div>
    );
  }

  if (!fort) return null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="flex-1">
        {/* Fort Header */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-8 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>

          <div className="relative z-10 mx-auto max-w-7xl">
            <Button
              onClick={() => navigate('/forts')}
              variant="ghost"
              className="mb-4 gap-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold rounded-lg"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Forts
            </Button>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Fort Info */}
              <div className="md:col-span-2">
                <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  {fort.displayName}
                </h1>
                <p className="text-xl text-gray-700 mb-6">
                  {fort.description}
                </p>
                
                <div className="flex items-center gap-6 text-gray-600">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-indigo-500" />
                    <span className="font-semibold">{fort.memberCount?.toLocaleString()}</span>
                    <span>members</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-purple-500" />
                    <span className="font-semibold">{fort.postCount?.toLocaleString()}</span>
                    <span>posts</span>
                  </div>
                </div>
              </div>

              {/* Actions Card */}
              <div>
                <Card className="border-indigo-100 bg-white/80 backdrop-blur-sm p-6 shadow-lg">
                  {fort.isMember ? (
                    <>
                      <Button
                        onClick={() => navigate(`/forts/${fortName}/new-post`)}
                        className="w-full mb-3 gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-lg hover:scale-105 font-semibold transition-all"
                      >
                        <Plus className="h-5 w-5" />
                        Create Post
                      </Button>
                      <Button
                        onClick={handleJoinLeave}
                        variant="outline"
                        className="w-full gap-2 rounded-xl border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Leave Fort
                      </Button>
                    </>
                  ) : (
                    <Button
                      onClick={handleJoinLeave}
                      className="w-full gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:shadow-lg hover:scale-105 font-semibold"
                    >
                      Join Fort
                    </Button>
                  )}
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Posts Section */}
        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {/* Sort Tabs */}
            <Tabs value={sortBy} onValueChange={setSortBy} className="mb-6">
              <TabsList>
                <TabsTrigger value="new">New</TabsTrigger>
                <TabsTrigger value="hot">Hot</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Posts List */}
            {posts.length === 0 ? (
              <div className="text-center py-16">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 mx-auto">
                  <FileText className="h-10 w-10 text-indigo-600" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-gray-900">No posts yet</h3>
                <p className="text-gray-600 mb-6">Be the first to post in this fort!</p>
                {fort.isMember && (
                  <Button
                    onClick={() => navigate(`/forts/${fortName}/new-post`)}
                    className="gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600"
                  >
                    <Plus className="h-5 w-5" />
                    Create First Post
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {posts.map((post) => (
                    <PostCard key={post.id} post={post} />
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
                      onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={page === totalPages - 1}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default FortDetailPage;