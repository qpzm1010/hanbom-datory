const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');
const axios = require('axios');
const { verifyToken } = require('../middleware/auth');
const { generateWelcomeMessage } = require('../utils/welcomeMessages');

// RAG 서비스 import
const RAGService = require('../services/ragService');
const EmbeddingService = require('../services/embeddingService');

// RAG 서비스 인스턴스 생성
const ragService = new RAGService();
const embeddingService = new EmbeddingService();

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

// 채팅방의 마지막 메시지 시간 가져오기
router.get('/last-message-times', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const userId = req.user.userId;
    
    const query = `
      SELECT c.chatId, 
             COALESCE(MAX(m.timestamp), c.created_at) as lastMessageTime
      FROM chats c
      LEFT JOIN msg m ON c.chatId = m.chatId
      WHERE c.userId = ?
      GROUP BY c.chatId
    `;
    
    const [results] = await connection.query(query, [userId]);
    
    const lastMessageTimes = {};
    results.forEach(row => {
      lastMessageTimes[row.chatId] = row.lastMessageTime;
    });
    
    res.json({ success: true, lastMessageTimes });
  } catch (error) {
    console.error('Error fetching last message times:', error);
    res.status(500).json({ success: false, message: '마지막 메시지 시간을 가져오는데 실패했습니다.' });
  } finally {
    connection.release();
  }
});

// 사용자의 모든 채팅 목록 조회 - 즐겨찾기 정보 포함
router.get('/user/:userId', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const userId = req.params.userId;
    
    // 채팅방 목록 조회 (즐겨찾기 정보 포함, 즐겨찾기 우선 정렬)
    const chatQuery = `
      SELECT * FROM chats 
      WHERE userId = ? 
      ORDER BY is_favorite DESC, updated_at DESC
    `;
    const [chats] = await connection.query(chatQuery, [userId]);

    // 각 채팅방의 메시지 조회
    const chatsWithMessages = await Promise.all(chats.map(async (chat) => {
      const messageQuery = 'SELECT * FROM msg WHERE chatId = ? ORDER BY timestamp ASC';
      const [messages] = await connection.query(messageQuery, [chat.chatId]);
      return {
        ...chat,
        isFavorite: Boolean(chat.is_favorite), // boolean으로 변환
        messages: messages.map(msg => ({
          message: msg.message,
          response: msg.response,
          timestamp: msg.timestamp
        }))
      };
    }));

    res.json({ success: true, chats: chatsWithMessages });
  } catch (error) {
    console.error('Error fetching chats:', error);
    res.status(500).json({ success: false, message: '채팅 목록을 가져오는데 실패했습니다.' });
  } finally {
    connection.release();
  }
});

// 🆕 개선된 채팅방 생성 - AI가 먼저 환영 메시지와 질문을 보냄
router.post('/create', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { userId, chatName } = req.body;
    
    // 입력값 검증
    if (!userId) {
      return res.status(400).json({ 
        success: false, 
        message: '사용자 ID가 필요합니다.' 
      });
    }
    
    const chatId = `chat_${Date.now()}`;
    const finalChatName = chatName || '새 채팅';
    
    // 1. 채팅방 생성
    const chatQuery = 'INSERT INTO chats (chatId, userId, chatName) VALUES (?, ?, ?)';
    await connection.query(chatQuery, [chatId, userId, finalChatName]);
    
    // 2. 사용자 정보 조회 (개인화된 환영 메시지를 위해)
    const userQuery = 'SELECT name FROM users WHERE userId = ?';
    const [userResults] = await connection.query(userQuery, [userId]);
    const userInfo = userResults.length > 0 ? userResults[0] : null;
    
    // 3. AI 환영 메시지 생성
    const welcomeData = generateWelcomeMessage(userInfo);
    
    // 4. 환영 메시지를 데이터베이스에 저장
    const welcomeMessageQuery = 'INSERT INTO msg (userId, chatId, message, response) VALUES (?, ?, ?, ?)';
    await connection.query(welcomeMessageQuery, [
      userId, 
      chatId, 
      '새 채팅이 시작되었습니다.', // 시스템 메시지
      welcomeData.message // AI의 환영 메시지
    ]);
    
    console.log('새 채팅 생성 및 환영 메시지 전송 완료:', { 
      chatId, 
      userId, 
      chatName: finalChatName,
      welcomeMessageSent: true
    });
    
    res.json({ 
      success: true, 
      chatId, 
      chatName: finalChatName,
      welcomeMessage: welcomeData.message,
      hasWelcomeMessage: true
    });
    
  } catch (error) {
    console.error('Error creating chat with welcome message:', error);
    res.status(500).json({ 
      success: false, 
      message: '채팅방 생성에 실패했습니다.' 
    });
  } finally {
    connection.release();
  }
});

