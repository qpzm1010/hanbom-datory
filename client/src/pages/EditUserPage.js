import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

// API 기본 URL 설정
const API_BASE_URL = process.env.REACT_APP_API_URL || `http://34.64.154.126:5000`;

function EditUserPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = location.state || {};

  const [name, setName] = useState(user?.name || '');
  const [userId, setUserId] = useState(user?.userId || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      alert('사용자 정보가 없습니다.');
      navigate('/admin'); // 관리자 페이지로 리다이렉트
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !userId || !email) {
      setError('모든 필드를 채워주세요.');
      return;
    }

    try {
      await axios.put(`http://34.64.154.126:5000/admin/user/${user.id}`, {
        name,
        userId,
        email,
        password,
      });
      alert('사용자 정보가 업데이트되었습니다.');
      navigate('/admin');
    } catch (err) {
      setError('사용자 정보 수정 실패');
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Noto Sans KR, sans-serif' }}>
      <h1>사용자 수정</h1>
      <form onSubmit={handleSubmit}>
        <div>
          <label>이름</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label>아이디</label>
          <input type="text" value={userId} onChange={(e) => setUserId(e.target.value)} required />
        </div>
        <div>
          <label>이메일</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label>비밀번호</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="새 비밀번호를 입력"
          />
        </div>
        <button type="submit">저장</button>
      </form>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  );
}

export default EditUserPage;
