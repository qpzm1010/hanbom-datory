import React, { useState, useEffect } from 'react';
import { FiEdit2, FiTrash2, FiSearch, FiChevronLeft, FiChevronRight, FiRefreshCw, FiSave, FiX } from 'react-icons/fi';
import databaseService from '../services/databaseService';
import '../styles/TableData.css';

const TableData = ({ tableName }) => {
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingRow, setEditingRow] = useState(null);
  const [editedData, setEditedData] = useState({});
  const [primaryKeyColumn, setPrimaryKeyColumn] = useState('id'); // 기본키 컬럼

  useEffect(() => {
    fetchTableData();
  }, [tableName, currentPage, pageSize]);

  // 테이블 구조를 조회하여 기본키 컬럼 찾기
  useEffect(() => {
    const fetchTableStructure = async () => {
      try {
        const response = await databaseService.getTableStructure(tableName);
        if (response.success) {
          // 기본키 컬럼 찾기
          const primaryKey = response.structure.find(field => field.Key === 'PRI');
          if (primaryKey) {
            setPrimaryKeyColumn(primaryKey.Field);
          }
        }
      } catch (error) {
        console.error('테이블 구조 조회 오류:', error);
      }
    };
    
    fetchTableStructure();
  }, [tableName]);

  const fetchTableData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // 검색어가 있으면 필터 적용
      const filters = searchTerm ? { search: searchTerm } : {};
      
      const response = await databaseService.getTableData(tableName, currentPage, pageSize, filters);
      
      if (response.success) {
        setData(response.data);
        
        // 컬럼 정보 추출
        if (response.data.length > 0) {
          setColumns(Object.keys(response.data[0]));
        } else {
          // 데이터가 없는 경우 이전에 저장된 컬럼 정보 유지
          if (columns.length === 0) {
            // 테이블 구조에서 컬럼 정보 가져오기
            const structureResponse = await databaseService.getTableStructure(tableName);
            if (structureResponse.success) {
              setColumns(structureResponse.structure.map(field => field.Field));
            }
          }
        }
        
        setTotalPages(response.pagination.pages);
      } else {
        setError(response.message || '테이블 데이터를 불러오는데 실패했습니다.');
      }
    } catch (error) {
      console.error('테이블 데이터 조회 오류:', error);
      setError('테이블 데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1); // 검색 시 첫 페이지로 이동
    fetchTableData();
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleEdit = (row) => {
    setEditingRow(row);
    setEditedData({ ...row });
  };

  const handleCancelEdit = () => {
    setEditingRow(null);
    setEditedData({});
  };

  const handleSaveEdit = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const rowId = editingRow[primaryKeyColumn];
      
      const response = await databaseService.updateTableRow(tableName, rowId, editedData);
      
      if (response.success) {
        // 성공 메시지 표시
        setSuccess('데이터가 성공적으로 수정되었습니다.');
        
        // 3초 후 성공 메시지 제거
        setTimeout(() => {
          setSuccess(null);
        }, 3000);
        
        // 데이터 다시 불러오기
        fetchTableData();
        setEditingRow(null);
        setEditedData({});
      } else {
        setError(response.message || '데이터 수정에 실패했습니다.');
      }
    } catch (error) {
      console.error('데이터 수정 오류:', error);
      setError('데이터 수정에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (row) => {
    if (window.confirm('정말로 이 행을 삭제하시겠습니까?')) {
      try {
        setLoading(true);
        setError(null);
        
        const rowId = row[primaryKeyColumn];
        
        const response = await databaseService.deleteTableRow(tableName, rowId);
        
        if (response.success) {
          // 성공 메시지 표시
          setSuccess('데이터가 성공적으로 삭제되었습니다.');
          
          // 3초 후 성공 메시지 제거
          setTimeout(() => {
            setSuccess(null);
          }, 3000);
          
          // 데이터 다시 불러오기
          fetchTableData();
        } else {
          setError(response.message || '데이터 삭제에 실패했습니다.');
        }
      } catch (error) {
        console.error('데이터 삭제 오류:', error);
        setError('데이터 삭제에 실패했습니다.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleInputChange = (column, value) => {
    setEditedData({
      ...editedData,
      [column]: value
    });
  };

  // 비밀번호 필드인지 확인
  const isPasswordField = (column) => {
    return column.toLowerCase().includes('password');
  };

  if (loading && data.length === 0) {
    return <div className="loading">테이블 데이터 로딩 중...</div>;
  }

  return (
    <div className="table-data">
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
      
      <div className="data-header">
        <h3>{tableName} 테이블 데이터</h3>
        <div className="data-actions">
          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <button type="submit" className="action-button">
              <FiSearch />
            </button>
          </form>
          <button className="action-button" onClick={fetchTableData} title="새로고침">
            <FiRefreshCw />
          </button>
        </div>
      </div>

      <div className="data-table-container">
        {data.length === 0 ? (
          <div className="no-data">데이터가 없습니다.</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
                <th>작업</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {columns.map((column) => (
                    <td key={column}>
                      {editingRow === row ? (
                        isPasswordField(column) ? (
                          <input
                            type="password"
                            value={editedData[column] || ''}
                            onChange={(e) => handleInputChange(column, e.target.value)}
                            placeholder="변경하지 않으려면 비워두세요"
                          />
                        ) : (
                          <input
                            type="text"
                            value={editedData[column] === null ? '' : editedData[column]}
                            onChange={(e) => handleInputChange(column, e.target.value === '' ? null : e.target.value)}
                          />
                        )
                      ) : (
                        isPasswordField(column) ? '********' : 
                        row[column] === null ? <span className="null-value">NULL</span> : String(row[column])
                      )}
                    </td>
                  ))}
                  <td className="action-cell">
                    {editingRow === row ? (
                      <>
                        <button className="action-button small" onClick={handleSaveEdit} title="저장">
                          <FiSave />
                        </button>
                        <button className="action-button small" onClick={handleCancelEdit} title="취소">
                          <FiX />
                        </button>
                      </>
                    ) : (
                      <>
                        <button className="action-button small" onClick={() => handleEdit(row)} title="편집">
                          <FiEdit2 />
                        </button>
                        <button className="action-button small" onClick={() => handleDelete(row)} title="삭제">
                          <FiTrash2 />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="pagination">
        <button
          className="pagination-button"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          <FiChevronLeft />
        </button>
        <span className="page-info">
          {currentPage} / {totalPages}
        </span>
        <button
          className="pagination-button"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          <FiChevronRight />
        </button>
        <select
          className="page-size-select"
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setCurrentPage(1);
          }}
        >
          <option value={10}>10개씩</option>
          <option value={25}>25개씩</option>
          <option value={50}>50개씩</option>
          <option value={100}>100개씩</option>
        </select>
      </div>
      
      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner" />
        </div>
      )}
    </div>
  );
};

export default TableData;
