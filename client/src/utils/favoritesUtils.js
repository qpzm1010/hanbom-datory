import api from '../services/api';

const FAVORITES_KEY = 'datory_chat_favorites';
const LAST_USED_KEY = 'datory_chat_last_used';

/**
 * 즐겨찾기 목록 가져오기
 * @param {string} userId - 사용자 ID
 * @returns {Promise<string[]>} 즐겨찾기 채팅방 ID 배열
 */
export const getFavorites = async (userId) => {
  try {
    const response = await api.get(`/favorites/${userId}`);
    return response.data.success ? response.data.favorites : [];
  } catch (error) {
    console.error('즐겨찾기 로드 오류:', error);
    return [];
  }
};

/**
 * 즐겨찾기 토글
 * @param {string} userId - 사용자 ID
 * @param {string} chatId - 채팅방 ID
 * @returns {Promise<boolean>} 즐겨찾기 상태 (true: 추가됨, false: 제거됨)
 */
export const toggleFavorite = async (userId, chatId) => {
  try {
    const favorites = await getFavorites(userId);
    const isFavorite = favorites.includes(chatId);

    if (isFavorite) {
      // 즐겨찾기 제거
      await api.delete(`/favorites/${userId}/${chatId}`);
      return false;
    } else {
      // 즐겨찾기 추가
      await api.post('/favorites', { userId, chatId });
      return true;
    }
  } catch (error) {
    console.error('즐겨찾기 토글 오류:', error);
    return false;
  }
};

/**
 * 즐겨찾기 여부 확인
 * @param {string} userId - 사용자 ID
 * @param {string} chatId - 채팅방 ID
 * @returns {Promise<boolean>} 즐겨찾기 여부
 */
export const isFavorite = async (userId, chatId) => {
  const favorites = await getFavorites(userId);
  return favorites.includes(chatId);
};

/**
 * 마지막 사용 시간 업데이트
 * @param {string} userId - 사용자 ID
 * @param {string} chatId - 채팅방 ID
 */
export const updateLastUsedTime = (userId, chatId) => {
  try {
    const lastUsedTimes = getLastUsedTimesArray(userId);
    const now = new Date().toISOString();
    
    // 해당 채팅방의 마지막 사용 시간 업데이트
    const updatedTimes = {
      ...lastUsedTimes,
      [chatId]: now
    };
    
    localStorage.setItem(`${LAST_USED_KEY}_${userId}`, JSON.stringify(updatedTimes));
  } catch (error) {
    console.error('마지막 사용 시간 업데이트 오류:', error);
  }
};

/**
 * 마지막 사용 시간 배열 가져오기
 * @param {string} userId - 사용자 ID
 * @param {string[]} chatIds - 채팅방 ID 배열
 * @returns {string[]} 마지막 사용 시간 배열
 */
export const getLastUsedTimesArray = (userId, chatIds = []) => {
  try {
    const lastUsedTimes = localStorage.getItem(`${LAST_USED_KEY}_${userId}`);
    const times = lastUsedTimes ? JSON.parse(lastUsedTimes) : {};
    
    // chatIds 배열이 제공된 경우, 해당 순서대로 시간 배열 반환
    if (chatIds.length > 0) {
      return chatIds.map(id => times[id] || new Date(0).toISOString());
    }
    
    return times;
  } catch (error) {
    console.error('마지막 사용 시간 로드 오류:', error);
    return {};
  }
};

/**
 * 즐겨찾기 데이터 정리
 * @param {string} userId - 사용자 ID
 * @param {string[]} validChatIds - 유효한 채팅방 ID 배열
 */
export const cleanupFavorites = async (userId, validChatIds) => {
  try {
    const favorites = await getFavorites(userId);
    const cleanedFavorites = favorites.filter(chatId => validChatIds.includes(chatId));
    
    if (favorites.length !== cleanedFavorites.length) {
      // 정리된 즐겨찾기 목록 저장
      await api.post('/favorites/cleanup', { userId, favorites: cleanedFavorites });
    }
  } catch (error) {
    console.error('즐겨찾기 정리 오류:', error);
  }
};

/**
 * 마지막 사용 시간 데이터 정리
 * @param {string} userId - 사용자 ID
 * @param {string[]} validChatIds - 유효한 채팅방 ID 배열
 */
export const cleanupLastUsedTimes = (userId, validChatIds) => {
  try {
    const times = getLastUsedTimesArray(userId);
    const cleanedTimes = {};
    
    // 유효한 채팅방의 시간만 유지
    validChatIds.forEach(id => {
      if (times[id]) {
        cleanedTimes[id] = times[id];
      }
    });
    
    localStorage.setItem(`${LAST_USED_KEY}_${userId}`, JSON.stringify(cleanedTimes));
  } catch (error) {
    console.error('마지막 사용 시간 정리 오류:', error);
  }
};
