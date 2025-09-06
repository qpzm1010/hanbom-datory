// ChatPage.js
import React, { useEffect, useRef, useState } from 'react';
import { FiTrash2, FiEdit2 } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';

function ChatPage() {
  const [chatHistories, setChatHistories] = useState(() => JSON.parse(localStorage.getItem('chatHistories')) || [[]]);
  const [chatTitles, setChatTitles] = useState(() => JSON.parse(localStorage.getItem('chatTitles')) || ['새 채팅']);
  const [currentChatIndex, setCurrentChatIndex] = useState(chatHistories.length - 1);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [typedPlaceholder, setTypedPlaceholder] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [editingTitleIndex, setEditingTitleIndex] = useState(null);
  const [editedTitle, setEditedTitle] = useState('');
  const [jobResults, setJobResults] = useState([]);
  const bottomRef = useRef(null);

  const placeholderTexts = [
    '오늘 하루 어땠어요?',
    '하고 싶은 일이나 관심 있는 게 있나요?',
    '무슨 일을 할 때 가장 즐겁나요?',
    '관심 있는 직무를 얘기해볼까요?',
    '고민을 솔직하게 말해보세요!'
  ];

  useEffect(() => {
    localStorage.setItem('chatHistories', JSON.stringify(chatHistories));
    localStorage.setItem('chatTitles', JSON.stringify(chatTitles));
  }, [chatHistories, chatTitles]);

  useEffect(() => {
    setMessages(chatHistories[currentChatIndex] || []);
  }, [currentChatIndex, chatHistories]);

  useEffect(() => {
    let currentIndex = 0, charIndex = 0, typingForward = true;
    const interval = setInterval(() => {
      const fullText = placeholderTexts[currentIndex];
      if (typingForward) {
        setTypedPlaceholder(fullText.slice(0, charIndex++));
        if (charIndex > fullText.length) typingForward = false;
      } else {
        setTypedPlaceholder(fullText.slice(0, --charIndex));
        if (charIndex === 0) {
          typingForward = true;
          currentIndex = (currentIndex + 1) % placeholderTexts.length;
        }
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const initialMessage = localStorage.getItem('initialMessage');
    if (initialMessage && currentChatIndex >= 0 && messages.length === 0) {
      handleSend(initialMessage);
      localStorage.removeItem('initialMessage');
    }
  }, [currentChatIndex, messages]);

  const handleSend = async (text = inputValue) => {
    if (!text.trim()) return;
    const newMessage = { from: 'user', text: text.trim() };
    const updatedMessages = [...messages, newMessage];
    setMessages(updatedMessages);
    if (text === inputValue) setInputValue('');

    if (!chatTitles[currentChatIndex] || chatTitles[currentChatIndex].startsWith('채팅')) {
      const extractedTitle = text.trim().substring(0, 20);
      const newTitles = [...chatTitles];
      newTitles[currentChatIndex] = extractedTitle;
      setChatTitles(newTitles);
    }

    const updatedHistories = [...chatHistories];
    updatedHistories[currentChatIndex] = updatedMessages;
    setChatHistories(updatedHistories);
    setMessages(prev => [...prev, { from: 'bot', text: '입력 중...' }]);
    setIsTyping(true);

    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer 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'
        },
        body: JSON.stringify({
          model: 'openai/gpt-3.5-turbo',
          messages: [
            { role: 'system', content: '너는 데이토리라는 진로 상담 AI야...' },
            ...updatedMessages.map(msg => ({
              role: msg.from === 'user' ? 'user' : 'assistant',
              content: msg.text
            }))
          ]
        })
      });

      const data = await res.json();
      const aiText = data.choices?.[0]?.message?.content || '응답에 실패했어요. 다시 시도해주세요.';
      const newBotMessage = { from: 'bot', text: aiText };
      const finalMessages = [...updatedMessages, newBotMessage];
      setMessages(finalMessages);
      updatedHistories[currentChatIndex] = finalMessages;
      setChatHistories(updatedHistories);
      setIsTyping(false);

      if (aiText.includes('**직무명**')) {
        setJobResults([1, 2, 3]);
      }
    } catch (e) {
      const failMsg = { from: 'bot', text: '오류가 발생했습니다. 다시 시도해주세요.' };
      const final = [...updatedMessages, failMsg];
      setMessages(final);
      updatedHistories[currentChatIndex] = final;
      setChatHistories(updatedHistories);
      setIsTyping(false);
    }
  };

  const resetChat = () => {
    const newTitle = `채팅 ${chatTitles.length + 1}`;
    setChatHistories([...chatHistories, []]);
    setChatTitles([...chatTitles, newTitle]);
    setCurrentChatIndex(chatHistories.length);
    setMessages([]);
  };

  const deleteChat = (i) => {
    if (chatTitles.length === 1) return;
    const newTitles = chatTitles.filter((_, idx) => idx !== i);
    const newHistories = chatHistories.filter((_, idx) => idx !== i);
    setChatTitles(newTitles);
    setChatHistories(newHistories);
    setCurrentChatIndex(0);
  };

  const startEditingTitle = (i) => {
    setEditingTitleIndex(i);
    setEditedTitle(chatTitles[i]);
  };

  const confirmTitleEdit = () => {
    const titles = [...chatTitles];
    titles[editingTitleIndex] = editedTitle.trim() || titles[editingTitleIndex];
    setChatTitles(titles);
    setEditingTitleIndex(null);
    setEditedTitle('');
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Noto Sans KR, sans-serif' }}>
      <div style={{ width: '280px', backgroundColor: '#fff', borderRight: '1px solid #eee', padding: '20px' }}>
        <img src="/Datory_Project_logo.png" alt="Logo" style={{ width: '80%', marginBottom: '40px' }} />
        <button onClick={resetChat} style={{ width: '100%', padding: '10px', marginBottom: '20px', borderRadius: '8px', backgroundColor: '#f0f0f0', border: 'none', cursor: 'pointer' }}>
          + 새 채팅
        </button>
        {chatTitles.map((title, idx) => (
          <div key={idx} style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
            {editingTitleIndex === idx ? (
              <input
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                onBlur={confirmTitleEdit}
                onKeyDown={(e) => e.key === 'Enter' && confirmTitleEdit()}
                autoFocus
                style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #6B5CF6' }}
              />
            ) : (
              <button onClick={() => setCurrentChatIndex(idx)} style={{ flex: 1, padding: '10px', borderRadius: '6px', border: currentChatIndex === idx ? '2px solid #6B5CF6' : '1px solid #ccc', backgroundColor: currentChatIndex === idx ? '#f0f0ff' : '#fff', cursor: 'pointer' }}>
                {title}
              </button>
            )}
            <FiEdit2 onClick={() => startEditingTitle(idx)} style={{ marginLeft: '8px', cursor: 'pointer', color: '#999' }} />
            <FiTrash2 onClick={() => deleteChat(idx)} style={{ marginLeft: '6px', cursor: 'pointer', color: '#999' }} />
          </div>
        ))}
      </div>

      <main style={{ flex: 1, backgroundColor: '#f9f9fb', display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px 40px' }}>
          {messages.map((msg, idx) => (
            <div key={idx} style={{ textAlign: msg.from === 'user' ? 'right' : 'left', marginBottom: '10px' }}>
              <div style={{ display: 'inline-block', padding: '12px 16px', borderRadius: '16px', backgroundColor: msg.from === 'user' ? '#e6f0ff' : '#fff', maxWidth: '70%', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <ReactMarkdown children={msg.text} remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} />
              </div>
            </div>
          ))}
          {isTyping && (
            <div style={{ textAlign: 'left', marginBottom: '10px' }}>
              <div style={{ display: 'inline-block', padding: '12px 16px', borderRadius: '16px', backgroundColor: '#fff', maxWidth: '70%', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <div style={{ fontSize: '14px', color: '#999' }}>입력 중...</div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />

          {jobResults.length > 0 && (
            <div style={{ marginTop: '30px' }}>
              <h3 style={{ marginBottom: '16px' }}>분석된 결과를 바탕으로, 당신께 맞는 채용공고를 추천해드려요.</h3>
              <div style={{ display: 'flex', gap: '16px' }}>
                {jobResults.map((_, i) => (
                  <div key={i} style={{ flex: 1, background: '#fff', borderRadius: '16px', boxShadow: '0 4px 10px rgba(0,0,0,0.1)', padding: '16px', textAlign: 'center' }}>
                    <img src="/Datory_Project_logo.png" alt="Datory" style={{ width: '80px', margin: '0 auto' }} />
                    <h4 style={{ margin: '12px 0 4px' }}>Datory AI 추천</h4>
                    <p style={{ fontWeight: 'bold', fontSize: '15px' }}>2025년 추천 우수기업</p>
                    <div style={{ marginTop: '8px' }}>
                      <span style={{ margin: '0 6px', padding: '4px 10px', background: '#f0f0ff', borderRadius: '999px', fontSize: '12px' }}>#신입</span>
                      <span style={{ margin: '0 6px', padding: '4px 10px', background: '#f0f0ff', borderRadius: '999px', fontSize: '12px' }}>#데이터분석</span>
                      <span style={{ margin: '0 6px', padding: '4px 10px', background: '#f0f0ff', borderRadius: '999px', fontSize: '12px' }}>#실습가능</span>
                    </div>
                    <img src="/coding_example.png" alt="job" style={{ width: '100%', height: 'auto', marginTop: '12px', borderRadius: '12px' }} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: '20px', borderTop: '1px solid #ddd', backgroundColor: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ccc', borderRadius: '30px', padding: '12px 20px' }}>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={typedPlaceholder}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              style={{ flex: 1, border: 'none', fontSize: '14px', outline: 'none' }}
            />
            <button onClick={() => handleSend()} style={{ backgroundColor: '#6B5CF6', color: '#fff', border: 'none', borderRadius: '20px', padding: '6px 16px', marginLeft: '10px', cursor: 'pointer' }}>
              보내기
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default ChatPage;
