const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { verifyToken } = require('../middleware/auth');

// 데이터베이스 연결 설정
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'datory',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// 로그인
router.post('/login', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { userId, password } = req.body;
    
    // 사용자 조회
    const [users] = await connection.query(
      'SELECT * FROM users WHERE userId = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: '사용자를 찾을 수 없습니다.'
      });
    }

    const user = users[0];

    // 비밀번호 검증
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({
        success: false,
        message: '비밀번호가 일치하지 않습니다.'
      });
    }

    // JWT 토큰 생성
    const token = jwt.sign(
      { 
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET || 'datory_super_secret_key_2025_secure',
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      user: {
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: '로그인 처리 중 오류가 발생했습니다.'
    });
  } finally {
    connection.release();
  }
});

// 회원가입
router.post('/register', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { name, userId, email, password } = req.body;

    // 이미 존재하는 사용자 확인
    const [existingUsers] = await connection.query(
      'SELECT * FROM users WHERE userId = ? OR email = ?',
      [userId, email]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: '이미 존재하는 사용자 ID 또는 이메일입니다.'
      });
    }

    // 비밀번호 해싱
    const hashedPassword = await bcrypt.hash(password, 10);

    // 사용자 생성
    await connection.query(
      'INSERT INTO users (name, userId, email, password, role) VALUES (?, ?, ?, ?, ?)',
      [name, userId, email, hashedPassword, 'user']
    );

    res.json({
      success: true,
      message: '회원가입이 완료되었습니다.'
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: '회원가입 처리 중 오류가 발생했습니다.'
    });
  } finally {
    connection.release();
  }
});

// 사용자 정보 조회 (토큰 기반)
router.get('/user/info', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const [users] = await connection.query(
      'SELECT id, name, userId, email, role, created_at FROM users WHERE userId = ?',
      [req.user.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: '사용자를 찾을 수 없습니다.'
      });
    }

    const user = users[0];
    res.json({
      success: true,
      user: {
        id: user.id,
        userId: user.userId,
        name: user.name,
        email: user.email,
        role: user.role,
        created_at: user.created_at
      }
    });
  } catch (error) {
    console.error('사용자 정보 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '사용자 정보 조회 중 오류가 발생했습니다.'
    });
  } finally {
    connection.release();
  }
});

// 토큰 갱신
router.post('/refresh', verifyToken, async (req, res) => {
  try {
    const { userId, name, email, role } = req.user;
    
    console.log('토큰 갱신 요청:', { userId, name, email, role });

    // 새로운 토큰 생성
    const newToken = jwt.sign(
      { 
        userId,
        name,
        email,
        role
      },
      process.env.JWT_SECRET || 'datory_super_secret_key_2025_secure',
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token: newToken,
      user: {
        userId,
        name,
        email,
        role
      },
      message: '토큰이 성공적으로 갱신되었습니다.'
    });

  } catch (error) {
    console.error('토큰 갱신 오류:', error);
    res.status(500).json({
      success: false,
      message: '토큰 갱신 중 오류가 발생했습니다.'
    });
  }
});

module.exports = router;
