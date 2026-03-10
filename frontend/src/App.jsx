import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Landing from './pages/Landing';
import OAuth2Redirect from './pages/OAuth2Redirect';
import authService from './services/authService';
import BookSearch from './pages/BookSearch'
import BookDetail from './pages/BookDetail'
import LibraryPage from './pages/LibraryPage';
import { Toaster } from '@/components/ui/sonner'

const ProtectedRoute =({ children }) => {
  if(!authService.isAuthenticated()){
    return < Navigate to="/login" replace />;
  }
  return children;
};


function App() {
  return (
    <BrowserRouter>
    <Toaster />

      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/oauth2/redirect" element={<OAuth2Redirect />} />


        {/* Book Routes */}
        <Route path="/books/search" element={<BookSearch />} />

        <Route
          path="/books/:googleBooksId"
          element={
            <ProtectedRoute>
              <BookDetail />
            </ProtectedRoute>
          }
        />

        {/* Library Route */}
        <Route
          path="/library"
          element={
            <ProtectedRoute>
              <LibraryPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/"
          element={
            authService.isAuthenticated() ? (
              <Navigate to="/library" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />


      </Routes>
    </BrowserRouter>
  );
}

export default App