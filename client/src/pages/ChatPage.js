// ChatPage.js - 검색 UI 개선 완료
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { FiTrash2, FiEdit2, FiPlus, FiSave, FiX, FiSend, FiLogOut, FiMessageSquare, FiMenu, FiChevronLeft, FiUser, FiCpu, FiCopy, FiCheck, FiSearch, FiStar } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './ChatPage.css';

// 서비스 및 API 가져오기
import api from '../services/api';
import { useModal } from '../contexts/ModalContext';

function ChatPage() {
  const navigate = useNavigate();
  const { showConfirm, showDeleteConfirm, showError, showSuccess } = useModal(); // 개선된 모달 컨텍스트 사용
  const [chatHistories, setChatHistories] = useState([]);
  const [chatTitles, setChatTitles] = useState([]);
  const [chatIds, setChatIds] = useState([]);
  const [chatFavorites, setChatFavorites] = useState([]); // 즐겨찾기 상태 추가
  const [currentChatIndex, setCurrentChatIndex] = useState(0);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [editingTitleIndex, setEditingTitleIndex] = useState(null);
  const [editedTitle, setEditedTitle] = useState('');
  const [jobResults, setJobResults] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [userId, setUserId] = useState('');
  const [showSidebar, setShowSidebar] = useState(window.innerWidth > 768); // 데스크톱에서는 기본으로 열림
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [copiedMessageIndex, setCopiedMessageIndex] = useState(null); // 복사된 메시지 인덱스 추적
  
  // 검색 및 정렬 상태 추가
  // 검색 상태 관리
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isGeneratingResponse, setIsGeneratingResponse] = useState(false); // AI 응답 생성 중 상태 추가

  // 검색어 변경 핸들러 개선
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    // 검색 중 상태 표시
    if (value.trim()) {
      setIsSearching(true);
      setTimeout(() => setIsSearching(false), 300);
    }
  };

  // 검색 초기화
  const clearSearch = () => {
    setSearchTerm('');
    setIsSearching(false);
  };
  const [sortOrder, setSortOrder] = useState('newest');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false); // 즐겨찾기 필터 상태 추가
  const [activeMenuIndex, setActiveMenuIndex] = useState(null); // 드롭다운 메뉴 상태 추가

  // 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (activeMenuIndex !== null && !event.target.closest('.chat-menu-container')) {
        setActiveMenuIndex(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeMenuIndex]);

  // 검색 및 정렬된 채팅 목록 - 최근 사용 순서로 정렬
  const filteredAndSortedChats = useMemo(() => {
    return chatIds
      .map((chatId, index) => {
        const messages = chatHistories[index] || [];
        
        // 마지막 메시지의 타임스탬프를 찾아서 최근 사용 시간으로 사용
        let lastUsedTime = 0;
        if (messages.length > 0) {
          // 마지막 메시지의 타임스탬프 사용
          const lastMessage = messages[messages.length - 1];
          if (lastMessage.timestamp) {
            lastUsedTime = new Date(lastMessage.timestamp).getTime();
          }
        }
        
        // 메시지가 없으면 채팅 생성 시간을 추정 (chatId에서 타임스탬프 추출)
        if (lastUsedTime === 0) {
          const timestampMatch = chatId.match(/chat_(\d+)/);
          if (timestampMatch) {
            lastUsedTime = parseInt(timestampMatch[1]);
          }
        }
        
        return {
          chatId,
          index,
          title: chatTitles[index] || '새 채팅',
          messages,
          lastUsedTime, // 최근 사용 시간 추가
          isFavorite: chatFavorites[index] || false // 즐겨찾기 정보 추가
        };
      })
      .filter(chat => {
        // 검색어 필터
        const matchesSearch = chat.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          chat.messages.some(msg => 
            msg.text?.toLowerCase().includes(searchTerm.toLowerCase())
          );
        
        // 즐겨찾기 필터
        const matchesFavorite = !showFavoritesOnly || chat.isFavorite;
        
        return matchesSearch && matchesFavorite;
      })
      .sort((a, b) => {
        // 1순위: 즐겨찾기 우선
        if (a.isFavorite !== b.isFavorite) {
          return b.isFavorite - a.isFavorite; // 즐겨찾기가 먼저
        }
        
        // 2순위: 최근 사용 시간 기준으로 정렬
        if (sortOrder === 'newest') {
          return b.lastUsedTime - a.lastUsedTime; // 최근 사용한 것부터
        } else {
          return a.lastUsedTime - b.lastUsedTime; // 오래전에 사용한 것부터
        }
      });
  }, [chatIds, chatTitles, chatHistories, chatFavorites, searchTerm, sortOrder, showFavoritesOnly]);

  // 임시 별칭 (캐시 문제 해결용)
  const filteredChats = filteredAndSortedChats;

  // 메시지 복사 함수
  const copyMessage = async (messageText, messageIndex) => {
    try {
      // 마크다운 텍스트에서 순수 텍스트만 추출
      const plainText = messageText.replace(/[#*`_~\[\]()]/g, '').trim();
      
      await navigator.clipboard.writeText(plainText);
      setCopiedMessageIndex(messageIndex);
      
      // 2초 후 복사 상태 초기화
      setTimeout(() => {
        setCopiedMessageIndex(null);
      }, 2000);
    } catch (error) {
      console.error('복사 실패:', error);
      // 폴백: 구식 방법으로 복사 시도
      const textArea = document.createElement('textarea');
      textArea.value = messageText.replace(/[#*`_~\[\]()]/g, '').trim();
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      
      setCopiedMessageIndex(messageIndex);
      setTimeout(() => {
        setCopiedMessageIndex(null);
      }, 2000);
    }
  };

  // 화면 크기 변경 감지
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;
      setIsMobile(mobile);
      
      if (mobile) {
        setShowSidebar(false); // 모바일에서는 기본으로 닫힘
      } else {
        setShowSidebar(true); // 데스크톱에서는 기본으로 열림
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 사이드바 토글 함수
  const toggleSidebar = () => {
    setShowSidebar(!showSidebar);
  };

  // 사이드바 닫기 함수 (오버레이 클릭 시)
  const closeSidebar = () => {
    if (isMobile) {
      setShowSidebar(false);
    }
  };
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // 초기 로드
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const decoded = jwtDecode(token);
      setUserName(decoded.name);
      setUserId(decoded.userId);
      setIsLoggedIn(true);
      
      // 메인 페이지에서 넘어온 초기 메시지가 있는지 확인
      const initialMessage = localStorage.getItem('initialMessage');
      
      if (initialMessage) {
        // 초기 메시지가 있으면 새 채팅 생성 후 메시지 전송
        loadChatListWithInitialMessage(decoded.userId, initialMessage);
        // 초기 메시지 사용 후 삭제
        localStorage.removeItem('initialMessage');
      } else {
        // 일반적인 채팅 목록 로드
        loadChatList(decoded.userId);
      }
    } catch (error) {
      console.error('토큰 디코딩 오류:', error);
      navigate('/login');
    }
  }, [navigate]);
  
  // 초기 메시지가 있을 때 채팅 목록 로드 및 새 채팅 생성
  const loadChatListWithInitialMessage = async (userId, initialMessage) => {
    try {
      console.log('초기 메시지로 새 채팅 생성:', initialMessage);
      
      // 새 채팅 생성
      const chatResponse = await api.post('/chats', { userId });
      const { chatId, chatName } = chatResponse.data;
      
      // 새 채팅 정보 설정
      setChatTitles([chatName || '새 채팅']);
      setChatIds([chatId]);
      setChatHistories([[]]);
      setChatFavorites([false]); // 즐겨찾기 상태 추가
      setCurrentChatIndex(0);
      setCurrentChatId(chatId);
      setMessages([]);
      
      // 초기 메시지 전송
      setInputValue(initialMessage);
      
      // 약간의 지연 후 메시지 전송 (UI가 준비된 후)
      setTimeout(() => {
        const messageEvent = new Event('submit');
        document.querySelector('.input-area').dispatchEvent(messageEvent);
      }, 500);
      
    } catch (error) {
      console.error('초기 메시지로 채팅 생성 오류:', error);
      // 오류 발생 시 일반 채팅 목록 로드
      loadChatList(userId);
    }
  };

  // 채팅 목록 로드 - 메시지는 선택 시에만 로드
  const loadChatList = async (userId) => {
    try {
      console.log('채팅 목록 로드 시도:', userId);
      
      // 사용자의 채팅 목록 조회
      const response = await api.get(`/chats/user/${userId}`);
      const chatData = response.data.chats || response.data || [];
      console.log('받은 채팅 데이터:', response.data);

      if (!Array.isArray(chatData) || chatData.length === 0) {
        console.log('채팅 없음, 새 채팅 생성');
        await createNewChat(userId);
        return;
      }

      // 채팅 목록 정보 설정
      const titles = chatData.map(chat => chat.chatName || '새 채팅');
      const ids = chatData.map(chat => chat.chatId);
      const favorites = chatData.map(chat => Boolean(chat.is_favorite)); // 서버에서 is_favorite로 받음
      
      // 빈 히스토리로 초기화 (메시지는 선택 시에 로드)
      const histories = chatData.map(() => []);

      console.log('설정할 데이터:', {
        titles,
        ids,
        favorites,
        historiesLength: histories.map(h => h.length)
      });

      setChatTitles(titles);
      setChatIds(ids);
      setChatFavorites(favorites); // 즐겨찾기 상태 설정
      setChatHistories(histories);
      
      if (histories.length > 0) {
        setCurrentChatId(ids[0]);
        setCurrentChatIndex(0);
        // 첫 번째 채팅의 메시지를 로드
        await loadChatMessages(0, ids[0]);
      }
    } catch (error) {
      console.error('채팅 목록 로드 오류:', error);
      
      // 인증 오류인 경우 (401, 403)
      if (error.response && (error.response.status === 401 || error.response.status === 403)) {
        console.log('인증 오류 감지 - API 인터셉터에서 처리됨');
        // API 인터셉터에서 자동으로 토큰 갱신 또는 로그인 페이지로 리다이렉트 처리
        return;
      }
      
      // 기타 오류
      showError('채팅 목록을 불러오는 중 오류가 발생했습니다.\n잠시 후 다시 시도해주세요.');
    }
  };

  // 특정 채팅의 메시지 로드 함수
  const loadChatMessages = async (index, chatId) => {
    try {
      console.log('채팅 메시지 로드 시도:', chatId);
      const response = await api.get(`/chats/${chatId}/messages`);
      const messageData = response.data || [];
      
      console.log('받은 메시지 데이터:', messageData);
      
      // 메시지 데이터를 UI 형식으로 변환
      const formattedMessages = messageData.flatMap(msg => {
        const messageArray = [];
        
        // 사용자 메시지가 있을 때만 추가
        if (msg.message && msg.message.trim() !== '') {
          messageArray.push({
            from: 'user', 
            text: msg.message,
            timestamp: msg.timestamp
          });
        }
        
        // AI 응답이 있을 때만 추가
        if (msg.response) {
          messageArray.push({
            from: 'bot', 
            text: msg.response,
            timestamp: msg.timestamp
          });
        }
        
        return messageArray;
      });
      
      console.log('변환된 메시지:', formattedMessages);
      
      // 메시지 상태 업데이트
      setMessages(formattedMessages);
      
      // 채팅 히스토리도 업데이트
      const updatedHistories = [...chatHistories];
      updatedHistories[index] = formattedMessages;
      setChatHistories(updatedHistories);
      
    } catch (error) {
      console.error('채팅 메시지 로드 오류:', error);
      
      // 오류 발생 시 빈 메시지로 설정
      setMessages([]);
      
      // 인증 오류가 아닌 경우에만 에러 메시지 표시
      if (error.response && error.response.status !== 401 && error.response.status !== 403) {
        showError('채팅 메시지를 불러오는 중 오류가 발생했습니다.');
      }
    }
  };

  // 새 채팅 생성
  const createNewChat = async (userId) => {
    try {
      console.log('새 채팅 생성 시도:', userId);
      const response = await api.post('/chats/create', { userId }); // 경로 수정
      const { chatId, chatName } = response.data;
      
      const updatedTitles = [...chatTitles, chatName || '새 채팅'];
      const updatedIds = [...chatIds, chatId];
      const updatedHistories = [...chatHistories, []];
      const updatedFavorites = [...chatFavorites, false]; // 새 채팅은 기본적으로 즐겨찾기 아님
      
      setChatTitles(updatedTitles);
      setChatIds(updatedIds);
      setChatHistories(updatedHistories);
      setChatFavorites(updatedFavorites);
      setCurrentChatIndex(updatedHistories.length - 1);
      setCurrentChatId(chatId);
      setMessages([]);
      setJobResults([]);

      // 모바일에서 새 채팅 생성 시 사이드바 닫기
      if (isMobile) {
        setShowSidebar(false);
      }

      // 입력 필드에 포커스
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);

      console.log('새 채팅 생성 완료:', chatId);
    } catch (error) {
      console.error('새 채팅 생성 오류:', error);
      showError('새 채팅 생성 중 오류가 발생했습니다.\n잠시 후 다시 시도해주세요.');
    }
  };

  // 채팅 이름 수정 시작 (개선된 버전)
  const startEditingTitle = (index) => {
    setEditingTitleIndex(index);
    setEditedTitle(chatTitles[index] || '새 채팅');
    
    // 편집 모드 진입 시 약간의 지연 후 포커스
    setTimeout(() => {
      const input = document.querySelector('.chat-title-edit input');
      if (input) {
        input.focus();
        input.select(); // 전체 텍스트 선택
      }
    }, 100);
  };

  // 더블클릭으로 편집 시작
  const handleTitleDoubleClick = (index, e) => {
    e.stopPropagation();
    startEditingTitle(index);
  };

  // 편집 취소
  const cancelEditingTitle = () => {
    setEditingTitleIndex(null);
    setEditedTitle('');
  };

  // 채팅 이름 수정 저장 (개선된 버전)
  const saveEditedTitle = async () => {
    // 입력값 검증
    if (!editedTitle || !editedTitle.trim()) {
      showError('채팅 이름을 입력해주세요.');
      return;
    }

    const trimmedTitle = editedTitle.trim();
    
    // 길이 검증
    if (trimmedTitle.length > 50) {
      showError('채팅 이름은 50자 이하로 입력해주세요.');
      return;
    }

    // 변경사항 확인
    if (trimmedTitle === (chatTitles[editingTitleIndex] || '').trim()) {
      // 변경사항이 없으면 편집 모드만 종료
      cancelEditingTitle();
      return;
    }

    try {
      const chatId = chatIds[editingTitleIndex];
      
      // API 호출 전 로그
      console.log('채팅 이름 수정 요청:', {
        chatId,
        newName: trimmedTitle,
        userId
      });
      
      const response = await api.put(`/chats/${chatId}/name`, { 
        newName: trimmedTitle,
        userId 
      });

      if (response.data.success) {
        const newTitles = [...chatTitles];
        newTitles[editingTitleIndex] = trimmedTitle;
        setChatTitles(newTitles);
        
        // 편집 성공 애니메이션
        const chatItem = document.querySelector(`[data-chat-index="${editingTitleIndex}"]`);
        if (chatItem) {
          chatItem.classList.add('edit-success');
          setTimeout(() => {
            chatItem.classList.remove('edit-success');
          }, 1000);
        }
        
        showSuccess('채팅 이름이 성공적으로 변경되었습니다.');
        cancelEditingTitle();
      } else {
        showError('채팅 이름 변경에 실패했습니다.');
        cancelEditingTitle();
      }
    } catch (error) {
      console.error('채팅 이름 수정 오류:', error);
      
      // 에러 메시지 개선
      if (error.response?.status === 404) {
        showError('채팅방을 찾을 수 없거나 권한이 없습니다.');
      } else if (error.response?.status === 400) {
        showError('잘못된 요청입니다. 채팅 이름을 확인해주세요.');
      } else {
        showError('채팅 이름 변경 중 오류가 발생했습니다.\n잠시 후 다시 시도해주세요.');
      }
      
      cancelEditingTitle();
    }
  };

  // 입력 검증 함수
  const validateTitle = (title) => {
    const trimmed = title.trim();
    if (!trimmed) return { isValid: false, message: '채팅 이름을 입력해주세요.' };
    if (trimmed.length > 50) return { isValid: false, message: '채팅 이름은 50자 이하로 입력해주세요.' };
    if (trimmed.length < 1) return { isValid: false, message: '채팅 이름은 최소 1자 이상 입력해주세요.' };
    return { isValid: true, message: '' };
  };

  // 입력값 변경 처리
  const handleTitleChange = (e) => {
    const value = e.target.value;
    setEditedTitle(value);
  };

  // 현재 입력값의 유효성 검사
  const titleValidation = validateTitle(editedTitle);
  const isUnchanged = editedTitle.trim() === (chatTitles[editingTitleIndex] || '').trim();
  const canSave = titleValidation.isValid && !isUnchanged;

  // 키보드 이벤트 처리 (개선된 버전)
  const handleEditKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (canSave) {
        saveEditedTitle();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEditingTitle();
    }
  };

  // 메시지 저장 (이미 서버에서 처리됨)
  const saveMessage = async (userMessage, botResponse) => {
    // 이 함수는 더 이상 사용되지 않음 (서버에서 통합 처리)
    console.log('메시지 저장은 서버에서 이미 처리되었습니다.');
  };

  // 즐겨찾기 토글
  const toggleFavorite = async (index) => {
    try {
      const chatId = chatIds[index];
      const currentFavorite = chatFavorites[index];
      const newFavorite = !currentFavorite;
      
      console.log('즐겨찾기 토글 시도:', { chatId, userId, currentFavorite, newFavorite });
      
      // 서버에 즐겨찾기 상태 업데이트 요청
      const response = await api.put(`/chats/${chatId}/favorite`, {
        userId,
        isFavorite: newFavorite
      });
      
      console.log('서버 응답:', response.data);
      
      if (response.data.success) {
        // 로컬 상태 업데이트
        const newFavorites = [...chatFavorites];
        newFavorites[index] = newFavorite;
        setChatFavorites(newFavorites);
        
        // 성공 메시지 표시
        showSuccess(response.data.message);
        
        console.log('즐겨찾기 토글 완료:', { chatId, newFavorite });
      } else {
        throw new Error(response.data.message || '즐겨찾기 설정에 실패했습니다.');
      }
    } catch (error) {
      console.error('즐겨찾기 토글 오류:', error);
      
      // 상세한 오류 메시지 표시
      let errorMessage = '즐겨찾기 설정 중 오류가 발생했습니다.';
      
      if (error.response) {
        // 서버에서 응답이 온 경우
        if (error.response.status === 404) {
          errorMessage = '채팅방을 찾을 수 없습니다.';
        } else if (error.response.status === 403) {
          errorMessage = '권한이 없습니다.';
        } else if (error.response.data?.message) {
          errorMessage = error.response.data.message;
        }
      } else if (error.request) {
        // 네트워크 오류
        errorMessage = '서버에 연결할 수 없습니다. 네트워크를 확인해주세요.';
      }
      
      showError(errorMessage);
    }
  };

  // 날짜별 메시지 그룹화 함수
  const groupMessagesByDate = (messages) => {
    // messages가 undefined이거나 배열이 아닌 경우 빈 배열 반환
    if (!messages || !Array.isArray(messages)) {
      console.warn('groupMessagesByDate: messages가 유효하지 않음:', messages);
      return [];
    }

    const groups = [];
    let currentDate = null;
    let currentGroup = [];

    messages.forEach((msg, index) => {
      const msgDate = new Date(msg.timestamp || Date.now());
      const dateKey = msgDate.toDateString();

      if (currentDate !== dateKey) {
        // 이전 그룹이 있으면 추가
        if (currentGroup.length > 0) {
          groups.push({
            date: currentDate,
            dateLabel: formatDateLabel(new Date(currentDate)),
            messages: currentGroup
          });
        }
        
        // 새 그룹 시작
        currentDate = dateKey;
        currentGroup = [];
      }
      
      currentGroup.push({ ...msg, originalIndex: index });
    });

    // 마지막 그룹 추가
    if (currentGroup.length > 0) {
      groups.push({
        date: currentDate,
        dateLabel: formatDateLabel(new Date(currentDate)),
        messages: currentGroup
      });
    }

    return groups;
  };

  // 날짜 라벨 포맷팅 함수
  const formatDateLabel = (date) => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const isToday = date.toDateString() === today.toDateString();
    const isYesterday = date.toDateString() === yesterday.toDateString();
    
    if (isToday) {
      return { text: '오늘', className: 'today' };
    } else if (isYesterday) {
      return { text: '어제', className: 'yesterday' };
    } else {
      // 올해인 경우 월/일만, 다른 해인 경우 년/월/일
      const isThisYear = date.getFullYear() === today.getFullYear();
      const text = isThisYear 
        ? `${date.getMonth() + 1}월 ${date.getDate()}일`
        : `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
      return { text, className: 'other' };
    }
  };

  // 메시지 그룹화
  const messageGroups = useMemo(() => {
    // messages가 유효하지 않은 경우 빈 배열 반환
    if (!messages || !Array.isArray(messages)) {
      console.warn('messageGroups useMemo: messages가 유효하지 않음:', messages);
      return [];
    }
    return groupMessagesByDate(messages);
  }, [messages]);

  // 채팅 삭제
  const deleteChat = async (index) => {
    // 개선된 삭제 확인 모달 사용
    const confirmed = await showDeleteConfirm(
      `"${chatTitles[index] || '새 채팅'}" 채팅을 삭제하시겠습니까?\n\n삭제된 채팅은 복구할 수 없습니다.`
    );
    
    if (!confirmed) {
      return;
    }

    try {
      const chatId = chatIds[index];
      
      await api.delete(`/chats/${chatId}`, {
        data: { userId }
      });

      // 상태 업데이트
      const newTitles = chatTitles.filter((_, i) => i !== index);
      const newIds = chatIds.filter((_, i) => i !== index);
      const newHistories = chatHistories.filter((_, i) => i !== index);
      const newFavorites = chatFavorites.filter((_, i) => i !== index); // 즐겨찾기 상태도 함께 삭제
      
      setChatTitles(newTitles);
      setChatIds(newIds);
      setChatHistories(newHistories);
      setChatFavorites(newFavorites);

      // 현재 채팅이 삭제된 경우 다른 채팅으로 이동
      if (currentChatIndex === index) {
        if (newHistories.length > 0) {
          const newIndex = index === 0 ? 0 : index - 1;
          setCurrentChatIndex(newIndex);
          setCurrentChatId(newIds[newIndex]);
          // 안전하게 메시지 설정
          setMessages(Array.isArray(newHistories[newIndex]) ? newHistories[newIndex] : []);
        } else {
          // 모든 채팅이 삭제된 경우 새 채팅 생성
          setMessages([]); // 빈 배열로 초기화
          createNewChat(userId);
        }
      } else if (currentChatIndex > index) {
        // 현재 채팅 인덱스 조정
        setCurrentChatIndex(currentChatIndex - 1);
      }
      
      // 삭제 성공 알림
      showSuccess('채팅이 성공적으로 삭제되었습니다.');
    } catch (error) {
      console.error('채팅 삭제 오류:', error);
      showError('채팅 삭제 중 오류가 발생했습니다.\n잠시 후 다시 시도해주세요.');
    }
  };

  // 채팅 선택 - 메시지 로딩 추가
  const selectChat = async (index) => {
    setCurrentChatIndex(index);
    setCurrentChatId(chatIds[index]);
    setJobResults([]);
    
    // 안전하게 메시지 초기화
    setMessages([]);
    
    // 모바일에서 채팅 선택 시 사이드바 닫기
    if (isMobile) {
      setShowSidebar(false);
    }
    
    // 해당 채팅의 메시지 로드
    await loadChatMessages(index, chatIds[index]);
    
    // 입력 필드에 포커스
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  // 메시지 전송 - 통합된 버전
  const sendMessage = async (e) => {
    e.preventDefault();
    
    // 입력값이 없거나 타이핑 중이면 무시
    if ((!inputValue.trim() && !e.customMessage) || isTyping) return;
    
    // 메시지 텍스트 (이벤트에서 전달된 메시지 또는 입력값)
    const userMessage = e.customMessage || inputValue.trim();
    setInputValue('');

    // 현재 시간 타임스탬프
    const currentTimestamp = new Date().toISOString();

    // 사용자 메시지 추가 (타임스탬프 포함)
    const updatedMessages = [...messages, { 
      from: 'user', 
      text: userMessage,
      timestamp: currentTimestamp
    }];
    setMessages(updatedMessages);

    // 채팅 기록 업데이트
    const updatedHistories = [...chatHistories];
    updatedHistories[currentChatIndex] = updatedMessages;
    setChatHistories(updatedHistories);

    // 스크롤 아래로 이동
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);

    // AI 응답 생성 중 표시
    setIsGeneratingResponse(true);
    setIsTyping(false);

    let botResponse = '';

    try {
      // 메시지 저장과 AI 응답 생성을 동시에 수행
      console.log('메시지 저장 및 AI 응답 생성 요청 시작...');
      const response = await api.post(`/chats/${currentChatId}/messages`, {
        userId,
        message: userMessage
      });
      
      console.log('서버 응답 받음:', response.data);
      
      // 응답 데이터 검증 및 추출
      if (response.data && response.data.success && response.data.response) {
        botResponse = response.data.response;
        console.log('AI 응답 추출 성공, 길이:', botResponse.length);
      } else {
        throw new Error('서버 응답 형식이 올바르지 않습니다.');
      }

    } catch (error) {
      console.error('메시지 저장 및 AI 응답 생성 오류:', error);
      
      // 서버에서 오는 오류 응답 처리
      if (error.response && error.response.data) {
        if (error.response.data.response) {
          botResponse = error.response.data.response;
        } else if (error.response.data.message) {
          botResponse = error.response.data.message;
        } else {
          botResponse = '죄송합니다. 응답을 생성하는 중 오류가 발생했습니다.';
        }
      } else {
        botResponse = '네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
      }
      
      console.log('오류 응답 설정:', botResponse);
    }

    // AI 응답 생성 완료, 타이핑 효과 시작
    setIsGeneratingResponse(false);
    setIsTyping(true);

    // AI 응답 메시지 추가 (빈 텍스트로 시작)
    const initialBotMessage = { 
      from: 'bot', 
      text: '',
      fullText: botResponse,
      timestamp: new Date().toISOString()
    };
    
    const messagesWithBot = [...updatedMessages, initialBotMessage];
    setMessages(messagesWithBot);
    
    // 채팅 기록 업데이트
    updatedHistories[currentChatIndex] = messagesWithBot;
    setChatHistories(updatedHistories);
    
    // 한 글자씩 타이핑 효과 구현
    let currentText = '';
    const typingSpeed = 25;
    
    for (let i = 0; i < botResponse.length; i++) {
      currentText += botResponse[i];
      
      // 메시지 업데이트 (타임스탬프 유지)
      const updatedBotMessage = { 
        from: 'bot', 
        text: currentText, 
        fullText: botResponse,
        timestamp: initialBotMessage.timestamp
      };
      
      const currentMessages = [...updatedMessages, updatedBotMessage];
      setMessages(currentMessages);
      
      // 채팅 기록 업데이트 (일정 간격으로)
      if (i % 10 === 0 || i === botResponse.length - 1) {
        updatedHistories[currentChatIndex] = currentMessages;
        setChatHistories(updatedHistories);
      }
      
      // 스크롤 이동 (일정 간격으로)
      if (i % 20 === 0 || i === botResponse.length - 1) {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
      
      // 타이핑 딜레이
      await new Promise(resolve => setTimeout(resolve, typingSpeed));
    }
    
    // 타이핑 완료 후 최종 업데이트
    const finalBotMessage = { 
      from: 'bot', 
      text: botResponse, 
      fullText: botResponse,
      timestamp: initialBotMessage.timestamp
    };
    
    const finalMessages = [...updatedMessages, finalBotMessage];
    setMessages(finalMessages);
    updatedHistories[currentChatIndex] = finalMessages;
    setChatHistories(updatedHistories);

    // 첫 메시지인 경우 채팅 제목 업데이트
    if (updatedMessages.length === 1 && currentChatIndex < chatTitles.length) {
      const newTitle = userMessage.substring(0, 20) + (userMessage.length > 20 ? '...' : '');
      const newTitles = [...chatTitles];
      newTitles[currentChatIndex] = newTitle;
      setChatTitles(newTitles);
      
      // 채팅 이름 업데이트
      try {
        await api.put(`/chats/${currentChatId}/name`, { 
          newName: newTitle,
          userId 
        });
      } catch (error) {
        console.error('채팅 이름 자동 업데이트 오류:', error);
      }
    }

    // 모든 작업 완료 후 상태 정리
    setIsGeneratingResponse(false);
    setIsTyping(false);
    
    // 최종 스크롤 이동
    setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    
    // 입력 필드에 포커스
    setTimeout(() => {
      inputRef.current?.focus();
    }, 200);
  };

  // 메인페이지로 이동
  const handleGoHome = () => {
    // 부드러운 전환 효과
    setTimeout(() => {
      navigate('/');
    }, 100);
  };

  // 로그아웃
  const handleLogout = async () => {
    const confirmed = await showConfirm(
      '로그아웃 하시겠습니까?\n\n현재 작업 중인 내용이 저장되지 않을 수 있습니다.',
      '로그아웃 확인'
    );
    
    if (confirmed) {
      try {
        // 로컬 스토리지 정리
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('initialMessage');
        
        // 상태 초기화
        setIsLoggedIn(false);
        setUserName('');
        setUserId('');
        setChatHistories([]);
        setChatTitles([]);
        setChatIds([]);
        setChatFavorites([]); // 즐겨찾기 상태 초기화
        setMessages([]);
        
        // 로그인 페이지로 이동
        navigate('/login');
      } catch (error) {
        console.error('로그아웃 중 오류 발생:', error);
        // 오류가 발생해도 로그아웃 진행
        navigate('/login');
      }
    }
  };

  // 스크롤 자동 이동
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 채팅 없을 때 표시할 내용
  const renderEmptyState = () => (
    <div className="empty-chat-state">
      <div className="empty-chat-icon">
        <FiMessageSquare size={50} />
      </div>
      <h2>새로운 대화를 시작하세요</h2>
      <p>AI와 대화를 시작하려면 메시지를 입력하세요.</p>
    </div>
  );

  return (
    <div className={`chat-container ${!showSidebar ? 'sidebar-hidden' : ''}`}>
      {/* 사이드바 */}
      <div className={`sidebar ${showSidebar ? 'show' : 'hide'}`}>
        {/* 고정 헤더 영역 */}
        <div className="sidebar-header-fixed">
          <div className="sidebar-header">
            <h2 className="logo" onClick={() => navigate('/')}>DATORY</h2>
            <button className="new-chat-btn" onClick={() => createNewChat(userId)}>
              <FiPlus /> 새 채팅
            </button>
          </div>

          {/* 검색 및 정렬 컨트롤 - 개선된 UI */}
          <div className="chat-controls">
            <div className={`search-box ${searchTerm ? 'has-search' : ''} ${filteredAndSortedChats.length > 0 && searchTerm ? 'has-results' : ''} ${isSearching ? 'searching' : ''}`}>
              <FiSearch className="search-icon" />
              <input
                type="text"
                placeholder="채팅방을 검색하세요."
                value={searchTerm}
                onChange={handleSearchChange}
              />
              {searchTerm && (
                <button 
                  className="search-clear"
                  onClick={clearSearch}
                  title="검색어 지우기"
                >
                  <FiX />
              </button>
            )}
            {searchTerm && filteredAndSortedChats.length > 0 && (
              <div className="search-results-count">
                {filteredAndSortedChats.length}개
              </div>
            )}
          </div>
          <div className="sort-control">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              title="채팅방을 최근 사용한 순서로 정렬합니다"
            >
              <option value="newest" title="최근에 사용한 채팅방부터 표시">📅 최신순</option>
              <option value="oldest" title="오래전에 사용한 채팅방부터 표시">🕐 오래된순</option>
            </select>
            <button
              className={`favorites-filter-btn ${showFavoritesOnly ? 'active' : ''}`}
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
              title={showFavoritesOnly ? "모든 채팅 보기" : "즐겨찾기만 보기"}
            >
              <FiStar />
              {showFavoritesOnly && <span className="filter-text">즐겨찾기</span>}
            </button>
          </div>
          {(searchTerm || showFavoritesOnly) && (
            <div className="search-results-info">
              {filteredAndSortedChats.length}개의 채팅방을
              {searchTerm && ` "${searchTerm}"로 `}
              {searchTerm && showFavoritesOnly && ', '}
              {showFavoritesOnly && ' 즐겨찾기에서 '}
              찾았습니다.
            </div>
          )}
        </div>
        </div>
        
        {/* 스크롤 가능한 채팅 리스트 영역 */}
        <div className="sidebar-content-scrollable">
          <div className="chat-list">
          {chatIds.length === 0 ? (
            <div className="no-chats-message">
              <p>채팅 내역이 없습니다.</p>
              <p>새 채팅을 시작해보세요!</p>
            </div>
          ) : filteredAndSortedChats.length === 0 && (searchTerm || showFavoritesOnly) ? (
            <div className="no-search-results">
              <div className="icon">
                {showFavoritesOnly ? <FiStar /> : <FiSearch />}
              </div>
              <h3>
                {showFavoritesOnly && !searchTerm ? '즐겨찾기한 채팅이 없습니다' :
                 !showFavoritesOnly && searchTerm ? '검색 결과가 없습니다' :
                 '조건에 맞는 채팅이 없습니다'}
              </h3>
              <p>
                {showFavoritesOnly && !searchTerm ? '⭐ 버튼을 눌러 채팅을 즐겨찾기에 추가해보세요' :
                 !showFavoritesOnly && searchTerm ? `'${searchTerm}'에 대한 채팅을 찾을 수 없어요` :
                 '검색어를 변경하거나 필터를 해제해보세요'}
              </p>
            </div>
          ) : (
            filteredAndSortedChats.map((chat) => (
              <div
                key={chat.chatId}
                data-chat-index={chat.index}
                className={`chat-item ${currentChatIndex === chat.index ? 'active' : ''} ${editingTitleIndex === chat.index ? 'editing' : ''} ${chat.isFavorite ? 'favorite' : ''} ${activeMenuIndex === chat.index ? 'menu-open' : ''}`}
              >
                <div className="chat-status"></div>
                {editingTitleIndex === chat.index && <div className="editing-indicator"></div>}
                {chat.isFavorite && <div className="favorite-indicator"><FiStar /></div>}
                
                <div className="chat-item-content" onClick={() => selectChat(chat.index)}>
                  <FiMessageSquare className="chat-icon" />
                  <div className="chat-info">
                    {editingTitleIndex === chat.index ? (
                      <div className="chat-title-edit">
                        <FiEdit2 className="edit-status-icon" />
                        
                        <div className={`edit-input-wrapper ${
                          !editedTitle.trim() ? '' :
                          titleValidation.isValid ? 'valid' : 'invalid'
                        }`}>
                          <input
                            type="text"
                            value={editedTitle}
                            onChange={handleTitleChange}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={handleEditKeyDown}
                            placeholder="채팅방 이름을 입력하세요"
                            maxLength={50}
                            autoFocus
                          />
                          <div className={`edit-char-counter ${
                            editedTitle.length >= 50 ? 'error' : 
                            editedTitle.length >= 40 ? 'warning' : 'normal'
                          }`}>
                            {editedTitle.length}/50
                          </div>
                        </div>
                        
                        <div className="edit-action-buttons">
                          <button 
                            className="edit-action-btn save-action-btn"
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              saveEditedTitle(); 
                            }}
                            disabled={!canSave}
                            title={
                              !titleValidation.isValid 
                                ? titleValidation.message
                                : isUnchanged 
                                  ? '변경사항이 없습니다'
                                  : '저장하기 (Enter)'
                            }
                          >
                            <FiCheck />
                          </button>
                          <button 
                            className="edit-action-btn cancel-action-btn"
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              cancelEditingTitle(); 
                            }}
                            title="취소하기 (Esc)"
                          >
                            <FiX />
                          </button>
                        </div>
                        
                        <div className={`edit-status-message ${
                          !titleValidation.isValid ? 'error' :
                          editedTitle.trim() && titleValidation.isValid ? 'success' : 'info'
                        }`}>
                          {!titleValidation.isValid 
                            ? titleValidation.message
                            : editedTitle.trim() && titleValidation.isValid
                              ? '✓ 저장 가능'
                              : 'Enter: 저장 • Esc: 취소'
                          }
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div 
                          className="chat-title chat-title-hint"
                          onDoubleClick={(e) => handleTitleDoubleClick(chat.index, e)}
                        >
                          {chat.title}
                        </div>
                        <div className="chat-preview">
                          {chat.messages.length > 0 
                            ? chat.messages[chat.messages.length - 1]?.text?.substring(0, 30) + '...'
                            : '새로운 대화를 시작하세요'
                          }
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* 활성 채팅이고 편집 중이 아닐 때만 액션 버튼 렌더링 */}
                {editingTitleIndex !== chat.index && currentChatIndex === chat.index && (
                  <div className="chat-actions">
                    <div className="chat-menu-container">
                      <button
                        className="chat-menu-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('Menu button clicked for chat:', chat.index);
                          setActiveMenuIndex(activeMenuIndex === chat.index ? null : chat.index);
                        }}
                        title="채팅 옵션"
                      >
                        ⋯
                      </button>
                      
                      {activeMenuIndex === chat.index && (
                        <div 
                          className="chat-menu-dropdown"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            className={`menu-item favorite-item ${chat.isFavorite ? 'active' : ''}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('Favorite clicked for chat:', chat.index);
                              toggleFavorite(chat.index);
                              setActiveMenuIndex(null);
                            }}
                          >
                            <FiStar />
                            <span>{chat.isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}</span>
                          </button>
                          <button
                            className="menu-item edit-item"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('Edit clicked for chat:', chat.index);
                              startEditingTitle(chat.index);
                              setActiveMenuIndex(null);
                            }}
                          >
                            <FiEdit2 />
                            <span>이름 변경</span>
                          </button>
                          <button
                            className="menu-item delete-item"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              console.log('Delete clicked for chat:', chat.index);
                              deleteChat(chat.index);
                              setActiveMenuIndex(null);
                            }}
                          >
                            <FiTrash2 />
                            <span>삭제</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        </div>
        
        {/* 고정 푸터 영역 */}
        <div className="sidebar-footer-fixed">
          <div className="sidebar-footer">
            <div className="user-info">
              <span style={{ fontSize: '18px' }}>👋</span>
              <div className="user-details">
                <strong>{userName}</strong> 님 반갑습니다!
              </div>
            </div>
            <div className="footer-buttons">
              <button className="home-btn" onClick={handleGoHome} title="메인페이지로 이동">
                메인페이지
              </button>
              <button className="logout-btn" onClick={handleLogout} title="로그아웃">
                로그아웃
              </button>
          </div>
        </div>
        </div>
      </div>

      {/* 사이드바 오버레이 - 모바일에서만 */}
      {isMobile && showSidebar && (
        <div 
          className="sidebar-overlay show"
          onClick={closeSidebar}
        ></div>
      )}

      {/* 채팅 영역 */}
      <div className="chat-area">
        {/* 토글 버튼 - 모든 화면에서 표시 */}
        <button 
          className="sidebar-toggle" 
          onClick={toggleSidebar}
          aria-label={showSidebar ? "사이드바 닫기" : "사이드바 열기"}
        >
          {showSidebar ? <FiChevronLeft /> : <FiMenu />}
        </button>
        
        <div className="chat-content">
        <div className="messages-container">
          {messages.length === 0 ? (
            renderEmptyState()
          ) : (
            messageGroups.map((group, groupIndex) => (
              <div key={groupIndex} className="message-group">
                {/* 날짜 구분선 */}
                <div className="date-divider">
                  <div className="date-line"></div>
                  <div className={`date-label ${group.dateLabel.className}`}>
                    {group.dateLabel.text}
                  </div>
                  <div className="date-line"></div>
                </div>
                
                {/* 해당 날짜의 메시지들 */}
                {group.messages.map((msg, msgIndex) => (
                  <div key={`${groupIndex}-${msgIndex}`} className={`message ${msg.from}`}>
                    {/* 메시지 헤더 (아이콘 + 이름) */}
                    <div className="message-header">
                      <div className="message-avatar">
                        {msg.from === 'user' ? (
                          <FiUser />
                        ) : (
                          <FiCpu />
                        )}
                      </div>
                      <div className="message-name">
                        {msg.from === 'user' ? userName : 'DATORY'}
                      </div>
                    </div>
                    
                    {/* 메시지 말풍선 */}
                    <div className="message-bubble">
                      <div className="message-content">
                        {msg.from === 'bot' ? (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            rehypePlugins={[rehypeRaw]}
                          >
                            {msg.text}
                          </ReactMarkdown>
                        ) : (
                          msg.text
                        )}
                        {msg.from === 'bot' && msg.fullText && msg.text !== msg.fullText && (
                          <span className="typing-cursor"></span>
                        )}
                      </div>
                    </div>
                    
                    {/* 복사 버튼 */}
                    <button 
                      className="copy-button"
                      onClick={() => copyMessage(msg.text, msg.originalIndex)}
                      title="메시지 복사"
                    >
                      {copiedMessageIndex === msg.originalIndex ? (
                        <FiCheck className="copy-success" />
                      ) : (
                        <FiCopy />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            ))
          )}
          
          {/* AI 응답 생성 중 인디케이터 */}
          {isGeneratingResponse && (
            <div className="message bot">
              <div className="message-header">
                <div className="message-avatar">
                  <FiCpu />
                </div>
                <div className="message-name">DATORY</div>
              </div>
              <div className="message-bubble">
                <div className="message-content generating">
                  <div className="generating-indicator">
                    <div className="generating-text"></div>
                    <div className="generating-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          <div ref={bottomRef} />
        </div>
        <form className={`input-area ${isTyping ? 'typing' : ''}`} onSubmit={sendMessage}>
          <div className="input-container">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (inputValue.trim() && !isGeneratingResponse && !isTyping) {
                    sendMessage(e);
                  }
                }
              }}
              placeholder="메시지를 입력하세요..."
              disabled={false} // 항상 입력 가능하도록 변경
              ref={inputRef}
              rows={1}
              style={{
                resize: 'none',
                overflow: 'hidden',
                minHeight: '44px',
                maxHeight: '120px'
              }}
              onInput={(e) => {
                // 자동 높이 조절
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              }}
            />
            <div className="input-status">
              {isGeneratingResponse ? '다음 질문을 미리 준비하세요 (AI 응답 생성 중)' : 
               isTyping ? '다음 질문을 미리 준비하세요 (AI 답변 입력 중)' : 
               'Enter: 전송 | Shift+Enter: 줄바꿈'}
            </div>
            <div className="char-count">
              {inputValue.length}/2000
            </div>
          </div>
          <button 
            type="submit" 
            disabled={!inputValue.trim() || isGeneratingResponse || isTyping} 
            title={isGeneratingResponse ? 'AI 응답 생성 완료 후 전송 가능' : 
                   isTyping ? 'AI 답변 입력 완료 후 전송 가능' : 
                   !inputValue.trim() ? '메시지를 입력하세요' :
                   '메시지 전송 (Enter)'}
            className={`send-button ${(!inputValue.trim() || isGeneratingResponse || isTyping) ? 'disabled' : 'active'}`}
          >
            <FiSend />
          </button>
        </form>
        </div>
      </div>
    </div>
  )};

export default ChatPage;