// 채팅방 이름 변경 - 검증 강화
router.put('/:chatId/name', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { chatId } = req.params;
    const { newName, userId } = req.body;
    
    // 입력값 검증
    if (!newName || typeof newName !== 'string') {
      return res.status(400).json({ 
        success: false, 
        message: '채팅 이름을 입력해주세요.' 
      });
    }
    
    const trimmedName = newName.trim();
    if (trimmedName.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: '채팅 이름은 공백일 수 없습니다.' 
      });
    }
    
    if (trimmedName.length > 100) {
      return res.status(400).json({ 
        success: false, 
        message: '채팅 이름은 100자를 초과할 수 없습니다.' 
      });
    }
    
    // 채팅방 소유권 확인
    const ownershipQuery = 'SELECT userId FROM chats WHERE chatId = ?';
    const [ownershipResults] = await connection.query(ownershipQuery, [chatId]);
    
    if (ownershipResults.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '채팅방을 찾을 수 없습니다.' 
      });
    }
    
    if (ownershipResults[0].userId !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: '채팅방 이름을 변경할 권한이 없습니다.' 
      });
    }
    
    // 채팅방 이름 업데이트
    const updateQuery = 'UPDATE chats SET chatName = ?, updated_at = CURRENT_TIMESTAMP WHERE chatId = ?';
    await connection.query(updateQuery, [trimmedName, chatId]);
    
    console.log('채팅방 이름 변경 완료:', { chatId, oldName: '이전 이름', newName: trimmedName });
    
    res.json({ 
      success: true, 
      message: '채팅방 이름이 변경되었습니다.',
      newName: trimmedName
    });
  } catch (error) {
    console.error('Error updating chat name:', error);
    res.status(500).json({ 
      success: false, 
      message: '채팅방 이름 변경에 실패했습니다.' 
    });
  } finally {
    connection.release();
  }
});

// 채팅방 즐겨찾기 토글
router.put('/:chatId/favorite', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { chatId } = req.params;
    const { userId } = req.body;
    
    // 현재 즐겨찾기 상태 조회
    const currentQuery = 'SELECT is_favorite FROM chats WHERE chatId = ? AND userId = ?';
    const [currentResults] = await connection.query(currentQuery, [chatId, userId]);
    
    if (currentResults.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '채팅방을 찾을 수 없습니다.' 
      });
    }
    
    const currentFavorite = Boolean(currentResults[0].is_favorite);
    const newFavorite = !currentFavorite;
    
    // 즐겨찾기 상태 업데이트
    const updateQuery = 'UPDATE chats SET is_favorite = ?, updated_at = CURRENT_TIMESTAMP WHERE chatId = ? AND userId = ?';
    await connection.query(updateQuery, [newFavorite, chatId, userId]);
    
    res.json({ 
      success: true, 
      isFavorite: newFavorite,
      message: newFavorite ? '즐겨찾기에 추가되었습니다.' : '즐겨찾기에서 제거되었습니다.'
    });
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ 
      success: false, 
      message: '즐겨찾기 설정에 실패했습니다.' 
    });
  } finally {
    connection.release();
  }
});

// 채팅방 삭제
router.delete('/:chatId', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { chatId } = req.params;
    const { userId } = req.body;
    
    // 채팅방 소유권 확인
    const ownershipQuery = 'SELECT userId FROM chats WHERE chatId = ?';
    const [ownershipResults] = await connection.query(ownershipQuery, [chatId]);
    
    if (ownershipResults.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '채팅방을 찾을 수 없습니다.' 
      });
    }
    
    if (ownershipResults[0].userId !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: '채팅방을 삭제할 권한이 없습니다.' 
      });
    }
    
    // 트랜잭션 시작
    await connection.beginTransaction();
    
    try {
      // 메시지 삭제
      await connection.query('DELETE FROM msg WHERE chatId = ?', [chatId]);
      
      // 채팅방 삭제
      await connection.query('DELETE FROM chats WHERE chatId = ?', [chatId]);
      
      // 트랜잭션 커밋
      await connection.commit();
      
      console.log('채팅방 삭제 완료:', { chatId, userId });
      
      res.json({ 
        success: true, 
        message: '채팅방이 삭제되었습니다.' 
      });
    } catch (deleteError) {
      // 트랜잭션 롤백
      await connection.rollback();
      throw deleteError;
    }
    
  } catch (error) {
    console.error('Error deleting chat:', error);
    res.status(500).json({ 
      success: false, 
      message: '채팅방 삭제에 실패했습니다.' 
    });
  } finally {
    connection.release();
  }
});

// 나머지 라우트들은 기존과 동일하게 유지...
// (메시지 전송, 스트리밍 등의 기존 기능들)

module.exports = router;
