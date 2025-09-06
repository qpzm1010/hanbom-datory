import React from 'react';

const ChatPageTest = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h1>ChatPage 테스트</h1>
      <p>이 페이지가 보이면 라우팅은 정상 작동합니다.</p>
      <p>현재 시간: {new Date().toLocaleString()}</p>
    </div>
  );
};

export default ChatPageTest;
