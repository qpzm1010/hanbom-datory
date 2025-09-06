// MessageMonitoring.js - 메시지 모니터링 컴포넌트
import React, { useState, useEffect } from 'react';
import { 
  FiMessageSquare, FiSearch, FiFilter, FiEye, FiTrash2,
  FiUser, FiClock, FiRefreshCw, FiDownload
} from 'react-icons/fi';
import axios from 'axios';
import { useModal } from '../../contexts/ModalContext';
import './AdminComponents.css';

function MessageMonitoring() {
  const { showError, showSuccess, showDeleteConfirm } = useModal();
  
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterUser, setFilterUser] = useState('all');

  useEffect(() => {
    loadMessages();
  }, []);

  const loadMessages = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('/api/admin/messages', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setMessages(response.data || []);
    } catch (error) {
      console.error('메시지 로드 오류:', error);
      showError('메시지 데이터를 불러오는데 실패했습니다.');
      // 임시 데이터
      setMessages([
        {
          id: 1,
          userId: 'user1',
          message: '안녕하세요!',
          response: '안녕하세요! 무엇을 도와드릴까요?',
          timestamp: new Date().toISOString()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="message-monitoring-loading">
        <div className="loading-spinner"></div>
        <p>메시지 데이터를 로드하는 중...</p>
      </div>
    );
  }

  return (
    <div className="message-monitoring">
      <div className="monitoring-header">
        <div className="header-info">
          <h2>메시지 모니터링</h2>
          <p>실시간 채팅 메시지 모니터링 및 관리</p>
        </div>
        <button className="refresh-btn" onClick={loadMessages}>
          <FiRefreshCw />
          새로고침
        </button>
      </div>

      <div className="monitoring-filters">
        <div className="search-box">
          <FiSearch />
          <input
            type="text"
            placeholder="메시지 내용 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="messages-list">
        {messages.map(msg => (
          <div key={msg.id} className="message-item">
            <div className="message-header">
              <div className="user-info">
                <FiUser />
                <span>{msg.userId}</span>
              </div>
              <div className="message-time">
                <FiClock />
                <span>{formatDate(msg.timestamp)}</span>
              </div>
            </div>
            <div className="message-content">
              <div className="user-message">
                <strong>사용자:</strong> {msg.message}
              </div>
              {msg.response && (
                <div className="ai-response">
                  <strong>AI:</strong> {msg.response}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MessageMonitoring;
