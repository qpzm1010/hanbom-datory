import React, { useState, useEffect } from 'react';
import { 
  FiUsers, FiShield, FiLock, FiEye, FiEyeOff, 
  FiAlertTriangle, FiCheck, FiX, FiRefreshCw 
} from 'react-icons/fi';
import databaseService from '../services/databaseService';
import './SecurityManager.css';

const SecurityManager = () => {
  const [users, setUsers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [accessLogs, setAccessLogs] = useState([]);
  const [securitySettings, setSecuritySettings] = useState({
    passwordPolicy: {
      minLength: 8,
      requireNumbers: true,
      requireSpecialChars: true,
      requireUppercase: true,
      maxAge: 90
    },
    loginPolicy: {
      maxAttempts: 5,
      lockoutDuration: 30,
      sessionTimeout: 60
    },
    ipWhitelist: [],
    auditLogging: true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);

  // 초기 데이터 로드
  useEffect(() => {
    loadSecurityData();
  }, []);

  const loadSecurityData = async () => {
    try {
      setLoading(true);
      const [
        usersResponse,
        permissionsResponse,
        logsResponse,
        settingsResponse
      ] = await Promise.all([
        databaseService.getDatabaseUsers(),
        databaseService.getDatabasePermissions(),
        databaseService.getAccessLogs(),
        databaseService.getSecuritySettings()
      ]);

      setUsers(usersResponse.users);
      setPermissions(permissionsResponse.permissions);
      setAccessLogs(logsResponse.logs);
      setSecuritySettings(settingsResponse.settings);
      setLoading(false);
    } catch (error) {
      setError('보안 데이터를 불러오는 중 오류가 발생했습니다.');
      setLoading(false);
    }
  };

  // 사용자 추가
  const handleAddUser = async (userData) => {
    try {
      setLoading(true);
      const response = await databaseService.createDatabaseUser(userData);
      if (response.success) {
        setSuccess('사용자가 성공적으로 추가되었습니다.');
        loadSecurityData();
        setShowAddUserModal(false);
      }
    } catch (error) {
      setError('사용자 추가 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 사용자 권한 수정
  const handleUpdatePermissions = async (userId, permissions) => {
    try {
      setLoading(true);
      const response = await databaseService.updateUserPermissions(userId, permissions);
      if (response.success) {
        setSuccess('권한이 성공적으로 업데이트되었습니다.');
        loadSecurityData();
        setShowPermissionModal(false);
      }
    } catch (error) {
      setError('권한 업데이트 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 보안 설정 업데이트
  const handleUpdateSecuritySettings = async (settings) => {
    try {
      setLoading(true);
      const response = await databaseService.updateSecuritySettings(settings);
      if (response.success) {
        setSuccess('보안 설정이 성공적으로 업데이트되었습니다.');
        setSecuritySettings(settings);
      }
    } catch (error) {
      setError('보안 설정 업데이트 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="security-manager">
      {/* 상단 통계 */}
      <div className="security-stats">
        <div className="stat-card">
          <FiUsers className="stat-icon" />
          <div className="stat-content">
            <h3>총 사용자</h3>
            <p>{users.length}</p>
          </div>
        </div>
        <div className="stat-card">
          <FiShield className="stat-icon" />
          <div className="stat-content">
            <h3>활성 권한</h3>
            <p>{permissions.length}</p>
          </div>
        </div>
        <div className="stat-card">
          <FiAlertTriangle className="stat-icon" />
          <div className="stat-content">
            <h3>보안 경고</h3>
            <p>{accessLogs.filter(log => log.type === 'warning').length}</p>
          </div>
        </div>
      </div>

      {/* 알림 메시지 */}
      {error && (
        <div className="error-message" onClick={() => setError('')}>
          <FiX /> {error}
        </div>
      )}
      {success && (
        <div className="success-message" onClick={() => setSuccess('')}>
          <FiCheck /> {success}
        </div>
      )}

      {/* 사용자 관리 섹션 */}
      <div className="section">
        <div className="section-header">
          <h2>사용자 관리</h2>
          <button
            className="add-button"
            onClick={() => setShowAddUserModal(true)}
          >
            <FiUsers /> 사용자 추가
          </button>
        </div>

        <div className="users-grid">
          {users.map(user => (
            <div key={user.id} className="user-card">
              <div className="user-info">
                <h3>{user.username}</h3>
                <span className={`user-status ${user.status}`}>
                  {user.status}
                </span>
              </div>
              <div className="user-permissions">
                {user.permissions.map(perm => (
                  <span key={perm} className="permission-tag">
                    {perm}
                  </span>
                ))}
              </div>
              <div className="user-actions">
                <button
                  className="action-button"
                  onClick={() => {
                    setSelectedUser(user);
                    setShowPermissionModal(true);
                  }}
                >
                  <FiLock /> 권한 관리
                </button>
                <button
                  className="action-button warning"
                  onClick={() => {/* 사용자 삭제 처리 */}}
                >
                  <FiX /> 삭제
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 보안 설정 섹션 */}
      <div className="section">
        <div className="section-header">
          <h2>보안 설정</h2>
        </div>

        <div className="settings-grid">
          {/* 비밀번호 정책 */}
          <div className="settings-card">
            <h3>비밀번호 정책</h3>
            <div className="settings-form">
              <div className="form-group">
                <label>최소 길이</label>
                <input
                  type="number"
                  value={securitySettings.passwordPolicy.minLength}
                  onChange={(e) => {
                    const value = parseInt(e.target.value);
                    setSecuritySettings(prev => ({
                      ...prev,
                      passwordPolicy: {
                        ...prev.passwordPolicy,
                        minLength: value
                      }
                    }));
                  }}
                  min="8"
                  max="32"
                />
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={securitySettings.passwordPolicy.requireNumbers}
                    onChange={(e) => {
                      setSecuritySettings(prev => ({
                        ...prev,
                        passwordPolicy: {
                          ...prev.passwordPolicy,
                          requireNumbers: e.target.checked
                        }
                      }));
                    }}
                  />
                  숫자 포함
                </label>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={securitySettings.passwordPolicy.requireSpecialChars}
                    onChange={(e) => {
                      setSecuritySettings(prev => ({
                        ...prev,
                        passwordPolicy: {
                          ...prev.passwordPolicy,
                          requireSpecialChars: e.target.checked
                        }
                      }));
                    }}
                  />
                  특수문자 포함
                </label>
              </div>
            </div>
          </div>

          {/* 로그인 정책 */}
          <div className="settings-card">
            <h3>로그인 정책</h3>
            <div className="settings-form">
              <div className="form-group">
                <label>최대 시도 횟수</label>
                <input
                  type="number"
                  value={securitySettings.loginPolicy.maxAttempts}
                  onChange={(e) => {
                    const value = parseInt(e.target.value);
                    setSecuritySettings(prev => ({
                      ...prev,
                      loginPolicy: {
                        ...prev.loginPolicy,
                        maxAttempts: value
                      }
                    }));
                  }}
                  min="3"
                  max="10"
                />
              </div>
              <div className="form-group">
                <label>잠금 시간 (분)</label>
                <input
                  type="number"
                  value={securitySettings.loginPolicy.lockoutDuration}
                  onChange={(e) => {
                    const value = parseInt(e.target.value);
                    setSecuritySettings(prev => ({
                      ...prev,
                      loginPolicy: {
                        ...prev.loginPolicy,
                        lockoutDuration: value
                      }
                    }));
                  }}
                  min="5"
                  max="60"
                />
              </div>
            </div>
          </div>

          {/* IP 화이트리스트 */}
          <div className="settings-card">
            <h3>IP 화이트리스트</h3>
            <div className="settings-form">
              <div className="ip-list">
                {securitySettings.ipWhitelist.map((ip, index) => (
                  <div key={index} className="ip-item">
                    <span>{ip}</span>
                    <button
                      className="remove-button"
                      onClick={() => {
                        setSecuritySettings(prev => ({
                          ...prev,
                          ipWhitelist: prev.ipWhitelist.filter((_, i) => i !== index)
                        }));
                      }}
                    >
                      <FiX />
                    </button>
                  </div>
                ))}
                <button
                  className="add-ip-button"
                  onClick={() => {
                    const ip = prompt('IP 주소를 입력하세요:');
                    if (ip) {
                      setSecuritySettings(prev => ({
                        ...prev,
                        ipWhitelist: [...prev.ipWhitelist, ip]
                      }));
                    }
                  }}
                >
                  IP 추가
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="settings-actions">
          <button
            className="save-button"
            onClick={() => handleUpdateSecuritySettings(securitySettings)}
            disabled={loading}
          >
            {loading ? '저장 중...' : '설정 저장'}
          </button>
        </div>
      </div>

      {/* 접근 로그 섹션 */}
      <div className="section">
        <div className="section-header">
          <h2>접근 로그</h2>
          <button
            className="refresh-button"
            onClick={loadSecurityData}
            disabled={loading}
          >
            <FiRefreshCw className={loading ? 'spinning' : ''} />
          </button>
        </div>

        <div className="logs-table">
          <table>
            <thead>
              <tr>
                <th>시간</th>
                <th>사용자</th>
                <th>IP 주소</th>
                <th>작업</th>
                <th>상태</th>
              </tr>
            </thead>
            <tbody>
              {accessLogs.map((log, index) => (
                <tr key={index} className={log.type}>
                  <td>{new Date(log.timestamp).toLocaleString()}</td>
                  <td>{log.username}</td>
                  <td>{log.ipAddress}</td>
                  <td>{log.action}</td>
                  <td>
                    <span className={`status-badge ${log.status}`}>
                      {log.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SecurityManager;
