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
            config.headers.Authorization= 'Bearer ${token}';
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);


// Response interceptor - handles token expiration 
apiClient.interceptors.response.use(
    (response) => response,
    async(error) => {
        const originalRequest= error.config;


        // If token is expired , trying refresh 
        if(error.response?.status ===401 && !originalRequest._retry){
            originalRequest._retry=true;

            try{
                const refreshToken=localStorage.getItem('refreshToken');
                const response = await axios.post(`${API_BASE_URL}/auth/refresh`,{
                    refreshToken,
                }); 
                
                const { accessToken } =response.data.data;
                localStorage.setItem('accessToken',accessToken);

                //Retrying original request w/ new token
                originalRequest.headers.Authorization='Bearer ${accessToken}';
                return apiClient(originalRequest);

            }catch(refreshError){

                // Refresh failed, logging out user 
                localStorage.clear();
                window.localStorage.href='/login';
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default apiClient;




