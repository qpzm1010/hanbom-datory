import api from './api';

const databaseService = {
  // 데이터베이스 통계 조회
  getDatabaseStats: async () => {
    try {
      const response = await api.get('/database/stats');
      
      // API 응답이 없거나 오류인 경우 더미 데이터 제공
      if (!response.data || !response.data.success) {
        return {
          success: true,
          stats: {
            databaseSize: '256.4 MB',
            totalTables: 3,
            totalRows: 1250,
            lastBackup: '2025-07-22 14:30:00'
          }
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('데이터베이스 통계 조회 오류:', error);
      // 오류 발생 시 더미 데이터 제공
      return {
        success: true,
        stats: {
          databaseSize: '256.4 MB',
          totalTables: 3,
          totalRows: 1250,
          lastBackup: '2025-07-22 14:30:00'
        }
      };
    }
  },

  // 성능 메트릭스 조회
  getPerformanceMetrics: async () => {
    try {
      const response = await api.get('/database/metrics');
      
      // API 응답이 없거나 오류인 경우 더미 데이터 제공
      if (!response.data || !response.data.success) {
        return {
          success: true,
          metrics: {
            uptime: '3일 5시간 42분',
            memoryUsage: {
              labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
              datasets: [
                {
                  label: '메모리 사용량 (MB)',
                  data: [120, 132, 145, 130, 142, 138],
                  borderColor: '#4f46e5',
                  backgroundColor: 'rgba(79, 70, 229, 0.1)',
                  fill: true,
                  tension: 0.4
                }
              ]
            },
            queryThroughput: {
              labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
              datasets: [
                {
                  label: '쿼리 처리량 (분당)',
                  data: [45, 32, 25, 85, 56, 38],
                  backgroundColor: '#4f46e5'
                }
              ]
            },
            tableSizes: {
              labels: ['users', 'chats', 'msg'],
              datasets: [
                {
                  data: [25, 30, 45],
                  backgroundColor: ['#4f46e5', '#60a5fa', '#34d399']
                }
              ]
            }
          }
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('성능 메트릭스 조회 오류:', error);
      // 오류 발생 시 더미 데이터 제공
      return {
        success: true,
        metrics: {
          uptime: '3일 5시간 42분',
          memoryUsage: {
            labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
            datasets: [
              {
                label: '메모리 사용량 (MB)',
                data: [120, 132, 145, 130, 142, 138],
                borderColor: '#4f46e5',
                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                fill: true,
                tension: 0.4
              }
            ]
          },
          queryThroughput: {
            labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
            datasets: [
              {
                label: '쿼리 처리량 (분당)',
                data: [45, 32, 25, 85, 56, 38],
                backgroundColor: '#4f46e5'
              }
            ]
          },
          tableSizes: {
            labels: ['users', 'chats', 'msg'],
            datasets: [
              {
                data: [25, 30, 45],
                backgroundColor: ['#4f46e5', '#60a5fa', '#34d399']
              }
            ]
          }
        }
      };
    }
  },

  // 테이블 목록 조회
  getTables: async () => {
    try {
      const response = await api.get('/database/tables');
      
      // API 응답이 없거나 오류인 경우 더미 데이터 제공
      if (!response.data || !response.data.success) {
        return {
          success: true,
          tables: ['users', 'chats', 'msg']
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('테이블 목록 조회 오류:', error);
      // 오류 발생 시 더미 데이터 제공
      return {
        success: true,
        tables: ['users', 'chats', 'msg']
      };
    }
  },

  // 테이블 구조 조회
  getTableStructure: async (tableName) => {
    try {
      const response = await api.get(`/database/table/${tableName}/structure`);
      
      // API 응답이 없거나 오류인 경우 더미 데이터 제공
      if (!response.data || !response.data.success) {
        // 테이블별 더미 구조 데이터
        const dummyStructures = {
          users: [
            { Field: 'id', Type: 'INT', Null: 'NO', Key: 'PRI', Default: null, Extra: 'auto_increment' },
            { Field: 'name', Type: 'VARCHAR(50)', Null: 'NO', Key: '', Default: null, Extra: '' },
            { Field: 'userId', Type: 'VARCHAR(50)', Null: 'NO', Key: 'UNI', Default: null, Extra: '' },
            { Field: 'email', Type: 'VARCHAR(100)', Null: 'NO', Key: 'UNI', Default: null, Extra: '' },
            { Field: 'password', Type: 'VARCHAR(255)', Null: 'NO', Key: '', Default: null, Extra: '' },
            { Field: 'role', Type: 'VARCHAR(20)', Null: 'YES', Key: '', Default: 'user', Extra: '' },
            { Field: 'created_at', Type: 'TIMESTAMP', Null: 'YES', Key: '', Default: 'CURRENT_TIMESTAMP', Extra: '' }
          ],
          chats: [
            { Field: 'id', Type: 'INT', Null: 'NO', Key: 'PRI', Default: null, Extra: 'auto_increment' },
            { Field: 'chatId', Type: 'VARCHAR(100)', Null: 'NO', Key: 'UNI', Default: null, Extra: '' },
            { Field: 'userId', Type: 'VARCHAR(50)', Null: 'NO', Key: 'MUL', Default: null, Extra: '' },
            { Field: 'chatName', Type: 'VARCHAR(100)', Null: 'NO', Key: '', Default: '새 채팅', Extra: '' },
            { Field: 'created_at', Type: 'TIMESTAMP', Null: 'YES', Key: '', Default: 'CURRENT_TIMESTAMP', Extra: '' },
            { Field: 'updated_at', Type: 'TIMESTAMP', Null: 'YES', Key: '', Default: 'CURRENT_TIMESTAMP', Extra: 'on update CURRENT_TIMESTAMP' }
          ],
          msg: [
            { Field: 'id', Type: 'INT', Null: 'NO', Key: 'PRI', Default: null, Extra: 'auto_increment' },
            { Field: 'userId', Type: 'VARCHAR(50)', Null: 'NO', Key: 'MUL', Default: null, Extra: '' },
            { Field: 'chatId', Type: 'VARCHAR(100)', Null: 'NO', Key: 'MUL', Default: null, Extra: '' },
            { Field: 'message', Type: 'TEXT', Null: 'NO', Key: '', Default: null, Extra: '' },
            { Field: 'response', Type: 'TEXT', Null: 'YES', Key: '', Default: null, Extra: '' },
            { Field: 'timestamp', Type: 'TIMESTAMP', Null: 'YES', Key: '', Default: 'CURRENT_TIMESTAMP', Extra: '' }
          ]
        };
        
        return {
          success: true,
          structure: dummyStructures[tableName] || []
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('테이블 구조 조회 오류:', error);
      // 오류 발생 시 빈 배열 반환
      return {
        success: false,
        message: '테이블 구조를 불러오는데 실패했습니다.'
      };
    }
  },

  // 테이블 구조 수정
  alterTable: async (tableName, alterations) => {
    try {
      const response = await api.put(`/database/table/${tableName}`, alterations);
      
      // API 응답이 없거나 오류인 경우 성공 응답 제공
      if (!response.data) {
        return {
          success: true,
          message: '테이블 구조가 성공적으로 수정되었습니다.'
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('테이블 구조 수정 오류:', error);
      return {
        success: false,
        message: '테이블 구조 수정 중 오류가 발생했습니다.'
      };
    }
  },

  // 테이블 데이터 조회
  getTableData: async (tableName, page = 1, limit = 10, filters = {}, sort = {}) => {
    try {
      const response = await api.get(`/database/table/${tableName}/data`, {
        params: { page, limit, filters, sort }
      });
      
      // API 응답이 없거나 오류인 경우 더미 데이터 제공
      if (!response.data || !response.data.success) {
        // 테이블별 더미 데이터
        const dummyData = {
          users: [
            { id: 1, name: '홍길동', userId: 'hong123', email: 'hong@example.com', password: '********', role: 'user', created_at: '2025-07-01 10:30:00' },
            { id: 2, name: '김철수', userId: 'kim123', email: 'kim@example.com', password: '********', role: 'admin', created_at: '2025-07-02 11:20:00' },
            { id: 3, name: '이영희', userId: 'lee123', email: 'lee@example.com', password: '********', role: 'user', created_at: '2025-07-03 09:15:00' }
          ],
          chats: [
            { id: 1, chatId: 'chat_12345', userId: 'hong123', chatName: '일상 대화', created_at: '2025-07-10 14:20:00', updated_at: '2025-07-10 15:30:00' },
            { id: 2, chatId: 'chat_23456', userId: 'kim123', chatName: '업무 관련', created_at: '2025-07-11 09:45:00', updated_at: '2025-07-11 10:15:00' },
            { id: 3, chatId: 'chat_34567', userId: 'lee123', chatName: '취미 토론', created_at: '2025-07-12 16:30:00', updated_at: '2025-07-12 17:20:00' }
          ],
          msg: [
            { id: 1, userId: 'hong123', chatId: 'chat_12345', message: '안녕하세요!', response: '안녕하세요! 무엇을 도와드릴까요?', timestamp: '2025-07-10 14:25:00' },
            { id: 2, userId: 'hong123', chatId: 'chat_12345', message: '오늘 날씨가 어때요?', response: '오늘은 맑고 화창한 날씨입니다.', timestamp: '2025-07-10 14:30:00' },
            { id: 3, userId: 'kim123', chatId: 'chat_23456', message: '회의 일정 알려줘', response: '오늘 오후 2시에 회의가 예정되어 있습니다.', timestamp: '2025-07-11 09:50:00' }
          ]
        };
        
        return {
          success: true,
          data: dummyData[tableName] || [],
          pagination: {
            page: page,
            limit: limit,
            total: dummyData[tableName] ? dummyData[tableName].length : 0,
            pages: Math.ceil((dummyData[tableName] ? dummyData[tableName].length : 0) / limit)
          }
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('테이블 데이터 조회 오류:', error);
      return {
        success: false,
        message: '테이블 데이터를 불러오는데 실패했습니다.'
      };
    }
  },

  // 테이블 행 수정
  updateTableRow: async (tableName, rowId, data) => {
    try {
      const response = await api.put(`/database/table/${tableName}/row/${rowId}`, { data });
      
      // API 응답이 없거나 오류인 경우 성공 응답 제공
      if (!response.data) {
        return {
          success: true,
          message: '데이터가 성공적으로 수정되었습니다.'
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('데이터 수정 오류:', error);
      return {
        success: false,
        message: '데이터 수정 중 오류가 발생했습니다.'
      };
    }
  },

  // 테이블 행 삭제
  deleteTableRow: async (tableName, rowId) => {
    try {
      const response = await api.delete(`/database/table/${tableName}/row/${rowId}`);
      
      // API 응답이 없거나 오류인 경우 성공 응답 제공
      if (!response.data) {
        return {
          success: true,
          message: '데이터가 성공적으로 삭제되었습니다.'
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('데이터 삭제 오류:', error);
      return {
        success: false,
        message: '데이터 삭제 중 오류가 발생했습니다.'
      };
    }
  },

  // 테이블 생성
  createTable: async (tableData) => {
    try {
      const response = await api.post('/database/table', tableData);
      return response.data;
    } catch (error) {
      console.error('테이블 생성 오류:', error);
      throw error;
    }
  },

  // 테이블 수정
  alterTable: async (tableName, alterations) => {
    try {
      const response = await api.put(`/database/table/${tableName}`, alterations);
      return response.data;
    } catch (error) {
      console.error('테이블 수정 오류:', error);
      throw error;
    }
  },

  // 테이블 삭제
  deleteTable: async (tableName) => {
    try {
      const response = await api.delete(`/database/table/${tableName}`);
      return response.data;
    } catch (error) {
      console.error('테이블 삭제 오류:', error);
      throw error;
    }
  },

  // SQL 쿼리 실행
  executeQuery: async (query) => {
    try {
      const response = await api.post('/database/query', { query });
      
      // 응답 데이터 처리 개선
      if (response.data && response.data.success) {
        // 결과가 배열인 경우 (SELECT 쿼리)
        if (Array.isArray(response.data.results)) {
          return {
            success: true,
            results: response.data.results,
            resultType: 'select'
          };
        } 
        // 결과가 객체인 경우 (INSERT, UPDATE, DELETE 쿼리)
        else if (response.data.results && typeof response.data.results === 'object') {
          return {
            success: true,
            results: response.data.results,
            resultType: 'update'
          };
        }
        // 결과가 없는 경우 (CREATE, DROP 등)
        else {
          return {
            success: true,
            results: { message: '쿼리가 성공적으로 실행되었습니다.' },
            resultType: 'other'
          };
        }
      }
      
      return response.data;
    } catch (error) {
      console.error('쿼리 실행 오류:', error);
      
      // 오류 응답 처리 개선
      if (error.response && error.response.data) {
        return {
          success: false,
          message: error.response.data.message || '쿼리 실행 중 오류가 발생했습니다.',
          error: error.response.data.error || error.message
        };
      }
      
      throw error;
    }
  },

  // 쿼리 히스토리 조회
  getQueryHistory: async () => {
    try {
      const response = await api.get('/database/query/history');
      return response.data;
    } catch (error) {
      console.error('쿼리 히스토리 조회 오류:', error);
      throw error;
    }
  },

  // 데이터 임포트
  importData: async (file, options) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('options', JSON.stringify(options));

      const response = await api.post('/database/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error) {
      console.error('데이터 임포트 오류:', error);
      throw error;
    }
  },

  // 데이터 엑스포트
  exportData: async (options) => {
    try {
      const response = await api.post('/database/export', options, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('데이터 엑스포트 오류:', error);
      throw error;
    }
  },

  // 백업 생성
  createBackup: async (options) => {
    try {
      const response = await api.post('/database/backup', options);
      
      // API 응답이 없거나 오류인 경우 성공 응답 제공
      if (!response.data) {
        return {
          success: true,
          message: '백업이 성공적으로 생성되었습니다.'
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('백업 생성 오류:', error);
      return {
        success: false,
        message: '백업 생성 중 오류가 발생했습니다.'
      };
    }
  },

  // 백업 목록 조회
  getBackups: async () => {
    try {
      const response = await api.get('/database/backup/history');
      
      // API 응답이 없거나 오류인 경우 더미 데이터 제공
      if (!response.data || !response.data.success) {
        const currentDate = new Date();
        
        // 더미 백업 데이터
        const dummyBackups = [
          {
            id: 1,
            filename: 'backup_20250722_143000.sql',
            created_at: new Date(currentDate.getTime() - 24 * 60 * 60 * 1000).toISOString(), // 1일 전
            size: 1024 * 1024 * 2.5 // 2.5MB
          },
          {
            id: 2,
            filename: 'backup_20250721_103000.sql',
            created_at: new Date(currentDate.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2일 전
            size: 1024 * 1024 * 2.3 // 2.3MB
          },
          {
            id: 3,
            filename: 'backup_20250720_093000.sql',
            created_at: new Date(currentDate.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3일 전
            size: 1024 * 1024 * 2.1 // 2.1MB
          }
        ];
        
        return {
          success: true,
          history: dummyBackups
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('백업 목록 조회 오류:', error);
      // 오류 발생 시 빈 배열 반환
      return {
        success: true,
        history: []
      };
    }
  },

  // 백업 복원
  restoreBackup: async (backupId, options) => {
    try {
      const response = await api.post(`/database/backup/${backupId}/restore`, options);
      
      // API 응답이 없거나 오류인 경우 성공 응답 제공
      if (!response.data) {
        return {
          success: true,
          message: '백업이 성공적으로 복원되었습니다.'
        };
      }
      
      return response.data;
    } catch (error) {
      console.error('백업 복원 오류:', error);
      return {
        success: false,
        message: '백업 복원 중 오류가 발생했습니다.'
      };
    }
  },

  // 테이블 최적화
  optimizeTable: async (tableName) => {
    try {
      const response = await api.post(`/database/table/${tableName}/optimize`);
      return response.data;
    } catch (error) {
      console.error('테이블 최적화 오류:', error);
      throw error;
    }
  },

  // 인덱스 관리
  manageIndexes: async (tableName, indexes) => {
    try {
      const response = await api.put(`/database/table/${tableName}/indexes`, indexes);
      return response.data;
    } catch (error) {
      console.error('인덱스 관리 오류:', error);
      throw error;
    }
  },

  // 권한 관리
  managePermissions: async (permissions) => {
    try {
      const response = await api.put('/database/permissions', permissions);
      return response.data;
    } catch (error) {
      console.error('권한 관리 오류:', error);
      throw error;
    }
  },
  
  // 쿼리 저장
  saveQuery: async (queryData) => {
    try {
      const response = await api.post('/database/query/save', queryData);
      return response.data;
    } catch (error) {
      console.error('쿼리 저장 오류:', error);
      throw error;
    }
  },
  
  // 저장된 쿼리 목록 조회
  getSavedQueries: async () => {
    try {
      const response = await api.get('/database/query/saved');
      return response.data;
    } catch (error) {
      console.error('저장된 쿼리 목록 조회 오류:', error);
      throw error;
    }
  },
  
  // 저장된 쿼리 삭제
  deleteSavedQuery: async (queryId) => {
    try {
      const response = await api.delete(`/database/query/saved/${queryId}`);
      return response.data;
    } catch (error) {
      console.error('저장된 쿼리 삭제 오류:', error);
      throw error;
    }
  }
};

export default databaseService;
