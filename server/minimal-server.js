const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 5000;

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

// 기본 라우트
app.get('/test', (req, res) => {
  res.json({ message: 'Minimal server is working!', timestamp: new Date().toISOString() });
});

console.log('라우터 테스트 시작...');

// authRouter 테스트
try {
  console.log('authRouter 로딩 중...');
  const authRouter = require('./routes/auth');
  console.log('✅ authRouter 로딩 성공');
  
  console.log('authRouter 등록 중...');
  app.use('/', authRouter);
  console.log('✅ authRouter 등록 성공');
} catch (error) {
  console.error('❌ authRouter 오류:', error.message);
}

// chatRouter 테스트
try {
  console.log('chatRouter 로딩 중...');
  const chatRouter = require('./routes/chat');
  console.log('✅ chatRouter 로딩 성공');
  
  console.log('chatRouter 등록 중...');
  app.use('/chats', chatRouter);
  console.log('✅ chatRouter 등록 성공');
} catch (error) {
  console.error('❌ chatRouter 오류:', error.message);
}

// adminRouter 테스트
try {
  console.log('adminRouter 로딩 중...');
  const adminRouter = require('./routes/admin');
  console.log('✅ adminRouter 로딩 성공');
  
  console.log('adminRouter 등록 중...');
  app.use('/api/admin', adminRouter);
  console.log('✅ adminRouter 등록 성공');
} catch (error) {
  console.error('❌ adminRouter 오류:', error.message);
}

// databaseRouter 테스트
try {
  console.log('databaseRouter 로딩 중...');
  const databaseRouter = require('./routes/database');
  console.log('✅ databaseRouter 로딩 성공');
  
  console.log('databaseRouter 등록 중...');
  app.use('/database', databaseRouter);
  console.log('✅ databaseRouter 등록 성공');
} catch (error) {
  console.error('❌ databaseRouter 오류:', error.message);
}

// ragRouter 테스트
try {
  console.log('ragRouter 로딩 중...');
  const ragRouter = require('./routes/rag');
  console.log('✅ ragRouter 로딩 성공');
  
  console.log('ragRouter 등록 중...');
  app.use('/api/rag', ragRouter);
  console.log('✅ ragRouter 등록 성공');
} catch (error) {
  console.error('❌ ragRouter 오류:', error.message);
}

// 서버 시작
app.listen(PORT, () => {
  console.log(`Minimal server is running on port ${PORT}`);
});
