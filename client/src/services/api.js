import axios from 'axios';

// API 기본 URL 설정
const baseURL = 'http://34.64.154.126:5000';

// axios 인스턴스 생성
const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  // 타임아웃 설정
  timeout: 30000, // 30초로 증가
});

// 토큰 갱신 중인지 확인하는 플래그
let isRefreshing = false;
let failedQueue = [];

// 대기 중인 요청들을 처리하는 함수
const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  
  failedQueue = [];
};

// 요청 인터셉터 - 토큰 추가
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 응답 인터셉터 - 에러 처리 및 토큰 갱신
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // 401 또는 403 오류 (토큰 만료 또는 권한 없음)
    if ((error.response?.status === 401 || error.response?.status === 403) && !originalRequest._retry) {
      
      // 이미 토큰 갱신 중이라면 대기열에 추가
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // 토큰 갱신 시도
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('토큰이 없습니다.');
        }

        // 토큰 검증 및 갱신 요청
        const refreshResponse = await axios.post(`${baseURL}/auth/refresh`, {}, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (refreshResponse.data.success && refreshResponse.data.token) {
          const newToken = refreshResponse.data.token;
          localStorage.setItem('token', newToken);
          
          // 대기 중인 요청들 처리
          processQueue(null, newToken);
          
          // 원래 요청 재시도
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        } else {
          throw new Error('토큰 갱신 실패');
        }

      } catch (refreshError) {
        console.error('토큰 갱신 실패:', refreshError);
        
        // 토큰 갱신 실패 시 로그아웃 처리
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        // 대기 중인 요청들에 오류 전달
        processQueue(refreshError, null);
        
        // 로그인 페이지로 리다이렉트 (현재 페이지가 로그인 페이지가 아닌 경우에만)
        if (!window.location.pathname.includes('/login')) {
          alert('로그인이 만료되었습니다. 다시 로그인해주세요.');
          window.location.href = '/login';
        }
        
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // 네트워크 오류 처리
    if (!error.response) {
      console.error('네트워크 오류:', error.message);
      // 네트워크 오류 시에는 리다이렉트하지 않음
    }
    
    return Promise.reject(error);
  }
);

export default api;
