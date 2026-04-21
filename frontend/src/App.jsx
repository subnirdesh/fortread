import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Landing from './pages/Landing';
import OAuth2Redirect from './pages/OAuth2Redirect';
import authService from './services/authService';
import BookSearch from './pages/BookSearch';
import BookDetail from './pages/BookDetail';
import LibraryPage from './pages/LibraryPage';
import FortsPage from './pages/FortsPage';
import FortDetailPage from './pages/FortDetailPage';
import CreatePostPage from './pages/CreatePostPage';
import MyFortsPage from './pages/MyFortsPage';
import AdminFortsPage from './pages/AdminFortPage';
import PostDetailPage from './pages/PostDetailPage';
import FortManagePage from './pages/FortManagePage';
import ModDashboardPage from './pages/ModDashboardPage';
import DiscoverPage from './pages/DiscoverPage';
import ProfilePage from './pages/UserProfilePage';
import AdminRecommendationPage from './pages/AdminRecommendationPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ReadingProgressPage from './pages/ReadingProgressPage';
import HomePage from './pages/HomePage';

import { Toaster } from '@/components/ui/sonner';

const ProtectedRoute = ({ children }) => {
  if (!authService.isAuthenticated()) return <Navigate to="/login" replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  if (!authService.isAuthenticated()) return <Navigate to="/login" replace />;
  const roles = authService.getRoles?.() ?? [];
  if (!roles.includes('ROLE_ADMIN')) return <Navigate to="/home" replace />;
  return children;
};

// Sends logged-in users to /home, guests to the Landing page
const RootRoute = () => {
  if (!authService.isAuthenticated()) return <Landing />;
  const roles = authService.getRoles?.() ?? [];
  if (roles.includes('ROLE_ADMIN')) return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/home" replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Toaster />
      <Routes>
        {/* Root — smart redirect based on auth state */}
        <Route path="/" element={<RootRoute />} />

        <Route path="/login" element={<Login />} />
        <Route path="/oauth2/redirect" element={<OAuth2Redirect />} />
        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

        {/* Home */}
        <Route path="/home" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />

        {/* Books */}
        <Route path="/books/search" element={<BookSearch />} />
        <Route path="/books/:googleBooksId" element={<ProtectedRoute><BookDetail /></ProtectedRoute>} />
        <Route path="/discover" element={<ProtectedRoute><DiscoverPage /></ProtectedRoute>} />

        {/* Library */}
        <Route path="/library" element={<ProtectedRoute><LibraryPage /></ProtectedRoute>} />
        <Route path="/progress" element={<ProtectedRoute><ReadingProgressPage /></ProtectedRoute>} />

        {/* IMPORTANT: /forts/posts/:postId MUST come before /forts/:fortName */}
        <Route path="/forts/posts/:postId" element={<PostDetailPage />} />

        {/* Forts */}
        <Route path="/forts" element={<FortsPage />} />
        <Route path="/forts/:fortName" element={<FortDetailPage />} />
        <Route path="/forts/:fortName/new-post" element={<ProtectedRoute><CreatePostPage /></ProtectedRoute>} />
        <Route path="/forts/:fortName/edit-post/:postId" element={<ProtectedRoute><CreatePostPage /></ProtectedRoute>} />
        <Route path="/forts/:fortName/manage" element={<ProtectedRoute><FortManagePage /></ProtectedRoute>} />
        <Route path="/forts/:fortName/mod" element={<ProtectedRoute><ModDashboardPage /></ProtectedRoute>} />

        {/* My Forts */}
        <Route path="/my-forts" element={<ProtectedRoute><MyFortsPage /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard"       element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
        <Route path="/admin/forts"           element={<AdminRoute><AdminFortsPage /></AdminRoute>} />
        <Route path="/admin/recommendations" element={<AdminRoute><AdminRecommendationPage /></AdminRoute>} />

        {/* Fallback */}
        <Route path="*" element={
          authService.isAuthenticated()
            ? <Navigate to="/home" replace />
            : <Navigate to="/login" replace />
        } />
      </Routes>
    </BrowserRouter>
  );
}

export default App;