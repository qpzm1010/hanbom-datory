import React from 'react';
import { formatDateTime, isToday, isYesterday } from '../utils/timeUtils';
import './DateSeparator.css';

/**
 * 날짜 구분선 컴포넌트
 * 채팅에서 날짜가 바뀔 때 구분선을 표시
 */
const DateSeparator = ({ date }) => {
  const getDateLabel = (timestamp) => {
    if (isToday(timestamp)) {
      return '오늘';
    } else if (isYesterday(timestamp)) {
      return '어제';
    } else {
      return formatDateTime(timestamp, 'date');
    }
  };

  return (
    <div className="date-separator">
      <div className="date-separator-line"></div>
      <div className="date-separator-text">
        {getDateLabel(date)}
      </div>
      <div className="date-separator-line"></div>
    </div>
  );
};

export default DateSeparator;
