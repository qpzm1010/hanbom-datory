const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');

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

// 즐겨찾기 목록 조회
router.get('/:userId', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { userId } = req.params;
    const query = 'SELECT chatId FROM favorites WHERE userId = ?';
    const [favorites] = await connection.query(query, [userId]);
    
    res.json({ 
      success: true, 
      favorites: favorites.map(f => f.chatId)
    });
  } catch (error) {
    console.error('Error fetching favorites:', error);
    res.status(500).json({ 
      success: false, 
      message: '즐겨찾기 목록을 가져오는데 실패했습니다.' 
    });
  } finally {
    connection.release();
  }
});

// 즐겨찾기 추가
router.post('/', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { userId, chatId } = req.body;
    
    // 이미 존재하는지 확인
    const [existing] = await connection.query(
      'SELECT * FROM favorites WHERE userId = ? AND chatId = ?',
      [userId, chatId]
    );

    if (existing.length > 0) {
      // 이미 즐겨찾기에 있으면 제거
      await connection.query(
        'DELETE FROM favorites WHERE userId = ? AND chatId = ?',
        [userId, chatId]
      );
      res.json({ success: true, isFavorite: false });
    } else {
      // 없으면 추가
      await connection.query(
        'INSERT INTO favorites (userId, chatId) VALUES (?, ?)',
        [userId, chatId]
      );
      res.json({ success: true, isFavorite: true });
    }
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

// 즐겨찾기 제거
router.delete('/:userId/:chatId', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const { userId, chatId } = req.params;
    await connection.query(
      'DELETE FROM favorites WHERE userId = ? AND chatId = ?',
      [userId, chatId]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Error removing favorite:', error);
    res.status(500).json({ 
      success: false, 
      message: '즐겨찾기 제거에 실패했습니다.' 
    });
  } finally {
    connection.release();
  }
});

module.exports = router;
