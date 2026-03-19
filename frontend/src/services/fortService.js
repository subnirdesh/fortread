import api from './apiClient';

const fortService = {
  // ─── Fort Management ───────────────────────────────────────────────────────

  createFort: async (data) => {
    const response = await api.post('/forts', data);
    return response.data;
  },

  getFortDetails: async (fortName) => {
    const response = await api.get(`/forts/${fortName}`);
    return response.data;
  },

  getAllForts: async (params = {}) => {
    const response = await api.get('/forts', { params });
    return response.data;
  },

  searchForts: async (query, params = {}) => {
    const response = await api.get('/forts/search', { params: { q: query, ...params } });
    return response.data;
  },

  getPopularForts: async (params = {}) => {
    const response = await api.get('/forts/popular', { params });
    return response.data;
  },

  // ─── Membership ────────────────────────────────────────────────────────────

  joinFort: async (fortName) => {
    const response = await api.post(`/forts/${fortName}/join`);
    return response.data;
  },

  leaveFort: async (fortName) => {
    const response = await api.post(`/forts/${fortName}/leave`);
    return response.data;
  },

  getMyJoinedForts: async (params = {}) => {
    const response = await api.get('/forts/my/joined', { params });
    return response.data;
  },

  getFortMembers: async (fortName, params = {}) => {
    const response = await api.get(`/forts/${fortName}/members`, { params });
    return response.data;
  },

  // ─── Posts ─────────────────────────────────────────────────────────────────

  createPost: async (fortName, data) => {
    const response = await api.post(`/forts/${fortName}/posts`, data);
    return response.data;
  },

  getFortPosts: async (fortName, params = {}) => {
    const response = await api.get(`/forts/${fortName}/posts`, { params });
    return response.data;
  },

  getPost: async (postId) => {
    const response = await api.get(`/forts/posts/${postId}`);
    return response.data;
  },

  updatePost: async (postId, data) => {
    const response = await api.put(`/forts/posts/${postId}`, data);
    return response.data;
  },

  deletePost: async (postId) => {
    const response = await api.delete(`/forts/posts/${postId}`);
    return response.data;
  },

  getMyPosts: async (params = {}) => {
    const response = await api.get('/forts/my/posts', { params });
    return response.data;
  },

  // ─── Post Voting ───────────────────────────────────────────────────────────

  votePost: async (postId, data) => {
    const response = await api.post(`/forts/posts/${postId}/vote`, data);
    return response.data;
  },

  removePostVote: async (postId) => {
    const response = await api.delete(`/forts/posts/${postId}/vote`);
    return response.data;
  },

  // ─── Comments ──────────────────────────────────────────────────────────────

  createComment: async (postId, data) => {
    const response = await api.post(`/forts/posts/${postId}/comments`, data);
    return response.data;
  },

  getComments: async (postId) => {
    const response = await api.get(`/forts/posts/${postId}/comments`);
    return response.data;
  },

  updateComment: async (commentId, data) => {
    const response = await api.put(`/forts/comments/${commentId}`, data);
    return response.data;
  },

  deleteComment: async (commentId) => {
    const response = await api.delete(`/forts/comments/${commentId}`);
    return response.data;
  },

  // ─── Comment Voting ────────────────────────────────────────────────────────

  voteComment: async (commentId, data) => {
    const response = await api.post(`/forts/comments/${commentId}/vote`, data);
    return response.data;
  },

  removeCommentVote: async (commentId) => {
    const response = await api.delete(`/forts/comments/${commentId}/vote`);
    return response.data;
  },

  // ─── Admin ─────────────────────────────────────────────────────────────────

  getAdminStats: async () => {
    const response = await api.get('/admin/forts/stats');
    return response.data;
  },

  getAdminForts: async (params = {}) => {
    const response = await api.get('/admin/forts', { params });
    return response.data;
  },

  getPendingForts: async (params = { page: 0, size: 20 }) => {
    const response = await api.get('/admin/forts/pending', { params });
    return response.data;
  },

  approveFort: async (fortId) => {
    const response = await api.post(`/admin/forts/${fortId}/approve`);
    return response.data;
  },

  rejectFort: async (fortId, reason) => {
    const response = await api.post(`/admin/forts/${fortId}/reject`, null, {
      params: { reason },
    });
    return response.data;
  },
};

export default fortService;