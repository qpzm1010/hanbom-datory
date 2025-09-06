const jwt = require('jsonwebtoken');
const pool = require('../database/db');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'datory_super_secret_key_2025_secure';

// JWT 토큰 검증 미들웨어
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: '접근 토큰이 필요합니다.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: '유효하지 않은 토큰입니다.' });
    }
    req.user = user;
    next();
  });
};

// 관리자 권한 검증 미들웨어
const isAdmin = async (req, res, next) => {
  try {
    // 데이터베이스에서 사용자 정보 조회하여 role 확인
    const [results] = await pool.query('SELECT role FROM users WHERE userId = ?', [req.user.userId]);
    
    if (results.length === 0) {
      return res.status(404).json({ success: false, message: '사용자를 찾을 수 없습니다.' });
    }
    
    if (results[0].role !== 'admin') {
      return res.status(403).json({ success: false, message: '관리자 권한이 필요합니다.' });
    }
    
    next();
  } catch (error) {
    console.error('❌ 관리자 권한 확인 오류:', error);
    return res.status(500).json({ success: false, message: '서버 오류' });
  }
};

module.exports = { verifyToken, isAdmin };
