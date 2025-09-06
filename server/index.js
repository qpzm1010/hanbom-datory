require('dotenv').config(); // ⬅️ .env 파일 불러오기 (맨 위에 위치해야 함)

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const fetch = require('node-fetch'); // ⬅️ OpenRouter 호출용 fetch 추가
const { exec } = require('child_process'); // ⬅️ 백업용 child_process 추가

// OpenAI API 설정
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'sk-test-key';

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'datory_super_secret_key_2025_secure';

// ✅ 보안 강화된 미들웨어
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000']
    : '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(bodyParser.json());

// 라우터 연결
const chatRouter = require('./routes/chat');
app.use('/chats', chatRouter);

// ✅ MySQL 연결 - 환경변수 사용
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'datory'
});

// ✅ JWT 토큰 검증 미들웨어
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: '접근 토큰이 필요합니다.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: '유효하지 않은 토큰입니다.' });
    }
    req.user = user;
    next();
  });
};

// ✅ 관리자 권한 검증 미들웨어 (role 기반)
const requireAdmin = async (req, res, next) => {
  try {
    // 데이터베이스에서 사용자 정보 조회하여 role 확인
    const query = 'SELECT role FROM users WHERE userId = ?';
    db.query(query, [req.user.userId], (err, results) => {
      if (err) {
        console.error('❌ 사용자 role 조회 오류:', err);
        return res.status(500).json({ message: '서버 오류' });
      }
      
      if (results.length === 0) {
        return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
      }
      
      if (results[0].role !== 'admin') {
        return res.status(403).json({ message: '관리자 권한이 필요합니다.' });
      }
      
      next();
    });
  } catch (error) {
    console.error('❌ 관리자 권한 확인 오류:', error);
    return res.status(500).json({ message: '서버 오류' });
  }
};

db.connect((err) => {
  if (err) {
    console.error('❌ MySQL 연결 실패:', err);
    return;
  }
  console.log('✅ MySQL 연결 성공');
});

// ✅ 루트 라우트 추가
app.get('/', (req, res) => {
  res.json({ 
    message: 'Datory API Server is running',
    status: 'OK',
    timestamp: new Date().toISOString()
  });
});

// ✅ 회원가입 API (보안 강화 - bcrypt 사용)
app.post('/register', async (req, res) => {
  const { name, userId, email, password } = req.body;

  try {
    // 비밀번호 해싱
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const query = `INSERT INTO users (name, userId, email, password) VALUES (?, ?, ?, ?)`;

    db.query(query, [name, userId, email, hashedPassword], (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ message: '이미 사용 중인 아이디 또는 이메일입니다.' });
        }
        console.error('❌ 회원가입 실패:', err);
        return res.status(500).json({ message: '서버 오류' });
      }

      res.status(200).json({ message: '회원가입 성공' });
    });
  } catch (hashError) {
    console.error('❌ 비밀번호 해싱 오류:', hashError);
    return res.status(500).json({ message: '서버 오류' });
  }
});

// ✅ 로그인 API (보안 강화 - bcrypt 사용)
app.post('/login', async (req, res) => {
  const { userId, password } = req.body;

  const query = 'SELECT * FROM users WHERE userId = ?';
  db.query(query, [userId], async (err, results) => {
    if (err) {
      console.error('❌ 로그인 쿼리 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: '아이디 또는 비밀번호가 틀렸습니다.' });
    }

    const user = results[0];
    
    // 기존 평문 비밀번호와의 호환성을 위한 처리
    let isPasswordValid = false;
    if (user.password.startsWith('$2b$')) {
      // 해시된 비밀번호인 경우
      isPasswordValid = await bcrypt.compare(password, user.password);
    } else {
      // 평문 비밀번호인 경우 (기존 데이터 호환성)
      isPasswordValid = password === user.password;
      
      // 로그인 성공 시 비밀번호를 해시로 업데이트
      if (isPasswordValid) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const updateQuery = 'UPDATE users SET password = ? WHERE userId = ?';
        db.query(updateQuery, [hashedPassword, userId], (updateErr) => {
          if (updateErr) {
            console.error('❌ 비밀번호 해시 업데이트 오류:', updateErr);
          } else {
            console.log('✅ 비밀번호 해시 업데이트 완료:', userId);
          }
        });
      }
    }

    if (!isPasswordValid) {
      return res.status(401).json({ message: '아이디 또는 비밀번호가 틀렸습니다.' });
    }

    const token = jwt.sign({ 
      userId: user.userId, 
      name: user.name, 
      role: user.role || 'user' 
    }, JWT_SECRET, { expiresIn: '1h' });

    res.status(200).json({ message: '로그인 성공', token });
  });
});

