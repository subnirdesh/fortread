import React, { useState, useEffect } from 'react';
import { Castle, TrendingUp, Settings, Shield, Users, FileText, LogOut } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CreateFortDialog from '../components/forts/CreateFortDialog';
import fortService from '../services/fortService';

// ─── Fort Card with Manage/Mod buttons ───────────────────────────────────────
const MyFortCard = ({ fort, onLeave }) => {
  const navigate = useNavigate();

  const isCreator = fort.isCreator;
  const isModerator = fort.isModerator;
  const canManage = isCreator || isModerator;

  return (
    <Card className="group relative border border-indigo-100 bg-white/90 backdrop-blur-sm hover:shadow-xl hover:scale-[1.02] transition-all duration-300 overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/0 to-pink-50/0 group-hover:from-indigo-50/40 group-hover:to-pink-50/20 transition-all duration-300 pointer-events-none" />

      <div className="relative p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate(`/forts/${fort.name}`)}>
            {fort.iconUrl ? (
              <img src={fort.iconUrl} alt={fort.displayName} className="h-11 w-11 rounded-xl object-cover shadow-sm" />
            ) : (
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-500/25 group-hover:scale-110 transition-transform duration-300">
                {fort.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h3 className="font-bold text-gray-900 text-base leading-tight group-hover:text-indigo-700 transition-colors">
                {fort.displayName}
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">f/{fort.name}</p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            {isCreator && (
              <Badge className="text-xs bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-0">
                Creator
              </Badge>
            )}
            {isModerator && !isCreator && (
              <Badge variant="outline" className="text-xs border-purple-200 text-purple-700 bg-purple-50">
                Moderator
              </Badge>
            )}
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-gray-600 leading-relaxed mb-4 line-clamp-2">
          {fort.description}
        </p>

        {/* Stats */}
        <div className="flex items-center gap-4 mb-4 text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" /> {fort.memberCount?.toLocaleString() || 0} members
          </span>
          <span className="flex items-center gap-1">
            <FileText className="h-3 w-3" /> {fort.postCount?.toLocaleString() || 0} posts
          </span>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-2">

          {/* Row 1 — View + Post */}
          <div className="flex gap-2">
            <Button
              onClick={() => navigate(`/forts/${fort.name}`)}
              className="flex-1 h-9 text-sm bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-semibold shadow-sm hover:shadow-lg hover:scale-105 transition-all duration-300"
            >
              View Fort
            </Button>
            <Button
              onClick={() => navigate(`/forts/${fort.name}/new-post`)}
              variant="outline"
              className="h-9 text-sm border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-all px-3"
            >
              + Post
            </Button>
          </div>

          {/* Row 2 — Manage + Mod (only for creator/moderator) */}
          {canManage && (
            <div className="flex gap-2">
              <Button
                onClick={() => navigate(`/forts/${fort.name}/manage`)}
                variant="outline"
                className="flex-1 h-9 text-sm border-2 border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-all gap-1.5"
              >
                <Settings className="h-3.5 w-3.5" />
                Manage
              </Button>
              <Button
                onClick={() => navigate(`/forts/${fort.name}/mod`)}
                variant="outline"
                className="flex-1 h-9 text-sm border-2 border-purple-200 text-purple-600 hover:bg-purple-50 transition-all gap-1.5"
              >
                <Shield className="h-3.5 w-3.5" />
                Mod Dashboard
              </Button>
            </div>
          )}

          {/* Row 3 — Leave (only for non-creators) */}
          {!isCreator && (
            <Button
              onClick={() => onLeave(fort.name)}
              variant="outline"
              className="w-full h-8 text-xs border border-red-200 text-red-500 hover:bg-red-50 transition-all gap-1.5"
            >
              <LogOut className="h-3 w-3" />
              Leave Fort
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const MyFortsPage = () => {
  const [forts, setForts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    loadMyForts();
  }, [page]);

  const loadMyForts = async () => {
    setLoading(true);
    try {
      const response = await fortService.getMyJoinedForts({ page, size: 12 });
      setForts(response.data.content);
      setTotalPages(response.data.totalPages);
    } catch (error) {
      console.error('Error loading forts:', error);
      toast.error('Failed to load your forts');
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveFort = async (fortName) => {
    if (!window.confirm('Leave this fort?')) return;
    try {
      await fortService.leaveFort(fortName);
      toast.success('Left fort successfully');
      loadMyForts();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to leave fort');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">

        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-12 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 shadow-lg">
                <Castle className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-5xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                  My Forts
                </h1>
                <p className="text-xl text-gray-700">Your joined communities</p>
              </div>
            </div>
            <div className="mt-6">
              <CreateFortDialog onFortCreated={loadMyForts} />
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {loading ? (
              <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
              </div>
            ) : forts.length === 0 ? (
              <div className="text-center py-20">
                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 mx-auto">
                  <TrendingUp className="h-12 w-12 text-indigo-600" />
                </div>
                <h3 className="mb-3 text-2xl font-bold text-gray-900">You haven't joined any forts yet</h3>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  Discover communities of passionate readers and join the conversation!
                </p>
                <div className="flex gap-4 justify-center">
                  <Button
                    onClick={() => window.location.href = '/forts'}
                    className="gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:shadow-lg hover:scale-105 font-semibold transition-all duration-300"
                  >
                    Explore Forts
                  </Button>
                  <CreateFortDialog onFortCreated={loadMyForts} />
                </div>
              </div>
            ) : (
              <>
                <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {forts.map((fort) => (
                    <MyFortCard key={fort.id} fort={fort} onLeave={handleLeaveFort} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <Button variant="outline" onClick={() => setPage(p => Math.max(0, p - 1))}
                      disabled={page === 0} className="rounded-xl border-2 border-indigo-200 text-indigo-600">
                      Previous
                    </Button>
                    <span className="text-sm text-gray-600 px-4">Page {page + 1} of {totalPages}</span>
                    <Button variant="outline" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                      disabled={page === totalPages - 1} className="rounded-xl border-2 border-indigo-200 text-indigo-600">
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

export default MyFortsPage;