import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import axios from 'axios';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('');

  // const getClassOptions = () => {
  //   switch (department) {
  //     case "뷰티아트과":
  //     case "스마트제어과":
  //     case "빅데이터정보과":
  //       return ["1반", "2반"];
  //     case "시각디자인과":
  //       return ["1반", "2반", "3반"];
  //     case "사운드디자인과":
  //     case "캐릭터창작과":
  //       return ["1반"];
  //     default:
  //       return [];
  //   }
  // };

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post('http://localhost:5000/register', {
        name,
        userId,
        email,
        password,
        department
      });

      alert('회원가입 성공!');
      navigate('/login');
    } catch (err) {
      alert('회원가입 실패: ' + (err.response?.data?.message || '서버 오류'));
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

    header {
      background-color: #fff;
      border-bottom: 1.5px solid #e0e4f3;
      box-shadow: 0 3px 12px rgba(69, 100, 255, 0.03);
      padding: 14px 28px;
      position: sticky;
      top: 0;
      z-index: 1000;
    }

    .logo-image2 {
      height: 40px;
      cursor: pointer;
      margin-left: 16px;
    }

    .register-container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: calc(100vh - 100px);
      margin: 0;
      font-family: 'Noto Sans KR', sans-serif;
      position: relative;
      overflow: hidden;
    }

    .register-content {
      position: relative;
      z-index: 2;
    }

    .register-box {
      display: flex;
      width: 900px;
      background-color: white;
      border-radius: 12px;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
      overflow: hidden;
    }

    .register-logo {
      width: 50%;
      background-color: #F4F4F4;
      padding: 40px;
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .register-logo img {
      width: 300px;
      height: auto;
      transition: transform 0.3s ease;
    }

    .register-form {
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
      box-sizing: border-box;
    }

    .input-num {
      padding: 10px 12px;
      border: 1px solid #ccc;
      border-radius: 6px;
      width: 35px;
    }

    .register-button {
      background-color: #9D2041;
      color: white;
      padding: 10px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }

    .register-button:hover {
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
      <div className="register-container">
        <div className="register-content">
          <div className="register-box">
            <div className="register-logo">
              <img src="/Datory_Project_logo.png" alt="학교 로고" />
            </div>

            <div className="register-form">
              <h2 className="form-title fade-in">데이토리ㅣDatory</h2>
              <h2 className="form-subtitle fade-in" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
                시스템 회원가입
              </h2>

              <form className="form-inputs fade-in" onSubmit={handleRegister} style={{ animationDelay: '0.4s', animationFillMode: 'both' }}>
                <input type="text" placeholder="이름" className="input-field" required onChange={e => setName(e.target.value)} />
                <input type="text" placeholder="아이디" className="input-field" required onChange={e => setUserId(e.target.value)} />
                <input type="email" placeholder="이메일" className="input-field" required onChange={e => setEmail(e.target.value)} />
                <input type="password" placeholder="비밀번호" className="input-field" required onChange={e => setPassword(e.target.value)} />

                {/* 학과/학년/반/번호 입력 구현할 경우 확장 가능 */}
                {/* <select className="input-field" value={department} onChange={e => setDepartment(e.target.value)}>
                  <option value="">학과 선택</option>
                  <option value="뷰티아트과">뷰티아트과</option>
                  <option value="캐릭터창작과">캐릭터창작과</option>
                  <option value="시각디자인과">시각디자인과</option>
                  <option value="사운드디자인과">사운드디자인과</option>
                  <option value="빅데이터정보과">빅데이터정보과</option>
                  <option value="스마트제어과">스마트제어과</option>
                </select> */}

                <button type="submit" className="register-button">가입하기</button>
              </form>

              <p className="form-bottom fade-in" style={{ animationDelay: '0.6s', animationFillMode: 'both' }}>
                이미 계정이 있으신가요? <a onClick={() => navigate("/login")}>로그인</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
