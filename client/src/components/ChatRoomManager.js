import React, { useState, useMemo, useEffect } from 'react';
import { FiSearch, FiStar, FiClock, FiType, FiCalendar, FiX, FiEdit2, FiTrash2, FiSave } from 'react-icons/fi';
import './ChatRoomManager.css';
import api from '../services/api';

const ChatRoomManager = ({
  chatTitles,
  chatIds,
  currentChatIndex,
  onChatSelect,
  favorites = [],  // 기본값을 빈 배열로 설정
  onToggleFavorite,
  editingTitleIndex,
  editedTitle,
  onTitleChange,
  onSaveTitle,
  onCancelEdit,
  onEditTitle,
  onDeleteChat
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [lastMessageTimes, setLastMessageTimes] = useState({});

  // 마지막 메시지 시간 가져오기
  useEffect(() => {
    const fetchLastMessageTimes = async () => {
      try {
        const response = await api.get('/chat/last-message-times');
        if (response.data.success) {
          setLastMessageTimes(response.data.lastMessageTimes);
        }
      } catch (error) {
        console.error('Error fetching last message times:', error);
      }
    };

    fetchLastMessageTimes();
  }, []);

  // 채팅방 데이터 정규화
  const chatRooms = useMemo(() => {
    return chatTitles.map((title, index) => ({
      id: chatIds[index],
      title,
      index,
      isFavorite: Array.isArray(favorites) && favorites.includes(chatIds[index]),
      lastMessageTime: lastMessageTimes[chatIds[index]] || new Date(0).toISOString(),
      created: new Date().toISOString()
    }));
  }, [chatTitles, chatIds, favorites, lastMessageTimes]);

  // 검색 필터링
  const filteredChatRooms = useMemo(() => {
    if (!searchQuery.trim()) return chatRooms;
    
    const query = searchQuery.toLowerCase().trim();
    return chatRooms.filter(room => {
      const title = room.title.toLowerCase();
      const keywords = query.split(/\s+/);
      return keywords.every(keyword => title.includes(keyword));
    });
  }, [chatRooms, searchQuery]);

  // 정렬
  const sortedChatRooms = useMemo(() => {
    const rooms = [...filteredChatRooms];
    
    // 즐겨찾기와 일반 채팅방 분리
    const favoriteRooms = rooms.filter(room => room.isFavorite);
    const normalRooms = rooms.filter(room => !room.isFavorite);
    
    // 각각 정렬
    const sortFunction = (a, b) => {
      switch (sortBy) {
        case 'recent':
          const aTime = new Date(a.lastMessageTime);
          const bTime = new Date(b.lastMessageTime);
          return bTime - aTime;
        case 'created':
          return new Date(b.created) - new Date(a.created);
        case 'name':
          return a.title.localeCompare(b.title);
        default:
          return 0;
      }
    };
    
    favoriteRooms.sort(sortFunction);
    normalRooms.sort(sortFunction);
    
    return [...favoriteRooms, ...normalRooms];
  }, [filteredChatRooms, sortBy]);

  const getSortIcon = () => {
    switch (sortBy) {
      case 'recent': return <FiClock />;
      case 'created': return <FiCalendar />;
      case 'name': return <FiType />;
      default: return <FiClock />;
    }
  };

  const getSortLabel = () => {
    switch (sortBy) {
      case 'recent': return '최근 사용순';
      case 'created': return '생성순';
      case 'name': return '이름순';
      default: return '최근 사용순';
    }
  };

  // 날짜 포맷팅
  const formatDate = (dateString) => {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';

    const now = new Date();
    const diff = now - date;
    const diffMinutes = Math.floor(diff / (1000 * 60));
    const diffHours = Math.floor(diff / (1000 * 60 * 60));
    const diffDays = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (diffMinutes < 1) return '방금 전';
    if (diffMinutes < 60) return `${diffMinutes}분 전`;
    if (diffHours < 24) return `${diffHours}시간 전`;
    if (diffDays < 7) return `${diffDays}일 전`;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    if (year === now.getFullYear()) {
      return `${month}월 ${day}일`;
    }
    return `${year}. ${month}. ${day}`;
  };

  return (
    <div className="chat-room-manager">
      {/* 검색 및 정렬 섹션 */}
      <div className="controls-section">
        {/* 검색 */}
        <div className="search-section">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="채팅방 검색..."
            className="search-input"
          />
          <FiSearch className="search-icon" />
          {searchQuery && (
            <button
              className="clear-search"
              onClick={() => setSearchQuery('')}
              title="검색어 지우기"
            >
              <FiX />
            </button>
          )}
        </div>

        {/* 정렬 옵션 */}
        <div className="sort-section">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
            title={getSortLabel()}
          >
            <option value="recent">최근 사용순</option>
            <option value="created">생성순</option>
            <option value="name">이름순</option>
          </select>
          <div className="sort-icon">
            {getSortIcon()}
          </div>
        </div>
      </div>

      {/* 채팅방 목록 */}
      <div className="chat-rooms-list">
        {sortedChatRooms.length === 0 ? (
          <div className="empty-chat-rooms">
            {searchQuery ? (
              <>
                <p>검색 결과가 없습니다</p>
                <p>다른 키워드로 검색해보세요</p>
              </>
            ) : (
              <>
                <p>채팅방이 없습니다</p>
                <p>새 채팅을 시작해보세요!</p>
              </>
            )}
          </div>
        ) : (
          sortedChatRooms.map((room) => (
            <div
              key={room.id}
              className={`chat-room-item ${room.index === currentChatIndex ? 'active' : ''} ${room.isFavorite ? 'favorite' : ''}`}
            >
              {/* 즐겨찾기 버튼 */}
              <button
                className={`favorite-btn ${room.isFavorite ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(room.id);
                }}
                title={room.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
              >
                <FiStar />
              </button>

              {/* 채팅방 정보 */}
              <div className="chat-room-info" onClick={() => onChatSelect(room.index)}>
                <div className="chat-room-title">
                  {editingTitleIndex === room.index ? (
                    <div className="chat-title-edit" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editedTitle}
                        onChange={(e) => onTitleChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            onSaveTitle(room.index);
                          } else if (e.key === 'Escape') {
                            onCancelEdit();
                          }
                        }}
                        autoFocus
                        className="title-edit-input"
                      />
                      <div className="edit-buttons">
                        <button onClick={() => onSaveTitle(room.index)} className="save-btn" title="저장">
                          <FiSave />
                        </button>
                        <button onClick={onCancelEdit} className="cancel-btn" title="취소">
                          <FiX />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="title">{room.title}</span>
                      <div className="chat-room-actions">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditTitle(room.index, room.title);
                          }}
                          title="이름 변경"
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChat(room.index);
                          }}
                          title="채팅방 삭제"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </>
                  )}
                </div>
                <div className="chat-room-last-message">
                  {formatDate(room.lastMessageTime)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ChatRoomManager;
