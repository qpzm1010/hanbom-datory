const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');
const axios = require('axios');
const { verifyToken } = require('../middleware/auth');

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

// 사용자의 모든 채팅 목록 조회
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

// 채팅방 생성 - 응답 개선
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
    
    const query = 'INSERT INTO chats (chatId, userId, chatName) VALUES (?, ?, ?)';
    await connection.query(query, [chatId, userId, finalChatName]);
    
    console.log('새 채팅 생성 완료:', { chatId, userId, chatName: finalChatName });
    
    res.json({ 
      success: true, 
      chatId, 
      chatName: finalChatName 
    });
  } catch (error) {
    console.error('Error creating chat:', error);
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
    
    // 길이 검증
    if (trimmedName.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: '채팅 이름을 입력해주세요.' 
      });
    }
    
    if (trimmedName.length > 50) {
      return res.status(400).json({ 
        success: false, 
        message: '채팅 이름은 50자 이하로 입력해주세요.' 
      });
    }
    
    // 채팅방 소유자 확인 및 이름 변경
    const query = 'UPDATE chats SET chatName = ? WHERE chatId = ? AND userId = ?';
    const [result] = await connection.query(query, [trimmedName, chatId, userId]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '채팅방을 찾을 수 없거나 권한이 없습니다.' 
      });
    }
    
    res.json({ 
      success: true, 
      message: '채팅방 이름이 변경되었습니다.',
      chatName: newName 
    });
  } catch (error) {
    console.error('Error renaming chat:', error);
    res.status(500).json({ 
      success: false, 
      message: '채팅방 이름 변경에 실패했습니다.' 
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
    
    // 메시지 먼저 삭제
    await connection.query('DELETE FROM msg WHERE chatId = ?', [chatId]);
    
    // 채팅방 삭제
    const query = 'DELETE FROM chats WHERE chatId = ? AND userId = ?';
    const [result] = await connection.query(query, [chatId, userId]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '채팅방을 찾을 수 없거나 권한이 없습니다.' 
      });
    }
    
    res.json({ 
      success: true, 
      message: '채팅방이 삭제되었습니다.' 
    });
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

// 메시지 저장 및 RAG 기반 AI 응답 생성
router.post('/:chatId/messages', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { chatId } = req.params;
    const { userId, message } = req.body;
    
    console.log('RAG 기반 메시지 저장 요청:', { chatId, userId, message });

    // RAG 서비스를 통한 AI 응답 생성
    let aiResponse = '';
    let ragInfo = null;
    
    try {
      // RAG 시스템을 통한 응답 생성
      const ragResult = await ragService.generateResponse(message, userId, chatId);
      aiResponse = ragResult.response;
      ragInfo = {
        retrievedChunks: ragResult.retrievedChunks,
        searchId: ragResult.searchId,
        processingTime: ragResult.processingTime
      };
      
      console.log('RAG 응답 생성 완료:', {
        searchId: ragResult.searchId,
        chunksCount: ragResult.retrievedChunks.length,
        processingTime: ragResult.processingTime
      });
      
    } catch (ragError) {
      console.error('RAG 시스템 오류, 기본 AI로 대체:', ragError);
      
      // RAG 실패 시 기본 OpenAI API 호출
      try {
        const openaiResponse = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
          model: 'openai/gpt-3.5-turbo',
          messages: [
            {
              role: 'system', 
              content: `너는 '데이토리(Datory)'라는 이름의 직무 추천, 진로 상담 전문 AI 챗봇이야.

              너의 주요 역할은 다음과 같아:
              1. 사용자가 들려주는 경험, 고민, 강점, 흥미, 성격, 가치관 등의 이야기를 바탕으로 성향을 분석하고
              2. 그 성향에 적합한 직무를 1개 선정하여 추천하며
              3. 해당 직무의 준비 방법, 필요 역량, 연봉 및 성장 전망을 현실적으로 설명해주는 것
              4. 마지막에는 사용자가 다음으로 고민해볼 만한 질문 1개를 제안해줘
              
              말투는 공감하고 배려하는 따뜻한 상담사처럼 해줘.
              부정적인 판단 없이, 사용자가 스스로를 이해하고 성장할 수 있도록 안내해줘.`
            },
            {
              role: 'user',
              content: message
            }
          ],
          max_tokens: 1000,
          temperature: 0.7
        }, {
          headers: {
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          }
        });

        aiResponse = openaiResponse.data.choices[0].message.content;
      } catch (openaiError) {
        console.error('OpenAI API 오류:', openaiError);
        aiResponse = '죄송합니다. 현재 AI 서비스에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.';
      }
    }

    // 메시지와 응답을 데이터베이스에 저장
    const insertQuery = 'INSERT INTO msg (userId, chatId, message, response) VALUES (?, ?, ?, ?)';
    await connection.query(insertQuery, [userId, chatId, message, aiResponse]);

    // 사용자 메시지를 임베딩으로 저장 (향후 RAG 개선을 위해)
    try {
      await embeddingService.storeEmbedding('chat_message', `${userId}_${Date.now()}`, message);
    } catch (embeddingError) {
      console.error('메시지 임베딩 저장 오류:', embeddingError);
      // 임베딩 저장 실패해도 메인 기능에는 영향 없음
    }

    // 채팅방 업데이트 시간 갱신
    const updateQuery = 'UPDATE chats SET updated_at = CURRENT_TIMESTAMP WHERE chatId = ?';
    await connection.query(updateQuery, [chatId]);

    res.json({
      success: true,
      response: aiResponse,
      message: '메시지가 저장되었습니다.',
      ragInfo: ragInfo // RAG 정보 포함 (디버깅용)
    });

  } catch (error) {
    console.error('메시지 저장 오류:', error);
    res.status(500).json({
      success: false,
      message: '메시지 저장에 실패했습니다.'
    });
  } finally {
    connection.release();
  }
});

