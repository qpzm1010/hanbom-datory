import React, { useState } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import databaseService from '../../services/databaseService';
import './Modal.css';

const DeleteTableModal = ({ tableName, onClose, onSuccess }) => {
  const [confirmText, setConfirmText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (confirmText !== tableName) {
      setError('테이블 이름이 일치하지 않습니다.');
      return;
    }

    try {
      setLoading(true);
      await databaseService.deleteTable(tableName);
      onSuccess();
    } catch (error) {
      setError(error.response?.data?.message || '테이블 삭제 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content delete-modal">
        <div className="modal-header">
          <h2>테이블 삭제</h2>
          <button className="close-button" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-body">
          <div className="warning-message">
            <FiAlertTriangle className="warning-icon" />
            <div className="warning-content">
              <h3>경고: 이 작업은 되돌릴 수 없습니다!</h3>
              <p>
                <strong>{tableName}</strong> 테이블을 삭제하면 모든 데이터가 영구적으로 
                삭제됩니다. 이 작업은 취소할 수 없습니다.
              </p>
            </div>
          </div>

          <div className="confirm-input">
            <label>
              계속하려면 테이블 이름을 입력하세요:
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder={tableName}
              />
            </label>
          </div>

          {error && <div className="error-message">{error}</div>}
        </div>

        <div className="modal-footer">
          <button
            className="cancel-button"
            onClick={onClose}
            disabled={loading}
          >
            취소
          </button>
          <button
            className="delete-button"
            onClick={handleDelete}
            disabled={loading || confirmText !== tableName}
          >
            {loading ? '삭제 중...' : '테이블 삭제'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteTableModal;