// ===== 관리자 API =====

// 보안 강화: 관리자 권한 검증 엔드포인트 (간소화)
app.get('/admin/verify', authenticateToken, requireAdmin, (req, res) => {
  // requireAdmin 미들웨어를 통과했다면 관리자 권한이 확인된 것
  res.json({ 
    success: true, 
    message: '관리자 권한이 확인되었습니다',
    isAdmin: true,
    userId: req.user.userId
  });
});

// 관리자 API - 사용자 목록 조회 (보안 강화)
app.get('/admin/users', authenticateToken, requireAdmin, (req, res) => {
  const query = 'SELECT id, name, userId, email, role, created_at FROM users';
  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ 사용자 목록 조회 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json(results);
  });
});

// 관리자 API - 사용자 정보 수정 (보안 강화)
app.put('/admin/user/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { name, userId, email, password, role } = req.body;
  const { id } = req.params;

  try {
    // 입력 데이터 검증
    if (!name || !userId) {
      return res.status(400).json({ message: '이름과 사용자 ID는 필수입니다.' });
    }

    // 이메일 형식 검증
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: '올바른 이메일 형식이 아닙니다.' });
    }

    // 역할 검증
    if (role && !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: '올바르지 않은 역할입니다.' });
    }

    // 중복 체크 (현재 사용자 제외)
    const duplicateCheck = 'SELECT id FROM users WHERE (userId = ? OR email = ?) AND id != ?';
    db.query(duplicateCheck, [userId, email, id], async (err, duplicates) => {
      if (err) {
        console.error('❌ 중복 체크 오류:', err);
        return res.status(500).json({ message: '서버 오류' });
      }

      if (duplicates.length > 0) {
        return res.status(409).json({ message: '이미 사용 중인 사용자 ID 또는 이메일입니다.' });
      }

      let query, params;
      
      if (password) {
        // 비밀번호가 제공된 경우 해싱
        const hashedPassword = await bcrypt.hash(password, 10);
        query = 'UPDATE users SET name = ?, userId = ?, email = ?, password = ?, role = ? WHERE id = ?';
        params = [name, userId, email, hashedPassword, role || 'user', id];
      } else {
        // 비밀번호가 제공되지 않은 경우
        query = 'UPDATE users SET name = ?, userId = ?, email = ?, role = ? WHERE id = ?';
        params = [name, userId, email, role || 'user', id];
      }

      db.query(query, params, (err, result) => {
        if (err) {
          console.error('❌ 사용자 정보 수정 오류:', err);
          return res.status(500).json({ message: '서버 오류' });
        }
        
        if (result.affectedRows === 0) {
          return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
        }
        
        res.status(200).json({ message: '사용자 정보 수정 성공' });
      });
    });
  } catch (hashError) {
    console.error('❌ 비밀번호 해싱 오류:', hashError);
    return res.status(500).json({ message: '서버 오류' });
  }
});

// 관리자 API - 사용자 삭제 (보안 강화)
app.delete('/admin/user/:id', authenticateToken, requireAdmin, (req, res) => {
  const { id } = req.params;
  const query = 'DELETE FROM users WHERE id = ?';
  db.query(query, [id], (err, result) => {
    if (err) {
      console.error('❌ 사용자 삭제 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json({ message: '사용자 삭제 성공' });
  });
});

// ✅ 메시지 관련 API

// 사용자의 모든 채팅 목록 조회 (사이드바용)
app.get('/chats', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  
  const query = `
    SELECT chatId, 
           MIN(message) as firstMessage,
           MAX(timestamp) as lastTimestamp,
           COUNT(*) as messageCount
    FROM msg 
    WHERE userId = ? 
    GROUP BY chatId 
    ORDER BY lastTimestamp DESC
  `;
  
  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error('❌ 채팅 목록 조회 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json(results);
  });
});