// RAG 기반 AI 응답 생성 (별도 엔드포인트)
router.post('/generate-response', verifyToken, async (req, res) => {
  try {
    const { message, chatId } = req.body;
    const userId = req.user.userId;
    
    console.log('RAG 기반 AI 응답 생성 요청:', { message, chatId, userId });

    try {
      // RAG 시스템을 통한 응답 생성
      const ragResult = await ragService.generateResponse(message, userId, chatId || `temp_${Date.now()}`);
      
      res.json({
        success: true,
        response: ragResult.response,
        ragInfo: {
          retrievedChunks: ragResult.retrievedChunks,
          searchId: ragResult.searchId,
          processingTime: ragResult.processingTime
        }
      });
      
    } catch (ragError) {
      console.error('RAG 시스템 오류, 기본 AI로 대체:', ragError);
      
      // RAG 실패 시 기본 OpenAI API 호출
      const openaiResponse = await axios.post('https://openrouter.ai/api/v1/chat/completions', {
        model: 'openai/gpt-3.5-turbo',
        messages: [
          { 
            role: 'system', 
            content: `너는 '데이토리(Datory)'라는 이름의 직무 추천, 진로 상담 전문 AI 챗봇이야.

            너의 주요 역할은 다음과 같아:
            1. 사용자가 들려주는 경험, 고민, 강점, 흥미, 성격, 가치관 등의 이야기를 바탕으로 성향을 분석하고
            2. 그 성향에 적합한 직무를 1개 선정하여 추천하며
            3. 해당 직무의 준비 방법, 필요 역량, 연봉 및 성장 전망을 현실적으로 설명해주는 것
            4. 마지막에는 사용자가 다음으로 고민해볼 만한 질문 1개를 제안해줘
            
            말투는 공감하고 배려하는 따뜻한 상담사처럼 해줘.
            부정적인 판단 없이, 사용자가 스스로를 이해하고 성장할 수 있도록 안내해줘.`
          },
          { role: 'user', content: message }
        ]
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        }
      });

      const aiResponse = openaiResponse.data.choices[0].message.content;

      res.json({
        success: true,
        response: aiResponse,
        ragInfo: null // RAG 정보 없음
      });
    }

  } catch (error) {
    console.error('AI 응답 생성 오류:', error);
    res.status(500).json({
      success: false,
      message: 'AI 응답 생성에 실패했습니다.',
      response: '죄송합니다. 현재 AI 서비스에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해주세요.'
    });
  }
});

// 즐겨찾기 토글
router.put('/:chatId/favorite', verifyToken, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { chatId } = req.params;
    const { userId, isFavorite } = req.body;
    
    // 입력값 검증
    if (!chatId || !userId || typeof isFavorite !== 'boolean') {
      return res.status(400).json({ 
        success: false, 
        message: '필수 정보가 누락되었습니다.' 
      });
    }
    
    // 채팅방 소유자 확인
    const ownerQuery = 'SELECT userId FROM chats WHERE chatId = ?';
    const [ownerResult] = await connection.query(ownerQuery, [chatId]);
    
    if (ownerResult.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: '채팅방을 찾을 수 없습니다.' 
      });
    }
    
    if (ownerResult[0].userId !== userId) {
      return res.status(403).json({ 
        success: false, 
        message: '권한이 없습니다.' 
      });
    }
    
    // 즐겨찾기 상태 업데이트
    const updateQuery = 'UPDATE chats SET is_favorite = ? WHERE chatId = ? AND userId = ?';
    await connection.query(updateQuery, [isFavorite, chatId, userId]);
    
    console.log('즐겨찾기 상태 변경:', { chatId, userId, isFavorite });
    
    res.json({ 
      success: true, 
      isFavorite,
      message: isFavorite ? '즐겨찾기에 추가되었습니다.' : '즐겨찾기에서 제거되었습니다.'
    });
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ 
      success: false, 
      message: '즐겨찾기 설정 중 오류가 발생했습니다.' 
    });
  } finally {
    connection.release();
  }
});

module.exports = router;
