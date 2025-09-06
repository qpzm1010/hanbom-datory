import React, { useState, useEffect } from 'react';
import { FiEdit2, FiTrash2, FiPlus, FiSave, FiX } from 'react-icons/fi';
import databaseService from '../services/databaseService';
import '../styles/TableStructure.css';

const TableStructure = ({ tableName, onRefresh }) => {
  const [structure, setStructure] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editedStructure, setEditedStructure] = useState([]);

  useEffect(() => {
    fetchTableStructure();
  }, [tableName]);

  const fetchTableStructure = async () => {
    try {
      setLoading(true);
      const response = await databaseService.getTableStructure(tableName);
      if (response.success) {
        setStructure(response.structure);
        setEditedStructure(JSON.parse(JSON.stringify(response.structure)));
        setError(null);
      } else {
        setError(response.message || '테이블 구조를 불러오는데 실패했습니다.');
      }
    } catch (error) {
      console.error('테이블 구조 조회 오류:', error);
      setError('테이블 구조를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditMode(true);
    setEditedStructure(JSON.parse(JSON.stringify(structure)));
  };

  const handleCancel = () => {
    setEditMode(false);
    setEditedStructure(JSON.parse(JSON.stringify(structure)));
    setError(null);
  };

  const handleSave = async () => {
    try {
      // 유효성 검사
      const emptyFields = editedStructure.filter(field => !field.Field.trim());
      if (emptyFields.length > 0) {
        setError('모든 필드에 이름을 입력해주세요.');
        return;
      }
      
      // 중복 필드명 검사
      const fieldNames = editedStructure.map(field => field.Field);
      const hasDuplicates = fieldNames.some((name, index) => 
        fieldNames.indexOf(name) !== index
      );
      
      if (hasDuplicates) {
        setError('중복된 필드명이 있습니다.');
        return;
      }
      
      setLoading(true);
      setError(null);
      
      // 테이블 구조 변경 API 호출
      const response = await databaseService.alterTable(tableName, {
        structure: editedStructure,
        originalStructure: structure
      });
      
      if (response.success) {
        setStructure(editedStructure);
        setEditMode(false);
        setSuccess('테이블 구조가 성공적으로 수정되었습니다.');
        
        // 3초 후 성공 메시지 제거
        setTimeout(() => {
          setSuccess(null);
        }, 3000);
        
        if (onRefresh) {
          onRefresh();
        }
      } else {
        setError(response.message || '테이블 구조를 수정하는데 실패했습니다.');
      }
    } catch (error) {
      console.error('테이블 구조 수정 오류:', error);
      setError('테이블 구조를 수정하는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (index, field, value) => {
    const newStructure = [...editedStructure];
    newStructure[index][field] = value;
    setEditedStructure(newStructure);
  };

  const addField = () => {
    setEditedStructure([
      ...editedStructure,
      {
        Field: '',
        Type: 'VARCHAR(255)',
        Null: 'YES',
        Key: '',
        Default: null,
        Extra: ''
      }
    ]);
  };

  const removeField = (index) => {
    const newStructure = [...editedStructure];
    newStructure.splice(index, 1);
    setEditedStructure(newStructure);
  };

  if (loading && structure.length === 0) {
    return <div className="loading">테이블 구조 로딩 중...</div>;
  }

  return (
    <div className="table-structure">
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
      
      <div className="structure-header">
        <h3>{tableName} 테이블 구조</h3>
        <div className="structure-actions">
          {!editMode ? (
            <button className="action-button" onClick={handleEdit}>
              <FiEdit2 /> 구조 수정
            </button>
          ) : (
            <>
              <button className="action-button" onClick={handleCancel}>
                <FiX /> 취소
              </button>
              <button className="primary-button" onClick={handleSave}>
                <FiSave /> 저장
              </button>
            </>
          )}
        </div>
      </div>

      <div className="structure-table-container">
        <table className="structure-table">
          <thead>
            <tr>
              <th>필드명</th>
              <th>타입</th>
              <th>NULL</th>
              <th>키</th>
              <th>기본값</th>
              <th>추가 속성</th>
              {editMode && <th>작업</th>}
            </tr>
          </thead>
          <tbody>
            {(editMode ? editedStructure : structure).map((field, index) => (
              <tr key={index}>
                <td>
                  {editMode ? (
                    <input
                      type="text"
                      value={field.Field}
                      onChange={(e) => updateField(index, 'Field', e.target.value)}
                      className={!field.Field.trim() ? 'error-input' : ''}
                    />
                  ) : (
                    field.Field
                  )}
                </td>
                <td>
                  {editMode ? (
                    <input
                      type="text"
                      value={field.Type}
                      onChange={(e) => updateField(index, 'Type', e.target.value)}
                    />
                  ) : (
                    field.Type
                  )}
                </td>
                <td>
                  {editMode ? (
                    <select
                      value={field.Null}
                      onChange={(e) => updateField(index, 'Null', e.target.value)}
                    >
                      <option value="YES">YES</option>
                      <option value="NO">NO</option>
                    </select>
                  ) : (
                    field.Null
                  )}
                </td>
                <td>
                  {editMode ? (
                    <select
                      value={field.Key}
                      onChange={(e) => updateField(index, 'Key', e.target.value)}
                    >
                      <option value="">없음</option>
                      <option value="PRI">기본키</option>
                      <option value="UNI">고유키</option>
                      <option value="MUL">인덱스</option>
                    </select>
                  ) : (
                    field.Key === 'PRI' ? '기본키' :
                    field.Key === 'UNI' ? '고유키' :
                    field.Key === 'MUL' ? '인덱스' : ''
                  )}
                </td>
                <td>
                  {editMode ? (
                    <input
                      type="text"
                      value={field.Default === null ? '' : field.Default}
                      onChange={(e) => updateField(index, 'Default', e.target.value === '' ? null : e.target.value)}
                      placeholder="NULL"
                    />
                  ) : (
                    field.Default === null ? 'NULL' : field.Default
                  )}
                </td>
                <td>
                  {editMode ? (
                    <input
                      type="text"
                      value={field.Extra}
                      onChange={(e) => updateField(index, 'Extra', e.target.value)}
                    />
                  ) : (
                    field.Extra
                  )}
                </td>
                {editMode && (
                  <td>
                    <button
                      className="action-button small"
                      onClick={() => removeField(index)}
                      disabled={editedStructure.length <= 1}
                      title={editedStructure.length <= 1 ? '테이블에는 최소 1개의 필드가 필요합니다' : '필드 삭제'}
                    >
                      <FiTrash2 />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editMode && (
        <button className="add-field-button" onClick={addField}>
          <FiPlus /> 필드 추가
        </button>
      )}
      
      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
        </div>
      )}
    </div>
  );
};

export default TableStructure;
