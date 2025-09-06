import React, { useState, useEffect } from 'react';
import { 
  FiDatabase, FiHardDrive, FiCpu, FiSettings, 
  FiSave, FiRefreshCw, FiCheck, FiX 
} from 'react-icons/fi';
import databaseService from '../services/databaseService';
import './SettingsManager.css';

const SettingsManager = () => {
  const [settings, setSettings] = useState({
    database: {
      maxConnections: 100,
      connectionTimeout: 60,
      waitTimeout: 28800,
      interactiveTimeout: 28800,
      maxAllowedPacket: 16777216,
    },
    performance: {
      queryCache: true,
      queryCacheSize: 16777216,
      queryCacheType: 'ON',
      keyBufferSize: 8388608,
      tableOpenCache: 2000,
      threadCache: true,
      threadCacheSize: 16,
    },
    storage: {
      innodbBufferPoolSize: 134217728,
      innodbLogFileSize: 50331648,
      innodbLogBufferSize: 8388608,
      innodbFlushLogAtTrx: 1,
      innodbFlushMethod: 'O_DIRECT',
    },
    optimization: {
      slowQueryLog: true,
      slowQueryTime: 2,
      optimizerSwitch: 'index_merge=on,index_merge_union=on',
      optimizerSearchDepth: 62,
    }
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('database');
  const [performanceMetrics, setPerformanceMetrics] = useState(null);

  // 설정 로드
  useEffect(() => {
    loadSettings();
    loadPerformanceMetrics();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await databaseService.getDatabaseSettings();
      if (response.success) {
        setSettings(response.settings);
      }
      setLoading(false);
    } catch (error) {
      setError('설정을 불러오는 중 오류가 발생했습니다.');
      setLoading(false);
    }
  };

  const loadPerformanceMetrics = async () => {
    try {
      const response = await databaseService.getPerformanceMetrics();
      if (response.success) {
        setPerformanceMetrics(response.metrics);
      }
    } catch (error) {
      console.error('성능 메트릭을 불러오는 중 오류가 발생했습니다.');
    }
  };

  // 설정 저장
  const handleSaveSettings = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const response = await databaseService.updateDatabaseSettings(settings);
      if (response.success) {
        setSuccess('설정이 성공적으로 저장되었습니다. 일부 설정은 데이터베이스 재시작 후 적용됩니다.');
      }
    } catch (error) {
      setError('설정 저장 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 설정값 변경 처리
  const handleSettingChange = (category, key, value) => {
    setSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value
      }
    }));
  };

  // 단위 변환 (바이트 → MB/GB)
  const formatBytes = (bytes) => {
    if (bytes >= 1073741824) {
      return `${(bytes / 1073741824).toFixed(2)} GB`;
    }
    return `${(bytes / 1048576).toFixed(2)} MB`;
  };

  return (
    <div className="settings-manager">
      {/* 성능 메트릭스 */}
      {performanceMetrics && (
        <div className="performance-metrics">
          <div className="metric-card">
            <FiCpu className="metric-icon" />
            <div className="metric-content">
              <h3>CPU 사용률</h3>
              <p>{performanceMetrics.cpuUsage}%</p>
            </div>
          </div>
          <div className="metric-card">
            <FiHardDrive className="metric-icon" />
            <div className="metric-content">
              <h3>메모리 사용률</h3>
              <p>{performanceMetrics.memoryUsage}%</p>
            </div>
          </div>
          <div className="metric-card">
            <FiDatabase className="metric-icon" />
            <div className="metric-content">
              <h3>디스크 사용률</h3>
              <p>{performanceMetrics.diskUsage}%</p>
            </div>
          </div>
        </div>
      )}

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

      {/* 설정 탭 */}
      <div className="settings-container">
        <div className="settings-tabs">
          <button
            className={`tab-button ${activeTab === 'database' ? 'active' : ''}`}
            onClick={() => setActiveTab('database')}
          >
            <FiDatabase /> 데이터베이스
          </button>
          <button
            className={`tab-button ${activeTab === 'performance' ? 'active' : ''}`}
            onClick={() => setActiveTab('performance')}
          >
            <FiCpu /> 성능
          </button>
          <button
            className={`tab-button ${activeTab === 'storage' ? 'active' : ''}`}
            onClick={() => setActiveTab('storage')}
          >
            <FiHardDrive /> 스토리지
          </button>
          <button
            className={`tab-button ${activeTab === 'optimization' ? 'active' : ''}`}
            onClick={() => setActiveTab('optimization')}
          >
            <FiSettings /> 최적화
          </button>
        </div>

        <div className="settings-content">
          {/* 데이터베이스 설정 */}
          {activeTab === 'database' && (
            <div className="settings-section">
              <h3>데이터베이스 설정</h3>
              <div className="settings-grid">
                <div className="setting-item">
                  <label>최대 연결 수</label>
                  <input
                    type="number"
                    value={settings.database.maxConnections}
                    onChange={(e) => handleSettingChange('database', 'maxConnections', parseInt(e.target.value))}
                    min="1"
                    max="1000"
                  />
                  <span className="setting-description">
                    동시에 허용되는 최대 연결 수
                  </span>
                </div>
                <div className="setting-item">
                  <label>연결 타임아웃 (초)</label>
                  <input
                    type="number"
                    value={settings.database.connectionTimeout}
                    onChange={(e) => handleSettingChange('database', 'connectionTimeout', parseInt(e.target.value))}
                    min="1"
                    max="3600"
                  />
                  <span className="setting-description">
                    연결 시도 제한 시간
                  </span>
                </div>
                <div className="setting-item">
                  <label>대기 타임아웃 (초)</label>
                  <input
                    type="number"
                    value={settings.database.waitTimeout}
                    onChange={(e) => handleSettingChange('database', 'waitTimeout', parseInt(e.target.value))}
                    min="1"
                    max="86400"
                  />
                  <span className="setting-description">
                    비활성 연결 대기 시간
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 성능 설정 */}
          {activeTab === 'performance' && (
            <div className="settings-section">
              <h3>성능 설정</h3>
              <div className="settings-grid">
                <div className="setting-item">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={settings.performance.queryCache}
                      onChange={(e) => handleSettingChange('performance', 'queryCache', e.target.checked)}
                    />
                    쿼리 캐시 사용
                  </label>
                  <span className="setting-description">
                    자주 사용되는 쿼리 결과를 캐시에 저장
                  </span>
                </div>
                <div className="setting-item">
                  <label>쿼리 캐시 크기</label>
                  <input
                    type="number"
                    value={settings.performance.queryCacheSize}
                    onChange={(e) => handleSettingChange('performance', 'queryCacheSize', parseInt(e.target.value))}
                    min="0"
                    step="1048576"
                  />
                  <span className="setting-description">
                    현재: {formatBytes(settings.performance.queryCacheSize)}
                  </span>
                </div>
                <div className="setting-item">
                  <label>스레드 캐시 크기</label>
                  <input
                    type="number"
                    value={settings.performance.threadCacheSize}
                    onChange={(e) => handleSettingChange('performance', 'threadCacheSize', parseInt(e.target.value))}
                    min="0"
                    max="100"
                  />
                  <span className="setting-description">
                    재사용할 스레드의 수
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 스토리지 설정 */}
          {activeTab === 'storage' && (
            <div className="settings-section">
              <h3>스토리지 설정</h3>
              <div className="settings-grid">
                <div className="setting-item">
                  <label>InnoDB 버퍼 풀 크기</label>
                  <input
                    type="number"
                    value={settings.storage.innodbBufferPoolSize}
                    onChange={(e) => handleSettingChange('storage', 'innodbBufferPoolSize', parseInt(e.target.value))}
                    min="0"
                    step="1048576"
                  />
                  <span className="setting-description">
                    현재: {formatBytes(settings.storage.innodbBufferPoolSize)}
                  </span>
                </div>
                <div className="setting-item">
                  <label>InnoDB 로그 파일 크기</label>
                  <input
                    type="number"
                    value={settings.storage.innodbLogFileSize}
                    onChange={(e) => handleSettingChange('storage', 'innodbLogFileSize', parseInt(e.target.value))}
                    min="0"
                    step="1048576"
                  />
                  <span className="setting-description">
                    현재: {formatBytes(settings.storage.innodbLogFileSize)}
                  </span>
                </div>
                <div className="setting-item">
                  <label>InnoDB 플러시 방법</label>
                  <select
                    value={settings.storage.innodbFlushMethod}
                    onChange={(e) => handleSettingChange('storage', 'innodbFlushMethod', e.target.value)}
                  >
                    <option value="O_DIRECT">O_DIRECT</option>
                    <option value="O_DSYNC">O_DSYNC</option>
                    <option value="fsync">fsync</option>
                  </select>
                  <span className="setting-description">
                    데이터 파일 플러시 방법
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 최적화 설정 */}
          {activeTab === 'optimization' && (
            <div className="settings-section">
              <h3>최적화 설정</h3>
              <div className="settings-grid">
                <div className="setting-item">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={settings.optimization.slowQueryLog}
                      onChange={(e) => handleSettingChange('optimization', 'slowQueryLog', e.target.checked)}
                    />
                    느린 쿼리 로그
                  </label>
                  <span className="setting-description">
                    실행 시간이 긴 쿼리를 로깅
                  </span>
                </div>
                <div className="setting-item">
                  <label>느린 쿼리 기준 시간 (초)</label>
                  <input
                    type="number"
                    value={settings.optimization.slowQueryTime}
                    onChange={(e) => handleSettingChange('optimization', 'slowQueryTime', parseInt(e.target.value))}
                    min="0"
                    max="10"
                  />
                  <span className="setting-description">
                    이 시간을 초과하는 쿼리를 로깅
                  </span>
                </div>
                <div className="setting-item">
                  <label>옵티마이저 검색 깊이</label>
                  <input
                    type="number"
                    value={settings.optimization.optimizerSearchDepth}
                    onChange={(e) => handleSettingChange('optimization', 'optimizerSearchDepth', parseInt(e.target.value))}
                    min="0"
                    max="100"
                  />
                  <span className="setting-description">
                    쿼리 실행 계획 검색 깊이
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 설정 저장 버튼 */}
        <div className="settings-actions">
          <button
            className="refresh-button"
            onClick={loadSettings}
            disabled={loading}
          >
            <FiRefreshCw className={loading ? 'spinning' : ''} />
            새로고침
          </button>
          <button
            className="save-button"
            onClick={handleSaveSettings}
            disabled={loading}
          >
            <FiSave />
            {loading ? '저장 중...' : '설정 저장'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsManager;
