import React, { useState, useEffect, useRef } from 'react';
import { FiPlay, FiRefreshCw, FiClock, FiAlertCircle, FiCheckCircle, FiDownload, FiCopy, FiSave } from 'react-icons/fi';
import databaseService from '../services/databaseService';
import '../styles/QueryExecutor.css';

// SQL 키워드 목록 (하이라이팅용)
const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'ALTER', 'DROP',
  'TABLE', 'DATABASE', 'INDEX', 'VIEW', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER',
  'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'AS', 'ON', 'AND', 'OR',
  'NOT', 'IN', 'BETWEEN', 'LIKE', 'IS NULL', 'IS NOT NULL', 'COUNT', 'SUM', 'AVG',
  'MIN', 'MAX', 'DISTINCT', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'
];

// 쿼리 예제 목록
const QUERY_EXAMPLES = [
  {
    name: '모든 사용자 조회',
    query: 'SELECT * FROM users LIMIT 10;'
  },
  {
    name: '최근 메시지 조회',
    query: 'SELECT m.id, u.name, m.message, m.timestamp\nFROM msg m\nJOIN users u ON m.userId = u.userId\nORDER BY m.timestamp DESC\nLIMIT 20;'
  },
  {
    name: '채팅방별 메시지 수',
    query: 'SELECT c.chatName, COUNT(m.id) as messageCount\nFROM chats c\nLEFT JOIN msg m ON c.chatId = m.chatId\nGROUP BY c.chatId\nORDER BY messageCount DESC;'
  },
  {
    name: '사용자별 채팅방 수',
    query: 'SELECT u.name, COUNT(c.id) as chatCount\nFROM users u\nLEFT JOIN chats c ON u.userId = c.userId\nGROUP BY u.userId\nORDER BY chatCount DESC;'
  }
];

