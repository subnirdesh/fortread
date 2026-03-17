import api from './apiClient';

const fortService = {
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
};

export default fortService;
