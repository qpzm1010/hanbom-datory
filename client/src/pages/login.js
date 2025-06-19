import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import axios from 'axios';

export default function LoginPage() {
  const navigate = useNavigate();

  // 입력값 상태
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // 로그인 핸들러
  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post('http://localhost:5000/login', {
        email,
        password
      });

      const token = res.data.token;
      localStorage.setItem('token', token);
      alert('로그인 성공!');
      navigate('/'); // 로그인 후 이동할 경로
    } catch (err) {
      alert('로그인 실패: ' + (err.response?.data?.message || '서버 오류'));
    }
  };

  const style = `
    @keyframes fadeUp {
      from {
        opacity: 0;
        transform: translateY(15px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .fade-in {
      animation: fadeUp 0.8s ease-out;
    }

    .login-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: calc(100vh - 100px);
      margin: 0;
      font-family: 'Noto Sans KR', sans-serif;
      position: relative;
      overflow: hidden;
    }

    .login-content {
      position: relative;
      z-index: 2;
    }

    .login-box {
      display: flex;
      width: 900px;
      background-color: white;
      border-radius: 12px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
      overflow: hidden;
    }

    .login-logo {
      width: 50%;
      background-color: #F4F4F4;
      padding: 40px;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .login-logo img {
      width: 300px;
      height: auto;
      transition: transform 0.3s ease;
    }

    .login-form {
      width: 50%;
      padding: 40px;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .form-title {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 4px;
    }

    .form-subtitle {
      font-size: 14px;
      margin-bottom: 20px;
    }

    .form-inputs {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .input-field {
      padding: 10px 12px;
      border: 1px solid #ccc;
      border-radius: 6px;
    }

    .login-button {
      background-color: #9D2041;
      color: white;
      padding: 10px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }

    .login-button:hover {
      background-color: #801a37;
    }

    .form-bottom {
      margin-top: 16px;
      font-size: 14px;
      text-align: center;
    }

    .form-bottom a {
      color: #9D2041;
      text-decoration: none;
      cursor: pointer;
    }

    .form-bottom a:hover {
      text-decoration: underline;
    }
  `;

  return (
    <>
      <style>{style}</style>
      <div className="login-container">
        <div className="login-content">
          <div className="login-box">
            {/* 로고 */}
            <div className="login-logo">
              <img src="/Datory_Project_logo.png" alt="학교 로고" />
            </div>

            {/* 로그인 폼 */}
            <div className="login-form">
              <h2 className="form-title fade-in">데이토리ㅣDatory</h2>
              <h2 className="form-subtitle fade-in" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
                시스템 로그인
              </h2>

              <form className="form-inputs fade-in" onSubmit={handleLogin} style={{ animationDelay: '0.4s', animationFillMode: 'both' }}>
                <input
                  type="email"
                  placeholder="이메일"
                  className="input-field"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
                <input
                  type="password"
                  placeholder="비밀번호"
                  className="input-field"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                <button type="submit" className="login-button">로그인</button>
              </form>

              <p className="form-bottom fade-in" style={{ animationDelay: '0.6s', animationFillMode: 'both' }}>
                아직 계정이 없으신가요? <a onClick={() => navigate("/register")}>계정 만들기</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
