import apiClient from "./apiClient";

const AUTH_API = '/auth';

const authService = {

  loginWithGoogle: () => {
    window.location.href = 'http://localhost:8080/oauth2/authorization/google';
  },

  handleOAuthCallBack: (searchParams) => {
    const accessToken  = searchParams.get('accessToken');
    const refreshToken = searchParams.get('refreshToken');
    const email        = searchParams.get('email');
    const userName     = searchParams.get('userName');
    const role         = searchParams.get('role');       // <-- NEW

    if (accessToken && refreshToken) {
      localStorage.setItem('accessToken',  accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('email',        email);
      localStorage.setItem('userName',     userName);
      localStorage.setItem('role',         role ?? 'USER'); // <-- NEW
      return true;
    }
    return false;
  },

  logout: async () => {
    try {
      await apiClient.post(`${AUTH_API}/logout`);
    } catch (error) {
      console.error('Logout error: ', error);
    } finally {
      localStorage.clear();
      window.location.href = '/login';
    }
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('accessToken');
  },

  getCurrentUser: () => {
    return {
      email:    localStorage.getItem('email'),
      userName: localStorage.getItem('userName'),
      role:     localStorage.getItem('role'),
    };
  },

  // Used by AdminRoute in App.jsx to check for ROLE_ADMIN
  getRoles: () => {
    const role = localStorage.getItem('role');
    return role ? [`ROLE_${role}`] : [];
  },

  isAdmin: () => {
    return localStorage.getItem('role') === 'ADMIN';
  },
};

export default authService;