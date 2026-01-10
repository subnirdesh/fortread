import axios from "axios"


// BASE API URL
const API_BASE_URL='http://localhost:8080/api'

// Creating axios instance
const apiClient=axios.create({
    baseURL:API_BASE_URL,
    headers:{
        'Content-Type':'application/json'
    },
});

// Request Interceptors - adds token to every request 
apiClient.interceptors.request.use(
    (config) => {
        const token=localStorage.getItem('accessToken');
        if(token){
            config.headers.Authorization= `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);


// Response interceptor - handles token expiration safely
apiClient.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    const accessToken = localStorage.getItem("accessToken");

    // Never try to refresh on the refresh endpoint itself
    if (originalRequest.url?.includes("/auth/refresh")) {
      return Promise.reject(error);
    }

    //  Only refresh if:
    // - response is 401
    // - access token exists (user was logged in)
    // - request was not retried already
    if (
      error.response?.status === 401 &&
      accessToken &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem("refreshToken");

        // If no refresh token → force login
        if (!refreshToken) {
          throw new Error("No refresh token");
        }

        const response = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken }
        );

        const { accessToken: newAccessToken } = response.data.data;

        // Store new token
        localStorage.setItem("accessToken", newAccessToken);

        // Retry original request with new token
        originalRequest.headers.Authorization =
          `Bearer ${newAccessToken}`;

        return apiClient(originalRequest);

      } catch (refreshError) {
        // Refresh failed → full logout
        localStorage.clear();

        // Redirect to OAuth login (NOT XHR login)
        window.location.href =
          "http://localhost:8080/oauth2/authorization/google";

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);


export default apiClient;




