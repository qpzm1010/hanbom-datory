/**
 * 시간 관련 유틸리티 함수들
 * UTC 시간을 사용자의 로컬 시간대로 변환하여 표시
 */

/**
 * 사용자의 시간대 정보 가져오기
 */
export const getUserTimezone = () => {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
};

/**
 * 사용자의 로케일 정보 가져오기
 */
export const getUserLocale = () => {
  return navigator.language || 'ko-KR';
};

/**
 * UTC 시간을 사용자 로컬 시간으로 변환
 * @param {string|Date} utcTime - UTC 시간
 * @returns {Date} 로컬 시간 Date 객체
 */
export const utcToLocal = (utcTime) => {
  return new Date(utcTime);
};

/**
 * 상대 시간 표시 (예: "방금 전", "5분 전", "2시간 전")
 * @param {string|Date} timestamp - 시간
 * @returns {string} 상대 시간 문자열
 */
export const getRelativeTime = (timestamp) => {
  const now = new Date();
  const messageTime = new Date(timestamp);
  const diffInMs = now - messageTime;
  const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInMs < 30000) { // 30초 미만
    return '방금 전';
  } else if (diffInMinutes < 1) {
    return '1분 미만';
  } else if (diffInMinutes < 60) {
    return `${diffInMinutes}분 전`;
  } else if (diffInHours < 24) {
    return `${diffInHours}시간 전`;
  } else if (diffInDays < 7) {
    return `${diffInDays}일 전`;
  } else {
    // 일주일 이상은 날짜로 표시
    return formatDateTime(timestamp, 'date');
  }
};

/**
 * 시간 포맷팅
 * @param {string|Date} timestamp - 시간
 * @param {string} format - 'time', 'date', 'datetime', 'full'
 * @returns {string} 포맷된 시간 문자열
 */
export const formatDateTime = (timestamp, format = 'time') => {
  const date = new Date(timestamp);
  const locale = getUserLocale();
  const timezone = getUserTimezone();

  const options = {
    timeZone: timezone,
  };

  switch (format) {
    case 'time':
      return date.toLocaleTimeString(locale, {
        ...options,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    
    case 'date':
      return date.toLocaleDateString(locale, {
        ...options,
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    
    case 'datetime':
      return date.toLocaleString(locale, {
        ...options,
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    
    case 'full':
      return date.toLocaleString(locale, {
        ...options,
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
    
    default:
      return date.toLocaleString(locale, options);
  }
};

/**
 * 날짜가 오늘인지 확인
 * @param {string|Date} timestamp - 확인할 시간
 * @returns {boolean} 오늘이면 true
 */
export const isToday = (timestamp) => {
  const today = new Date();
  const date = new Date(timestamp);
  
  return today.toDateString() === date.toDateString();
};

/**
 * 날짜가 어제인지 확인
 * @param {string|Date} timestamp - 확인할 시간
 * @returns {boolean} 어제면 true
 */
export const isYesterday = (timestamp) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const date = new Date(timestamp);
  
  return yesterday.toDateString() === date.toDateString();
};

/**
 * 스마트 시간 표시 (상황에 맞는 최적의 시간 형식)
 * @param {string|Date} timestamp - 시간
 * @returns {string} 스마트 포맷된 시간
 */
export const getSmartTimeDisplay = (timestamp) => {
  const date = new Date(timestamp);
  
  if (isToday(timestamp)) {
    // 오늘: 시간만 표시
    return formatDateTime(timestamp, 'time');
  } else if (isYesterday(timestamp)) {
    // 어제: "어제 오후 3:30"
    return `어제 ${formatDateTime(timestamp, 'time')}`;
  } else {
    // 그 외: 날짜와 시간
    return formatDateTime(timestamp, 'datetime');
  }
};

/**
 * 채팅 메시지용 시간 표시
 * @param {string|Date} timestamp - 시간
 * @param {boolean} showRelative - 상대 시간 표시 여부
 * @returns {string} 채팅용 시간 문자열
 */
export const getChatTimeDisplay = (timestamp, showRelative = false) => {
  if (showRelative) {
    return getRelativeTime(timestamp);
  } else {
    return getSmartTimeDisplay(timestamp);
  }
};

/**
 * 현재 시간을 UTC로 반환 (서버 전송용)
 * @returns {string} UTC ISO 문자열
 */
export const getCurrentUTCTime = () => {
  return new Date().toISOString();
};

/**
 * 사용자 시간대 정보 객체
 */
export const getTimezoneInfo = () => {
  const timezone = getUserTimezone();
  const locale = getUserLocale();
  const offset = new Date().getTimezoneOffset();
  const offsetHours = Math.abs(Math.floor(offset / 60));
  const offsetMinutes = Math.abs(offset % 60);
  const offsetSign = offset <= 0 ? '+' : '-';
  
  return {
    timezone,
    locale,
    offset,
    offsetString: `UTC${offsetSign}${offsetHours.toString().padStart(2, '0')}:${offsetMinutes.toString().padStart(2, '0')}`,
    name: Intl.DateTimeFormat(locale, { timeZoneName: 'long' }).formatToParts(new Date()).find(part => part.type === 'timeZoneName')?.value || timezone
  };
};
