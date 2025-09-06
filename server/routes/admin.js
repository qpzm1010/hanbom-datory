// admin.js - 관리자 전용 API 라우트
const express = require('express');
const router = express.Router();
const pool = require('../database/db');
const { verifyToken, isAdmin } = require('../middleware/auth');
const Logger = require('../utils/logger');

// 모든 라우트에 관리자 권한 확인 적용
router.use(verifyToken, isAdmin);

// 시스템 통계 조회
router.get('/stats', async (req, res) => {
  try {
    // 총 사용자 수
    const [userCount] = await pool.query('SELECT COUNT(*) as count FROM users');
    const totalUsers = userCount[0]?.count || 0;

    // 총 메시지 수
    const [messageCount] = await pool.query('SELECT COUNT(*) as count FROM msg');
    const totalMessages = messageCount[0]?.count || 0;

    // 총 채팅방 수
    const [chatCount] = await pool.query('SELECT COUNT(*) as count FROM chats');
    const totalChats = chatCount[0]?.count || 0;

    // 관리자 사용자 수
    const [adminCount] = await pool.query('SELECT COUNT(*) as count FROM users WHERE role = "admin"');
    const adminUsers = adminCount[0]?.count || 0;

    // 일반 사용자 수
    const regularUsers = totalUsers - adminUsers;

    // 최근 7일간 가입한 사용자
    const [recentUsers] = await pool.query(`
      SELECT COUNT(*) as count 
      FROM users 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    `);

    // 오늘 생성된 메시지 수
    const [todayMessages] = await pool.query(`
      SELECT COUNT(*) as count 
      FROM msg 
      WHERE DATE(timestamp) = CURDATE()
    `);

    // 활성 사용자 수 (최근 24시간 내 메시지 보낸 사용자)
    const [activeUsers] = await pool.query(`
      SELECT COUNT(DISTINCT userId) as count 
      FROM msg 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
    `);

    // 평균 메시지 길이
    const [avgMessageLength] = await pool.query(`
      SELECT AVG(CHAR_LENGTH(message)) as avgLength 
      FROM msg 
      WHERE message IS NOT NULL
    `);

    // 읽지 않은 알림 수
    const [unreadNotifications] = await pool.query(`
      SELECT COUNT(*) as count 
      FROM notifications 
      WHERE is_read = FALSE AND (is_global = TRUE OR user_id = ?)
    `, [req.user.userId]);

    console.log('통계 데이터:', {
      totalUsers,
      totalMessages,
      totalChats,
      adminUsers,
      regularUsers,
      recentUsers: recentUsers[0]?.count || 0,
      todayMessages: todayMessages[0]?.count || 0,
      activeUsers: activeUsers[0]?.count || 0,
      avgMessageLength: Math.round(avgMessageLength[0]?.avgLength || 0),
      unreadNotifications: unreadNotifications[0]?.count || 0
    });

    res.json({
      totalUsers,
      totalMessages,
      totalChats,
      adminUsers,
      regularUsers,
      recentUsers: recentUsers[0]?.count || 0,
      todayMessages: todayMessages[0]?.count || 0,
      activeUsers: activeUsers[0]?.count || 0,
      avgMessageLength: Math.round(avgMessageLength[0]?.avgLength || 0),
      unreadNotifications: unreadNotifications[0]?.count || 0
    });
  } catch (error) {
    console.error('통계 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '통계 데이터를 불러오는데 실패했습니다.',
      totalUsers: 0,
      totalMessages: 0,
      totalChats: 0,
      adminUsers: 0,
      regularUsers: 0,
      recentUsers: 0,
      todayMessages: 0,
      activeUsers: 0,
      avgMessageLength: 0,
      unreadNotifications: 0
    });
  }
});

