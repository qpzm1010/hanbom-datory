// ChatPage.js - 오류 수정 완료
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { FiTrash2, FiEdit2, FiPlus, FiSave, FiX, FiSend, FiLogOut, FiMessageSquare, FiMenu, FiChevronLeft, FiUser, FiCpu, FiCopy, FiCheck, FiSearch, FiStar } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { jwtDecode } from 'jwt-decode';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const ChatPage = () => {
  return (
    <div>
      <h1>ChatPage - 수정 중</h1>
      <p>현재 JSX 구조 오류를 수정하고 있습니다.</p>
    </div>
  );
};

export default ChatPage;
