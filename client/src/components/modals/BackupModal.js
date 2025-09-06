import React, { useState } from 'react';
import { FiX, FiDatabase, FiCalendar } from 'react-icons/fi';
import '../../styles/Modal.css';

const BackupModal = ({ onClose, onSubmit }) => {
  const [backupName, setBackupName] = useState(`backup_${new Date().toISOString().slice(0, 10)}`);
  const [description, setDescription] = useState('');
  const [includeData, setIncludeData] = useState(true);
  const [includeTables, setIncludeTables] = useState([]);
  const [error, setError] = useState('');
  
  // 임시 테이블 목록
  const availableTables = ['users', 'chats', 'msg', 'database_backups'];

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!backupName.trim()) {
      setError('백업 이름을 입력해주세요.');
      return;
    }
    
    onSubmit({
      backupName,
      description,
      includeData,
      includeTables: includeTables.length > 0 ? includeTables : availableTables
    });
  };

  const handleTableToggle = (table) => {
    if (includeTables.includes(table)) {
      setIncludeTables(includeTables.filter(t => t !== table));
    } else {
      setIncludeTables([...includeTables, table]);
    }
  };

  const handleSelectAll = () => {
    setIncludeTables([...availableTables]);
  };

  const handleSelectNone = () => {
    setIncludeTables([]);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>새 백업 생성</h2>
          <button className="close-button" onClick={onClose}>
            <FiX />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="error-message">{error}</div>}
            
            <div className="form-group">
              <label htmlFor="backupName">
                <FiDatabase /> 백업 이름
              </label>
              <input
                type="text"
                id="backupName"
                value={backupName}
                onChange={(e) => setBackupName(e.target.value)}
                placeholder="백업 이름 입력"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="description">
                <FiCalendar /> 설명 (선택사항)
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="백업에 대한 설명 입력"
                rows={3}
              />
            </div>
            
            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={includeData}
                  onChange={(e) => setIncludeData(e.target.checked)}
                />
                테이블 데이터 포함
              </label>
              <p className="form-help">
                체크 해제 시 테이블 구조만 백업됩니다.
              </p>
            </div>
            
            <div className="form-group">
              <label>테이블 선택</label>
              <div className="select-actions">
                <button type="button" className="link-button" onClick={handleSelectAll}>
                  모두 선택
                </button>
                <button type="button" className="link-button" onClick={handleSelectNone}>
                  모두 해제
                </button>
              </div>
              <div className="tables-selection">
                {availableTables.map((table) => (
                  <label key={table} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={includeTables.includes(table)}
                      onChange={() => handleTableToggle(table)}
                    />
                    {table}
                  </label>
                ))}
              </div>
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" className="secondary-button" onClick={onClose}>
              취소
            </button>
            <button type="submit" className="primary-button">
              백업 생성
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BackupModal;
