import React, { useState, useEffect } from 'react';
import { FiSave, FiRefreshCw, FiDatabase, FiCpu, FiHardDrive } from 'react-icons/fi';
import databaseService from '../services/databaseService';
import '../styles/DatabaseSettings.css';

const DatabaseSettings = () => {
  const [settings, setSettings] = useState({
    // 일반 설정
    autoOptimize: true,
    maxConnections: 100,
    queryTimeout: 30,
    
    // 고급 설정
    cacheSize: 64,
    characterSet: 'utf8mb4',
    logLevel: 'info',
    
    // 성능 설정
    bufferPoolSize: 128,
    threadCacheSize: 8,
    tableOpenCache: 2000,
    
    // 스토리지 설정
    dataDir: '/var/lib/mysql',
    tmpDir: '/tmp',
    innodbFilePerTable: true
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [originalSettings, setOriginalSettings] = useState(null);

  useEffect(() => {
    fetchDatabaseSettings();
  }, []);

  const fetchDatabaseSettings = async () => {
    try {
      setLoading(true);
      // 실제로는 API 호출이 필요하지만, 현재는 더미 데이터 사용
      const dummySettings = {
        // 일반 설정
        autoOptimize: true,
        maxConnections: 100,
        queryTimeout: 30,
        
        // 고급 설정
        cacheSize: 64,
        characterSet: 'utf8mb4',
        logLevel: 'info',
        
        // 성능 설정
        bufferPoolSize: 128,
        threadCacheSize: 8,
        tableOpenCache: 2000,
        
        // 스토리지 설정
        dataDir: '/var/lib/mysql',
        tmpDir: '/tmp',
        innodbFilePerTable: true
      };
      
      setSettings(dummySettings);
      setOriginalSettings(JSON.parse(JSON.stringify(dummySettings)));
    } catch (error) {
      console.error('데이터베이스 설정 조회 오류:', error);
      setError('데이터베이스 설정을 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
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
      // await databaseService.updateDatabaseSettings(settings);
      
      setOriginalSettings(JSON.parse(JSON.stringify(settings)));
      setSuccess('데이터베이스 설정이 성공적으로 저장되었습니다.');
      
      // 3초 후 성공 메시지 제거
      setTimeout(() => {
        setSuccess(null);
      }, 3000);
    } catch (error) {
      console.error('데이터베이스 설정 저장 오류:', error);
      setError('데이터베이스 설정을 저장하는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSettings = () => {
    if (originalSettings) {
      setSettings(JSON.parse(JSON.stringify(originalSettings)));
    }
  };

  const handleRestoreDefaults = () => {
    // 기본값으로 복원
    const defaultSettings = {
      // 일반 설정
      autoOptimize: true,
      maxConnections: 150,
      queryTimeout: 60,
      
      // 고급 설정
      cacheSize: 128,
      characterSet: 'utf8mb4',
      logLevel: 'info',
      
      // 성능 설정
      bufferPoolSize: 256,
      threadCacheSize: 16,
      tableOpenCache: 4000,
      
      // 스토리지 설정
      dataDir: '/var/lib/mysql',
      tmpDir: '/tmp',
      innodbFilePerTable: true
    };
    
    setSettings(defaultSettings);
  };

  const isSettingsChanged = () => {
    if (!originalSettings) return false;
    
    return JSON.stringify(settings) !== JSON.stringify(originalSettings);
  };

  if (loading && !originalSettings) {
    return <div className="loading">데이터베이스 설정 로딩 중...</div>;
  }

  return (
    <div className="database-settings-container">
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
          <h3><FiDatabase /> 일반 설정</h3>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>자동 최적화</h4>
            <p>일정 주기로 데이터베이스 테이블을 최적화합니다.</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.autoOptimize}
                onChange={(e) => handleSettingChange('autoOptimize', e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>최대 연결 수</h4>
            <p>데이터베이스에 허용되는 최대 동시 연결 수입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="10"
              max="1000"
              value={settings.maxConnections}
              onChange={(e) => handleSettingChange('maxConnections', parseInt(e.target.value))}
            />
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>쿼리 타임아웃 (초)</h4>
            <p>쿼리 실행 최대 대기 시간입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="5"
              max="300"
              value={settings.queryTimeout}
              onChange={(e) => handleSettingChange('queryTimeout', parseInt(e.target.value))}
            />
          </div>
        </div>
      </div>
      
      <div className="settings-section">
        <div className="section-header">
          <h3><FiCpu /> 성능 설정</h3>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>버퍼 풀 크기 (MB)</h4>
            <p>InnoDB 버퍼 풀에 할당할 메모리 크기입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="8"
              max="4096"
              value={settings.bufferPoolSize}
              onChange={(e) => handleSettingChange('bufferPoolSize', parseInt(e.target.value))}
            />
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>스레드 캐시 크기</h4>
            <p>재사용을 위해 캐시할 클라이언트 스레드 수입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="0"
              max="100"
              value={settings.threadCacheSize}
              onChange={(e) => handleSettingChange('threadCacheSize', parseInt(e.target.value))}
            />
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>테이블 오픈 캐시</h4>
            <p>모든 스레드에서 열린 테이블 수를 지정합니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="400"
              max="10000"
              value={settings.tableOpenCache}
              onChange={(e) => handleSettingChange('tableOpenCache', parseInt(e.target.value))}
            />
          </div>
        </div>
      </div>
      
      <div className="settings-section">
        <div className="section-header">
          <h3><FiHardDrive /> 스토리지 설정</h3>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>데이터 디렉토리</h4>
            <p>데이터베이스 파일이 저장되는 디렉토리입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="text"
              value={settings.dataDir}
              onChange={(e) => handleSettingChange('dataDir', e.target.value)}
            />
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>임시 디렉토리</h4>
            <p>임시 파일이 저장되는 디렉토리입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="text"
              value={settings.tmpDir}
              onChange={(e) => handleSettingChange('tmpDir', e.target.value)}
            />
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>테이블별 파일 사용</h4>
            <p>각 InnoDB 테이블을 별도의 파일로 저장합니다.</p>
          </div>
          <div className="setting-control">
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={settings.innodbFilePerTable}
                onChange={(e) => handleSettingChange('innodbFilePerTable', e.target.checked)}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>
      
      <div className="settings-section">
        <div className="section-header">
          <h3>고급 설정</h3>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>쿼리 캐시 크기 (MB)</h4>
            <p>쿼리 결과 캐싱에 사용할 메모리 크기입니다.</p>
          </div>
          <div className="setting-control">
            <input
              type="number"
              min="0"
              max="512"
              value={settings.cacheSize}
              onChange={(e) => handleSettingChange('cacheSize', parseInt(e.target.value))}
            />
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>문자 인코딩</h4>
            <p>데이터베이스 기본 문자 인코딩입니다.</p>
          </div>
          <div className="setting-control">
            <select
              value={settings.characterSet}
              onChange={(e) => handleSettingChange('characterSet', e.target.value)}
            >
              <option value="utf8mb4">UTF-8 (utf8mb4)</option>
              <option value="utf8">UTF-8 (utf8)</option>
              <option value="latin1">Latin1</option>
              <option value="euckr">EUC-KR</option>
            </select>
          </div>
        </div>
        
        <div className="setting-item">
          <div className="setting-info">
            <h4>로그 레벨</h4>
            <p>데이터베이스 로깅 상세 수준입니다.</p>
          </div>
          <div className="setting-control">
            <select
              value={settings.logLevel}
              onChange={(e) => handleSettingChange('logLevel', e.target.value)}
            >
              <option value="error">오류만</option>
              <option value="warning">경고</option>
              <option value="info">정보</option>
              <option value="debug">디버그</option>
            </select>
          </div>
        </div>
      </div>
      
      <div className="settings-actions">
        <button
          className="secondary-button"
          onClick={handleRestoreDefaults}
        >
          기본값으로 복원
        </button>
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

export default DatabaseSettings;
