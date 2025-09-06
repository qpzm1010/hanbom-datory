const express = require('express');
const router = express.Router();
const pool = require('../database/db');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { promisify } = require('util');
const exec = promisify(require('child_process').exec);
const fs = require('fs').promises;
const os = require('os');

// MySQL datetime 형식으로 변환하는 함수
const formatToMySQLDateTime = (value) => {
  try {
    // 시간 형식만 있는 경우 (HH:MM:SS)
    if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
      const today = new Date();
      const [hours, minutes, seconds] = value.split(':');
      today.setHours(parseInt(hours, 10));
      today.setMinutes(parseInt(minutes, 10));
      today.setSeconds(parseInt(seconds, 10));
      return today.toISOString().slice(0, 19).replace('T', ' ');
    }

    // ISO 문자열이나 다른 날짜 형식
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new Error('Invalid date');
    }
    return date.toISOString().slice(0, 19).replace('T', ' ');
  } catch (error) {
    console.error('날짜 변환 오류:', error);
    return null;
  }
};

// 테이블 목록 조회
router.get('/tables', verifyToken, isAdmin, async (req, res) => {
  try {
    const [tables] = await pool.query('SHOW TABLES');
    res.json({ success: true, tables: tables.map(table => Object.values(table)[0]) });
  } catch (error) {
    console.error('테이블 목록 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 테이블 구조 조회
router.get('/table/:name/structure', verifyToken, isAdmin, async (req, res) => {
  try {
    const [structure] = await pool.query(`DESCRIBE ${req.params.name}`);
    res.json({ success: true, structure });
  } catch (error) {
    console.error('테이블 구조 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 테이블 데이터 조회
router.get('/table/:name/data', verifyToken, isAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // 전체 레코드 수 조회
    const [countResult] = await pool.query(`SELECT COUNT(*) as total FROM ${req.params.name}`);
    const total = countResult[0].total;

    // 페이지네이션된 데이터 조회
    const [data] = await pool.query(`SELECT * FROM ${req.params.name} LIMIT ? OFFSET ?`, [limit, offset]);

    res.json({
      success: true,
      data,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('테이블 데이터 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 테이블 데이터 수정
router.put('/table/:name/row/:id', verifyToken, isAdmin, async (req, res) => {
  const { name, id } = req.params;
  const { data } = req.body;

  console.log('테이블 데이터 수정 요청:', {
    tableName: name,
    rowId: id,
    updateData: data
  });

  try {
    // 테이블 존재 여부 확인
    const [tables] = await pool.query('SHOW TABLES LIKE ?', [name]);
    if (tables.length === 0) {
      console.error(`테이블이 존재하지 않음: ${name}`);
      return res.status(404).json({
        success: false,
        message: '테이블을 찾을 수 없습니다.'
      });
    }

    // 테이블 구조 조회
    const [columns] = await pool.query(`SHOW COLUMNS FROM ${name}`);
    const columnTypes = {};
    columns.forEach(col => {
      columnTypes[col.Field] = col.Type.toLowerCase();
    });

    console.log('컬럼 타입:', columnTypes);

    // 기본키 컬럼 이름 조회
    const [primaryKeys] = await pool.query(`SHOW KEYS FROM ${name} WHERE Key_name = 'PRIMARY'`);
    const primaryKey = primaryKeys[0]?.Column_name || 'id';

    // 데이터 유효성 검사
    if (!data || Object.keys(data).length === 0) {
      console.error('업데이트할 데이터가 없음');
      return res.status(400).json({
        success: false,
        message: '업데이트할 데이터가 제공되지 않았습니다.'
      });
    }

    // 데이터 형식 변환
    const processedData = {};
    for (const [key, value] of Object.entries(data)) {
      if (!columnTypes[key]) {
        console.warn(`알 수 없는 컬럼 무시: ${key}`);
        continue;
      }

      if (value === null || value === undefined || value === '') {
        processedData[key] = null;
        continue;
      }

      const columnType = columnTypes[key];
      console.log(`컬럼 ${key}의 타입:`, columnType, '값:', value);

      try {
        if (columnType.includes('datetime')) {
          const formattedDate = formatToMySQLDateTime(value);
          if (formattedDate === null) {
            return res.status(400).json({
              success: false,
              message: `잘못된 날짜/시간 형식 (${key}): ${value}`
            });
          }
          processedData[key] = formattedDate;
        } else if (columnType.includes('timestamp')) {
          const formattedDate = formatToMySQLDateTime(value);
          if (formattedDate === null) {
            return res.status(400).json({
              success: false,
              message: `잘못된 타임스탬프 형식 (${key}): ${value}`
            });
          }
          processedData[key] = formattedDate;
        } else if (columnType.includes('date')) {
          const date = new Date(value);
          if (isNaN(date.getTime())) {
            return res.status(400).json({
              success: false,
              message: `잘못된 날짜 형식 (${key}): ${value}`
            });
          }
          processedData[key] = date.toISOString().slice(0, 10);
        } else if (columnType.includes('time')) {
          if (!/^\d{2}:\d{2}:\d{2}$/.test(value)) {
            return res.status(400).json({
              success: false,
              message: `잘못된 시간 형식 (${key}): ${value}. HH:MM:SS 형식이어야 합니다.`
            });
          }
          processedData[key] = value;
        } else if (columnType.includes('int')) {
          const num = parseInt(value, 10);
          if (isNaN(num)) {
            return res.status(400).json({
              success: false,
              message: `잘못된 정수 형식 (${key}): ${value}`
            });
          }
          processedData[key] = num;
        } else if (columnType.includes('float') || columnType.includes('double') || columnType.includes('decimal')) {
          const num = parseFloat(value);
          if (isNaN(num)) {
            return res.status(400).json({
              success: false,
              message: `잘못된 숫자 형식 (${key}): ${value}`
            });
          }
          processedData[key] = num;
        } else if (columnType.includes('bool') || columnType.includes('tinyint(1)')) {
          processedData[key] = Boolean(value);
        } else {
          processedData[key] = String(value);
        }
      } catch (error) {
        console.error(`${key} 필드 처리 중 오류:`, error);
        return res.status(400).json({
          success: false,
          message: `데이터 변환 오류 (${key}): ${error.message}`
        });
      }
    }

    console.log('변환된 데이터:', processedData);

    // 업데이트할 필드 생성
    const updateFields = Object.entries(processedData)
      .filter(([key]) => key !== primaryKey)
      .map(([key]) => `${key} = ?`)
      .join(', ');

    const values = Object.entries(processedData)
      .filter(([key]) => key !== primaryKey)
      .map(([_, value]) => value);

    values.push(id); // WHERE 절에 사용할 ID

    // 쿼리 실행
    const query = `UPDATE ${name} SET ${updateFields} WHERE ${primaryKey} = ?`;
    console.log('실행될 쿼리:', query);
    console.log('바인딩될 값들:', values);

    const [result] = await pool.query(query, values);

    console.log('쿼리 실행 결과:', result);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '수정할 데이터를 찾을 수 없습니다.'
      });
    }

    res.json({
      success: true,
      message: '데이터가 성공적으로 수정되었습니다.',
      affectedRows: result.affectedRows
    });
  } catch (error) {
    console.error('테이블 데이터 수정 중 오류 발생:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      details: {
        code: error.code,
        sqlMessage: error.sqlMessage
      }
    });
  }
});

// SQL 쿼리 실행
router.post('/query', verifyToken, isAdmin, async (req, res) => {
  const { query } = req.body;

  // 보안: 특정 명령어 필터링
  if (/DROP|DELETE|TRUNCATE|ALTER|UPDATE/i.test(query)) {
    return res.status(403).json({
      success: false,
      message: '해당 명령어는 보안상 제한됩니다.'
    });
  }

  try {
    const [results] = await pool.query(query);
    res.json({ success: true, results });
  } catch (error) {
    console.error('SQL 쿼리 실행 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 데이터베이스 통계 조회
router.get('/stats', verifyToken, isAdmin, async (req, res) => {
  try {
    // 테이블 수 조회
    const [tables] = await pool.query('SHOW TABLES');
    const totalTables = tables.length;

    // 전체 레코드 수 조회
    let totalRows = 0;
    for (const table of tables) {
      const tableName = Object.values(table)[0];
      const [result] = await pool.query(`SELECT COUNT(*) as count FROM ${tableName}`);
      totalRows += result[0].count;
    }

    // 데이터베이스 크기 조회
    const [dbSize] = await pool.query(`
      SELECT 
        ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) as size_mb 
      FROM information_schema.tables 
      WHERE table_schema = ?
    `, [process.env.DB_NAME || 'datory']);

    res.json({
      success: true,
      stats: {
        totalTables,
        totalRows,
        databaseSize: `${dbSize[0].size_mb} MB`,
        lastBackup: null
      }
    });
  } catch (error) {
    console.error('데이터베이스 통계 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 데이터베이스 상태 조회
router.get('/status', verifyToken, isAdmin, async (req, res) => {
  try {
    // 버전 정보 조회
    const [version] = await pool.query('SELECT VERSION() as version');
    
    // 상태 정보 조회
    const [variables] = await pool.query('SHOW VARIABLES');
    const [status] = await pool.query('SHOW STATUS');
    
    // 변수와 상태 정보를 객체로 변환
    const variablesObj = {};
    const statusObj = {};
    
    variables.forEach(item => {
      variablesObj[item.Variable_name] = item.Value;
    });
    
    status.forEach(item => {
      statusObj[item.Variable_name] = item.Value;
    });

    res.json({
      success: true,
      version: {
        version: version[0].version,
        ...variablesObj
      },
      status: {
        uptime: statusObj.Uptime,
        threads_connected: statusObj.Threads_connected,
        questions: statusObj.Questions,
        slow_queries: statusObj.Slow_queries,
        opens: statusObj.Opened_tables,
        flush_commands: statusObj.Flush_commands,
        bytes_received: statusObj.Bytes_received,
        bytes_sent: statusObj.Bytes_sent
      }
    });
  } catch (error) {
    console.error('데이터베이스 상태 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 백업 생성
router.post('/backup', verifyToken, isAdmin, async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup_${timestamp}.sql`;
    const backupPath = `/root/main/backups/${backupFileName}`;

    // 백업 디렉토리 생성
    await fs.mkdir('/root/main/backups', { recursive: true });

    // mysqldump 실행
    const { stdout, stderr } = await exec(
      `mysqldump -u ${process.env.DB_USER || 'root'} -p${process.env.DB_PASSWORD || '1234'} ${process.env.DB_NAME || 'datory'} > ${backupPath}`
    );

    if (stderr) {
      throw new Error(stderr);
    }

    // 파일 크기 확인
    const stats = await fs.stat(backupPath);

    // 백업 정보 저장
    await pool.query(
      'INSERT INTO database_backups (filename, path, size) VALUES (?, ?, ?)',
      [backupFileName, backupPath, stats.size]
    );

    res.json({
      success: true,
      message: '백업이 성공적으로 생성되었습니다.',
      backup: {
        filename: backupFileName,
        size: stats.size
      }
    });
  } catch (error) {
    console.error('백업 생성 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 백업 목록 조회
router.get('/backup/history', verifyToken, isAdmin, async (req, res) => {
  try {
    const [backups] = await pool.query(
      'SELECT * FROM database_backups ORDER BY created_at DESC'
    );

    res.json({
      success: true,
      history: backups
    });
  } catch (error) {
    console.error('백업 목록 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 백업 다운로드
router.get('/backup/:id/download', verifyToken, isAdmin, async (req, res) => {
  try {
    const [backup] = await pool.query(
      'SELECT * FROM database_backups WHERE id = ?',
      [req.params.id]
    );

    if (!backup.length) {
      return res.status(404).json({ success: false, message: '백업을 찾을 수 없습니다.' });
    }

    const backupFile = backup[0];
    res.download(backupFile.path, backupFile.filename);
  } catch (error) {
    console.error('백업 다운로드 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 테이블 행 삭제
router.delete('/table/:name/row/:id', verifyToken, isAdmin, async (req, res) => {
  const { name, id } = req.params;

  try {
    // 테이블 존재 여부 확인
    const [tables] = await pool.query('SHOW TABLES LIKE ?', [name]);
    if (tables.length === 0) {
      return res.status(404).json({
        success: false,
        message: '테이블을 찾을 수 없습니다.'
      });
    }

    // 기본키 컬럼 이름 조회
    const [primaryKeys] = await pool.query(`SHOW KEYS FROM ${name} WHERE Key_name = 'PRIMARY'`);
    const primaryKey = primaryKeys[0]?.Column_name || 'id';

    // 행 삭제
    const query = `DELETE FROM ${name} WHERE ${primaryKey} = ?`;
    const [result] = await pool.query(query, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '삭제할 데이터를 찾을 수 없습니다.'
      });
    }

    res.json({
      success: true,
      message: '데이터가 성공적으로 삭제되었습니다.',
      affectedRows: result.affectedRows
    });
  } catch (error) {
    console.error('테이블 행 삭제 오류:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// 성능 메트릭스 조회
router.get('/metrics', verifyToken, isAdmin, async (req, res) => {
  try {
    // 시스템 메모리 정보
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;
    
    // CPU 정보
    const cpus = os.cpus();
    const cpuCount = cpus.length;
    
    // 데이터베이스 상태 정보
    const [status] = await pool.query('SHOW STATUS');
    const statusObj = {};
    status.forEach(item => {
      statusObj[item.Variable_name] = item.Value;
    });
    
    // 테이블 크기 정보
    const [tables] = await pool.query('SHOW TABLES');
    const tableNames = tables.map(table => Object.values(table)[0]);
    
    // 테이블 크기 데이터 수집
    const tableSizes = {
      labels: [],
      datasets: [{
        label: '테이블 크기 (KB)',
        data: [],
        backgroundColor: [
          '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF',
          '#FF9F40', '#8AC249', '#EA526F', '#23B5D3', '#279AF1'
        ]
      }]
    };
    
    for (const tableName of tableNames.slice(0, 10)) { // 상위 10개 테이블만
      const [sizeResult] = await pool.query(`
        SELECT 
          ROUND((data_length + index_length) / 1024, 2) as size_kb
        FROM information_schema.tables 
        WHERE table_schema = ? AND table_name = ?
      `, [process.env.DB_NAME || 'datory', tableName]);
      
      if (sizeResult.length > 0) {
        tableSizes.labels.push(tableName);
        tableSizes.datasets[0].data.push(sizeResult[0].size_kb);
      }
    }
    
    // 메모리 사용량 차트 데이터 (시뮬레이션)
    const memoryUsage = {
      labels: Array.from({length: 12}, (_, i) => `${i*5}분 전`).reverse(),
      datasets: [{
        label: '사용 메모리 (MB)',
        data: Array.from({length: 12}, () => Math.floor(usedMemory / 1024 / 1024 * (0.8 + Math.random() * 0.4))),
        borderColor: '#36A2EB',
        backgroundColor: 'rgba(54, 162, 235, 0.2)',
        fill: true
      }]
    };
    
    // 쿼리 처리량 차트 데이터 (시뮬레이션)
    const queryThroughput = {
      labels: Array.from({length: 7}, (_, i) => `Day ${i+1}`),
      datasets: [{
        label: '쿼리 수',
        data: Array.from({length: 7}, () => Math.floor(Math.random() * 1000 + 500)),
        backgroundColor: 'rgba(75, 192, 192, 0.6)'
      }]
    };
    
    res.json({
      success: true,
      metrics: {
        uptime: `${Math.floor(parseInt(statusObj.Uptime) / 3600)}시간 ${Math.floor((parseInt(statusObj.Uptime) % 3600) / 60)}분`,
        memoryUsage,
        queryThroughput,
        tableSizes,
        systemInfo: {
          totalMemory: `${Math.floor(totalMemory / 1024 / 1024)} MB`,
          freeMemory: `${Math.floor(freeMemory / 1024 / 1024)} MB`,
          usedMemory: `${Math.floor(usedMemory / 1024 / 1024)} MB`,
          cpuCount,
          platform: os.platform(),
          osType: os.type(),
          osRelease: os.release()
        },
        dbInfo: {
          connections: statusObj.Connections,
          threadsConnected: statusObj.Threads_connected,
          threadsRunning: statusObj.Threads_running,
          slowQueries: statusObj.Slow_queries,
          questions: statusObj.Questions
        }
      }
    });
  } catch (error) {
    console.error('성능 메트릭스 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// 쿼리 히스토리 조회
router.get('/query/history', verifyToken, isAdmin, async (req, res) => {
  try {
    // 실제 쿼리 히스토리 테이블이 없으므로 샘플 데이터 반환
    const sampleHistory = [
      {
        id: 1,
        sql: 'SELECT * FROM users WHERE role = "admin"',
        timestamp: '2025-07-23 16:45:12',
        executionTime: 15,
        status: 'success',
        affectedRows: 3
      },
      {
        id: 2,
        sql: 'SELECT COUNT(*) FROM chats GROUP BY userId',
        timestamp: '2025-07-23 16:30:05',
        executionTime: 28,
        status: 'success',
        affectedRows: 0
      },
      {
        id: 3,
        sql: 'SELECT * FROM non_existent_table',
        timestamp: '2025-07-23 16:15:22',
        executionTime: 5,
        status: 'error',
        affectedRows: 0
      },
      {
        id: 4,
        sql: 'SELECT msg.*, users.name FROM msg JOIN users ON msg.userId = users.userId ORDER BY timestamp DESC LIMIT 100',
        timestamp: '2025-07-23 15:58:41',
        executionTime: 120,
        status: 'success',
        affectedRows: 0
      },
      {
        id: 5,
        sql: 'SELECT * FROM chats WHERE created_at > "2025-07-20"',
        timestamp: '2025-07-23 15:45:33',
        executionTime: 18,
        status: 'success',
        affectedRows: 0
      },
      {
        id: 6,
        sql: 'SELECT COUNT(*) as total FROM msg',
        timestamp: '2025-07-23 15:30:19',
        executionTime: 45,
        status: 'success',
        affectedRows: 0
      },
      {
        id: 7,
        sql: 'SELECT userId, COUNT(*) as chat_count FROM chats GROUP BY userId ORDER BY chat_count DESC',
        timestamp: '2025-07-23 15:15:02',
        executionTime: 62,
        status: 'success',
        affectedRows: 0
      }
    ];
    
    res.json({
      success: true,
      history: sampleHistory
    });
  } catch (error) {
    console.error('쿼리 히스토리 조회 오류:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
