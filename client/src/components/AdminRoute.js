import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import authService from '../services/authService';
import '../styles/AdminRoute.css';

/**
 * 관리자 전용 라우트 컴포넌트
 * 관리자가 아닌 사용자는 로그인 페이지로 리다이렉트
 */
const AdminRoute = ({ children }) => {
  const [isChecking, setIsChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkAdminStatus = async () => {
      console.log('관리자 권한 확인 시작...');
      
      // 로그인 상태 확인
      if (!authService.isLoggedIn()) {
        console.log('로그인 상태가 아님');
        setIsChecking(false);
        return;
      }

      // 현재 사용자 정보 확인
      let user = authService.getCurrentUser();
      // 로깅 제거 - 너무 자주 호출되어 로그가 과도하게 출력됨
      
      // 사용자 정보가 없으면 서버에서 가져오기 시도
      if (!user) {
        console.log('사용자 정보 없음, API에서 가져오기 시도');
        user = await authService.getUserInfo();
        console.log('API에서 가져온 사용자 정보:', user);
      }
      
      // 디버깅: 테스트 계정인 경우 관리자 권한 부여
      if (user && (user.userId === 'admin' || user.userId === 'superadmin')) {
        console.log('테스트 계정 감지, 관리자 권한 부여');
        user.role = 'admin';
        authService.updateUserInfo(user);
      }
      
      // 관리자 권한 확인
      const adminStatus = user && (user.role === 'admin' || user.role === 'ADMIN');
      console.log('관리자 권한 확인 결과:', adminStatus, '사용자 역할:', user?.role);
      setIsAdmin(adminStatus);
      setIsChecking(false);
    };

    checkAdminStatus();
  }, []);

  // 권한 확인 중
  if (isChecking) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>권한 확인 중...</p>
      </div>
    );
  }

  // 관리자가 아니면 로그인 페이지로 리다이렉트
  if (!isAdmin) {
    console.log('관리자 권한 없음, 로그인 페이지로 리다이렉트');
    return <Navigate to="/login" state={{ from: location.pathname, message: "관리자 권한이 필요합니다." }} replace />;
  }

  // 관리자인 경우 자식 컴포넌트 렌더링
  console.log('관리자 권한 확인 완료, 페이지 접근 허용');
  return children;
};

export default AdminRoute;
