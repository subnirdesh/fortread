import api from './apiClient';

const fortService = {

  // ─── Fort Management ───────────────────────────────────────────────────────
  createFort: async (data) => 
    { const r = await api.post('/forts', data); 
      return r.data; },

  getFortDetails: async (fortName) => 
    { const r = await api.get(`/forts/${fortName}`); 
  return r.data; },

  getAllForts: async (params = {}) => 
    { const r = await api.get('/forts', { params });
   return r.data; },

  searchForts: async (query, params = {}) =>
     { const r = await api.get('/forts/search', { params: { q: query, ...params } }); 
  return r.data; },

  getPopularForts: async (params = {}) => 
    { const r = await api.get('/forts/popular', { params }); 
  return r.data; },

  // ─── Membership ────────────────────────────────────────────────────────────
  joinFort: async (fortName) => 
    { const r = await api.post(`/forts/${fortName}/join`); 
  return r.data; },

  leaveFort: async (fortName) =>
     { const r = await api.post(`/forts/${fortName}/leave`);
   return r.data; },

  getMyJoinedForts: async (params = {}) => 
    { const r = await api.get('/forts/my/joined', { params }); 
  return r.data; },

  getFortMembers: async (fortName, params = {}) => 
    { const r = await api.get(`/forts/${fortName}/members`, { params });
   return r.data; },

  // ─── Posts ─────────────────────────────────────────────────────────────────
  createPost: async (fortName, data) =>
     { const r = await api.post(`/forts/${fortName}/posts`, data); 
  return r.data; },

  getFortPosts: async (fortName, params = {}) => 
    { const r = await api.get(`/forts/${fortName}/posts`, { params }); 
  return r.data; },

  getPost: async (postId) => 
    { const r = await api.get(`/forts/posts/${postId}`); 
  return r.data; },

  updatePost: async (postId, data) => 
    { const r = await api.put(`/forts/posts/${postId}`, data); 
  return r.data; },

  deletePost: async (postId) => 
    { const r = await api.delete(`/forts/posts/${postId}`); 
  return r.data; },

  getMyPosts: async (params = {}) =>
     { const r = await api.get('/forts/my/posts', { params }); 
  return r.data; },

  // ─── Post Voting ───────────────────────────────────────────────────────────
  votePost: async (postId, data) => 
    { const r = await api.post(`/forts/posts/${postId}/vote`, data); 
  return r.data; },

  removePostVote: async (postId) => 
    { const r = await api.delete(`/forts/posts/${postId}/vote`); 
  return r.data; },

  // ─── Mod post actions ──────────────────────────────────────────────────────
  removePost: async (postId, reason) =>
     { const r = await api.post(`/forts/posts/${postId}/remove`, null, { params: { reason } }); 
  return r.data; },
  
  restorePost: async (postId) => 
    { const r = await api.post(`/forts/posts/${postId}/restore`); 
  return r.data; },
  
  lockPost: async (postId) => 
    { const r = await api.post(`/forts/posts/${postId}/lock`); 
  return r.data; },
  
  unlockPost: async (postId) => 
    { const r = await api.post(`/forts/posts/${postId}/unlock`);
   return r.data; },
  
  pinPost: async (postId) => 
    { const r = await api.post(`/forts/posts/${postId}/pin`); 
  return r.data; },
  
  unpinPost: async (postId) =>
     { const r = await api.post(`/forts/posts/${postId}/unpin`); 
  return r.data; },

  // ─── Comments ──────────────────────────────────────────────────────────────
  createComment: async (postId, data) =>
     { const r = await api.post(`/forts/posts/${postId}/comments`, data); 
  return r.data; },
  
  getComments: async (postId) => 
    { const r = await api.get(`/forts/posts/${postId}/comments`); 
  return r.data; },
  
  updateComment: async (commentId, data) =>
     { const r = await api.put(`/forts/comments/${commentId}`, data); 
  return r.data; },
  
  deleteComment: async (commentId) =>
     { const r = await api.delete(`/forts/comments/${commentId}`); 
  return r.data; },
  
  removeComment: async (commentId, reason) => 
    { const r = await api.post(`/forts/comments/${commentId}/remove`, null, { params: { reason } }); 
  return r.data; },

  // ─── Comment Voting ────────────────────────────────────────────────────────
  voteComment: async (commentId, data) => 
    { const r = await api.post(`/forts/comments/${commentId}/vote`, data);
   return r.data; },
  
  removeCommentVote: async (commentId) => 
    { const r = await api.delete(`/forts/comments/${commentId}/vote`);
   return r.data; },

  // ─── Reports ───────────────────────────────────────────────────────────────
  createReport: async (data) => { const r = await api.post('/forts/reports', data); 
    return r.data; },
  getFortReports: async (fortName, status, params = {}) =>
     { const r = await api.get(`/forts/${fortName}/mod/reports`, { params: { status, ...params } }); 
  return r.data; },
  
  resolveReport: async (reportId, data) =>
     { const r = await api.put(`/forts/reports/${reportId}/resolve`, data);
   return r.data; },

  // ─── Mod dashboard ─────────────────────────────────────────────────────────
  getModStats: async (fortName) => 
    { const r = await api.get(`/forts/${fortName}/mod/stats`); 
  return r.data; },
  
  getAuditLog: async (fortName, params = {}) => 
    { const r = await api.get(`/forts/${fortName}/mod/audit-log`, { params }); 
  return r.data; },

  // ─── Strikes ───────────────────────────────────────────────────────────────
  issueStrike: async (fortName, userId, data) => 
    { const r = await api.post(`/forts/${fortName}/mod/users/${userId}/strike`, data); 
  return r.data; },
  
  getFortStrikes: async (fortName, params = {}) => 
    { const r = await api.get(`/forts/${fortName}/mod/strikes`, { params }); 
  return r.data; },

  // ─── Bans ──────────────────────────────────────────────────────────────────
  banUser: async (fortName, userId, data) =>
     { const r = await api.post(`/forts/${fortName}/mod/users/${userId}/ban`, data); 
  return r.data; },
  
  unbanUser: async (fortName, userId) => 
    { const r = await api.post(`/forts/${fortName}/mod/users/${userId}/unban`); 
  return r.data; },
  
  getFortBans: async (fortName, params = {}) =>
     { const r = await api.get(`/forts/${fortName}/mod/bans`, { params }); 
  return r.data; },

  // ─── Fort settings ─────────────────────────────────────────────────────────
  updateFortSettings: async (fortName, data) => 
    { const r = await api.put(`/forts/${fortName}/settings`, data); 
  return r.data; },
  
  appointModerator: async (fortName, data) =>
     { const r = await api.post(`/forts/${fortName}/moderators`, data); 
  return r.data; },
  
  removeModerator: async (fortName, userId) =>
     { const r = await api.delete(`/forts/${fortName}/moderators/${userId}`); 
  return r.data; },

  // ─── Admin ─────────────────────────────────────────────────────────────────
  getAdminStats: async () =>
     { const r = await api.get('/admin/forts/stats'); 
      return r.data; },
  
  getAdminForts: async (params = {}) =>
     { const r = await api.get('/admin/forts', { params }); 
  return r.data; },
  
  getPendingForts: async (params = { page: 0, size: 20 }) => 
    { const r = await api.get('/admin/forts/pending', { params }); 
  return r.data; },
  
  approveFort: async (fortId) =>
     { const r = await api.post(`/admin/forts/${fortId}/approve`); 
  return r.data; },
  
  rejectFort: async (fortId, reason) =>
     { const r = await api.post(`/admin/forts/${fortId}/reject`, null, { params: { reason } });
   return r.data; },
  
  getAllReports: async (status, params = {}) =>
     { const r = await api.get('/admin/reports', { params: { status, ...params } }); 
  return r.data; },
  
  getPlatformAuditLog: async (params = {}) =>
     { const r = await api.get('/admin/audit-log', { params }); 
  return r.data; },
  
  platformBanUser: async (userId, data) =>
     { const r = await api.post(`/admin/users/${userId}/ban`, data); 
  return r.data; },
  
  platformUnbanUser: async (userId) =>
     { const r = await api.post(`/admin/users/${userId}/unban`); 
  return r.data; },

  getRecommendationStats: async () => {
  const response = api.get('/admin/recommendations/stats');
  return response.data.data;
},
};

export default fortService;