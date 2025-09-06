import React, { useState, useEffect } from 'react';
import { useNavigate } from "react-router-dom";
import axios from 'axios';
import { useModal } from '../contexts/ModalContext';
import './Register.css';

// axios 기본 URL 설정
axios.defaults.baseURL = 'http://34.64.154.126:5000';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useModal();
  const [showContent, setShowContent] = useState(false);

  // 입력값 상태
  const [name, setName] = useState('');
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    // 폰트 로드
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const fadeTimer = setTimeout(() => setShowContent(true), 100);
    return () => clearTimeout(fadeTimer);
  }, []);

  // 회원가입 핸들러
  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage(''); // 이전 에러 메시지 초기화

    try {
      console.log('회원가입 시도:', { name, userId, email, password });
      const res = await axios.post('/register', {
        name,
        userId,
        email,
        password
      });

      console.log('회원가입 성공:', res.data);
      await showSuccess('회원가입이 완료되었습니다!', '환영합니다');
      navigate('/login');
    } catch (err) {
      console.error('회원가입 오류:', err);
      const errorMsg = err.response?.data?.message || '회원가입 중 오류가 발생했습니다.';
      setErrorMessage(errorMsg);
      showError(errorMsg);
    }
  };

  return (
    <div className="register-container">
      <div className={`register-box ${showContent ? 'fade-in' : ''}`}>
        <h1 className="register-title">회원가입</h1>
        <p className="register-subtitle">DATORY에 오신 것을 환영합니다</p>
        
        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label htmlFor="name">이름</label>
            <input
              id="name"
              type="text"
              placeholder="이름을 입력하세요"
              required
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="userId">아이디</label>
            <input
              id="userId"
              type="text"
              placeholder="아이디를 입력하세요"
              required
              value={userId}
              onChange={e => setUserId(e.target.value)}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="email">이메일</label>
            <input
              id="email"
              type="email"
              placeholder="이메일을 입력하세요"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">비밀번호</label>
            <input
              id="password"
              type="password"
              placeholder="비밀번호를 입력하세요"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          
          <button type="submit" className="register-button">
            회원가입
          </button>
        </form>
        
        {errorMessage && (
          <div className="error-message">
            {errorMessage}
          </div>
        )}
        
        <div className="login-link">
          이미 계정이 있으신가요? <a href="/login">로그인</a>
        </div>
      </div>
    </div>
  );
}
