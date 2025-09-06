const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');

// RAG 시스템 상태 확인
router.get('/status', verifyToken, async (req, res) => {
  try {
    res.json({
      success: true,
      status: 'disabled',
      message: 'RAG 시스템이 일시적으로 비활성화되어 있습니다.',
      fallback: 'OpenAI API 사용 중'
    });
  } catch (error) {
    console.error('RAG 상태 확인 오류:', error);
    res.status(500).json({
      success: false,
      message: 'RAG 상태를 확인할 수 없습니다.'
    });
  }
});

// RAG 검색 테스트 (비활성화 상태)
router.post('/search', verifyToken, async (req, res) => {
  try {
    const { query } = req.body;
    
    res.json({
      success: true,
      query: query,
      results: [],
      message: 'RAG 검색이 비활성화되어 있습니다. 기본 AI 응답을 사용합니다.'
    });
  } catch (error) {
    console.error('RAG 검색 오류:', error);
    res.status(500).json({
      success: false,
      message: 'RAG 검색 중 오류가 발생했습니다.'
    });
  }
});

// RAG 설정 조회
router.get('/config', verifyToken, async (req, res) => {
  try {
    res.json({
      success: true,
      config: {
        enabled: false,
        maxChunks: 5,
        similarityThreshold: 0.7,
        maxContextLength: 4000,
        provider: 'disabled'
      }
    });
  } catch (error) {
    console.error('RAG 설정 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: 'RAG 설정을 조회할 수 없습니다.'
    });
  }
});

module.exports = router;
