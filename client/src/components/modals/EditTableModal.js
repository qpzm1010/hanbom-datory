import React, { useState, useEffect } from 'react';
import { FiPlus, FiTrash2, FiAlertCircle } from 'react-icons/fi';
import databaseService from '../../services/databaseService';
import './Modal.css';

const EditTableModal = ({ tableName, structure, onClose, onSuccess }) => {
  const [columns, setColumns] = useState([]);
  const [deletedColumns, setDeletedColumns] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const dataTypes = [
    'INT', 'BIGINT', 'FLOAT', 'DOUBLE', 'DECIMAL',
    'VARCHAR', 'TEXT', 'LONGTEXT',
    'DATE', 'DATETIME', 'TIMESTAMP',
    'BOOLEAN', 'ENUM', 'JSON'
  ];

  const keyTypes = [
    { value: '', label: '없음' },
    { value: 'PRI', label: '기본키' },
    { value: 'UNI', label: '고유키' },
    { value: 'MUL', label: '인덱스' }
  ];

  // 초기 데이터 로드
  useEffect(() => {
    if (structure) {
      setColumns(structure.map(col => ({
        ...col,
        isNew: false,
        isModified: false
      })));
    }
  }, [structure]);

  const handleAddColumn = () => {
    setColumns([
      ...columns,
      {
        Field: '',
        Type: 'VARCHAR(255)',
        Null: 'YES',
        Key: '',
        Default: null,
        Extra: '',
        isNew: true,
        isModified: true
      }
    ]);
  };

  const handleRemoveColumn = (index) => {
    const column = columns[index];
    if (!column.isNew) {
      setDeletedColumns([...deletedColumns, column.Field]);
    }
    setColumns(columns.filter((_, i) => i !== index));
  };

  const handleColumnChange = (index, field, value) => {
    const newColumns = [...columns];
    newColumns[index] = {
      ...newColumns[index],
      [field]: value,
      isModified: !newColumns[index].isNew
    };
    setColumns(newColumns);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // 유효성 검사
    const hasEmptyColumn = columns.some(col => !col.Field.trim());
    if (hasEmptyColumn) {
      setError('모든 컬럼의 이름을 입력해주세요.');
      return;
    }

    // 위험한 변경사항 확인
    const hasRiskyChanges = columns.some(col => col.isModified) || deletedColumns.length > 0;
    if (hasRiskyChanges && !showConfirm) {
      setShowConfirm(true);
      return;
    }

    try {
      setLoading(true);
      await databaseService.alterTable(tableName, {
        addColumns: columns.filter(col => col.isNew),
        modifyColumns: columns.filter(col => col.isModified && !col.isNew),
        dropColumns: deletedColumns
      });
      onSuccess();
    } catch (error) {
      setError(error.response?.data?.message || '테이블 수정 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 확인 모달
  if (showConfirm) {
    return (
      <div className="modal-overlay">
        <div className="modal-content confirm-modal">
          <div className="modal-header">
            <h2>변경 확인</h2>
            <button className="close-button" onClick={() => setShowConfirm(false)}>&times;</button>
          </div>
          
          <div className="modal-body">
            <div className="warning-message">
              <FiAlertCircle className="warning-icon" />
              <p>
                테이블 구조를 변경하면 데이터가 손실될 수 있습니다.
                계속 진행하시겠습니까?
              </p>
            </div>

            {deletedColumns.length > 0 && (
              <div className="deleted-columns">
                <h4>삭제될 컬럼:</h4>
                <ul>
                  {deletedColumns.map((col, index) => (
                    <li key={index}>{col}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button
              className="cancel-button"
              onClick={() => setShowConfirm(false)}
            >
              취소
            </button>
            <button
              className="danger-button"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? '처리 중...' : '계속 진행'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>{tableName} 테이블 수정</h2>
          <button className="close-button" onClick={onClose}>&times;</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="columns-section">
            <div className="section-header">
              <h3>컬럼</h3>
              <button
                type="button"
                className="add-button"
                onClick={handleAddColumn}
              >
                <FiPlus /> 컬럼 추가
              </button>
            </div>

            <div className="columns-list">
              {columns.map((column, index) => (
                <div key={index} className="column-item">
                  <div className="column-grid">
                    <input
                      type="text"
                      value={column.Field}
                      onChange={(e) => handleColumnChange(index, 'Field', e.target.value)}
                      placeholder="컬럼명"
                    />

                    <select
                      value={column.Type.split('(')[0]}
                      onChange={(e) => {
                        const type = e.target.value;
                        const length = type === 'VARCHAR' ? '(255)' : '';
                        handleColumnChange(index, 'Type', type + length);
                      }}
                    >
                      {dataTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>

                    {column.Type.startsWith('VARCHAR') && (
                      <input
                        type="text"
                        value={column.Type.match(/\d+/)?.[0] || '255'}
                        onChange={(e) => {
                          const length = e.target.value;
                          handleColumnChange(index, 'Type', `VARCHAR(${length})`);
                        }}
                        placeholder="길이"
                      />
                    )}

                    <select
                      value={column.Key}
                      onChange={(e) => handleColumnChange(index, 'Key', e.target.value)}
                    >
                      {keyTypes.map(key => (
                        <option key={key.value} value={key.value}>{key.label}</option>
                      ))}
                    </select>

                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={column.Null === 'YES'}
                        onChange={(e) => handleColumnChange(index, 'Null', e.target.checked ? 'YES' : 'NO')}
                      />
                      NULL 허용
                    </label>

                    <input
                      type="text"
                      value={column.Default || ''}
                      onChange={(e) => handleColumnChange(index, 'Default', e.target.value)}
                      placeholder="기본값"
                    />

                    <input
                      type="text"
                      value={column.Extra || ''}
                      onChange={(e) => handleColumnChange(index, 'Extra', e.target.value)}
                      placeholder="추가 속성"
                    />

                    <button
                      type="button"
                      className="remove-button"
                      onClick={() => handleRemoveColumn(index)}
                      disabled={columns.length === 1}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="modal-footer">
            <button
              type="button"
              className="cancel-button"
              onClick={onClose}
              disabled={loading}
            >
              취소
            </button>
            <button
              type="submit"
              className="submit-button"
              disabled={loading}
            >
              {loading ? '수정 중...' : '변경사항 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditTableModal;
