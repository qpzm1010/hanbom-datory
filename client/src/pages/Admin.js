import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import { FiUsers, FiMessageSquare, FiActivity, FiSettings, FiTrash2, FiEdit2, FiEye, 
  FiDatabase, FiUserCheck, FiUserX, FiRefreshCw, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import { useModal } from '../contexts/ModalContext';
import authService from '../services/authService';
import '../styles/AdminPage.css';

function AdminPage() {
  const navigate = useNavigate();
  const { showAlert, showConfirm, showSuccess, showError, showWarning } = useModal();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [messages, setMessages] = useState([]);
  const [activities, setActivities] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userChats, setUserChats] = useState([]);

  // 관리자 권한 확인
  useEffect(() => {
    const checkAdminPermission = async () => {
      // 로그인 상태 확인
      if (!authService.isLoggedIn()) {
        navigate('/login', { state: { from: '/admin', message: "로그인이 필요합니다." } });
        return;
      }

      // 관리자 권한 확인
      if (!authService.isAdmin()) {
        navigate('/', { state: { message: "관리자 권한이 필요합니다." } });
        return;
      }
    };

    checkAdminPermission();
  }, [navigate]);
  
  // 사용자 수정 모달 상태
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    userId: '',
    email: '',
    password: '',
    role: 'user'
  });

  // 사용자 목록 조회
  const fetchUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://34.64.154.126:5000/admin/users`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setUsers(response.data);
      setIsLoading(false);
    } catch (err) {
      console.error('사용자 목록 조회 오류:', err);
      setError('사용자 목록을 불러오는데 실패했습니다.');
      setIsLoading(false);
    }
  }, []);

  // 통계 데이터 조회
  const fetchStats = useCallback(async () => {
    try {
      setIsLoading(true);
      // API 엔드포인트가 존재하지 않을 수 있으므로 더미 데이터 사용
      const dummyStats = {
        totalUsers: 150,
        totalMessages: 1250,
        todayActivities: 42,
        activeUsers: 78
      };
      
      setStats(dummyStats);
      setIsLoading(false);
      
      /* 실제 API가 구현되면 아래 코드 사용
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://34.64.154.126:5000/admin/stats`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setStats(response.data);
      */
    } catch (err) {
      console.error('통계 데이터 조회 오류:', err);
      // 오류 발생 시에도 더미 데이터 사용
      const dummyStats = {
        totalUsers: 150,
        totalMessages: 1250,
        todayActivities: 42,
        activeUsers: 78
      };
      setStats(dummyStats);
      setIsLoading(false);
    }
  }, []);

  // 메시지 목록 조회
  const fetchMessages = useCallback(async () => {
    try {
      setIsLoading(true);
      // API 엔드포인트가 존재하지 않을 수 있으므로 더미 데이터 사용
      const dummyMessages = [
        { id: 1, userId: 'hong123', chatId: 'chat_12345', message: '안녕하세요!', response: '안녕하세요! 무엇을 도와드릴까요?', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
        { id: 2, userId: 'hong123', chatId: 'chat_12345', message: '오늘 날씨가 어때요?', response: '오늘은 맑고 화창한 날씨입니다.', timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString() },
        { id: 3, userId: 'kim123', chatId: 'chat_23456', message: '회의 일정 알려줘', response: '오늘 오후 2시에 회의가 예정되어 있습니다.', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
        { id: 4, userId: 'lee123', chatId: 'chat_34567', message: '내일 일정은?', response: '내일은 오전 10시에 팀 미팅이 있습니다.', timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString() },
        { id: 5, userId: 'park123', chatId: 'chat_45678', message: '주말 날씨 어때?', response: '주말에는 비가 올 예정입니다. 우산을 준비하세요.', timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString() }
      ];
      
      setMessages(dummyMessages);
      setIsLoading(false);
      
      /* 실제 API가 구현되면 아래 코드 사용
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://34.64.154.126:5000/admin/messages`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setMessages(response.data);
      */
    } catch (err) {
      console.error('메시지 목록 조회 오류:', err);
      // 오류 발생 시에도 더미 데이터 사용
      const dummyMessages = [
        { id: 1, userId: 'hong123', chatId: 'chat_12345', message: '안녕하세요!', response: '안녕하세요! 무엇을 도와드릴까요?', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
        { id: 2, userId: 'hong123', chatId: 'chat_12345', message: '오늘 날씨가 어때요?', response: '오늘은 맑고 화창한 날씨입니다.', timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString() }
      ];
      setMessages(dummyMessages);
      setIsLoading(false);
    }
  }, []);

  // 활동 로그 조회
  const fetchActivities = useCallback(async () => {
    try {
      setIsLoading(true);
      // API 엔드포인트가 존재하지 않으므로 더미 데이터 사용
      const dummyActivities = [
        { id: 1, userId: 'hong123', activity: '로그인', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
        { id: 2, userId: 'kim123', activity: '채팅 메시지 전송', timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString() },
        { id: 3, userId: 'lee123', activity: '프로필 수정', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
        { id: 4, userId: 'park123', activity: '로그아웃', timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString() },
        { id: 5, userId: 'choi123', activity: '회원가입', timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString() },
        { id: 6, userId: 'hong123', activity: '채팅방 생성', timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString() },
        { id: 7, userId: 'admin', activity: '관리자 페이지 접속', timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString() },
        { id: 8, userId: 'admin', activity: '사용자 정보 수정', timestamp: new Date(Date.now() - 1000 * 60 * 40).toISOString() }
      ];
      
      setActivities(dummyActivities);
      setIsLoading(false);
      
      /* 실제 API가 구현되면 아래 코드 사용
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://34.64.154.126:5000/admin/activities`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setActivities(response.data);
      */
    } catch (err) {
      console.error('활동 로그 조회 오류:', err);
      // 오류 발생 시에도 더미 데이터 사용
      const dummyActivities = [
        { id: 1, userId: 'hong123', activity: '로그인', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
        { id: 2, userId: 'kim123', activity: '채팅 메시지 전송', timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString() },
        { id: 3, userId: 'lee123', activity: '프로필 수정', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString() }
      ];
      setActivities(dummyActivities);
      setIsLoading(false);
    }
  }, []);

  // 초기 데이터 로드
  useEffect(() => {
    fetchUsers();
    fetchStats();
    fetchMessages();
    fetchActivities();
  }, [fetchUsers, fetchStats, fetchMessages, fetchActivities]);

  // 사용자 삭제
  const handleDeleteUser = async (userId) => {
    const confirmed = await showConfirm(
      '정말로 이 사용자를 삭제하시겠습니까?',
      '이 작업은 되돌릴 수 없습니다.'
    );

    if (confirmed) {
      try {
        const token = localStorage.getItem('token');
        await axios.delete(`http://34.64.154.126:5000/admin/users/${userId}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        showSuccess('사용자가 성공적으로 삭제되었습니다.');
        fetchUsers();
      } catch (err) {
        console.error('사용자 삭제 오류:', err);
        showError('사용자 삭제 중 오류가 발생했습니다.');
      }
    }
  };

  // 사용자 수정 모달 열기
  const handleEditUser = (user) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      userId: user.userId,
      email: user.email,
      password: '',
      role: user.role
    });
    setIsEditModalOpen(true);
  };

  // 사용자 수정 폼 제출
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const payload = { ...editForm };
      if (!payload.password) {
        delete payload.password;
      }

      await axios.put(`http://34.64.154.126:5000/admin/users/${editingUser.id}`, payload, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setIsEditModalOpen(false);
      showSuccess('사용자 정보가 성공적으로 수정되었습니다.');
      fetchUsers();
    } catch (err) {
      console.error('사용자 수정 오류:', err);
      showError('사용자 정보 수정 중 오류가 발생했습니다.');
    }
  };

  // 사용자 상세 정보 조회
  const handleViewUser = async (user) => {
    setSelectedUser(user);
    try {
      setIsLoading(true);
      // API 엔드포인트가 존재하지 않을 수 있으므로 더미 데이터 사용
      const dummyUserChats = [
        { id: 1, chatId: 'chat_12345', chatName: '일상 대화', created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), messageCount: 15 },
        { id: 2, chatId: 'chat_23456', chatName: '업무 관련', created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), messageCount: 8 },
        { id: 3, chatId: 'chat_34567', chatName: '취미 토론', created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), messageCount: 23 }
      ];
      
      setUserChats(dummyUserChats);
      setIsLoading(false);
      
      /* 실제 API가 구현되면 아래 코드 사용
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://34.64.154.126:5000/admin/users/${user.userId}/chats`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setUserChats(response.data);
      */
    } catch (err) {
      console.error('사용자 채팅 조회 오류:', err);
      // 오류 발생 시에도 더미 데이터 사용
      const dummyUserChats = [
        { id: 1, chatId: 'chat_12345', chatName: '일상 대화', created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), messageCount: 15 },
        { id: 2, chatId: 'chat_23456', chatName: '업무 관련', created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), messageCount: 8 }
      ];
      setUserChats(dummyUserChats);
      setIsLoading(false);
    }
  };

  // 대시보드 렌더링
  const renderDashboard = () => {
    return (
      <div className="dashboard-section">
        <div className="stats-grid">
          <div className="stat-card">
            <FiUsers className="stat-icon" />
            <div className="stat-content">
              <h3>총 사용자</h3>
              <p>{stats.totalUsers || 0}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiMessageSquare className="stat-icon" />
            <div className="stat-content">
              <h3>총 메시지</h3>
              <p>{stats.totalMessages || 0}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiActivity className="stat-icon" />
            <div className="stat-content">
              <h3>오늘 활동</h3>
              <p>{stats.todayActivities || 0}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiUserCheck className="stat-icon" />
            <div className="stat-content">
              <h3>활성 사용자</h3>
              <p>{stats.activeUsers || 0}</p>
            </div>
          </div>
        </div>

        <div className="users-section">
          <div className="section-header">
            <h2>최근 가입 사용자</h2>
            <button className="action-button" onClick={() => setActiveTab('users')}>
              모든 사용자 보기
            </button>
          </div>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>이름</th>
                  <th>사용자 ID</th>
                  <th>이메일</th>
                  <th>역할</th>
                  <th>가입일</th>
                </tr>
              </thead>
              <tbody>
                {users.slice(0, 5).map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>{user.name}</td>
                    <td>{user.userId}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td>{new Date(user.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="messages-section">
          <div className="section-header">
            <h2>최근 메시지</h2>
            <button className="action-button" onClick={() => setActiveTab('messages')}>
              모든 메시지 보기
            </button>
          </div>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>사용자</th>
                  <th>메시지</th>
                  <th>시간</th>
                </tr>
              </thead>
              <tbody>
                {messages.slice(0, 5).map((message) => (
                  <tr key={message.id}>
                    <td>{message.id}</td>
                    <td>{message.userId}</td>
                    <td>{message.message}</td>
                    <td>{new Date(message.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  // 사용자 관리 렌더링
  const renderUsers = () => {
    return (
      <div className="users-section">
        <div className="section-header">
          <h2>사용자 관리</h2>
          <div className="action-buttons">
            <button className="primary-button" onClick={() => navigate('/admin/database')}>
              <FiDatabase /> 데이터베이스 관리
            </button>
          </div>
        </div>

        <div className="search-filter">
          <input
            type="text"
            placeholder="사용자 검색..."
            className="search-input"
          />
        </div>

        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>이름</th>
                <th>사용자 ID</th>
                <th>이메일</th>
                <th>역할</th>
                <th>가입일</th>
                <th>작업</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.name}</td>
                  <td>{user.userId}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                  <td>{new Date(user.created_at).toLocaleString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="action-button small"
                        onClick={() => handleViewUser(user)}
                      >
                        <FiEye />
                      </button>
                      <button
                        className="action-button small"
                        onClick={() => handleEditUser(user)}
                      >
                        <FiEdit2 />
                      </button>
                      <button
                        className="action-button small"
                        onClick={() => handleDeleteUser(user.id)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedUser && (
          <div className="user-detail">
            <h3>사용자 상세 정보</h3>
            <div className="user-info">
              <div className="info-item">
                <div className="info-label">이름</div>
                <div className="info-value">{selectedUser.name}</div>
              </div>
              <div className="info-item">
                <div className="info-label">사용자 ID</div>
                <div className="info-value">{selectedUser.userId}</div>
              </div>
              <div className="info-item">
                <div className="info-label">이메일</div>
                <div className="info-value">{selectedUser.email}</div>
              </div>
              <div className="info-item">
                <div className="info-label">역할</div>
                <div className="info-value">{selectedUser.role}</div>
              </div>
              <div className="info-item">
                <div className="info-label">가입일</div>
                <div className="info-value">{new Date(selectedUser.created_at).toLocaleString()}</div>
              </div>
            </div>

            <div className="section-header">
              <h3>사용자 채팅</h3>
            </div>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>채팅 ID</th>
                    <th>채팅명</th>
                    <th>생성일</th>
                    <th>메시지 수</th>
                  </tr>
                </thead>
                <tbody>
                  {userChats.length > 0 ? (
                    userChats.map((chat) => (
                      <tr key={chat.id}>
                        <td>{chat.chatId}</td>
                        <td>{chat.chatName}</td>
                        <td>{new Date(chat.created_at).toLocaleString()}</td>
                        <td>{chat.messageCount || 0}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center' }}>채팅 내역이 없습니다.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  };

  // 메시지 관리 렌더링
  const renderMessages = () => {
    return (
      <div className="messages-section">
        <div className="section-header">
          <h2>메시지 관리</h2>
        </div>

        <div className="search-filter">
          <input
            type="text"
            placeholder="메시지 검색..."
            className="search-input"
          />
        </div>

        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>사용자</th>
                <th>채팅 ID</th>
                <th>메시지</th>
                <th>응답</th>
                <th>시간</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((message) => (
                <tr key={message.id}>
                  <td>{message.id}</td>
                  <td>{message.userId}</td>
                  <td>{message.chatId}</td>
                  <td>{message.message}</td>
                  <td>{message.response ? message.response.substring(0, 50) + '...' : ''}</td>
                  <td>{new Date(message.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // 활동 로그 렌더링
  const renderActivities = () => {
    return (
      <div className="activities-section">
        <div className="section-header">
          <h2>활동 로그</h2>
        </div>

        <div className="search-filter">
          <input
            type="text"
            placeholder="활동 검색..."
            className="search-input"
          />
        </div>

        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>사용자</th>
                <th>활동</th>
                <th>시간</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity) => (
                <tr key={activity.id}>
                  <td>{activity.id}</td>
                  <td>{activity.userId}</td>
                  <td>{activity.activity}</td>
                  <td>{new Date(activity.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // 설정 렌더링
  const renderSettings = () => {
    return (
      <div className="settings-section">
        <div className="section-header">
          <h2>시스템 설정</h2>
        </div>

        <div className="form-group">
          <label>시스템 이름</label>
          <input type="text" defaultValue="DATORY AI 채팅 시스템" />
        </div>

        <div className="form-group">
          <label>관리자 이메일</label>
          <input type="email" defaultValue="admin@datory.com" />
        </div>

        <div className="form-group">
          <label>로그 레벨</label>
          <select defaultValue="info">
            <option value="error">Error</option>
            <option value="warn">Warning</option>
            <option value="info">Info</option>
            <option value="debug">Debug</option>
          </select>
        </div>

        <div className="form-group">
          <label>백업 주기 (일)</label>
          <input type="number" defaultValue="7" min="1" max="30" />
        </div>

        <div className="action-buttons" style={{ marginTop: '1.5rem' }}>
          <button className="primary-button">
            설정 저장
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="header-content">
          <h1>관리자 대시보드</h1>
          <button className="back-button" onClick={() => navigate('/')}>
            ← 메인 페이지로 돌아가기
          </button>
        </div>
      </header>

      <div className="admin-container">
        {/* 네비게이션 */}
        <div className="admin-navigation">
          <button
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <FiActivity /> 대시보드
          </button>
          <button
            className={`nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <FiUsers /> 사용자 관리
          </button>
          <button
            className={`nav-item ${activeTab === 'messages' ? 'active' : ''}`}
            onClick={() => setActiveTab('messages')}
          >
            <FiMessageSquare /> 메시지 관리
          </button>
          <button
            className={`nav-item ${activeTab === 'activities' ? 'active' : ''}`}
            onClick={() => setActiveTab('activities')}
          >
            <FiActivity /> 활동 로그
          </button>
          <button
            className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <FiSettings /> 설정
          </button>
          <button
            className="nav-item"
            onClick={() => navigate('/admin/database')}
          >
            <FiDatabase /> 데이터베이스
          </button>
        </div>

        {/* 메인 컨텐츠 */}
        <main className="admin-main">
          {/* 알림 메시지 */}
          {success && (
            <div className="success-message" onClick={() => setSuccessMsg('')}>
              <FiCheckCircle className="message-icon" />
              {success}
            </div>
          )}
          {error && (
            <div className="error-message" onClick={() => setError('')}>
              <FiAlertCircle className="message-icon" />
              {error}
            </div>
          )}

          {/* 로딩 인디케이터 */}
          {isLoading && (
            <div className="loading-overlay">
              <div className="loading-spinner" />
            </div>
          )}

          {/* 탭별 컨텐츠 */}
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'users' && renderUsers()}
          {activeTab === 'messages' && renderMessages()}
          {activeTab === 'activities' && renderActivities()}
          {activeTab === 'settings' && renderSettings()}
        </main>
      </div>

      {/* 사용자 수정 모달 */}
      {isEditModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>사용자 수정</h2>
              <button className="close-button" onClick={() => setIsEditModalOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="name">이름</label>
                  <input
                    type="text"
                    id="name"
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="userId">사용자 ID</label>
                  <input
                    type="text"
                    id="userId"
                    value={editForm.userId}
                    onChange={(e) => setEditForm({ ...editForm, userId: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="email">이메일</label>
                  <input
                    type="email"
                    id="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="password">비밀번호 (변경 시에만 입력)</label>
                  <input
                    type="password"
                    id="password"
                    value={editForm.password}
                    onChange={(e) => setEditForm({ ...editForm, password: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="role">역할</label>
                  <select
                    id="role"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  >
                    <option value="user">일반 사용자</option>
                    <option value="admin">관리자</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="secondary-button" onClick={() => setIsEditModalOpen(false)}>
                  취소
                </button>
                <button type="submit" className="primary-button">
                  저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPage;
