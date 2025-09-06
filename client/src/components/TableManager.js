import React, { useState, useEffect } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiKey, FiDatabase, FiSearch } from 'react-icons/fi';
import CreateTableModal from './modals/CreateTableModal';
import EditTableModal from './modals/EditTableModal';
import DeleteTableModal from './modals/DeleteTableModal';
import IndexManagerModal from './modals/IndexManagerModal';
import '../styles/TableManager.css';

const TableManager = ({ tables, onRefresh }) => {
  const [selectedTable, setSelectedTable] = useState(null);
  const [tableData, setTableData] = useState([]);
  const [tableStructure, setTableStructure] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showIndexModal, setShowIndexModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [loading, setLoading] = useState(false);

  // 테이블 데이터 로드
  const loadTableData = async (tableName) => {
    try {
      setLoading(true);
      const response = await databaseService.getTableData(
        tableName,
        currentPage,
        itemsPerPage,
        { search: searchTerm },
        sortConfig
      );
      setTableData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('테이블 데이터 로드 오류:', error);
      setLoading(false);
    }
  };

  // 테이블 구조 로드
  const loadTableStructure = async (tableName) => {
    try {
      const response = await databaseService.getTableStructure(tableName);
      setTableStructure(response.structure);
    } catch (error) {
      console.error('테이블 구조 로드 오류:', error);
    }
  };

  // 테이블 선택 처리
  const handleTableSelect = async (tableName) => {
    setSelectedTable(tableName);
    await Promise.all([
      loadTableData(tableName),
      loadTableStructure(tableName)
    ]);
  };

  // 정렬 처리
  const handleSort = (key) => {
    setSortConfig(prevConfig => ({
      key,
      direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  // 페이지 변경 처리
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // 검색 처리
  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
    setCurrentPage(1);
  };

  // 데이터 변경시 리로드
  useEffect(() => {
    if (selectedTable) {
      loadTableData(selectedTable);
    }
  }, [currentPage, searchTerm, sortConfig]);

  return (
    <div className="table-manager">
      {/* 테이블 목록 */}
      <div className="table-list-section">
        <div className="section-header">
          <h2>테이블 목록</h2>
          <button
            className="create-button"
            onClick={() => setShowCreateModal(true)}
          >
            <FiPlus /> 새 테이블
          </button>
        </div>

        <div className="search-box">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="테이블 검색..."
            value={searchTerm}
            onChange={handleSearch}
          />
        </div>

        <div className="table-list">
          {tables.filter(table => 
            table.toLowerCase().includes(searchTerm.toLowerCase())
          ).map(table => (
            <div
              key={table}
              className={`table-item ${selectedTable === table ? 'active' : ''}`}
              onClick={() => handleTableSelect(table)}
            >
              <FiDatabase className="table-icon" />
              <span className="table-name">{table}</span>
              <div className="table-actions">
                <button
                  className="action-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTable(table);
                    setShowEditModal(true);
                  }}
                >
                  <FiEdit2 />
                </button>
                <button
                  className="action-button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTable(table);
                    setShowIndexModal(true);
                  }}
                >
                  <FiKey />
                </button>
                <button
                  className="action-button delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTable(table);
                    setShowDeleteModal(true);
                  }}
                >
                  <FiTrash2 />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 테이블 상세 정보 */}
      {selectedTable && (
        <div className="table-detail-section">
          <div className="section-header">
            <h2>{selectedTable}</h2>
            <div className="detail-actions">
              <button
                className="action-button"
                onClick={() => setShowEditModal(true)}
              >
                <FiEdit2 /> 구조 수정
              </button>
              <button
                className="action-button"
                onClick={() => setShowIndexModal(true)}
              >
                <FiKey /> 인덱스 관리
              </button>
            </div>
          </div>

          {/* 테이블 구조 */}
          <div className="structure-section">
            <h3>테이블 구조</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>필드</th>
                    <th>타입</th>
                    <th>Null</th>
                    <th>키</th>
                    <th>기본값</th>
                    <th>추가 정보</th>
                  </tr>
                </thead>
                <tbody>
                  {tableStructure.map((column, index) => (
                    <tr key={index}>
                      <td>{column.Field}</td>
                      <td>{column.Type}</td>
                      <td>{column.Null}</td>
                      <td>{column.Key}</td>
                      <td>{column.Default === null ? 'NULL' : column.Default}</td>
                      <td>{column.Extra}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 테이블 데이터 */}
          <div className="data-section">
            <h3>테이블 데이터</h3>
            <div className="table-container">
              {tableData.length > 0 ? (
                <>
                  <table>
                    <thead>
                      <tr>
                        {Object.keys(tableData[0]).map(key => (
                          <th
                            key={key}
                            onClick={() => handleSort(key)}
                            className={sortConfig.key === key ? sortConfig.direction : ''}
                          >
                            {key}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tableData.map((row, rowIndex) => (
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

                  {/* 페이지네이션 */}
                  <div className="pagination">
                    {/* 페이지네이션 컨트롤 */}
                  </div>
                </>
              ) : (
                <div className="no-data">데이터가 없습니다.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 모달 */}
      {showCreateModal && (
        <CreateTableModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            onRefresh();
            setShowCreateModal(false);
          }}
        />
      )}

      {showEditModal && selectedTable && (
        <EditTableModal
          tableName={selectedTable}
          structure={tableStructure}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => {
            onRefresh();
            loadTableStructure(selectedTable);
            setShowEditModal(false);
          }}
        />
      )}

      {showDeleteModal && selectedTable && (
        <DeleteTableModal
          tableName={selectedTable}
          onClose={() => setShowDeleteModal(false)}
          onSuccess={() => {
            onRefresh();
            setSelectedTable(null);
            setShowDeleteModal(false);
          }}
        />
      )}

      {showIndexModal && selectedTable && (
        <IndexManagerModal
          tableName={selectedTable}
          onClose={() => setShowIndexModal(false)}
          onSuccess={() => {
            loadTableStructure(selectedTable);
            setShowIndexModal(false);
          }}
        />
      )}
    </div>
  );
};

export default TableManager;
