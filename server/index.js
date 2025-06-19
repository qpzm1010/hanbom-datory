const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 5000;
const SECRET_KEY = 'datory_secret_key';

// ✅ 미들웨어
app.use(cors());
app.use(bodyParser.json());

// ✅ MySQL 연결
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '1234', // ← 본인의 MySQL 비밀번호로 수정
  database: 'datory'  // ← 사용 중인 데이터베이스 이름
});

db.connect((err) => {
  if (err) {
    console.error('❌ MySQL 연결 실패:', err);
    return;
  }
  console.log('✅ MySQL 연결 성공');
});


// ✅ 회원가입 API (RegisterPage용)
app.post('/register', (req, res) => {
  const { name, userId, email, password, department } = req.body;

  const query = `
    INSERT INTO users (name, userId, email, password, department)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(query, [name, userId, email, password, department], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ message: '이미 사용 중인 아이디 또는 이메일입니다.' });
      }
      console.error('❌ 회원가입 실패:', err);
      return res.status(500).json({ message: '서버 오류' });
    }

    res.status(200).json({ message: '회원가입 성공' });
  });
});


// ✅ 로그인 API (LoginPage용)
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  const query = 'SELECT * FROM users WHERE email = ? AND password = ?';
  db.query(query, [email, password], (err, results) => {
    if (err) {
      console.error('❌ 로그인 쿼리 오류:', err);
      return res.status(500).json({ message: '서버 오류' });
    }

    if (results.length === 0) {
      return res.status(401).json({ message: '이메일 또는 비밀번호가 틀렸습니다.' });
    }

    const user = results[0];
    const token = jwt.sign({ email: user.email, name: user.name }, SECRET_KEY, { expiresIn: '1h' });

    res.status(200).json({ message: '로그인 성공', token });
  });
});


// ✅ 서버 실행
app.listen(PORT, () => {
  console.log(`🚀 서버 실행 중: http://localhost:${PORT}`);
});
