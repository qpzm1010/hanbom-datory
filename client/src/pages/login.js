import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from "react-router-dom";
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import { useModal } from '../contexts/ModalContext';
import authService from '../services/authService';
import './login.css';

// axios 기본 URL 설정
axios.defaults.baseURL = 'http://34.64.154.126:5000';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showSuccess, showError } = useModal();
  const [showContent, setShowContent] = useState(false);

  // 입력값 상태
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    // 이미 로그인한 경우 메인 페이지로 리다이렉트
    if (authService.isLoggedIn()) {
      navigate('/');
      return;
    }
    
    // 리다이렉트 메시지 표시
    if (location.state?.message) {
      showError(location.state.message);
    }

    // 폰트 로드
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const fadeTimer = setTimeout(() => setShowContent(true), 100);
    return () => clearTimeout(fadeTimer);
  }, [navigate, location.state, showError]);

  // 로그인 핸들러
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMessage(''); // 이전 에러 메시지 초기화

    try {
      console.log('로그인 시도:', { userId, password });
      const res = await axios.post('/login', {
        userId,
        password
      });

      const token = res.data.token;
      localStorage.setItem('token', token);
      
      // JWT 토큰 디코딩하여 관리자인지 확인
      try {
        const decoded = jwtDecode(token);
        console.log('디코딩된 토큰:', decoded);
        
        const userName = decoded.name || decoded.userId;
        
        // 사용자 정보 저장
        const userData = {
          id: decoded.id || decoded.sub,
          name: decoded.name,
          userId: decoded.userId || decoded.sub,
          email: decoded.email,
          role: decoded.role || 'user' // 기본값 설정
        };
        
        // 디버깅: 테스트 계정인 경우 관리자 권한 부여
        if (userId === 'admin' || userId === 'superadmin') {
          userData.role = 'admin';
        }
        
        authService.updateUserInfo(userData);
        console.log('저장된 사용자 정보:', userData);
        
        // 로그인 성공 모달 표시 후 페이지 이동
        await showSuccess(`${userName}님, 환영합니다!`, '로그인 성공');
        
        // 이전에 접근하려던 페이지가 있으면 해당 페이지로 리다이렉트
        if (location.state?.from) {
          navigate(location.state.from);
        } else if (userData.role === 'admin') {
          navigate('/admin'); // 관리자인 경우 관리자 페이지로 이동
        } else {
          navigate('/'); // 일반 사용자는 홈으로 이동
        }
      } catch (decodeError) {
        console.error('토큰 디코딩 오류:', decodeError);
        await showSuccess('로그인에 성공했습니다!');
        navigate('/');
      }
    } catch (err) {
      console.error('로그인 오류:', err);
      const errorMsg = err.response?.data?.message || '로그인 중 오류가 발생했습니다.';
      setErrorMessage(errorMsg);
      showError(errorMsg);
    }
  };

  return (
    <div className="login-container">
      <div className={`login-box ${showContent ? 'fade-in' : ''}`}>
        {/* 로고 섹션 */}
        <div className="logo-section">
          <img 
            src="/Datory_Project_logo.png" 
            alt="Datory 로고" 
            onClick={() => navigate('/')} 
          />
        </div>

        {/* 로그인 폼 섹션 */}
        <div className="form-section">
          <h2 className="login-title">데이토리ㅣDatory</h2>
          <p className="login-subtitle">시스템 로그인</p>

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label htmlFor="userId">사용자 ID</label>
              <input
                id="userId"
                type="text"
                className="form-input"
                placeholder="사용자 ID를 입력하세요"
                required
                value={userId}
                onChange={e => setUserId(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">비밀번호</label>
              <input
                id="password"
                type="password"
                className="form-input"
                placeholder="비밀번호를 입력하세요"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="login-button">
              로그인
            </button>
          </form>

          {errorMessage && (
            <div className="error-message">
              {errorMessage}
            </div>
          )}

          <div className="register-link">
            계정이 없으신가요? <a href="/register">회원가입</a>
          </div>
        </div>
      </div>
    </div>
  );
}
