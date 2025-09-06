import React, { useState } from 'react';
import { FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import '../../styles/Modal.css';

const CreateTableModal = ({ onClose, onSubmit }) => {
  const [tableName, setTableName] = useState('');
  const [columns, setColumns] = useState([
    { name: 'id', type: 'INT', length: '11', primaryKey: true, autoIncrement: true, notNull: true, default: '' }
  ]);
  const [error, setError] = useState('');

  const columnTypes = [
    'INT', 'VARCHAR', 'TEXT', 'DATE', 'DATETIME', 'TIMESTAMP', 'FLOAT', 'DOUBLE', 'DECIMAL', 
    'BOOLEAN', 'ENUM', 'JSON', 'BLOB', 'CHAR', 'TINYINT', 'SMALLINT', 'MEDIUMINT', 'BIGINT'
  ];

  const addColumn = () => {
    setColumns([...columns, { 
      name: '', 
      type: 'VARCHAR', 
      length: '255', 
      primaryKey: false, 
      autoIncrement: false, 
      notNull: false, 
      default: '' 
    }]);
  };

  const removeColumn = (index) => {
    if (columns.length > 1) {
      const newColumns = [...columns];
      newColumns.splice(index, 1);
      setColumns(newColumns);
    } else {
      setError('테이블에는 최소 1개의 컬럼이 필요합니다.');
    }
  };

  const updateColumn = (index, field, value) => {
    const newColumns = [...columns];
    newColumns[index][field] = value;
    
    // 기본키가 변경된 경우 다른 컬럼의 기본키 해제
    if (field === 'primaryKey' && value === true) {
      newColumns.forEach((col, i) => {
        if (i !== index) {
          col.primaryKey = false;
        }
      });
    }
    
    // 자동 증가는 기본키에만 설정 가능
    if (field === 'primaryKey' && value === false) {
      newColumns[index].autoIncrement = false;
    }
    
    setColumns(newColumns);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // 유효성 검사
    if (!tableName.trim()) {
      setError('테이블 이름을 입력해주세요.');
      return;
    }
    
    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(tableName)) {
      setError('테이블 이름은 문자로 시작하고 문자, 숫자, 언더스코어만 포함해야 합니다.');
      return;
    }
    
    const invalidColumns = columns.filter(col => !col.name.trim());
    if (invalidColumns.length > 0) {
      setError('모든 컬럼에 이름을 입력해주세요.');
      return;
    }
    
    // 중복된 컬럼 이름 확인
    const columnNames = columns.map(col => col.name.toLowerCase());
    const hasDuplicates = columnNames.some((name, index) => 
      columnNames.indexOf(name) !== index
    );
    
    if (hasDuplicates) {
      setError('중복된 컬럼 이름이 있습니다.');
      return;
    }
    
    // 기본키 확인
    const hasPrimaryKey = columns.some(col => col.primaryKey);
    if (!hasPrimaryKey) {
      setError('최소 하나의 기본키가 필요합니다.');
      return;
    }
    
    // 테이블 생성 요청
    onSubmit({
      tableName,
      columns
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content large">
        <div className="modal-header">
          <h2>새 테이블 생성</h2>
          <button className="close-button" onClick={onClose}>
            <FiX />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="error-message">{error}</div>}
            
            <div className="form-group">
              <label htmlFor="tableName">테이블 이름</label>
              <input
                type="text"
                id="tableName"
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
                placeholder="테이블 이름 입력"
              />
            </div>
            
            <div className="columns-container">
              <h3>컬럼 정의</h3>
              
              <div className="columns-header">
                <div className="column-name">이름</div>
                <div className="column-type">타입</div>
                <div className="column-length">길이/값</div>
                <div className="column-attributes">속성</div>
                <div className="column-default">기본값</div>
                <div className="column-actions">작업</div>
              </div>
              
              {columns.map((column, index) => (
                <div key={index} className="column-row">
                  <div className="column-name">
                    <input
                      type="text"
                      value={column.name}
                      onChange={(e) => updateColumn(index, 'name', e.target.value)}
                      placeholder="컬럼명"
                    />
                  </div>
                  
                  <div className="column-type">
                    <select
                      value={column.type}
                      onChange={(e) => updateColumn(index, 'type', e.target.value)}
                    >
                      {columnTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="column-length">
                    <input
                      type="text"
                      value={column.length}
                      onChange={(e) => updateColumn(index, 'length', e.target.value)}
                      placeholder="길이/값"
                      disabled={!['VARCHAR', 'CHAR', 'INT', 'DECIMAL'].includes(column.type)}
                    />
                  </div>
                  
                  <div className="column-attributes">
                    <label>
                      <input
                        type="checkbox"
                        checked={column.primaryKey}
                        onChange={(e) => updateColumn(index, 'primaryKey', e.target.checked)}
                      />
                      PK
                    </label>
                    
                    <label>
                      <input
                        type="checkbox"
                        checked={column.autoIncrement}
                        onChange={(e) => updateColumn(index, 'autoIncrement', e.target.checked)}
                        disabled={!column.primaryKey || column.type !== 'INT'}
                      />
                      AI
                    </label>
                    
                    <label>
                      <input
                        type="checkbox"
                        checked={column.notNull}
                        onChange={(e) => updateColumn(index, 'notNull', e.target.checked)}
                      />
                      NN
                    </label>
                  </div>
                  
                  <div className="column-default">
                    <input
                      type="text"
                      value={column.default}
                      onChange={(e) => updateColumn(index, 'default', e.target.value)}
                      placeholder="기본값"
                      disabled={column.autoIncrement}
                    />
                  </div>
                  
                  <div className="column-actions">
                    <button
                      type="button"
                      className="action-button"
                      onClick={() => removeColumn(index)}
                      disabled={columns.length === 1}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              ))}
              
              <button
                type="button"
                className="add-column-button"
                onClick={addColumn}
              >
                <FiPlus /> 컬럼 추가
              </button>
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" className="secondary-button" onClick={onClose}>
              취소
            </button>
            <button type="submit" className="primary-button">
              테이블 생성
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTableModal;