// 특정 채팅의 모든 메시지 조회
app.get('/chats/:chatId/messages', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { chatId } = req.params;
  
  const query = 'SELECT * FROM msg WHERE userId = ? AND chatId = ? ORDER BY timestamp ASC';
  db.query(query, [userId, chatId], (err, results) => {
    if (err) {
      console.error('❌ 메시지 조회 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json(results);
  });
});

// 새 메시지 저장 및 AI 응답 생성
app.post('/chats/:chatId/messages', authenticateToken, async (req, res) => {
  const { message } = req.body;
  const userId = req.user.userId;
  const { chatId } = req.params;
  
  console.log('메시지 저장 및 AI 응답 생성 요청:', { userId, chatId, message });
  
  // 입력값 검증
  if (!message || !message.trim()) {
    return res.status(400).json({ 
      success: false,
      message: '메시지 내용이 필요합니다.' 
    });
  }
  
  try {
    // AI 응답 생성
    let aiResponse = '';
    
    try {
      // OpenAI API 호출 (실제 구현에서는 OpenAI API를 사용)
      // 현재는 간단한 응답으로 대체
      const responses = [
        '안녕하세요! 무엇을 도와드릴까요?',
        '좋은 질문이네요! 더 자세히 설명해주시겠어요?',
        '네, 이해했습니다. 다른 궁금한 점이 있으시면 언제든 말씀해주세요.',
        '흥미로운 주제네요! 관련해서 더 알고 싶은 것이 있나요?',
        '도움이 되었기를 바랍니다. 추가로 궁금한 점이 있으시면 말씀해주세요!'
      ];
      
      // 메시지 길이에 따라 다른 응답
      if (message.length < 5) {
        aiResponse = '안녕하세요! 더 구체적인 질문을 해주시면 더 도움이 될 것 같아요.';
      } else if (message.includes('안녕') || message.includes('hello') || message.includes('hi')) {
        aiResponse = '안녕하세요! 반갑습니다. 무엇을 도와드릴까요?';
      } else if (message.includes('고마워') || message.includes('감사')) {
        aiResponse = '천만에요! 언제든지 도움이 필요하시면 말씀해주세요.';
      } else {
        // 랜덤 응답 선택
        aiResponse = responses[Math.floor(Math.random() * responses.length)];
      }
      
      console.log('AI 응답 생성 완료:', aiResponse.substring(0, 50) + '...');
      
    } catch (aiError) {
      console.error('AI 응답 생성 오류:', aiError);
      aiResponse = '죄송합니다. 현재 AI 서비스에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.';
    }
    
    // 데이터베이스에 메시지와 응답 저장
    const query = 'INSERT INTO msg (userId, chatId, message, response) VALUES (?, ?, ?, ?)';
    
    db.query(query, [userId, chatId, message.trim(), aiResponse], (err, result) => {
      if (err) {
        console.error('❌ 메시지 저장 오류:', err);
        return res.status(500).json({ 
          success: false,
          message: '메시지 저장 중 오류가 발생했습니다.' 
        });
      }
      
      console.log('✅ 메시지 저장 성공:', { id: result.insertId, userId, chatId });
      
      // 성공 응답 (클라이언트가 기대하는 형식)
      res.status(200).json({ 
        success: true,
        message: '메시지가 성공적으로 저장되었습니다.',
        response: aiResponse,
        id: result.insertId,
        chatId,
        userMessage: message.trim()
      });
    });
    
  } catch (error) {
    console.error('메시지 처리 중 오류:', error);
    res.status(500).json({ 
      success: false,
      message: '서버 오류가 발생했습니다.',
      response: '죄송합니다. 서버에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.'
    });
  }
});

// 특정 채팅 삭제
app.delete('/chats/:chatId', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { chatId } = req.params;
  
  const query = 'DELETE FROM msg WHERE userId = ? AND chatId = ?';
  db.query(query, [userId, chatId], (err, result) => {
    if (err) {
      console.error('❌ 채팅 삭제 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    
    res.status(200).json({ 
      message: '채팅 삭제 성공',
      deletedCount: result.affectedRows 
    });
  });
});

// 모든 채팅 삭제
app.delete('/chats', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  
  const query = 'DELETE FROM msg WHERE userId = ?';
  db.query(query, [userId], (err, result) => {
    if (err) {
      console.error('❌ 모든 채팅 삭제 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    
    res.status(200).json({ 
      message: '모든 채팅 삭제 성공',
      deletedCount: result.affectedRows 
    });
  });
});

// ✅ 추가 관리자 API들

// 관리자 대시보드 통계 조회
app.get('/admin/stats', authenticateToken, requireAdmin, (req, res) => {
  const queries = {
    totalUsers: 'SELECT COUNT(*) as count FROM users',
    totalMessages: 'SELECT COUNT(*) as count FROM msg',
    totalChats: 'SELECT COUNT(DISTINCT chatId) as count FROM msg',
    recentUsers: 'SELECT COUNT(*) as count FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)'
  };

  const stats = {};
  let completedQueries = 0;
  const totalQueries = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, query]) => {
    db.query(query, (err, results) => {
      if (err) {
        console.error(`❌ ${key} 조회 오류:`, err);
        stats[key] = 0;
      } else {
        stats[key] = results[0].count;
      }
      
      completedQueries++;
      if (completedQueries === totalQueries) {
        res.status(200).json(stats);
      }
    });
  });
});