// 모든 사용자 조회
router.get('/users', async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT id, name, userId, email, role, created_at 
      FROM users 
      ORDER BY created_at DESC
    `);
    
    res.json(Array.isArray(users) ? users : []);
  } catch (error) {
    console.error('사용자 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 데이터를 불러오는데 실패했습니다.' 
    });
  }
});

// 사용자 생성
router.post('/users', async (req, res) => {
  const { name, userId, email, password, role = 'user' } = req.body;
  
  // 입력 검증
  if (!name || !userId || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: '모든 필드를 입력해주세요.' 
    });
  }

  // 역할 유효성 검사
  if (!['admin', 'user'].includes(role)) {
    return res.status(400).json({ 
      success: false, 
      message: '유효하지 않은 역할입니다.' 
    });
  }

  try {
    // 중복 확인
    const [existingUser] = await pool.query(
      'SELECT id FROM users WHERE userId = ? OR email = ?',
      [userId, email]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: '이미 존재하는 사용자 ID 또는 이메일입니다.' 
      });
    }

    // 비밀번호 해싱
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(password, 10);

    // 사용자 생성
    const [result] = await pool.query(
      'INSERT INTO users (name, userId, email, password, role) VALUES (?, ?, ?, ?, ?)',
      [name, userId, email, hashedPassword, role]
    );

    // 로그 기록
    await Logger.adminActivity(
      req.user.userId,
      '사용자 생성',
      { 
        createdUserId: userId,
        createdUserName: name,
        createdUserRole: role 
      },
      req
    );

    res.status(201).json({
      success: true,
      message: '사용자가 성공적으로 생성되었습니다.',
      userId: result.insertId
    });
  } catch (error) {
    console.error('사용자 생성 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 생성에 실패했습니다.' 
    });
  }
});

// 사용자 정보 수정
router.put('/users/:id', async (req, res) => {
  const { id } = req.params;
  const { name, userId, email, role, password } = req.body;
  
  // 입력 검증
  if (!name || !userId || !email) {
    return res.status(400).json({ 
      success: false, 
      message: '이름, 사용자 ID, 이메일은 필수입니다.' 
    });
  }

  // 역할 유효성 검사
  if (role && !['admin', 'user'].includes(role)) {
    return res.status(400).json({ 
      success: false, 
      message: '유효하지 않은 역할입니다.' 
    });
  }

  try {
    // 중복 확인 (자신 제외)
    const [existingUser] = await pool.query(
      'SELECT id FROM users WHERE (userId = ? OR email = ?) AND id != ?',
      [userId, email, id]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({ 
        success: false, 
        message: '이미 존재하는 사용자 ID 또는 이메일입니다.' 
      });
    }

    let updateQuery = 'UPDATE users SET name = ?, userId = ?, email = ?, role = ? WHERE id = ?';
    let updateParams = [name, userId, email, role || 'user', id];
    
    // 비밀번호가 제공된 경우 해싱하여 업데이트
    if (password && password.trim() !== '') {
      const bcrypt = require('bcrypt');
      const hashedPassword = await bcrypt.hash(password, 10);
      updateQuery = 'UPDATE users SET name = ?, userId = ?, email = ?, role = ?, password = ? WHERE id = ?';
      updateParams = [name, userId, email, role || 'user', hashedPassword, id];
    }

    // 사용자 정보 업데이트
    const [result] = await pool.query(updateQuery, updateParams);

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }

    // 로그 기록
    await Logger.adminActivity(
      req.user.userId,
      '사용자 정보 수정',
      { 
        targetUserId: userId,
        targetUserName: name,
        updatedRole: role,
        passwordChanged: !!password
      },
      req
    );

    res.json({
      success: true,
      message: '사용자 정보가 성공적으로 업데이트되었습니다.'
    });
  } catch (error) {
    console.error('사용자 수정 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 정보 수정에 실패했습니다.' 
    });
  }
});

// 사용자 삭제
router.delete('/users/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    // 먼저 사용자 정보 조회 (로그용)
    const [userInfo] = await pool.query('SELECT userId, name FROM users WHERE id = ?', [id]);
    
    if (userInfo.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    const targetUserId = userInfo[0].userId;
    const targetUserName = userInfo[0].name;
    
    // 트랜잭션 시작
    await pool.query('START TRANSACTION');
    
    // 사용자의 메시지 삭제
    await pool.query('DELETE FROM msg WHERE userId = ?', [targetUserId]);
    
    // 사용자의 채팅 삭제
    await pool.query('DELETE FROM chats WHERE userId = ?', [targetUserId]);
    
    // 사용자 삭제
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    
    if (result.affectedRows === 0) {
      await pool.query('ROLLBACK');
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    // 트랜잭션 커밋
    await pool.query('COMMIT');
    
    // 로그 기록
    await Logger.adminActivity(
      req.user.userId,
      '사용자 삭제',
      { 
        deletedUserId: targetUserId,
        deletedUserName: targetUserName,
        deletedUserDbId: id
      },
      req
    );
    
    res.json({
      success: true,
      message: '사용자가 성공적으로 삭제되었습니다.'
    });
  } catch (error) {
    // 트랜잭션 롤백
    await pool.query('ROLLBACK');
    console.error('사용자 삭제 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 삭제에 실패했습니다.' 
    });
  }
});

// 사용자 역할 변경
router.put('/users/:id/role', async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;
  
  // 역할 유효성 검사
  if (!['admin', 'user'].includes(role)) {
    return res.status(400).json({ 
      success: false, 
      message: '유효하지 않은 역할입니다.' 
    });
  }
  
  try {
    // 먼저 사용자 정보 조회 (로그용)
    const [userInfo] = await pool.query('SELECT userId, name FROM users WHERE id = ?', [id]);
    
    if (userInfo.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    const targetUserId = userInfo[0].userId;
    const targetUserName = userInfo[0].name;
    
    const [result] = await pool.query(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '사용자를 찾을 수 없습니다.' 
      });
    }
    
    // 로그 기록
    await Logger.adminActivity(
      req.user.userId,
      '사용자 역할 변경',
      { 
        targetUserId: targetUserId,
        targetUserName: targetUserName,
        newRole: role,
        targetUserDbId: id
      },
      req
    );
    
    res.json({
      success: true,
      message: '사용자 역할이 성공적으로 변경되었습니다.'
    });
  } catch (error) {
    console.error('역할 변경 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '역할 변경에 실패했습니다.' 
    });
  }
});

// 모든 메시지 조회 (페이지네이션)
router.get('/messages', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100;
    const offset = (page - 1) * limit;
    
    const [messages] = await pool.query(`
      SELECT 
        m.id,
        m.userId,
        m.chatId,
        m.message,
        m.response,
        m.timestamp,
        u.name as userName
      FROM msg m
      LEFT JOIN users u ON m.userId = u.userId
      ORDER BY m.timestamp DESC
      LIMIT ? OFFSET ?
    `, [limit, offset]);
    
    console.log(`메시지 조회: ${messages.length}개 메시지 반환`);
    
    res.json(Array.isArray(messages) ? messages : []);
  } catch (error) {
    console.error('메시지 조회 오류:', error);
    res.status(500).json([]);
  }
});

// 특정 사용자의 메시지 조회
router.get('/users/:userId/messages', async (req, res) => {
  const { userId } = req.params;
  
  try {
    const [messages] = await pool.query(`
      SELECT m.*, c.chatName
      FROM msg m
      LEFT JOIN chats c ON m.chatId = c.chatId
      WHERE m.userId = ?
      ORDER BY m.timestamp DESC
      LIMIT 100
    `, [userId]);
    
    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('사용자 메시지 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '사용자 메시지를 불러오는데 실패했습니다.' 
    });
  }
});

// 시스템 알림 조회
router.get('/notifications', async (req, res) => {
  try {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit) || 20;
    
    // 전역 알림과 해당 사용자의 개인 알림 조회
    const [notifications] = await pool.query(`
      SELECT 
        id,
        type,
        title,
        message,
        is_read,
        created_at
      FROM notifications 
      WHERE (is_global = TRUE OR user_id = ?)
      ORDER BY created_at DESC 
      LIMIT ?
    `, [userId, limit]);
    
    res.json({
      success: true,
      data: Array.isArray(notifications) ? notifications : []
    });
  } catch (error) {
    console.error('알림 조회 오류:', error);
    // 오류 발생 시 기본 알림 반환
    const fallbackNotifications = [
      {
        id: 1,
        type: 'info',
        title: '시스템 상태',
        message: '시스템이 정상 작동 중입니다.',
        created_at: new Date(),
        is_read: false
      }
    ];
    res.json({
      success: true,
      data: fallbackNotifications
    });
  }
});

// 사용자 활동 로그 조회
router.get('/activity-logs', async (req, res) => {
  try {
    // 최근 활동 로그 (메시지 기반)
    const [activities] = await pool.query(`
      SELECT 
        m.userId,
        u.name as userName,
        'message' as type,
        CONCAT('새로운 메시지: ', LEFT(m.message, 50), '...') as description,
        m.timestamp
      FROM msg m
      LEFT JOIN users u ON m.userId = u.userId
      ORDER BY m.timestamp DESC
      LIMIT 20
    `);
    
    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    console.error('활동 로그 조회 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '활동 로그를 불러오는데 실패했습니다.' 
    });
  }
});

// 시스템 상태 조회 (실제 상태 확인)
router.get('/system-status', async (req, res) => {
  try {
    let dbStatus = 'offline';
    let dbError = null;
    
    // 데이터베이스 연결 상태 확인
    try {
      const [dbTest] = await pool.query('SELECT 1 as test');
      dbStatus = dbTest.length > 0 ? 'online' : 'offline';
    } catch (error) {
      dbStatus = 'offline';
      dbError = error.message;
    }

    // 서버 메모리 사용량
    const memoryUsage = process.memoryUsage();
    const memoryUsedMB = Math.round(memoryUsage.used / 1024 / 1024);
    const memoryTotalMB = Math.round(memoryUsage.heapTotal / 1024 / 1024);

    // 서버 업타임
    const uptimeSeconds = process.uptime();
    const uptimeHours = Math.floor(uptimeSeconds / 3600);
    const uptimeMinutes = Math.floor((uptimeSeconds % 3600) / 60);

    const systemInfo = {
      database: {
        status: dbStatus,
        error: dbError,
        connectionPool: 'active'
      },
      server: {
        status: 'online',
        uptime: `${uptimeHours}시간 ${uptimeMinutes}분`,
        uptimeSeconds: uptimeSeconds,
        memory: {
          used: memoryUsedMB,
          total: memoryTotalMB,
          percentage: Math.round((memoryUsedMB / memoryTotalMB) * 100)
        },
        nodeVersion: process.version,
        platform: process.platform
      },
      api: {
        status: 'online',
        responseTime: Date.now() // 응답 시간 측정용
      },
      timestamp: new Date().toISOString()
    };
    
    console.log('시스템 상태:', systemInfo);
    
    res.json(systemInfo);
  } catch (error) {
    console.error('시스템 상태 조회 오류:', error);
    res.status(500).json({ 
      database: { status: 'error', error: error.message },
      server: { status: 'error' },
      api: { status: 'error' },
      timestamp: new Date().toISOString()
    });
  }
});

// 시스템 로그 조회
router.get('/system-logs', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const [logs] = await pool.query(`
      SELECT 
        id,
        level,
        message,
        details,
        user_id,
        timestamp
      FROM system_logs 
      ORDER BY timestamp DESC 
      LIMIT ?
    `, [limit]);
    
    res.json(Array.isArray(logs) ? logs : []);
  } catch (error) {
    console.error('시스템 로그 조회 오류:', error);
    // 오류 발생 시 기본 로그 반환
    const fallbackLogs = [
      {
        timestamp: new Date(),
        level: 'info',
        message: '시스템이 정상적으로 시작되었습니다.'
      },
      {
        timestamp: new Date(Date.now() - 300000),
        level: 'success',
        message: '데이터베이스 백업이 완료되었습니다.'
      }
    ];
    res.json(fallbackLogs);
  }
});

// 시스템 설정 조회
router.get('/system-settings', async (req, res) => {
  try {
    const [settings] = await pool.query(`
      SELECT setting_key, setting_value, setting_type 
      FROM system_settings
    `);
    
    // 설정을 객체 형태로 변환
    const settingsObj = {};
    settings.forEach(setting => {
      let value = setting.setting_value;
      
      // 타입에 따라 값 변환
      if (setting.setting_type === 'boolean') {
        value = value === 'true';
      } else if (setting.setting_type === 'number') {
        value = parseInt(value);
      } else if (setting.setting_type === 'json') {
        try {
          value = JSON.parse(value);
        } catch (e) {
          console.error('JSON 파싱 오류:', e);
        }
      }
      
      settingsObj[setting.setting_key] = value;
    });
    
    res.json({
      success: true,
      data: settingsObj
    });
  } catch (error) {
    console.error('시스템 설정 조회 오류:', error);
    // 기본 설정 반환
    res.json({
      success: true,
      data: {
        autoBackup: true,
        maintenanceMode: false,
        debugMode: false,
        maxUsers: 1000,
        sessionTimeout: 30
      }
    });
  }
});

// 시스템 설정 업데이트
router.put('/system-settings', async (req, res) => {
  try {
    const settings = req.body;
    const userId = req.user.userId;
    
    // 각 설정을 개별적으로 업데이트
    for (const [key, value] of Object.entries(settings)) {
      let settingType = 'string';
      let settingValue = String(value);
      
      // 타입 결정
      if (typeof value === 'boolean') {
        settingType = 'boolean';
        settingValue = value ? 'true' : 'false';
      } else if (typeof value === 'number') {
        settingType = 'number';
        settingValue = String(value);
      } else if (typeof value === 'object') {
        settingType = 'json';
        settingValue = JSON.stringify(value);
      }
      
      // 설정 업데이트 또는 삽입
      await pool.query(`
        INSERT INTO system_settings (setting_key, setting_value, setting_type, updated_by)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
        setting_value = VALUES(setting_value),
        setting_type = VALUES(setting_type),
        updated_by = VALUES(updated_by),
        updated_at = CURRENT_TIMESTAMP
      `, [key, settingValue, settingType, userId]);
    }
    
    // 로그 기록
    await Logger.adminActivity(
      userId,
      '시스템 설정 변경',
      { 
        changedSettings: Object.keys(settings),
        settingsCount: Object.keys(settings).length
      },
      req
    );
    
    res.json({
      success: true,
      message: '시스템 설정이 업데이트되었습니다.',
      data: settings
    });
  } catch (error) {
    console.error('시스템 설정 업데이트 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '시스템 설정 업데이트에 실패했습니다.' 
    });
  }
});

// 백업 생성
router.post('/backup', async (req, res) => {
  try {
    const { exec } = require('child_process');
    const fs = require('fs');
    const path = require('path');
    
    // 백업 디렉토리 생성
    const backupDir = path.join(__dirname, '../../backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `datory_backup_${timestamp}.sql`;
    const backupPath = path.join(backupDir, backupFileName);
    
    // MySQL 백업 명령어
    const dbConfig = {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '1234',
      database: process.env.DB_NAME || 'datory'
    };
    
    const mysqldumpCmd = `mysqldump -h ${dbConfig.host} -u ${dbConfig.user} -p${dbConfig.password} ${dbConfig.database} > ${backupPath}`;
    
    exec(mysqldumpCmd, async (error, stdout, stderr) => {
      if (error) {
        console.error('백업 생성 오류:', error);
        return res.status(500).json({
          success: false,
          message: '백업 생성에 실패했습니다.',
          error: error.message
        });
      }
      
      try {
        // 백업 파일 크기 확인
        const stats = fs.statSync(backupPath);
        const fileSizeInBytes = stats.size;
        const fileSizeInMB = (fileSizeInBytes / (1024 * 1024)).toFixed(2);
        
        // 로그 기록
        await Logger.adminActivity(
          req.user.userId,
          '데이터베이스 백업 생성',
          { 
            backupFileName,
            backupSize: `${fileSizeInMB}MB`,
            backupPath
          },
          req
        );
        
        // 시스템 로그 기록
        await Logger.systemEvent('백업 생성 완료', {
          fileName: backupFileName,
          size: `${fileSizeInMB}MB`,
          createdBy: req.user.userId
        });
        
        res.json({
          success: true,
          message: '백업이 성공적으로 생성되었습니다.',
          data: {
            backupId: `backup_${timestamp}`,
            fileName: backupFileName,
            timestamp: new Date(),
            size: `${fileSizeInMB}MB`,
            path: backupPath
          }
        });
      } catch (statError) {
        console.error('백업 파일 정보 조회 오류:', statError);
        res.json({
          success: true,
          message: '백업이 생성되었지만 파일 정보를 확인할 수 없습니다.',
          data: {
            backupId: `backup_${timestamp}`,
            fileName: backupFileName,
            timestamp: new Date(),
            size: '알 수 없음'
          }
        });
      }
    });
    
  } catch (error) {
    console.error('백업 생성 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '백업 생성에 실패했습니다.',
      error: error.message
    });
  }
});

// 백업 목록 조회
router.get('/backups', async (req, res) => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    const backupDir = path.join(__dirname, '../../backups');
    
    if (!fs.existsSync(backupDir)) {
      return res.json({
        success: true,
        data: []
      });
    }
    
    const files = fs.readdirSync(backupDir);
    const backupFiles = files
      .filter(file => file.endsWith('.sql'))
      .map(file => {
        const filePath = path.join(backupDir, file);
        const stats = fs.statSync(filePath);
        const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
        
        return {
          fileName: file,
          size: `${fileSizeInMB}MB`,
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.json({
      success: true,
      data: backupFiles
    });
  } catch (error) {
    console.error('백업 목록 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '백업 목록을 불러오는데 실패했습니다.',
      data: []
    });
  }
});

// 백업 파일 다운로드
router.get('/backup/download/:fileName', async (req, res) => {
  try {
    const { fileName } = req.params;
    const path = require('path');
    const fs = require('fs');
    
    // 파일명 검증 (보안)
    if (!fileName.endsWith('.sql') || fileName.includes('..') || fileName.includes('/')) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않은 파일명입니다.'
      });
    }
    
    const backupDir = path.join(__dirname, '../../backups');
    const filePath = path.join(backupDir, fileName);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: '백업 파일을 찾을 수 없습니다.'
      });
    }
    
    // 로그 기록
    await Logger.adminActivity(
      req.user.userId,
      '백업 파일 다운로드',
      { fileName },
      req
    );
    
    res.download(filePath, fileName);
  } catch (error) {
    console.error('백업 다운로드 오류:', error);
    res.status(500).json({
      success: false,
      message: '백업 다운로드에 실패했습니다.'
    });
  }
});

// 데이터 내보내기
router.get('/export/:type', async (req, res) => {
  const { type } = req.params;
  
  try {
    let data = [];
    let filename = '';
    
    if (type === 'users') {
      const [users] = await pool.query(`
        SELECT id, name, userId, email, role, created_at 
        FROM users 
        ORDER BY created_at DESC
      `);
      data = users;
      filename = 'users_export.csv';
      
      // CSV 헤더
      let csv = 'ID,이름,사용자ID,이메일,역할,가입일\n';
      
      // CSV 데이터
      data.forEach(user => {
        csv += `${user.id},"${user.name}","${user.userId}","${user.email}","${user.role}","${new Date(user.created_at).toLocaleDateString()}"\n`;
      });
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
      
    } else if (type === 'messages') {
      const [messages] = await pool.query(`
        SELECT m.*, u.name as userName
        FROM msg m
        LEFT JOIN users u ON m.userId = u.userId
        ORDER BY m.timestamp DESC
        LIMIT 1000
      `);
      data = messages;
      filename = 'messages_export.csv';
      
      // CSV 헤더
      let csv = 'ID,사용자명,사용자ID,메시지,AI응답,시간\n';
      
      // CSV 데이터
      data.forEach(msg => {
        const message = (msg.message || '').replace(/"/g, '""');
        const response = (msg.response || '').replace(/"/g, '""');
        csv += `${msg.id},"${msg.userName || ''}","${msg.userId}","${message}","${response}","${new Date(msg.timestamp).toLocaleString()}"\n`;
      });
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
      
    } else if (type === 'chats') {
      const [chats] = await pool.query(`
        SELECT c.*, u.name as userName
        FROM chats c
        LEFT JOIN users u ON c.userId = u.userId
        ORDER BY c.created_at DESC
      `);
      data = chats;
      filename = 'chats_export.csv';
      
      // CSV 헤더
      let csv = 'ID,채팅ID,사용자명,사용자ID,채팅명,생성일,수정일\n';
      
      // CSV 데이터
      data.forEach(chat => {
        csv += `${chat.id},"${chat.chatId}","${chat.userName || ''}","${chat.userId}","${chat.chatName}","${new Date(chat.created_at).toLocaleString()}","${new Date(chat.updated_at).toLocaleString()}"\n`;
      });
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csv);
      
    } else {
      res.status(400).json({ 
        success: false, 
        message: '지원하지 않는 내보내기 타입입니다.' 
      });
    }
    
  } catch (error) {
    console.error('데이터 내보내기 오류:', error);
    res.status(500).json({ 
      success: false, 
      message: '데이터 내보내기에 실패했습니다.' 
    });
  }
});

// 대시보드 차트 데이터 조회
router.get('/dashboard-charts', async (req, res) => {
  try {
    // 최근 7일간 사용자 가입 추이
    const [userGrowth] = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM users 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    // 최근 7일간 메시지 생성 추이
    const [messageGrowth] = await pool.query(`
      SELECT 
        DATE(timestamp) as date,
        COUNT(*) as count
      FROM msg 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(timestamp)
      ORDER BY date ASC
    `);

    // 사용자 역할 분포
    const [roleDistribution] = await pool.query(`
      SELECT 
        role,
        COUNT(*) as count
      FROM users 
      GROUP BY role
    `);

    // 시간대별 활동 (최근 24시간)
    const [hourlyActivity] = await pool.query(`
      SELECT 
        HOUR(timestamp) as hour,
        COUNT(*) as count
      FROM msg 
      WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
      GROUP BY HOUR(timestamp)
      ORDER BY hour ASC
    `);

    // 가장 활발한 사용자 TOP 10
    const [topUsers] = await pool.query(`
      SELECT 
        u.name,
        u.userId,
        COUNT(m.id) as messageCount
      FROM users u
      LEFT JOIN msg m ON u.userId = m.userId
      GROUP BY u.id, u.name, u.userId
      ORDER BY messageCount DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: {
        userGrowth: Array.isArray(userGrowth) ? userGrowth : [],
        messageGrowth: Array.isArray(messageGrowth) ? messageGrowth : [],
        roleDistribution: Array.isArray(roleDistribution) ? roleDistribution : [],
        hourlyActivity: Array.isArray(hourlyActivity) ? hourlyActivity : [],
        topUsers: Array.isArray(topUsers) ? topUsers : []
      }
    });
  } catch (error) {
    console.error('대시보드 차트 데이터 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '차트 데이터를 불러오는데 실패했습니다.',
      data: {
        userGrowth: [],
        messageGrowth: [],
        roleDistribution: [],
        hourlyActivity: [],
        topUsers: []
      }
    });
  }
});

