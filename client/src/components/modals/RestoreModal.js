import React, { useState } from 'react';
import { FiX, FiAlertTriangle } from 'react-icons/fi';
import '../../styles/Modal.css';

const RestoreModal = ({ backup, onClose, onSubmit }) => {
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState('');
  const [options, setOptions] = useState({
    dropExistingTables: false,
    ignoreErrors: false
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (confirmText !== backup.filename) {
      setError('백업 파일명을 정확히 입력해주세요.');
      return;
    }
    
    onSubmit({
      backupId: backup.id,
      ...options
    });
  };

  const handleOptionChange = (option, value) => {
    setOptions({
      ...options,
      [option]: value
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>백업 복원</h2>
          <button className="close-button" onClick={onClose}>
            <FiX />
          </button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="warning-message">
              <FiAlertTriangle className="warning-icon" />
              <div>
                <strong>주의: 데이터베이스 복원은 되돌릴 수 없습니다.</strong>
                <p>현재 데이터가 백업 데이터로 대체됩니다. 계속하시겠습니까?</p>
              </div>
            </div>
            
            {error && <div className="error-message">{error}</div>}
            
            <div className="backup-info">
              <div className="info-item">
                <span className="info-label">백업 파일:</span>
                <span className="info-value">{backup.filename}</span>
              </div>
              <div className="info-item">
                <span className="info-label">생성일:</span>
                <span className="info-value">{new Date(backup.created_at).toLocaleString()}</span>
              </div>
              <div className="info-item">
                <span className="info-label">크기:</span>
                <span className="info-value">{(backup.size / 1024 / 1024).toFixed(2)} MB</span>
              </div>
            </div>
            
            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={options.dropExistingTables}
                  onChange={(e) => handleOptionChange('dropExistingTables', e.target.checked)}
                />
                기존 테이블 삭제 후 복원
              </label>
              <p className="form-help">
                체크 시 기존 테이블을 모두 삭제한 후 백업을 복원합니다.
              </p>
            </div>
            
            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={options.ignoreErrors}
                  onChange={(e) => handleOptionChange('ignoreErrors', e.target.checked)}
                />
                오류 무시
              </label>
              <p className="form-help">
                체크 시 복원 중 발생하는 오류를 무시하고 계속 진행합니다.
              </p>
            </div>
            
            <div className="form-group">
              <label htmlFor="confirmText">
                확인을 위해 백업 파일명을 입력하세요:
              </label>
              <input
                type="text"
                id="confirmText"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={backup.filename}
              />
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" className="secondary-button" onClick={onClose}>
              취소
            </button>
            <button 
              type="submit" 
              className="danger-button"
              disabled={confirmText !== backup.filename}
            >
              백업 복원
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RestoreModal;