const QueryExecutor = ({ onQueryExecuted }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [executionTime, setExecutionTime] = useState(null);
  const [affectedRows, setAffectedRows] = useState(null);
  const [resultType, setResultType] = useState(null); // 'select', 'update', 'error'
  const [showExamples, setShowExamples] = useState(false);
  const [savedQueries, setSavedQueries] = useState([]);
  const [queryName, setQueryName] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  
  const editorRef = useRef(null);
  const resultsRef = useRef(null);

  // 저장된 쿼리 로드
  useEffect(() => {
    const loadSavedQueries = () => {
      const saved = localStorage.getItem('savedQueries');
      if (saved) {
        try {
          setSavedQueries(JSON.parse(saved));
        } catch (e) {
          console.error('저장된 쿼리 로드 오류:', e);
        }
      }
    };
    
    loadSavedQueries();
  }, []);

  // 쿼리 실행
  const handleExecute = async () => {
    if (!query.trim()) {
      setError('쿼리를 입력해주세요.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setResults(null);
      setResultType(null);
      
      const startTime = performance.now();
      const response = await databaseService.executeQuery(query);
      const endTime = performance.now();
      
      setExecutionTime(Math.round(endTime - startTime));
      
      if (response.success) {
        setResults(response.results);
        
        // 결과 타입 결정
        if (Array.isArray(response.results)) {
          setResultType('select');
          setAffectedRows(response.results.length);
        } else if (response.results && typeof response.results === 'object') {
          setResultType('update');
          setAffectedRows(response.results.affectedRows || 0);
        }
        
        if (onQueryExecuted) {
          onQueryExecuted({
            sql: query,
            timestamp: new Date().toISOString(),
            executionTime: Math.round(endTime - startTime),
            status: 'success',
            affectedRows: setAffectedRows || 0
          });
        }
        
        // 결과 영역으로 스크롤
        setTimeout(() => {
          if (resultsRef.current) {
            resultsRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      } else {
        setError(response.message || '쿼리 실행 중 오류가 발생했습니다.');
        setResultType('error');
        
        if (onQueryExecuted) {
          onQueryExecuted({
            sql: query,
            timestamp: new Date().toISOString(),
            executionTime: Math.round(endTime - startTime),
            status: 'error',
            affectedRows: 0
          });
        }
      }
    } catch (error) {
      console.error('쿼리 실행 오류:', error);
      setError(error.message || '쿼리 실행 중 오류가 발생했습니다.');
      setResultType('error');
      
      if (onQueryExecuted) {
        onQueryExecuted({
          sql: query,
          timestamp: new Date().toISOString(),
          executionTime: 0,
          status: 'error',
          affectedRows: 0
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // 초기화
  const handleReset = () => {
    setQuery('');
    setResults(null);
    setError(null);
    setExecutionTime(null);
    setAffectedRows(null);
    setResultType(null);
  };

  // 쿼리 저장
  const handleSaveQuery = () => {
    if (!query.trim() || !queryName.trim()) {
      return;
    }
    
    const newSavedQueries = [
      ...savedQueries,
      { name: queryName, query: query }
    ];
    
    setSavedQueries(newSavedQueries);
    localStorage.setItem('savedQueries', JSON.stringify(newSavedQueries));
    setShowSaveDialog(false);
    setQueryName('');
  };

  // 저장된 쿼리 로드
  const loadSavedQuery = (savedQuery) => {
    setQuery(savedQuery.query);
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  // 쿼리 삭제
  const deleteSavedQuery = (index) => {
    const newSavedQueries = [...savedQueries];
    newSavedQueries.splice(index, 1);
    setSavedQueries(newSavedQueries);
    localStorage.setItem('savedQueries', JSON.stringify(newSavedQueries));
  };

  // 결과 CSV 다운로드
  const downloadCSV = () => {
    if (!results || !Array.isArray(results) || results.length === 0) {
      return;
    }
    
    try {
      const columns = Object.keys(results[0] || {});
      const header = columns.join(',');
      const rows = results.map(row => 
        columns.map(col => {
          const value = row[col] === null ? '' : String(row[col] || '');
          // 쉼표가 포함된 값은 따옴표로 감싸기
          return value.includes(',') ? `"${value.replace(/"/g, '""')}"` : value;
        }).join(',')
      );
      
      const csv = [header, ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `query_result_${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('CSV 다운로드 오류:', error);
      alert('CSV 파일 생성 중 오류가 발생했습니다.');
    }
  };

  // 쿼리 복사
  const copyQuery = () => {
    navigator.clipboard.writeText(query).then(() => {
      alert('쿼리가 클립보드에 복사되었습니다.');
    });
  };

  // 결과 테이블 렌더링
  const renderResultsTable = () => {
    if (!results) {
      return <div className="no-results">결과가 없습니다.</div>;
    }

    // SELECT 쿼리 결과 (배열)
    if (Array.isArray(results)) {
      if (results.length === 0) {
        return <div className="no-results">조회된 데이터가 없습니다.</div>;
      }

      const columns = Object.keys(results[0] || {});

      return (
        <div className="results-table-container">
          <div className="results-actions">
            <button className="action-button" onClick={downloadCSV}>
              <FiDownload /> CSV 다운로드
            </button>
          </div>
          <div style={{ overflowX: 'auto', width: '100%' }}>
            <table className="results-table">
              <thead>
                <tr>
                  {columns.map((column, index) => (
                    <th key={index} title={column}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {results.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {columns.map((column, colIndex) => {
                      const cellValue = row[column];
                      const displayValue = cellValue === null ? 'NULL' : String(cellValue || '');
                      
                      return (
                        <td 
                          key={colIndex} 
                          className={cellValue === null ? 'null-value' : ''}
                          title={displayValue}
                        >
                          {displayValue}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    } 
    // UPDATE/INSERT/DELETE 쿼리 결과 (객체)
    else if (results && typeof results === 'object') {
      return (
        <div className="update-results">
          <div className="result-item">
            <span className="result-label">영향 받은 행:</span>
            <span className="result-value">{results.affectedRows || 0}</span>
          </div>
          {results.insertId && (
            <div className="result-item">
              <span className="result-label">마지막 삽입 ID:</span>
              <span className="result-value">{results.insertId}</span>
            </div>
          )}
          {results.changedRows && (
            <div className="result-item">
              <span className="result-label">변경된 행:</span>
              <span className="result-value">{results.changedRows}</span>
            </div>
          )}
          {results.warningCount > 0 && (
            <div className="result-item warning">
              <span className="result-label">경고:</span>
              <span className="result-value">{results.warningCount}개</span>
            </div>
          )}
        </div>
      );
    }
    
    return <div className="no-results">결과 형식을 처리할 수 없습니다.</div>;
  };

  return (
    <div className="query-executor">
      <div className="query-editor-container">
        <div className="editor-header">
          <h3>SQL 쿼리 편집기</h3>
          <div className="editor-actions">
            <button 
              className="action-button small"
              onClick={() => setShowExamples(!showExamples)}
            >
              {showExamples ? '예제 숨기기' : '예제 보기'}
            </button>
            <button 
              className="action-button small"
              onClick={copyQuery}
            >
              <FiCopy /> 복사
            </button>
            <button 
              className="action-button small"
              onClick={() => setShowSaveDialog(true)}
            >
              <FiSave /> 저장
            </button>
          </div>
        </div>
        
        {showExamples && (
          <div className="query-examples">
            <h4>쿼리 예제</h4>
            <div className="examples-list">
              {QUERY_EXAMPLES.map((example, index) => (
                <div 
                  key={index} 
                  className="example-item"
                  onClick={() => setQuery(example.query)}
                >
                  <span className="example-name">{example.name}</span>
                  <pre className="example-query">{example.query}</pre>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {savedQueries.length > 0 && (
          <div className="saved-queries">
            <h4>저장된 쿼리</h4>
            <div className="saved-queries-list">
              {savedQueries.map((savedQuery, index) => (
                <div key={index} className="saved-query-item">
                  <span 
                    className="saved-query-name"
                    onClick={() => loadSavedQuery(savedQuery)}
                  >
                    {savedQuery.name}
                  </span>
                  <button 
                    className="delete-button"
                    onClick={() => deleteSavedQuery(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="query-editor">
          <div className="editor-wrapper">
            <textarea
              ref={editorRef}
              className="query-textarea"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="SQL 쿼리를 입력하세요..."
              rows={8}
              spellCheck="false"
            />
            {/* 구문 강조 기능 제거 - 안정성 문제로 인해 */}
          </div>
          
          <div className="query-buttons">
            <button
              className="primary-button"
              onClick={handleExecute}
              disabled={loading}
            >
              <FiPlay /> 쿼리 실행
            </button>
            <button
              className="secondary-button"
              onClick={handleReset}
              disabled={loading}
            >
              <FiRefreshCw /> 초기화
            </button>
          </div>
        </div>
      </div>

      {loading && (
        <div className="query-loading">
          <div className="loading-spinner"></div>
          <span>쿼리 실행 중...</span>
        </div>
      )}

      {error && (
        <div className="query-error">
          <FiAlertCircle className="error-icon" />
          <span>{error}</span>
        </div>
      )}

      {resultType && resultType !== 'error' && (
        <div className="query-success">
          <FiCheckCircle className="success-icon" />
          <span>쿼리가 성공적으로 실행되었습니다.</span>
        </div>
      )}

      {(executionTime !== null || affectedRows !== null) && (
        <div className="query-stats">
          {executionTime !== null && (
            <div className="stat-item">
              <FiClock className="stat-icon" />
              <span>실행 시간: {executionTime}ms</span>
            </div>
          )}
          {affectedRows !== null && (
            <div className="stat-item">
              <span>영향 받은 행: {affectedRows}</span>
            </div>
          )}
        </div>
      )}

      <div className="query-results" ref={resultsRef}>
        <h3>쿼리 결과</h3>
        {resultType ? renderResultsTable() : <div className="no-results">쿼리를 실행하면 결과가 여기에 표시됩니다.</div>}
      </div>
      
      {/* 쿼리 저장 다이얼로그 */}
      {showSaveDialog && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>쿼리 저장</h3>
            <div className="form-group">
              <label>쿼리 이름</label>
              <input 
                type="text" 
                value={queryName}
                onChange={(e) => setQueryName(e.target.value)}
                placeholder="쿼리 이름을 입력하세요"
              />
            </div>
            <div className="modal-actions">
              <button 
                className="secondary-button"
                onClick={() => setShowSaveDialog(false)}
              >
                취소
              </button>
              <button 
                className="primary-button"
                onClick={handleSaveQuery}
                disabled={!queryName.trim()}
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QueryExecutor;
