// DashboardOverview.js - 대시보드 오버뷰 컴포넌트
import React, { useState, useEffect } from 'react';
import { 
  FiUsers, FiMessageSquare, FiActivity, FiTrendingUp, 
  FiClock, FiServer, FiDatabase, FiShield, FiRefreshCw,
  FiArrowUp, FiArrowDown, FiMinus
} from 'react-icons/fi';
import './DashboardOverview.css';

function DashboardOverview({ stats, onRefresh }) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [realtimeStats, setRealtimeStats] = useState(stats);

  useEffect(() => {
    setRealtimeStats(stats);
  }, [stats]);

  // 새로고침 핸들러
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await onRefresh();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  // 통계 카드 데이터
  const statCards = [
    {
      id: 'users',
      title: '총 사용자',
      value: realtimeStats.totalUsers || 0,
      change: '+12%',
      changeType: 'increase',
      icon: FiUsers,
      color: '#10b981',
      bgColor: 'rgba(16, 185, 129, 0.1)'
    },
    {
      id: 'messages',
      title: '총 메시지',
      value: realtimeStats.totalMessages || 0,
      change: '+8%',
      changeType: 'increase',
      icon: FiMessageSquare,
      color: '#f59e0b',
      bgColor: 'rgba(245, 158, 11, 0.1)'
    },
    {
      id: 'chats',
      title: '총 채팅방',
      value: realtimeStats.totalChats || 0,
      change: '+5%',
      changeType: 'increase',
      icon: FiActivity,
      color: '#8b5cf6',
      bgColor: 'rgba(139, 92, 246, 0.1)'
    },
    {
      id: 'active',
      title: '활성 사용자',
      value: realtimeStats.activeUsers || 0,
      change: '-2%',
      changeType: 'decrease',
      icon: FiTrendingUp,
      color: '#ef4444',
      bgColor: 'rgba(239, 68, 68, 0.1)'
    }
  ];

  // 시스템 상태 데이터
  const systemStatus = [
    {
      name: '서버 상태',
      status: 'healthy',
      value: '99.9%',
      icon: FiServer
    },
    {
      name: '데이터베이스',
      status: 'healthy',
      value: '정상',
      icon: FiDatabase
    },
    {
      name: '보안 상태',
      status: 'healthy',
      value: '안전',
      icon: FiShield
    },
    {
      name: '응답 시간',
      status: 'warning',
      value: '120ms',
      icon: FiClock
    }
  ];

  // 변화 아이콘 렌더링
  const renderChangeIcon = (changeType) => {
    switch (changeType) {
      case 'increase':
        return <FiArrowUp className="change-icon increase" />;
      case 'decrease':
        return <FiArrowDown className="change-icon decrease" />;
      default:
        return <FiMinus className="change-icon neutral" />;
    }
  };

  // 상태 클래스 반환
  const getStatusClass = (status) => {
    switch (status) {
      case 'healthy':
        return 'status-healthy';
      case 'warning':
        return 'status-warning';
      case 'error':
        return 'status-error';
      default:
        return 'status-unknown';
    }
  };

  return (
    <div className="dashboard-overview">
      {/* 헤더 */}
      <div className="dashboard-header">
        <div className="header-info">
          <h2>시스템 개요</h2>
          <p>실시간 시스템 상태 및 통계</p>
        </div>
        <button 
          className={`refresh-btn ${isRefreshing ? 'refreshing' : ''}`}
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <FiRefreshCw />
          새로고침
        </button>
      </div>

      {/* 통계 카드 그리드 */}
      <div className="stats-grid">
        {statCards.map(card => (
          <div key={card.id} className="stat-card">
            <div className="stat-header">
              <div 
                className="stat-icon"
                style={{ 
                  backgroundColor: card.bgColor,
                  color: card.color 
                }}
              >
                <card.icon />
              </div>
              <div className="stat-change">
                {renderChangeIcon(card.changeType)}
                <span className={`change-text ${card.changeType}`}>
                  {card.change}
                </span>
              </div>
            </div>
            <div className="stat-content">
              <h3 className="stat-value">
                {card.value.toLocaleString()}
              </h3>
              <p className="stat-title">{card.title}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 시스템 상태 */}
      <div className="system-status-section">
        <h3>시스템 상태</h3>
        <div className="status-grid">
          {systemStatus.map((item, index) => (
            <div key={index} className="status-item">
              <div className="status-header">
                <item.icon className="status-icon" />
                <span className="status-name">{item.name}</span>
              </div>
              <div className="status-content">
                <span className="status-value">{item.value}</span>
                <div className={`status-indicator ${getStatusClass(item.status)}`}>
                  <div className="status-dot"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 최근 활동 */}
      <div className="recent-activity-section">
        <h3>최근 활동</h3>
        <div className="activity-list">
          <div className="activity-item">
            <div className="activity-icon">
              <FiUsers />
            </div>
            <div className="activity-content">
              <p>새로운 사용자가 가입했습니다</p>
              <span className="activity-time">5분 전</span>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">
              <FiMessageSquare />
            </div>
            <div className="activity-content">
              <p>100개의 새로운 메시지가 생성되었습니다</p>
              <span className="activity-time">10분 전</span>
            </div>
          </div>
          <div className="activity-item">
            <div className="activity-icon">
              <FiShield />
            </div>
            <div className="activity-content">
              <p>보안 검사가 완료되었습니다</p>
              <span className="activity-time">1시간 전</span>
            </div>
          </div>
        </div>
      </div>

      {/* 퀵 액션 */}
      <div className="quick-actions-section">
        <h3>빠른 작업</h3>
        <div className="quick-actions">
          <button className="quick-action-btn">
            <FiUsers />
            사용자 관리
          </button>
          <button className="quick-action-btn">
            <FiMessageSquare />
            메시지 모니터링
          </button>
          <button className="quick-action-btn">
            <FiDatabase />
            데이터베이스 관리
          </button>
          <button className="quick-action-btn">
            <FiShield />
            보안 설정
          </button>
        </div>
      </div>
    </div>
  );
}

export default DashboardOverview;
