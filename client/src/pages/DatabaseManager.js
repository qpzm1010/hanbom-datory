import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';
import { FiDatabase, FiTable, FiList, FiSearch, FiSettings, FiLock, 
  FiDownload, FiUpload, FiRefreshCw, FiClock, FiAlertCircle } from 'react-icons/fi';
import databaseService from '../services/databaseService';
import authService from '../services/authService';
import '../styles/DatabaseManager.css';

// 컴포넌트 임포트
import TableStructure from '../components/TableStructure';
import TableData from '../components/TableData';
import QueryExecutor from '../components/QueryExecutor';
import SecuritySettings from '../components/SecuritySettings';
import DatabaseSettings from '../components/DatabaseSettings';
import CreateTableModal from '../components/modals/CreateTableModal';
import BackupModal from '../components/modals/BackupModal';
import RestoreModal from '../components/modals/RestoreModal';

// Chart.js 등록
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const DatabaseManager = () => {
  const navigate = useNavigate();
  
  // 상태 관리
  const [activeSection, setActiveSection] = useState('dashboard');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  // 데이터베이스 상태
  const [dbStats, setDbStats] = useState(null);
  const [performanceMetrics, setPerformanceMetrics] = useState(null);
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [queryHistory, setQueryHistory] = useState([]);
  const [backups, setBackups] = useState([]);
  
  // 모달 상태
  const [showCreateTable, setShowCreateTable] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState(null);
  
  // 테이블 관리 상태
  const [activeTableTab, setActiveTableTab] = useState('structure');
  
  // 페이지네이션
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // 필터 및 정렬
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [filters, setFilters] = useState({});

  // 관리자 권한 확인
  useEffect(() => {
    const checkAdminPermission = async () => {
      // 로그인 상태 확인
      if (!authService.isLoggedIn()) {
        navigate('/login', { state: { from: '/admin/database', message: "로그인이 필요합니다." } });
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

  // 초기 데이터 로드
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        await Promise.all([
          fetchDatabaseStats(),
          fetchTables(),
          fetchPerformanceMetrics(),
          fetchQueryHistory(),
          fetchBackups()
        ]);
        setLoading(false);
      } catch (error) {
        setError('초기 데이터 로드 중 오류가 발생했습니다.');
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  // 데이터베이스 통계 조회
  const fetchDatabaseStats = async () => {
    try {
      const response = await databaseService.getDatabaseStats();
      if (response.success) {
        setDbStats(response.stats);
      }
    } catch (error) {
      console.error('데이터베이스 통계 조회 오류:', error);
    }
  };

  // 테이블 목록 조회
  const fetchTables = async () => {
    try {
      const response = await databaseService.getTables();
      if (response.success) {
        setTables(response.tables);
      }
    } catch (error) {
      console.error('테이블 목록 조회 오류:', error);
    }
  };

  // 성능 메트릭스 조회
  const fetchPerformanceMetrics = async () => {
    try {
      const response = await databaseService.getPerformanceMetrics();
      if (response.success) {
        setPerformanceMetrics(response.metrics);
      }
    } catch (error) {
      console.error('성능 메트릭스 조회 오류:', error);
    }
  };

  // 쿼리 히스토리 조회
  const fetchQueryHistory = async () => {
    try {
      const response = await databaseService.getQueryHistory();
      if (response.success) {
        setQueryHistory(response.history);
      }
    } catch (error) {
      console.error('쿼리 히스토리 조회 오류:', error);
    }
  };

  // 백업 목록 조회
  const fetchBackups = async () => {
    try {
      const response = await databaseService.getBackups();
      if (response.success) {
        setBackups(response.history || []);
      }
    } catch (error) {
      console.error('백업 목록 조회 오류:', error);
    }
  };

  // 테이블 생성
  const handleCreateTable = async (tableData) => {
    try {
      setLoading(true);
      const response = await databaseService.createTable(tableData);
      if (response.success) {
        setSuccess('테이블이 성공적으로 생성되었습니다.');
        fetchTables();
        setShowCreateTable(false);
      }
    } catch (error) {
      setError('테이블 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 백업 생성
  const handleCreateBackup = async (options) => {
    try {
      setLoading(true);
      const response = await databaseService.createBackup(options);
      if (response.success) {
        setSuccess('백업이 성공적으로 생성되었습니다.');
        fetchBackups();
        setShowBackupModal(false);
      }
    } catch (error) {
      setError('백업 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 백업 복원
  const handleRestoreBackup = async (options) => {
    try {
      setLoading(true);
      const response = await databaseService.restoreBackup(options.backupId, {
        dropExistingTables: options.dropExistingTables,
        ignoreErrors: options.ignoreErrors
      });
      
      if (response.success) {
        setSuccess('백업이 성공적으로 복원되었습니다.');
        fetchTables();
        fetchDatabaseStats();
        setShowRestoreModal(false);
      }
    } catch (error) {
      setError('백업 복원 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 쿼리 실행 후 처리
  const handleQueryExecuted = (queryData) => {
    setQueryHistory([queryData, ...queryHistory]);
  };

  // 대시보드 섹션 렌더링
  const renderDashboard = () => {
    if (!dbStats || !performanceMetrics) {
      return <div className="loading">데이터 로딩 중...</div>;
    }

    return (
      <div className="dashboard-section">
        <div className="stats-grid">
          <div className="stat-card">
            <FiDatabase className="stat-icon" />
            <div className="stat-content">
              <h3>데이터베이스 크기</h3>
              <p>{dbStats.databaseSize}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiTable className="stat-icon" />
            <div className="stat-content">
              <h3>총 테이블</h3>
              <p>{dbStats.totalTables}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiList className="stat-icon" />
            <div className="stat-content">
              <h3>총 레코드</h3>
              <p>{dbStats.totalRows.toLocaleString()}</p>
            </div>
          </div>
          <div className="stat-card">
            <FiClock className="stat-icon" />
            <div className="stat-content">
              <h3>업타임</h3>
              <p>{performanceMetrics.uptime}</p>
            </div>
          </div>
        </div>

        <div className="charts-grid">
          <div className="chart-card">
            <h3>메모리 사용량</h3>
            <Line
              data={performanceMetrics.memoryUsage}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom'
                  }
                }
              }}
            />
          </div>
          <div className="chart-card">
            <h3>쿼리 처리량</h3>
            <Bar
              data={performanceMetrics.queryThroughput}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom'
                  }
                }
              }}
            />
          </div>
          <div className="chart-card">
            <h3>테이블 크기 분포</h3>
            <Pie
              data={performanceMetrics.tableSizes}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom'
                  }
                }
              }}
            />
          </div>
        </div>

        <div className="recent-queries">
          <h3>최근 쿼리</h3>
          <div className="query-list">
            {queryHistory.slice(0, 5).map((query, index) => (
              <div key={index} className="query-item">
                <div className="query-info">
                  <span className="query-time">{query.timestamp}</span>
                  <span className={`query-status ${query.status}`}>
                    {query.status}
                  </span>
                </div>
                <pre className="query-sql">{query.sql}</pre>
                <div className="query-meta">
                  <span>실행 시간: {query.executionTime}ms</span>
                  <span>영향 받은 행: {query.affectedRows}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // 테이블 관리 섹션 렌더링
  const renderTables = () => {
    return (
      <div className="tables-section">
        <div className="section-header">
          <h2>테이블 관리</h2>
          <div className="action-buttons">
            <button className="primary-button" onClick={() => setShowCreateTable(true)}>
              <FiTable /> 새 테이블 생성
            </button>
          </div>
        </div>

        <div className="search-filter">
          <input
            type="text"
            placeholder="테이블 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="tables-list">
          {tables.filter(table => table.toLowerCase().includes(searchTerm.toLowerCase()))
            .map((table, index) => (
              <div 
                key={index} 
                className={`table-item ${selectedTable === table ? 'selected' : ''}`}
                onClick={() => setSelectedTable(table)}
              >
                <FiTable className="table-icon" />
                <span className="table-name">{table}</span>
                <div className="table-actions">
                  <button className="action-button" onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTable(table);
                    setActiveTableTab('structure');
                  }}>
                    <FiList /> 구조
                  </button>
                  <button className="action-button" onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTable(table);
                    setActiveTableTab('data');
                  }}>
                    <FiSearch /> 데이터
                  </button>
                </div>
              </div>
            ))}
        </div>

        {selectedTable && (
          <div className="table-details">
            <h3>{selectedTable} 테이블</h3>
            <div className="tabs">
              <button 
                className={`tab ${activeTableTab === 'structure' ? 'active' : ''}`}
                onClick={() => setActiveTableTab('structure')}
              >
                구조
              </button>
              <button 
                className={`tab ${activeTableTab === 'data' ? 'active' : ''}`}
                onClick={() => setActiveTableTab('data')}
              >
                데이터
              </button>
            </div>
            <div className="tab-content">
              {activeTableTab === 'structure' && (
                <TableStructure 
                  tableName={selectedTable} 
                  onRefresh={fetchTables}
                />
              )}
              {activeTableTab === 'data' && (
                <TableData 
                  tableName={selectedTable}
                />
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // 쿼리 도구 섹션 렌더링
  const renderQuery = () => {
    return (
      <div className="query-section">
        <div className="section-header">
          <h2>SQL 쿼리 도구</h2>
        </div>

        <QueryExecutor onQueryExecuted={handleQueryExecuted} />
      </div>
    );
  };

  // 백업 관리 섹션 렌더링
  const renderBackup = () => {
    return (
      <div className="backup-section">
        <div className="section-header">
          <h2>백업 관리</h2>
          <div className="action-buttons">
            <button className="primary-button" onClick={() => setShowBackupModal(true)}>
              <FiDownload /> 새 백업 생성
            </button>
          </div>
        </div>

        <div className="backup-info">
          <div className="info-card">
            <h3>마지막 백업</h3>
            <p>{backups.length > 0 ? new Date(backups[0].created_at).toLocaleString() : '백업 없음'}</p>
          </div>
          <div className="info-card">
            <h3>백업 수</h3>
            <p>{backups.length}</p>
          </div>
          <div className="info-card">
            <h3>총 백업 크기</h3>
            <p>{backups.length > 0 ? 
              `${(backups.reduce((sum, backup) => sum + backup.size, 0) / 1024 / 1024).toFixed(2)} MB` : 
              '0 MB'}</p>
          </div>
        </div>

        <div className="backup-list">
          <h3>백업 목록</h3>
          {backups.length === 0 ? (
            <div className="no-data">백업이 없습니다.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>파일명</th>
                  <th>생성일</th>
                  <th>크기</th>
                  <th>작업</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((backup, index) => (
                  <tr key={index}>
                    <td>{backup.filename}</td>
                    <td>{new Date(backup.created_at).toLocaleString()}</td>
                    <td>{(backup.size / 1024 / 1024).toFixed(2)} MB</td>
                    <td>
                      <button 
                        className="action-button small"
                        onClick={() => window.location.href = `/database/backup/${backup.id}/download`}
                      >
                        <FiDownload /> 다운로드
                      </button>
                      <button 
                        className="action-button small"
                        onClick={() => {
                          setSelectedBackup(backup);
                          setShowRestoreModal(true);
                        }}
                      >
                        <FiRefreshCw /> 복원
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  };

  // 보안 관리 섹션 렌더링
  const renderSecurity = () => {
    return (
      <div className="security-section">
        <div className="section-header">
          <h2>보안 관리</h2>
        </div>

        <SecuritySettings />
      </div>
    );
  };

  // 설정 섹션 렌더링
  const renderSettings = () => {
    return (
      <div className="settings-section">
        <div className="section-header">
          <h2>데이터베이스 설정</h2>
        </div>

        <DatabaseSettings />
      </div>
    );
  };

  // 네비게이션 메뉴 렌더링
  const renderNavigation = () => (
    <div className="db-navigation">
      <button
        className={`nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}
        onClick={() => setActiveSection('dashboard')}
      >
        <FiDatabase /> 대시보드
      </button>
      <button
        className={`nav-item ${activeSection === 'tables' ? 'active' : ''}`}
        onClick={() => setActiveSection('tables')}
      >
        <FiTable /> 테이블 관리
      </button>
      <button
        className={`nav-item ${activeSection === 'query' ? 'active' : ''}`}
        onClick={() => setActiveSection('query')}
      >
        <FiSearch /> 쿼리 도구
      </button>
      <button
        className={`nav-item ${activeSection === 'backup' ? 'active' : ''}`}
        onClick={() => setActiveSection('backup')}
      >
        <FiDownload /> 백업 관리
      </button>
      <button
        className={`nav-item ${activeSection === 'security' ? 'active' : ''}`}
        onClick={() => setActiveSection('security')}
      >
        <FiLock /> 보안 관리
      </button>
      <button
        className={`nav-item ${activeSection === 'settings' ? 'active' : ''}`}
        onClick={() => setActiveSection('settings')}
      >
        <FiSettings /> 설정
      </button>
    </div>
  );

  return (
    <div className="database-manager">
      <header className="db-header">
        <div className="header-content">
          <h1>데이터베이스 관리</h1>
          <button className="back-button" onClick={() => navigate('/admin')}>
            ← 관리자 페이지로 돌아가기
          </button>
        </div>
      </header>

      <div className="db-container">
        {/* 네비게이션 */}
        {renderNavigation()}

        {/* 메인 컨텐츠 */}
        <main className="db-main">
          {/* 알림 메시지 */}
          {success && (
            <div className="success-message" onClick={() => setSuccess(null)}>
              <FiRefreshCw className="message-icon" />
              {success}
            </div>
          )}
          {error && (
            <div className="error-message" onClick={() => setError(null)}>
              <FiAlertCircle className="message-icon" />
              {error}
            </div>
          )}

          {/* 로딩 인디케이터 */}
          {loading && (
            <div className="loading-overlay">
              <div className="loading-spinner" />
            </div>
          )}

          {/* 섹션별 컨텐츠 */}
          {activeSection === 'dashboard' && renderDashboard()}
          {activeSection === 'tables' && renderTables()}
          {activeSection === 'query' && renderQuery()}
          {activeSection === 'backup' && renderBackup()}
          {activeSection === 'security' && renderSecurity()}
          {activeSection === 'settings' && renderSettings()}
        </main>
      </div>

      {/* 모달 컴포넌트들 */}
      {showCreateTable && (
        <CreateTableModal
          onClose={() => setShowCreateTable(false)}
          onSubmit={handleCreateTable}
        />
      )}

      {showBackupModal && (
        <BackupModal
          onClose={() => setShowBackupModal(false)}
          onSubmit={handleCreateBackup}
        />
      )}

      {showRestoreModal && selectedBackup && (
        <RestoreModal
          backup={selectedBackup}
          onClose={() => setShowRestoreModal(false)}
          onSubmit={handleRestoreBackup}
        />
      )}
    </div>
  );
};

export default DatabaseManager;
