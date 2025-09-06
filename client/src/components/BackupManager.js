import React, { useState, useEffect } from 'react';
import { 
  FiDownload, FiUpload, FiClock, FiCalendar, 
  FiHardDrive, FiCheck, FiX, FiRefreshCw 
} from 'react-icons/fi';
import databaseService from '../services/databaseService';
import './BackupManager.css';

const BackupManager = () => {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [scheduleConfig, setScheduleConfig] = useState({
    enabled: false,
    interval: 'daily',
    time: '00:00',
    retention: 7
  });
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // 백업 목록 로드
  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    try {
      setLoading(true);
      const response = await databaseService.getBackups();
      if (response.success) {
        setBackups(response.backups);
      }
      setLoading(false);
    } catch (error) {
      setError('백업 목록을 불러오는 중 오류가 발생했습니다.');
      setLoading(false);
    }
  };

  // 새 백업 생성
  const handleCreateBackup = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      
      const response = await databaseService.createBackup();
      if (response.success) {
        setSuccess('백업이 성공적으로 생성되었습니다.');
        loadBackups();
      }
    } catch (error) {
      setError('백업 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 백업 복원
  const handleRestoreBackup = async (backupId) => {
    if (!window.confirm('정말로 이 백업을 복원하시겠습니까? 현재 데이터는 백업 데이터로 대체됩니다.')) {
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');
      
      const response = await databaseService.restoreBackup(backupId);
      if (response.success) {
        setSuccess('백업이 성공적으로 복원되었습니다.');
      }
    } catch (error) {
      setError('백업 복원 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 백업 다운로드
  const handleDownloadBackup = async (backup) => {
    try {
      setLoading(true);
      const response = await databaseService.downloadBackup(backup.id);
      
      // 파일 다운로드
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `backup_${backup.timestamp}.sql`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      setLoading(false);
    } catch (error) {
      setError('백업 다운로드 중 오류가 발생했습니다.');
      setLoading(false);
    }
  };

  // 백업 스케줄 설정
  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await databaseService.setBackupSchedule(scheduleConfig);
      if (response.success) {
        setSuccess('백업 스케줄이 설정되었습니다.');
        setShowScheduleModal(false);
      }
    } catch (error) {
      setError('백업 스케줄 설정 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="backup-manager">
      {/* 상단 액션 버튼 */}
      <div className="backup-actions">
        <button
          className="action-button primary"
          onClick={handleCreateBackup}
          disabled={loading}
        >
          <FiHardDrive /> 새 백업 생성
        </button>
        <button
          className="action-button secondary"
          onClick={() => setShowScheduleModal(true)}
        >
          <FiClock /> 백업 스케줄 설정
        </button>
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

      {/* 백업 목록 */}
      <div className="backup-list">
        <div className="list-header">
          <h3>백업 목록</h3>
          <button
            className="refresh-button"
            onClick={loadBackups}
            disabled={loading}
          >
            <FiRefreshCw className={loading ? 'spinning' : ''} />
          </button>
        </div>

        <div className="backup-grid">
          {backups.map((backup) => (
            <div key={backup.id} className="backup-card">
              <div className="backup-info">
                <div className="backup-meta">
                  <span className="backup-date">
                    <FiCalendar />
                    {new Date(backup.timestamp).toLocaleDateString()}
                  </span>
                  <span className="backup-time">
                    <FiClock />
                    {new Date(backup.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="backup-size">
                  {(backup.size / (1024 * 1024)).toFixed(2)} MB
                </div>
              </div>

              <div className="backup-actions">
                <button
                  className="action-button"
                  onClick={() => handleDownloadBackup(backup)}
                  disabled={loading}
                >
                  <FiDownload /> 다운로드
                </button>
                <button
                  className="action-button warning"
                  onClick={() => handleRestoreBackup(backup.id)}
                  disabled={loading}
                >
                  <FiUpload /> 복원
                </button>
              </div>
            </div>
          ))}

          {backups.length === 0 && !loading && (
            <div className="no-backups">
              백업이 없습니다. 새 백업을 생성해주세요.
            </div>
          )}
        </div>
      </div>

      {/* 백업 스케줄 설정 모달 */}
      {showScheduleModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>백업 스케줄 설정</h2>
              <button
                className="close-button"
                onClick={() => setShowScheduleModal(false)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit}>
              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={scheduleConfig.enabled}
                    onChange={(e) => setScheduleConfig({
                      ...scheduleConfig,
                      enabled: e.target.checked
                    })}
                  />
                  자동 백업 활성화
                </label>
              </div>

              <div className="form-group">
                <label>백업 주기</label>
                <select
                  value={scheduleConfig.interval}
                  onChange={(e) => setScheduleConfig({
                    ...scheduleConfig,
                    interval: e.target.value
                  })}
                  disabled={!scheduleConfig.enabled}
                >
                  <option value="hourly">매시간</option>
                  <option value="daily">매일</option>
                  <option value="weekly">매주</option>
                  <option value="monthly">매월</option>
                </select>
              </div>

              <div className="form-group">
                <label>백업 시간</label>
                <input
                  type="time"
                  value={scheduleConfig.time}
                  onChange={(e) => setScheduleConfig({
                    ...scheduleConfig,
                    time: e.target.value
                  })}
                  disabled={!scheduleConfig.enabled || scheduleConfig.interval === 'hourly'}
                />
              </div>

              <div className="form-group">
                <label>보관 기간 (일)</label>
                <input
                  type="number"
                  value={scheduleConfig.retention}
                  onChange={(e) => setScheduleConfig({
                    ...scheduleConfig,
                    retention: parseInt(e.target.value)
                  })}
                  min="1"
                  max="365"
                  disabled={!scheduleConfig.enabled}
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowScheduleModal(false)}
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="submit-button"
                  disabled={loading}
                >
                  {loading ? '저장 중...' : '설정 저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BackupManager;
