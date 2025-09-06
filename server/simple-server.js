const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 5000;
const JWT_SECRET = 'datory_super_secret_key_2025_secure';

// CORS 설정
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// body-parser 설정
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 요청 로깅
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// MySQL 연결 설정
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'datory',
  charset: 'utf8mb4'
};

const connection = mysql.createConnection(dbConfig);

// 기본 라우트
app.get('/test', (req, res) => {
  res.json({ message: 'Simple server is working!', timestamp: new Date().toISOString() });
});

// 로그인 라우트
app.post('/login', async (req, res) => {
  try {
    const { userId, password } = req.body;
    
    if (!userId || !password) {
      return res.status(400).json({
        success: false,
        message: '사용자 ID와 비밀번호를 입력해주세요.'
      });
    }

    // 사용자 조회
    const query = 'SELECT * FROM users WHERE userId = ?';
    connection.query(query, [userId], async (error, results) => {
      if (error) {
        console.error('데이터베이스 오류:', error);
        return res.status(500).json({
          success: false,
          message: '서버 오류가 발생했습니다.'
        });
      }

      if (results.length === 0) {
        return res.status(401).json({
          success: false,
          message: '사용자를 찾을 수 없습니다.'
        });
      }

      const user = results[0];

      // 비밀번호 확인
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: '비밀번호가 올바르지 않습니다.'
        });
      }

      // JWT 토큰 생성
      const token = jwt.sign(
        { 
          userId: user.userId, 
          name: user.name,
          role: user.role 
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        message: '로그인 성공',
        token,
        user: {
          userId: user.userId,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    });

  } catch (error) {
    console.error('로그인 오류:', error);
    res.status(500).json({
      success: false,
      message: '서버 오류가 발생했습니다.'
    });
  }
});

// 채팅 목록 조회 (간단한 버전)
app.get('/chats/user/:userId', (req, res) => {
  const { userId } = req.params;
  
  // 간단한 응답
  res.json({
    success: true,
    chats: []
  });
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`Simple server is running on port ${PORT}`);
  
  // MySQL 연결 테스트
  connection.connect((err) => {
    if (err) {
      console.error('MySQL 연결 오류:', err);
    } else {
      console.log('MySQL 연결 성공');
    }
  });
});