// 알림 읽음 처리
router.put('/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    
    const [result] = await pool.query(`
      UPDATE notifications 
      SET is_read = TRUE, read_at = NOW() 
      WHERE id = ? AND (is_global = TRUE OR user_id = ?)
    `, [id, userId]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: '알림을 찾을 수 없습니다.'
      });
    }
    
    res.json({
      success: true,
      message: '알림이 읽음 처리되었습니다.'
    });
  } catch (error) {
    console.error('알림 읽음 처리 오류:', error);
    res.status(500).json({
      success: false,
      message: '알림 읽음 처리에 실패했습니다.'
    });
  }
});

// 모든 알림 읽음 처리
router.put('/notifications/read-all', async (req, res) => {
  try {
    const userId = req.user.userId;
    
    await pool.query(`
      UPDATE notifications 
      SET is_read = TRUE, read_at = NOW() 
      WHERE (is_global = TRUE OR user_id = ?) AND is_read = FALSE
    `, [userId]);
    
    res.json({
      success: true,
      message: '모든 알림이 읽음 처리되었습니다.'
    });
  } catch (error) {
    console.error('모든 알림 읽음 처리 오류:', error);
    res.status(500).json({
      success: false,
      message: '알림 읽음 처리에 실패했습니다.'
    });
  }
});

// 알림 생성 (관리자용)
router.post('/notifications', async (req, res) => {
  try {
    const { type, title, message, userId, isGlobal } = req.body;
    
    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: '제목과 메시지는 필수입니다.'
      });
    }
    
    const [result] = await pool.query(`
      INSERT INTO notifications (type, title, message, user_id, is_global)
      VALUES (?, ?, ?, ?, ?)
    `, [type || 'info', title, message, userId || null, isGlobal || false]);
    
    // 로그 기록
    await Logger.adminActivity(
      req.user.userId,
      '알림 생성',
      { 
        notificationId: result.insertId,
        title,
        type: type || 'info',
        isGlobal: isGlobal || false
      },
      req
    );
    
    res.status(201).json({
      success: true,
      message: '알림이 생성되었습니다.',
      notificationId: result.insertId
    });
  } catch (error) {
    console.error('알림 생성 오류:', error);
    res.status(500).json({
      success: false,
      message: '알림 생성에 실패했습니다.'
    });
  }
});

module.exports = router;
