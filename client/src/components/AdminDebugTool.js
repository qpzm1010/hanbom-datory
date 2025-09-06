import React, { useState, useEffect } from 'react';
import authService from '../services/authService';

/**
 * 관리자 권한 디버깅 도구
 * 개발 환경에서만 사용하세요.
 */
const AdminDebugTool = () => {
  const [message, setMessage] = useState('');
  const [userInfo, setUserInfo] = useState(authService.getCurrentUser() || {});
  const [isAdmin, setIsAdmin] = useState(false);

  // 컴포넌트 마운트 시 관리자 권한 확인
  useEffect(() => {
    const checkAdminStatus = () => {
      const isAdminUser = authService.isAdmin();
      setIsAdmin(isAdminUser);
    };
    
    checkAdminStatus();
  }, []);

  // 관리자가 아니면 렌더링하지 않음
  if (!isAdmin) {
    return null;
  }

  const handleSetAdmin = () => {
    try {
      const result = authService.setAdminRole();
      if (result) {
        setMessage('관리자 권한이 설정되었습니다.');
        setUserInfo(authService.getCurrentUser() || {});
      } else {
        setMessage('사용자 정보가 없습니다. 먼저 로그인하세요.');
      }
    } catch (error) {
      setMessage('오류 발생: ' + error.message);
    }
  };

  const handleRefreshUserInfo = () => {
    setUserInfo(authService.getCurrentUser() || {});
    setMessage('사용자 정보가 갱신되었습니다.');
  };

  const handleClearStorage = () => {
    localStorage.clear();
    setMessage('로컬 스토리지가 초기화되었습니다.');
    setUserInfo({});
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '10px',
      right: '10px',
      background: 'rgba(0, 0, 0, 0.8)',
      color: 'white',
      padding: '10px',
      borderRadius: '5px',
      zIndex: 9999,
      fontSize: '12px',
      maxWidth: '300px'
    }}>
      <h4 style={{ margin: '0 0 10px 0' }}>관리자 디버깅 도구</h4>
      
      <div style={{ marginBottom: '10px' }}>
        <button 
          onClick={handleSetAdmin}
          style={{
            background: '#4f46e5',
            color: 'white',
            border: 'none',
            padding: '5px 10px',
            borderRadius: '3px',
            marginRight: '5px',
            cursor: 'pointer'
          }}
        >
          관리자 권한 설정
        </button>
        
        <button 
          onClick={handleRefreshUserInfo}
          style={{
            background: '#10b981',
            color: 'white',
            border: 'none',
            padding: '5px 10px',
            borderRadius: '3px',
            marginRight: '5px',
            cursor: 'pointer'
          }}
        >
          정보 갱신
        </button>
        
        <button 
          onClick={handleClearStorage}
          style={{
            background: '#ef4444',
            color: 'white',
            border: 'none',
            padding: '5px 10px',
            borderRadius: '3px',
            cursor: 'pointer'
          }}
        >
          초기화
        </button>
      </div>
      
      {message && (
        <div style={{ 
          padding: '5px', 
          marginBottom: '10px', 
          background: 'rgba(255, 255, 255, 0.1)',
          borderRadius: '3px'
        }}>
          {message}
        </div>
      )}
      
      <div style={{ 
        maxHeight: '150px', 
        overflow: 'auto',
        background: 'rgba(255, 255, 255, 0.1)',
        padding: '5px',
        borderRadius: '3px'
      }}>
        <pre style={{ margin: 0, fontSize: '10px' }}>
          {JSON.stringify(userInfo, null, 2)}
        </pre>
      </div>
      
      <div style={{ marginTop: '10px', fontSize: '10px', opacity: 0.7 }}>
        * 이 도구는 관리자 계정에만 표기됩니다.
      </div>
    </div>
  );
};

export default AdminDebugTool;
