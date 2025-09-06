// SystemSettings.js - 시스템 설정 컴포넌트
import React, { useState } from 'react';
import { FiSettings, FiSave, FiRefreshCw } from 'react-icons/fi';
import { useModal } from '../../contexts/ModalContext';
import './AdminComponents.css';

function SystemSettings() {
  const { showSuccess, showError } = useModal();
  
  const [settings, setSettings] = useState({
    siteName: 'DATORY',
    maxUsers: 1000,
    enableRegistration: true,
    maintenanceMode: false
  });

  const handleSave = () => {
    showSuccess('설정이 저장되었습니다.');
  };

  return (
    <div className="system-settings">
      <div className="settings-header">
        <h2>시스템 설정</h2>
        <p>시스템 전반적인 설정을 관리합니다</p>
      </div>

      <div className="settings-form">
        <div className="setting-group">
          <label>사이트 이름</label>
          <input
            type="text"
            value={settings.siteName}
            onChange={(e) => setSettings({...settings, siteName: e.target.value})}
          />
        </div>

        <div className="setting-group">
          <label>최대 사용자 수</label>
          <input
            type="number"
            value={settings.maxUsers}
            onChange={(e) => setSettings({...settings, maxUsers: parseInt(e.target.value)})}
          />
        </div>

        <div className="setting-group">
          <label>
            <input
              type="checkbox"
              checked={settings.enableRegistration}
              onChange={(e) => setSettings({...settings, enableRegistration: e.target.checked})}
            />
            회원가입 허용
          </label>
        </div>

        <div className="setting-group">
          <label>
            <input
              type="checkbox"
              checked={settings.maintenanceMode}
              onChange={(e) => setSettings({...settings, maintenanceMode: e.target.checked})}
            />
            유지보수 모드
          </label>
        </div>

        <button className="save-btn" onClick={handleSave}>
          <FiSave />
          설정 저장
        </button>
      </div>
    </div>
  );
}

export default SystemSettings;