// 관리자 - 모든 채팅 메시지 조회
app.get('/admin/messages', authenticateToken, requireAdmin, (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const offset = (page - 1) * limit;
  
  const query = `
    SELECT m.*, u.name as userName, u.userId 
    FROM msg m 
    JOIN users u ON m.userId = u.userId 
    ORDER BY m.timestamp DESC 
    LIMIT ? OFFSET ?
  `;
  
  db.query(query, [parseInt(limit), parseInt(offset)], (err, results) => {
    if (err) {
      console.error('❌ 메시지 조회 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json(results);
  });
});

// 관리자 - 특정 사용자의 채팅 조회
app.get('/admin/user/:userId/chats', authenticateToken, requireAdmin, (req, res) => {
  const { userId } = req.params;
  
  const query = `
    SELECT chatId, 
           MIN(message) as firstMessage,
           MAX(timestamp) as lastTimestamp,
           COUNT(*) as messageCount
    FROM msg 
    WHERE userId = ? 
    GROUP BY chatId 
    ORDER BY lastTimestamp DESC
  `;
  
  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error('❌ 사용자 채팅 조회 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json(results);
  });
});

// 관리자 - 특정 채팅의 메시지 조회
app.get('/admin/chat/:chatId/messages', authenticateToken, requireAdmin, (req, res) => {
  const { chatId } = req.params;
  
  const query = `
    SELECT m.*, u.name as userName, u.userId 
    FROM msg m 
    JOIN users u ON m.userId = u.userId 
    WHERE m.chatId = ? 
    ORDER BY m.timestamp ASC
  `;
  
  db.query(query, [chatId], (err, results) => {
    if (err) {
      console.error('❌ 채팅 메시지 조회 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json(results);
  });
});

// 관리자 - 사용자 활동 로그 조회
app.get('/admin/activity', authenticateToken, requireAdmin, (req, res) => {
  const query = `
    SELECT 
      u.name as userName,
      u.userId,
      u.role,
      u.created_at,
      COUNT(m.id) as messageCount,
      COUNT(DISTINCT m.chatId) as chatCount,
      MAX(m.timestamp) as lastActivity
    FROM users u
    LEFT JOIN msg m ON u.userId = m.userId
    GROUP BY u.id, u.name, u.userId, u.role, u.created_at
    ORDER BY lastActivity DESC
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ 활동 로그 조회 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    res.status(200).json(results);
  });
});

// ✅ OpenAI API 호출
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: messages
      })
    });
    
    const data = await response.json();
    res.json(data);
    
  } catch (error) {
    console.error('OpenAI API 오류:', error);
    res.status(500).json({ error: 'API 호출 실패' });
  }
});

// 관리자 API - 시스템 설정 조회
app.get('/admin/settings', authenticateToken, requireAdmin, (req, res) => {
  console.log('🔍 설정 조회 API 호출됨');
  const query = 'SELECT setting_key, setting_value FROM system_settings';
  
  db.query(query, (err, results) => {
    if (err) {
      console.error('❌ 설정 조회 오류:', err);
      // 오류 시 기본값 반환
      const defaultSettings = {
        siteName: 'DATORY',
        siteDescription: '엔터프라이즈급 AI 채팅 플랫폼',
        maxUsersPerChat: 100,
        sessionTimeout: 60,
        enableRegistration: true,
        enableGuestAccess: false,
        maintenanceMode: false,
        emailNotifications: true,
        autoBackup: true,
        backupInterval: 24
      };
      return res.status(200).json(defaultSettings);
    }
    
    console.log('📊 데이터베이스 조회 결과:', results);
    
    // 데이터베이스 결과를 객체로 변환
    const settings = {
      siteName: 'DATORY',
      siteDescription: '엔터프라이즈급 AI 채팅 플랫폼',
      maxUsersPerChat: 100,
      sessionTimeout: 60,
      enableRegistration: true,
      enableGuestAccess: false,
      maintenanceMode: false,
      emailNotifications: true,
      autoBackup: true,
      backupInterval: 24
    };
    
    // 데이터베이스에서 가져온 설정으로 기본값 덮어쓰기
    results.forEach(row => {
      const key = row.setting_key;
      let value = row.setting_value;
      
      // 타입 변환
      if (value === 'true') value = true;
      else if (value === 'false') value = false;
      else if (!isNaN(value) && value !== '') value = Number(value);
      
      settings[key] = value;
    });
    
    console.log('✅ 최종 설정 객체:', settings);
    res.status(200).json(settings);
  });
});

// 관리자 API - 시스템 설정 저장
app.put('/admin/settings', authenticateToken, requireAdmin, (req, res) => {
  const settings = req.body;
  console.log('💾 설정 저장 API 호출됨:', settings);
  
  try {
    // 설정 검증
    if (!settings.siteName || settings.siteName.trim() === '') {
      return res.status(400).json({ message: '사이트 이름은 필수입니다.' });
    }
    
    if (settings.maxUsersPerChat < 1 || settings.maxUsersPerChat > 1000) {
      return res.status(400).json({ message: '채팅방당 최대 사용자 수는 1-1000 사이여야 합니다.' });
    }
    
    if (settings.sessionTimeout < 5 || settings.sessionTimeout > 1440) {
      return res.status(400).json({ message: '세션 타임아웃은 5-1440분 사이여야 합니다.' });
    }
    
    if (settings.backupInterval < 1 || settings.backupInterval > 168) {
      return res.status(400).json({ message: '백업 주기는 1-168시간 사이여야 합니다.' });
    }
    
    console.log('✅ 설정 검증 통과');
    
    // 각 설정을 데이터베이스에 저장
    const settingKeys = Object.keys(settings);
    let completedCount = 0;
    let hasError = false;
    
    console.log('📝 저장할 설정 키들:', settingKeys);
    
    settingKeys.forEach(key => {
      const value = String(settings[key]);
      const upsertQuery = `
        INSERT INTO system_settings (setting_key, setting_value) 
        VALUES (?, ?) 
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
      `;
      
      console.log(`💾 저장 중: ${key} = ${value}`);
      
      db.query(upsertQuery, [key, value], (err, result) => {
        if (err && !hasError) {
          hasError = true;
          console.error('❌ 설정 저장 오류:', err);
          return res.status(500).json({ message: '설정 저장 중 오류가 발생했습니다.' });
        }
        
        console.log(`✅ 저장 완료: ${key}`);
        completedCount++;
        
        // 모든 설정 저장 완료
        if (completedCount === settingKeys.length && !hasError) {
          console.log('🎉 모든 설정 저장 완료:', settings);
          res.status(200).json({ 
            message: '설정이 저장되었습니다.',
            settings: settings
          });
        }
      });
    });
    
  } catch (error) {
    console.error('❌ 설정 저장 오류:', error);
    res.status(500).json({ message: '서버 오류' });
  }
});

// 관리자 API - 시스템 백업
app.post('/admin/backup', authenticateToken, requireAdmin, (req, res) => {
  try {
    const backupId = `backup_${Date.now()}`;
    const backupTime = new Date().toISOString();
    const backupFileName = `datory_backup_${Date.now()}.sql`;
    
    console.log('💾 시스템 백업 시작:', { backupId, backupTime });
    
    // 실제 MySQL 백업 실행
    const backupCommand = `mysqldump -u ${process.env.DB_USER || 'root'} -p${process.env.DB_PASSWORD || '1234'} ${process.env.DB_NAME || 'datory'} > /tmp/${backupFileName}`;
    
    exec(backupCommand, (error, stdout, stderr) => {
      if (error) {
        console.error('❌ 백업 실행 오류:', error);
        return res.status(500).json({ message: '백업 실행에 실패했습니다.' });
      }
      
      if (stderr) {
        console.warn('⚠️ 백업 경고:', stderr);
      }
      
      console.log('✅ 백업 완료:', backupId);
      
      // 백업 기록을 데이터베이스에 저장
      const logQuery = `
        INSERT INTO system_settings (setting_key, setting_value) 
        VALUES (?, ?) 
        ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
      `;
      
      db.query(logQuery, ['last_backup', backupTime], (err) => {
        if (err) {
          console.error('백업 기록 저장 오류:', err);
        }
      });
      
      res.status(200).json({ 
        message: '백업이 완료되었습니다.',
        backupId: backupId,
        backupTime: backupTime,
        backupFile: backupFileName
      });
    });
    
  } catch (error) {
    console.error('❌ 백업 오류:', error);
    res.status(500).json({ message: '백업에 실패했습니다.' });
  }
});

// ✅ 채팅 관련 API 엔드포인트들

// 사용자의 채팅 목록 조회
app.get('/chats/user/:userId', authenticateToken, (req, res) => {
  const { userId } = req.params;
  
  // 본인의 채팅만 조회할 수 있도록 권한 확인
  if (req.user.userId !== userId && req.user.role !== 'admin') {
    return res.status(403).json({ message: '권한이 없습니다.' });
  }
  
  const query = `
    SELECT chatId, chatName, created_at, updated_at, is_favorite 
    FROM chats 
    WHERE userId = ? 
    ORDER BY updated_at DESC
  `;
  
  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error('채팅 목록 조회 오류:', err);
      return res.status(500).json({ message: '채팅 목록을 불러올 수 없습니다.' });
    }
    res.status(200).json(results);
  });
});

// 특정 채팅의 메시지 조회
app.get('/chats/:chatId/messages', authenticateToken, (req, res) => {
  const { chatId } = req.params;
  
  // 채팅 소유자 확인
  const ownerQuery = 'SELECT userId FROM chats WHERE chatId = ?';
  db.query(ownerQuery, [chatId], (err, chatResults) => {
    if (err) {
      console.error('채팅 소유자 확인 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    
    if (chatResults.length === 0) {
      return res.status(404).json({ message: '채팅을 찾을 수 없습니다.' });
    }
    
    // 본인의 채팅만 조회할 수 있도록 권한 확인
    if (req.user.userId !== chatResults[0].userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }
    
    const query = `
      SELECT id, message, response, timestamp 
      FROM msg 
      WHERE chatId = ? 
      ORDER BY timestamp ASC
    `;
    
    db.query(query, [chatId], (err, results) => {
      if (err) {
        console.error('메시지 조회 오류:', err);
        return res.status(500).json({ message: '메시지를 불러올 수 없습니다.' });
      }
      res.status(200).json(results);
    });
  });
});

// 새 채팅 생성
app.post('/chats', authenticateToken, (req, res) => {
  const { chatName } = req.body;
  const userId = req.user.userId;
  const chatId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  const query = `
    INSERT INTO chats (chatId, userId, chatName) 
    VALUES (?, ?, ?)
  `;
  
  db.query(query, [chatId, userId, chatName || '새 채팅'], (err, result) => {
    if (err) {
      console.error('채팅 생성 오류:', err);
      return res.status(500).json({ message: '채팅을 생성할 수 없습니다.' });
    }
    
    res.status(201).json({
      message: '채팅이 생성되었습니다.',
      chatId: chatId,
      chatName: chatName || '새 채팅'
    });
  });
});

// 채팅 즐겨찾기 토글
app.put('/chats/:chatId/favorite', authenticateToken, (req, res) => {
  const { chatId } = req.params;
  const { isFavorite } = req.body;
  const userId = req.user.userId;
  
  console.log('즐겨찾기 토글 요청:', { chatId, userId, isFavorite });
  
  // 입력값 검증
  if (typeof isFavorite !== 'boolean') {
    return res.status(400).json({ 
      success: false,
      message: '즐겨찾기 상태는 true 또는 false여야 합니다.' 
    });
  }
  
  // 채팅 소유자 확인
  const ownerQuery = 'SELECT userId FROM chats WHERE chatId = ?';
  db.query(ownerQuery, [chatId], (err, chatResults) => {
    if (err) {
      console.error('채팅 소유자 확인 오류:', err);
      return res.status(500).json({ 
        success: false,
        message: '서버 오류가 발생했습니다.' 
      });
    }
    
    if (chatResults.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: '채팅방을 찾을 수 없습니다.' 
      });
    }
    
    // 본인의 채팅만 수정할 수 있도록 권한 확인
    if (userId !== chatResults[0].userId && req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false,
        message: '권한이 없습니다.' 
      });
    }
    
    // 즐겨찾기 상태 업데이트
    const updateQuery = 'UPDATE chats SET is_favorite = ? WHERE chatId = ? AND userId = ?';
    db.query(updateQuery, [isFavorite, chatId, userId], (err, result) => {
      if (err) {
        console.error('즐겨찾기 업데이트 오류:', err);
        return res.status(500).json({ 
          success: false,
          message: '즐겨찾기 설정에 실패했습니다.' 
        });
      }
      
      if (result.affectedRows === 0) {
        return res.status(404).json({ 
          success: false,
          message: '채팅방을 찾을 수 없거나 권한이 없습니다.' 
        });
      }
      
      console.log('즐겨찾기 업데이트 성공:', { chatId, userId, isFavorite });
      
      res.status(200).json({ 
        success: true,
        message: isFavorite ? '즐겨찾기에 추가되었습니다.' : '즐겨찾기에서 제거되었습니다.',
        chatId,
        isFavorite
      });
    });
  });
});

// 채팅 삭제
app.delete('/chats/:chatId', authenticateToken, (req, res) => {
  const { chatId } = req.params;
  
  // 채팅 소유자 확인
  const ownerQuery = 'SELECT userId FROM chats WHERE chatId = ?';
  db.query(ownerQuery, [chatId], (err, chatResults) => {
    if (err) {
      console.error('채팅 소유자 확인 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }
    
    if (chatResults.length === 0) {
      return res.status(404).json({ message: '채팅을 찾을 수 없습니다.' });
    }
    
    // 본인의 채팅만 삭제할 수 있도록 권한 확인
    if (req.user.userId !== chatResults[0].userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }
    
    // 메시지 먼저 삭제
    const deleteMessagesQuery = 'DELETE FROM msg WHERE chatId = ?';
    db.query(deleteMessagesQuery, [chatId], (err) => {
      if (err) {
        console.error('메시지 삭제 오류:', err);
        return res.status(500).json({ message: '메시지 삭제에 실패했습니다.' });
      }
      
      // 채팅 삭제
      const deleteChatQuery = 'DELETE FROM chats WHERE chatId = ?';
      db.query(deleteChatQuery, [chatId], (err) => {
        if (err) {
          console.error('채팅 삭제 오류:', err);
          return res.status(500).json({ message: '채팅 삭제에 실패했습니다.' });
        }
        
        res.status(200).json({ message: '채팅이 삭제되었습니다.' });
      });
    });
  });
});


app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 서버 실행 중: http://0.0.0.0:${PORT}`);
});
