import api from './apiClient'; 

const libraryService = {
  // Save book to library
  saveBook: async (googleBooksId, bookData = null, preferences = {}) => {
    const payload = {
      initialStatus: preferences.initialStatus || 'WANT_TO_READ',
      notes: preferences.notes || null,
      // Include book data to avoid API call
      bookData: bookData ? {
        title: bookData.title,
        authors: bookData.authors,
        publisher: bookData.publisher,
        publishedDate: bookData.publishedDate,
        description: bookData.description,
        coverImage: bookData.coverImage,
        isbn: bookData.isbn,
        pageCount: bookData.pageCount,
        categories: bookData.categories,
      } : null
    };
    
  const response = await api.post(
      `/library/books/${googleBooksId}`, 
      payload,
    );
    return response.data;
  },

  // Remove book from library
  unsaveBook: async (googleBooksId) => {
    const response = await api.delete(`/library/books/${googleBooksId}`);
    return response.data;
  },

  // Check if book is saved
  isBookSaved: async (googleBooksId) => {
    const response = await api.get(`/library/books/${googleBooksId}/is-saved`);
    return response.data;
  },

  // Get saved book details
  getSavedBook: async (googleBooksId) => {
    const response = await api.get(`/library/books/${googleBooksId}`);
    return response.data;
  },

  // Update saved book
  updateSavedBook: async (googleBooksId, data) => {
    const response = await api.put(`/library/books/${googleBooksId}`, data);
    return response.data;
  },

  // Get user's library
  getLibrary: async (params = {}) => {
    const response = await api.get('/library/books', { params });
    return response.data;
  },

  // Get library stats
  getStats: async () => {
    const response = await api.get('/library/stats');
    return response.data;
  },

  getAnalytics : async () => {
  const response = await api.get('/library/analytics');
  return response.data.data; // ApiResponse wrapper → payload
},
 
};

export default libraryService;