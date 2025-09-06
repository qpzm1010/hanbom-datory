import React, { useState, useEffect } from 'react';
import { FiPlus, FiTrash2, FiInfo } from 'react-icons/fi';
import databaseService from '../../services/databaseService';
import './Modal.css';

const IndexManagerModal = ({ tableName, onClose, onSuccess }) => {
  const [indexes, setIndexes] = useState([]);
  const [columns, setColumns] = useState([]);
  const [newIndex, setNewIndex] = useState({
    name: '',
    columns: [],
    type: 'BTREE',
    unique: false
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 인덱스 정보 로드
  useEffect(() => {
    const loadIndexes = async () => {
      try {
        setLoading(true);
        const response = await databaseService.getTableIndexes(tableName);
        setIndexes(response.indexes);
        setColumns(response.columns);
        setLoading(false);
      } catch (error) {
        setError('인덱스 정보를 불러오는 중 오류가 발생했습니다.');
        setLoading(false);
      }
    };

    loadIndexes();
  }, [tableName]);

  const handleAddIndex = async () => {
    if (!newIndex.name.trim() || newIndex.columns.length === 0) {
      setError('인덱스 이름과 최소 하나의 컬럼을 선택해주세요.');
      return;
    }

    try {
      setLoading(true);
      await databaseService.createIndex(tableName, newIndex);
      const response = await databaseService.getTableIndexes(tableName);
      setIndexes(response.indexes);
      setNewIndex({
        name: '',
        columns: [],
        type: 'BTREE',
        unique: false
      });
      setLoading(false);
    } catch (error) {
      setError(error.response?.data?.message || '인덱스 생성 중 오류가 발생했습니다.');
      setLoading(false);
    }
  };

  const handleDeleteIndex = async (indexName) => {
    try {
      setLoading(true);
      await databaseService.deleteIndex(tableName, indexName);
      setIndexes(indexes.filter(index => index.name !== indexName));
      setLoading(false);
    } catch (error) {
      setError(error.response?.data?.message || '인덱스 삭제 중 오류가 발생했습니다.');
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{tableName} 인덱스 관리</h2>
          <button className="close-button" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-body">
          {/* 현재 인덱스 목록 */}
          <div className="current-indexes">
            <h3>현재 인덱스</h3>
            <div className="indexes-list">
              {indexes.map((index, i) => (
                <div key={i} className="index-item">
                  <div className="index-info">
                    <span className="index-name">{index.name}</span>
                    <span className="index-columns">
                      ({index.columns.join(', ')})
                    </span>
                    <span className={`index-type ${index.unique ? 'unique' : ''}`}>
                      {index.unique ? 'UNIQUE' : ''} {index.type}
                    </span>
                  </div>
                  {index.name !== 'PRIMARY' && (
                    <button
                      className="delete-button"
                      onClick={() => handleDeleteIndex(index.name)}
                      disabled={loading}
                    >
                      <FiTrash2 />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 새 인덱스 생성 */}
          <div className="new-index">
            <h3>새 인덱스 생성</h3>
            <div className="index-form">
              <div className="form-group">
                <label>인덱스 이름</label>
                <input
                  type="text"
                  value={newIndex.name}
                  onChange={(e) => setNewIndex({
                    ...newIndex,
                    name: e.target.value
                  })}
                  placeholder="인덱스 이름 입력"
                />
              </div>

              <div className="form-group">
                <label>컬럼 선택</label>
                <div className="columns-select">
                  {columns.map((column, i) => (
                    <label key={i} className="column-checkbox">
                      <input
                        type="checkbox"
                        checked={newIndex.columns.includes(column)}
                        onChange={(e) => {
                          const newColumns = e.target.checked
                            ? [...newIndex.columns, column]
                            : newIndex.columns.filter(col => col !== column);
                          setNewIndex({
                            ...newIndex,
                            columns: newColumns
                          });
                        }}
                      />
                      {column}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>인덱스 타입</label>
                  <select
                    value={newIndex.type}
                    onChange={(e) => setNewIndex({
                      ...newIndex,
                      type: e.target.value
                    })}
                  >
                    <option value="BTREE">BTREE</option>
                    <option value="HASH">HASH</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={newIndex.unique}
                      onChange={(e) => setNewIndex({
                        ...newIndex,
                        unique: e.target.checked
                      })}
                    />
                    UNIQUE 인덱스
                  </label>
                </div>
              </div>
            </div>

            <div className="info-message">
              <FiInfo className="info-icon" />
              <p>
                인덱스는 쿼리 성능을 향상시킬 수 있지만, 너무 많은 인덱스는 
                오히려 성능을 저하시킬 수 있습니다.
              </p>
            </div>

            {error && <div className="error-message">{error}</div>}
          </div>
        </div>

        <div className="modal-footer">
          <button
            className="cancel-button"
            onClick={onClose}
            disabled={loading}
          >
            닫기
          </button>
          <button
            className="submit-button"
            onClick={handleAddIndex}
            disabled={loading || !newIndex.name || newIndex.columns.length === 0}
          >
            {loading ? '생성 중...' : '인덱스 생성'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default IndexManagerModal;
