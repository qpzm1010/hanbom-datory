import api from './api';

const authService = {
  // 로그인
  login: async (credentials) => {
    try {
      const response = await api.post('/login', credentials);
      if (response.data.token) {
        localStorage.setItem('token', response.data.token);
        
        // 사용자 정보 저장
        if (response.data.user) {
          localStorage.setItem('user', JSON.stringify(response.data.user));
          console.log('사용자 정보 저장됨:', response.data.user);
        } else {
          // 토큰에서 정보 추출
          try {
            const base64Url = response.data.token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
              return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            
            const decoded = JSON.parse(jsonPayload);
            const user = {
              id: decoded.id || decoded.sub,
              name: decoded.name,
              userId: decoded.userId,
              email: decoded.email,
              role: decoded.role
            };
            
            localStorage.setItem('user', JSON.stringify(user));
            console.log('토큰에서 추출한 사용자 정보:', user);
          } catch (e) {
            console.error('토큰 디코딩 오류:', e);
          }
        }
      }
      return response.data;
    } catch (error) {
      console.error('로그인 오류:', error);
      throw error;
    }
  },

  // 로그아웃
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  },

  // 현재 로그인한 사용자 정보 가져오기
  getCurrentUser: () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        // 호출 빈도 추적 (임시)
        if (!window.getUserCallCount) window.getUserCallCount = 0;
        window.getUserCallCount++;
        
        // 10번마다 한 번씩 로깅 (호출 빈도 확인용)
        if (window.getUserCallCount % 10 === 0) {
          console.log(`getCurrentUser 호출 횟수: ${window.getUserCallCount}`, user);
          console.trace('호출 스택:'); // 어디서 호출되는지 확인
        }
        
        return user;
      } catch (e) {
        console.error('사용자 정보 파싱 오류:', e);
        return null;
      }
    }
    return null;
  },

  // 토큰 가져오기
  getToken: () => {
    return localStorage.getItem('token');
  },

  // 로그인 상태 확인
  isLoggedIn: () => {
    const token = localStorage.getItem('token');
    // 로깅 제거 - 너무 자주 호출되어 로그가 과도하게 출력됨
    return !!token;
  },

  // 관리자 권한 확인
  isAdmin: () => {
    const user = authService.getCurrentUser();
    const isAdmin = user && (user.role === 'admin' || user.role === 'ADMIN');
    console.log('관리자 권한 확인:', isAdmin, '사용자 역할:', user?.role);
    return isAdmin;
  },

  // 사용자 권한 확인
  hasRole: (requiredRole) => {
    const user = authService.getCurrentUser();
    return user && user.role === requiredRole;
  },

  // 사용자 정보 업데이트
  updateUserInfo: (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    console.log('사용자 정보 업데이트됨:', userData);
  },

  // 사용자 정보 가져오기
  getUserInfo: async () => {
    try {
      const response = await api.get('/user/info');
      if (response.data.success) {
        localStorage.setItem('user', JSON.stringify(response.data.user));
        console.log('API에서 가져온 사용자 정보:', response.data.user);
        return response.data.user;
      }
      return null;
    } catch (error) {
      console.error('사용자 정보 조회 오류:', error);
      return null;
    }
  },
  
  // 관리자 권한 강제 설정 (디버깅용)
  setAdminRole: () => {
    const user = authService.getCurrentUser();
    if (user) {
      user.role = 'admin';
      localStorage.setItem('user', JSON.stringify(user));
      console.log('관리자 권한 강제 설정됨:', user);
      return true;
    }
    return false;
  }
};

export default authService;
