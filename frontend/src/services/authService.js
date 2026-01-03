import apiClient from "./apiClient";

const AUTH_API= '/auth';

const authService={
  //Redirecting to GOogle OAuth
  loginWithGoogle : () => {
    window.location.href = 'http://localhost:8080/oauth2/authorization/google'; 
  },

  // Handling OAuth callback (extracting tokens form URL)
  handleOAuthCallBack: (searchParams) => {
    const accessToken=searchParams.get('accessToken');
    const refreshToken =searchParams.get('refreshToken');
    const email = searchParams.get('email');
    const userName= searchParams.get('userName');


    if(accessToken && refreshToken){
      localStorage.setItem('accessToken',accessToken);
      localStorage.setItem('refreshToken',refreshToken);
      localStorage.setItem('email',email);
      localStorage.setItem('userName',userName);
      return true;
    }
    return false
  },


  // Logout 
  logout: async() => {
    try{
      await apiClient.post('${AUTH_API}/logout');
    }catch(error){
      console.error('Logout error: ', error);
    }finally{
      localStorage.clear();
      window.location.href= '/login';
    }
  },

  
  // Checks if user is authenticated 
  isAuthenticated : () => {
    return !!localStorage.getItem('accessToken');
  },

  // Get current user info
  getCurrentUser: () => {
    return {
      email: localStorage.getItem('email'),
      userName: localStorage.getItem('userName'),
    };
  },

};


export default authService