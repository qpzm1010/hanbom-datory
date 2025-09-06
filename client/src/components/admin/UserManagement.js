// UserManagement.js - 사용자 관리 컴포넌트
import React, { useState, useEffect, useMemo } from 'react';
import { 
  FiUsers, FiSearch, FiFilter, FiEdit2, FiTrash2, FiPlus,
  FiUserCheck, FiUserX, FiMail, FiCalendar, FiMoreVertical,
  FiDownload, FiUpload, FiRefreshCw, FiEye
} from 'react-icons/fi';
import axios from 'axios';
import { useModal } from '../../contexts/ModalContext';
import './UserManagement.css';

function UserManagement({ onStatsUpdate }) {
  const { showAlert, showConfirm, showSuccess, showError, showDeleteConfirm } = useModal();
  
  // 상태 관리
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // 사용자 데이터 로드
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get('/api/admin/users', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setUsers(response.data);
      if (onStatsUpdate) onStatsUpdate();
    } catch (error) {
      console.error('사용자 로드 오류:', error);
      showError('사용자 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 필터링 및 정렬된 사용자 목록
  const filteredAndSortedUsers = useMemo(() => {
    let filtered = users.filter(user => {
      const matchesSearch = 
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesRole = filterRole === 'all' || user.role === filterRole;
      
      return matchesSearch && matchesRole;
    });

    // 정렬
    filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      if (sortBy === 'created_at') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  }, [users, searchTerm, filterRole, sortBy, sortOrder]);

  // 사용자 삭제
  const handleDeleteUser = async (userId) => {
    const user = users.find(u => u.userId === userId);
    const confirmed = await showDeleteConfirm(
      `"${user.name}" 사용자를 삭제하시겠습니까?\n\n삭제된 사용자의 모든 데이터가 함께 삭제됩니다.`
    );
    
    if (!confirmed) return;

    try {
      await axios.delete(`/api/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      setUsers(users.filter(u => u.userId !== userId));
      showSuccess('사용자가 성공적으로 삭제되었습니다.');
      if (onStatsUpdate) onStatsUpdate();
    } catch (error) {
      console.error('사용자 삭제 오류:', error);
      showError('사용자 삭제에 실패했습니다.');
    }
  };

  // 사용자 역할 변경
  const handleRoleChange = async (userId, newRole) => {
    const user = users.find(u => u.userId === userId);
    const confirmed = await showConfirm(
      `"${user.name}" 사용자의 역할을 "${newRole === 'admin' ? '관리자' : '일반사용자'}"로 변경하시겠습니까?`
    );
    
    if (!confirmed) return;

    try {
      await axios.put(`/api/admin/users/${userId}/role`, 
        { role: newRole },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      
      setUsers(users.map(u => 
        u.userId === userId ? { ...u, role: newRole } : u
      ));
      showSuccess('사용자 역할이 성공적으로 변경되었습니다.');
    } catch (error) {
      console.error('역할 변경 오류:', error);
      showError('역할 변경에 실패했습니다.');
    }
  };

  // 선택된 사용자들 일괄 삭제
  const handleBulkDelete = async () => {
    if (selectedUsers.length === 0) {
      showAlert('삭제할 사용자를 선택해주세요.');
      return;
    }

    const confirmed = await showDeleteConfirm(
      `선택된 ${selectedUsers.length}명의 사용자를 삭제하시겠습니까?\n\n삭제된 사용자들의 모든 데이터가 함께 삭제됩니다.`
    );
    
    if (!confirmed) return;

    try {
      await Promise.all(
        selectedUsers.map(userId =>
          axios.delete(`/api/admin/users/${userId}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          })
        )
      );
      
      setUsers(users.filter(u => !selectedUsers.includes(u.userId)));
      setSelectedUsers([]);
      showSuccess(`${selectedUsers.length}명의 사용자가 성공적으로 삭제되었습니다.`);
      if (onStatsUpdate) onStatsUpdate();
    } catch (error) {
      console.error('일괄 삭제 오류:', error);
      showError('일괄 삭제에 실패했습니다.');
    }
  };

  // 사용자 선택 토글
  const toggleUserSelection = (userId) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  // 전체 선택 토글
  const toggleSelectAll = () => {
    if (selectedUsers.length === filteredAndSortedUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredAndSortedUsers.map(u => u.userId));
    }
  };

  // 날짜 포맷팅
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 역할 배지 렌더링
  const renderRoleBadge = (role) => {
    const isAdmin = role === 'admin';
    return (
      <span className={`role-badge ${isAdmin ? 'admin' : 'user'}`}>
        {isAdmin ? <FiUserCheck /> : <FiUserX />}
        {isAdmin ? '관리자' : '일반사용자'}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="user-management-loading">
        <div className="loading-spinner"></div>
        <p>사용자 데이터를 로드하는 중...</p>
      </div>
    );
  }

  return (
    <div className="user-management">
      {/* 헤더 */}
      <div className="user-management-header">
        <div className="header-info">
          <h2>사용자 관리</h2>
          <p>총 {users.length}명의 사용자 ({filteredAndSortedUsers.length}명 표시)</p>
        </div>
        <div className="header-actions">
          <button className="action-btn secondary" onClick={loadUsers}>
            <FiRefreshCw />
            새로고침
          </button>
          <button className="action-btn primary">
            <FiPlus />
            사용자 추가
          </button>
        </div>
      </div>

      {/* 필터 및 검색 */}
      <div className="user-filters">
        <div className="search-box">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="이름, ID, 이메일로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="filter-controls">
          <select 
            value={filterRole} 
            onChange={(e) => setFilterRole(e.target.value)}
            className="filter-select"
          >
            <option value="all">모든 역할</option>
            <option value="admin">관리자</option>
            <option value="user">일반사용자</option>
          </select>
          
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="created_at">가입일</option>
            <option value="name">이름</option>
            <option value="userId">사용자 ID</option>
            <option value="email">이메일</option>
          </select>
          
          <button 
            className="sort-order-btn"
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* 일괄 작업 */}
      {selectedUsers.length > 0 && (
        <div className="bulk-actions">
          <span>{selectedUsers.length}명 선택됨</span>
          <button 
            className="bulk-action-btn danger"
            onClick={handleBulkDelete}
          >
            <FiTrash2 />
            선택 삭제
          </button>
        </div>
      )}

      {/* 사용자 테이블 */}
      <div className="user-table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={selectedUsers.length === filteredAndSortedUsers.length && filteredAndSortedUsers.length > 0}
                  onChange={toggleSelectAll}
                />
              </th>
              <th>사용자</th>
              <th>역할</th>
              <th>이메일</th>
              <th>가입일</th>
              <th>작업</th>
            </tr>
          </thead>
          <tbody>
            {filteredAndSortedUsers.map(user => (
              <tr key={user.userId}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedUsers.includes(user.userId)}
                    onChange={() => toggleUserSelection(user.userId)}
                  />
                </td>
                <td>
                  <div className="user-info">
                    <div className="user-avatar">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="user-details">
                      <span className="user-name">{user.name}</span>
                      <span className="user-id">@{user.userId}</span>
                    </div>
                  </div>
                </td>
                <td>
                  {renderRoleBadge(user.role)}
                </td>
                <td>
                  <div className="email-cell">
                    <FiMail className="email-icon" />
                    {user.email}
                  </div>
                </td>
                <td>
                  <div className="date-cell">
                    <FiCalendar className="date-icon" />
                    {formatDate(user.created_at)}
                  </div>
                </td>
                <td>
                  <div className="action-buttons">
                    <button 
                      className="action-btn small"
                      onClick={() => setEditingUser(user)}
                      title="사용자 편집"
                    >
                      <FiEdit2 />
                    </button>
                    <button 
                      className="action-btn small"
                      onClick={() => handleRoleChange(
                        user.userId, 
                        user.role === 'admin' ? 'user' : 'admin'
                      )}
                      title={user.role === 'admin' ? '일반사용자로 변경' : '관리자로 변경'}
                    >
                      {user.role === 'admin' ? <FiUserX /> : <FiUserCheck />}
                    </button>
                    <button 
                      className="action-btn small danger"
                      onClick={() => handleDeleteUser(user.userId)}
                      title="사용자 삭제"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredAndSortedUsers.length === 0 && (
          <div className="empty-state">
            <FiUsers className="empty-icon" />
            <h3>사용자가 없습니다</h3>
            <p>검색 조건을 변경하거나 새로운 사용자를 추가해보세요.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default UserManagement;
