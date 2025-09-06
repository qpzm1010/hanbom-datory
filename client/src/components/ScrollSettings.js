import React from 'react';
import { FiArrowDown, FiArrowUp } from 'react-icons/fi';
import './ScrollSettings.css';

/**
 * 스크롤 설정 컴포넌트
 * 스크롤 제어 버튼만 제공
 */
const ScrollSettings = ({ 
  onScrollToBottom, 
  onScrollToTop,
  isAtBottom,
  unreadCount = 0
}) => {
  return (
    <div className="scroll-settings">
      {/* 스크롤 제어 버튼들 */}
      <div className="scroll-controls">
        {/* 맨 위로 버튼 */}
        <button
          className="scroll-button scroll-to-top"
          onClick={onScrollToTop}
          title="맨 위로"
        >
          <FiArrowUp />
        </button>

        {/* 맨 아래로 버튼 (읽지 않은 메시지 카운트 포함) */}
        <button
          className={`scroll-button scroll-to-bottom ${!isAtBottom ? 'visible' : ''}`}
          onClick={onScrollToBottom}
          title="맨 아래로"
        >
          <FiArrowDown />
          {unreadCount > 0 && (
            <span className="unread-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default ScrollSettings;
