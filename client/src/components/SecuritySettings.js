import React, { useState, useEffect } from 'react';
import { FiSave, FiRefreshCw, FiShield, FiLock, FiUsers } from 'react-icons/fi';
import databaseService from '../services/databaseService';
import '../styles/SecuritySettings.css';

const SecuritySettings = () => {
  const [settings, setSettings] = useState({
    remoteAccess: false,
    autoBackup: true,
    queryLogging: false,
    passwordPolicy: 'medium',
    sessionTimeout: 60,
    maxLoginAttempts: 5
  });
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [originalSettings, setOriginalSettings] = useState(null);

  useEffect(() => {
    fetchSecuritySettings();
    fetchDatabaseUsers();
  }, []);

  const fetchSecuritySettings = async () => {
    try {
      setLoading(true);
      // 실제로는 API 호출이 필요하지만, 현재는 더미 데이터 사용
      const dummySettings = {
        remoteAccess: false,
        autoBackup: true,
        queryLogging: false,
        passwordPolicy: 'medium',
        sessionTimeout: 60,
        maxLoginAttempts: 5
      };
      
      setSettings(dummySettings);
      setOriginalSettings(JSON.parse(JSON.stringify(dummySettings)));
    } catch (error) {
      console.error('보안 설정 조회 오류:', error);
      setError('보안 설정을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDatabaseUsers = async () => {
    try {
      // 실제로는 API 호출이 필요하지만, 현재는 더미 데이터 사용
      const dummyUsers = [
        { username: 'root', host: 'localhost', privileges: ['ALL PRIVILEGES'] },
        { username: 'datory_user', host: 'localhost', privileges: ['SELECT', 'INSERT', 'UPDATE'] },
        { username: 'readonly_user', host: '%', privileges: ['SELECT'] }
      ];
      
      setUsers(dummyUsers);
    } catch (error) {
      console.error('데이터베이스 사용자 조회 오류:', error);
    }
  };

  const handleSettingChange = (setting, value) => {
    setSettings({
      ...settings,
      [setting]: value
    });
  };

  const handleSaveSettings = async () => {
    try {
      setLoading(true);
      
      // 실제로는 API 호출이 필요하지만, 현재는 성공했다고 가정
      // await databaseService.updateSecuritySettings(settings);
      
      setOriginalSettings(JSON.parse(JSON.stringify(settings)));
      setSuccess('보안 설정이 성공적으로 저장되었습니다.');
      
      // 3초 후 성공 메시지 제거
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (error) {
      console.error('보안 설정 저장 오류:', error);
      setError('보안 설정을 저장하는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSettings = () => {
    if (originalSettings) {
      setSettings(JSON.parse(JSON.stringify(originalSettings)));
    }
  };

  const isSettingsChanged = () => {
    if (!originalSettings) return false;
    
    return JSON.stringify(settings) !== JSON.stringify(originalSettings);
  };

  if (loading && !originalSettings) {
    return <div className="loading">보안 설정 로딩 중...</div>;
  }

  return (
    <div className="security-settings-container">
      {error && (
        <div className="error-message">
          <span>{error}</span>
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}
      
      {success && (
        <div className="success-message">
          <span>{success}</span>
          <button onClick={() => setSuccess(null)}>×</button>
        </div>
      )}
      
      <div className="settings-section">
        <div className="section-header">
          <h3><FiShield /> 일반 보안 설정</h3>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>원격 접속 허용</h4>
            <p>외부 IP에서의 데이터베이스 접속을 허용합니다.</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.remoteAccess}
                onChange={(e) => handleSettingChange('remoteAccess', e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>자동 백업</h4>
            <p>일정 주기로 데이터베이스 백업을 자동 생성합니다.</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.autoBackup}
                onChange={(e) => handleSettingChange('autoBackup', e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>쿼리 로깅</h4>
            <p>모든 데이터베이스 쿼리를 로그에 기록합니다.</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.queryLogging}
                onChange={(e) => handleSettingChange('queryLogging', e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>
      
      <div className="settings-section">
        <div className="section-header">
          <h3><FiLock /> 인증 설정</h3>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>비밀번호 정책</h4>
            <p>데이터베이스 사용자 비밀번호 강도 정책입니다.</p>
          </div>
          <div className="setting-control">
            <select
              value={settings.passwordPolicy}
              onChange={(e) => handleSettingChange('passwordPolicy', e.target.value)}
            >
              <option value="low">낮음 (최소 4자)</option>
              <option value="medium">중간 (최소 8자, 숫자 포함)</option>
              <option value="high">높음 (최소 10자, 숫자, 특수문자 포함)</option>
              <option value="very-high">매우 높음 (최소 12자, 대소문자, 숫자, 특수문자 포함)</option>
            </select>
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>세션 타임아웃 (분)</h4>
            <p>사용자 세션 자동 종료 시간입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="5"
              max="1440"
              value={settings.sessionTimeout}
              onChange={(e) => handleSettingChange('sessionTimeout', parseInt(e.target.value))}
            />
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>최대 로그인 시도 횟수</h4>
            <p>계정 잠금 전 허용되는 로그인 실패 횟수입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="1"
              max="10"
              value={settings.maxLoginAttempts}
              onChange={(e) => handleSettingChange('maxLoginAttempts', parseInt(e.target.value))}
            />
          </div>
        </div>
      </div>
      
      <div className="settings-section">
        <div className="section-header">
          <h3><FiUsers /> 데이터베이스 사용자</h3>
        </div>
        
        <div className="users-table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>사용자명</th>
                <th>호스트</th>
                <th>권한</th>
                <th>작업</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user, index) => (
                <tr key={index}>
                  <td>{user.username}</td>
                  <td>{user.host}</td>
                  <td>
                    <div className="privileges-list">
                      {user.privileges.map((privilege, i) => (
                        <span key={i} className="privilege-tag">{privilege}</span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <button className="action-button small">
                      편집
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="users-actions">
          <button className="secondary-button">
            새 사용자 추가
          </button>
        </div>
      </div>
      
      <div className="settings-actions">
        <button
          className="secondary-button"
          onClick={handleResetSettings}
          disabled={!isSettingsChanged()}
        >
          <FiRefreshCw /> 변경사항 취소
        </button>
        <button
          className="primary-button"
          onClick={handleSaveSettings}
          disabled={!isSettingsChanged() || loading}
        >
          <FiSave /> 설정 저장
        </button>
      </div>
    </div>
  );
};

export default SecuritySettings;
