import React, { useState, useEffect } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { vscodeDark } from '@uiw/codemirror-theme-vscode';
import { FiPlay, FiSave, FiClock, FiCheck, FiX } from 'react-icons/fi';
import databaseService from '../services/databaseService';
import './QueryTool.css';

const QueryTool = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [queryHistory, setQueryHistory] = useState([]);
  const [savedQueries, setSavedQueries] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [executionTime, setExecutionTime] = useState(null);

  // 저장된 쿼리 로드
  useEffect(() => {
    const loadSavedQueries = () => {
      const saved = localStorage.getItem('savedQueries');
      if (saved) {
        setSavedQueries(JSON.parse(saved));
      }
    };

    loadSavedQueries();
  }, []);

  // 쿼리 실행
  const executeQuery = async () => {
    if (!query.trim()) return;

    setError('');
    setResults(null);
    setLoading(true);
    const startTime = performance.now();

    try {
      const response = await databaseService.executeQuery(query);
      const endTime = performance.now();
      setExecutionTime(endTime - startTime);
      
      if (response.success) {
        setResults(response.results);
        // 쿼리 히스토리에 추가
        const newHistory = {
          query,
          timestamp: new Date().toISOString(),
          status: 'success',
          executionTime: endTime - startTime
        };
        setQueryHistory([newHistory, ...queryHistory.slice(0, 49)]);
      }
    } catch (error) {
      setError(error.response?.data?.message || '쿼리 실행 중 오류가 발생했습니다.');
      // 실패한 쿼리도 히스토리에 추가
      const newHistory = {
        query,
        timestamp: new Date().toISOString(),
        status: 'error',
        error: error.response?.data?.message
      };
      setQueryHistory([newHistory, ...queryHistory.slice(0, 49)]);
    } finally {
      setLoading(false);
    }
  };

  // 쿼리 저장
  const saveQuery = () => {
    if (!query.trim()) return;

    const queryName = prompt('쿼리의 이름을 입력하세요:');
    if (queryName) {
      const newSavedQuery = {
        name: queryName,
        query: query,
        timestamp: new Date().toISOString()
      };
      const updatedQueries = [...savedQueries, newSavedQuery];
      setSavedQueries(updatedQueries);
      localStorage.setItem('savedQueries', JSON.stringify(updatedQueries));
    }
  };

  // 저장된 쿼리 로드
  const loadSavedQuery = (savedQuery) => {
    setQuery(savedQuery.query);
  };

  // 히스토리에서 쿼리 로드
  const loadHistoryQuery = (historyItem) => {
    setQuery(historyItem.query);
  };

  return (
    <div className="query-tool">
      {/* 쿼리 에디터 섹션 */}
      <div className="editor-section">
        <div className="editor-header">
          <h3>SQL 쿼리 에디터</h3>
          <div className="editor-actions">
            <button
              className="action-button"
              onClick={executeQuery}
              disabled={loading || !query.trim()}
            >
              <FiPlay /> 실행
            </button>
            <button
              className="action-button"
              onClick={saveQuery}
              disabled={!query.trim()}
            >
              <FiSave /> 저장
            </button>
            <button
              className={`action-button ${showHistory ? 'active' : ''}`}
              onClick={() => setShowHistory(!showHistory)}
            >
              <FiClock /> 히스토리
            </button>
          </div>
        </div>

        <div className="editor-container">
          <CodeMirror
            value={query}
            height="200px"
            theme={vscodeDark}
            extensions={[sql()]}
            onChange={(value) => setQuery(value)}
            placeholder="SQL 쿼리를 입력하세요..."
          />
        </div>

        {error && (
          <div className="error-message">
            <FiX className="error-icon" />
            {error}
          </div>
        )}
      </div>

      {/* 결과 섹션 */}
      {results && (
        <div className="results-section">
          <div className="results-header">
            <h3>쿼리 결과</h3>
            {executionTime && (
              <span className="execution-time">
                실행 시간: {executionTime.toFixed(2)}ms
              </span>
            )}
          </div>

          <div className="results-container">
            {Array.isArray(results) ? (
              <table>
                <thead>
                  <tr>
                    {results[0] && Object.keys(results[0]).map((key, index) => (
                      <th key={index}>{key}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {Object.values(row).map((value, colIndex) => (
                        <td key={colIndex}>
                          {value === null ? 'NULL' : String(value)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="affected-rows">
                영향을 받은 행: {results.affectedRows || 0}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 히스토리 사이드바 */}
      {showHistory && (
        <div className="history-sidebar">
          <div className="history-tabs">
            <button
              className={`tab-button ${!showHistory ? 'active' : ''}`}
              onClick={() => setShowHistory(false)}
            >
              저장된 쿼리
            </button>
            <button
              className={`tab-button ${showHistory ? 'active' : ''}`}
              onClick={() => setShowHistory(true)}
            >
              실행 히스토리
            </button>
          </div>

          <div className="history-content">
            {!showHistory ? (
              // 저장된 쿼리 목록
              <div className="saved-queries">
                {savedQueries.map((saved, index) => (
                  <div
                    key={index}
                    className="saved-query-item"
                    onClick={() => loadSavedQuery(saved)}
                  >
                    <span className="query-name">{saved.name}</span>
                    <span className="query-preview">{saved.query.slice(0, 50)}...</span>
                    <span className="query-timestamp">
                      {new Date(saved.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              // 쿼리 실행 히스토리
              <div className="query-history">
                {queryHistory.map((history, index) => (
                  <div
                    key={index}
                    className={`history-item ${history.status}`}
                    onClick={() => loadHistoryQuery(history)}
                  >
                    <div className="history-query-preview">
                      {history.query.slice(0, 50)}...
                    </div>
                    <div className="history-meta">
                      <span className="history-timestamp">
                        {new Date(history.timestamp).toLocaleString()}
                      </span>
                      <span className={`history-status ${history.status}`}>
                        {history.status === 'success' ? (
                          <>
                            <FiCheck /> 성공
                            <span className="execution-time">
                              {history.executionTime.toFixed(2)}ms
                            </span>
                          </>
                        ) : (
                          <>
                            <FiX /> 실패
                          </>
                        )}
                      </span>
                    </div>
                    {history.status === 'error' && (
                      <div className="history-error">{history.error}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QueryTool;
