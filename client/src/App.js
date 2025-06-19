// App.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';


function App() {
  const navigate = useNavigate();
  const [showContent, setShowContent] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');

  const textList = [
    'AI에게 당신의 진로 고민을 털어놓아 보세요.',
    'AI가 당신을 위한 직무를 찾아드립니다.',
    '쉽고 빠르게 나에게 맞는 진로 찾기.',
    '내가 뭘 좋아하는지도 잘 모르겠다면? 함께 찾아봐요.',
    '단 1분, 나에게 맞는 직무를 추천받아 보세요.',
    '지금의 고민이, 내일의 길이 될 수 있어요.',
    '진로, 혼자 고민하지 마세요. 같이 생각해볼게요.',
  ];

  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const fadeTimer = setTimeout(() => setShowContent(true), 100);

    let charIndex = 0;
    let currentTextIndex = 0;
    let direction = 1;

    const typingTimer = setInterval(() => {
      const fullText = textList[currentTextIndex];
      if (direction === 1) {
        if (charIndex <= fullText.length) {
          setTypedText(fullText.substring(0, charIndex));
          charIndex++;
        } else {
          direction = -1;
          setTimeout(() => {}, 1000);
        }
      } else {
        if (charIndex > 0) {
          charIndex--;
          setTypedText(fullText.substring(0, charIndex));
        } else {
          direction = 1;
          currentTextIndex = (currentTextIndex + 1) % textList.length;
        }
      }
    }, 100);

    const token = localStorage.getItem('token');
    if (token) {
      setIsLoggedIn(true);
      try {
        const decoded = jwtDecode(token);
        setUserName(decoded.name || '');
      } catch (error) {
        console.error('토큰 디코딩 실패:', error);
      }
    }

    return () => {
      clearTimeout(fadeTimer);
      clearInterval(typingTimer);
    };
  }, []);

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && inputValue.trim() !== '') {
      handleTransition();
    }
  };

  const handleTransition = () => {
    if (!inputValue.trim()) return;

    const existingTitles = JSON.parse(localStorage.getItem('chatTitles')) || [];
    const existingHistories = JSON.parse(localStorage.getItem('chatHistories')) || [];

    const newTitle = `채팅 ${existingTitles.length + 1}`;
    const newMessages = [{ from: 'user', text: inputValue.trim() }];

    const updatedTitles = [...existingTitles, newTitle];
    const updatedHistories = [...existingHistories, newMessages];

    localStorage.setItem('chatTitles', JSON.stringify(updatedTitles));
    localStorage.setItem('chatHistories', JSON.stringify(updatedHistories));
    localStorage.setItem('initialMessage', inputValue.trim());
    navigate('/chat');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    alert('로그아웃 되었습니다.');
    setIsLoggedIn(false);
    setUserName('');
    // 메인페이지에 남도록 navigate 생략
  };

  const fadeInStyle = {
    opacity: showContent ? 1 : 0,
    transform: showContent ? 'translateY(0)' : 'translateY(20px)',
    transition: 'opacity 0.8s ease, transform 0.8s ease',
  };

  const containerStyle = {
    fontFamily: 'Noto Sans KR, sans-serif',
    margin: 0,
    padding: 0,
    boxSizing: 'border-box',
  };

  const wrapperStyle = {
    maxWidth: '1140px',
    margin: '0 auto',
    padding: '0 20px',
  };

  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 0',
    flexWrap: 'wrap',
  };

  const logoAreaStyle = {
    position: 'relative',
    width: '100px',
    height: '26px',
    flexShrink: 0,
  };

  const buttonAreaStyle = {
    display: 'flex',
    gap: '10px',
    marginRight: '20px',
    flexShrink: 0,
    alignItems: 'center'
  };

  const baseButtonStyle = {
    transition: 'transform 0.1s ease, box-shadow 0.2s ease',
  };

  const loginBtnStyle = {
    ...baseButtonStyle,
    backgroundColor: '#6B5CF6',
    color: 'white',
    border: 'none',
    padding: '8px 18px',
    borderRadius: '10px',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: 'clamp(12px, 2.5vw, 16px)',
  };

  const signupBtnStyle = {
    ...baseButtonStyle,
    backgroundColor: '#fff',
    color: '#000',
    border: '1px solid #000',
    padding: '8px 18px',
    borderRadius: '10px',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: 'clamp(12px, 2.5vw, 16px)',
  };

  const heroStyle = {
    background: 'linear-gradient(to right, #2b2e72, #a6b1ff)',
    color: '#fff',
    padding: '60px 0 40px 0',
    textAlign: 'center',
  };

  const heroTitleStyle = {
    fontSize: 'clamp(1.5rem, 3vw, 2.5rem)',
    fontWeight: 700,
    marginBottom: '12px',
    lineHeight: 1.3,
    transition: 'all 0.3s ease-in-out',
  };

  const heroDescStyle = {
    fontSize: 'clamp(1rem, 2.2vw, 1.5rem)',
    fontWeight: 500,
    margin: 0,
    lineHeight: 1.6,
    transition: 'all 0.3s ease-in-out',
  };

  const inputSectionStyle = {
    textAlign: 'center',
    padding: '60px 20px 40px',
  };

  const inputTitleStyle = {
    fontSize: 'clamp(18px, 2vw, 24px)',
    fontWeight: 700,
    marginBottom: '30px',
    minHeight: '28px',
  };

  const inputBoxStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    border: '1px solid #ccc',
    borderRadius: '30px',
    padding: '12px 20px',
    width: '90%',
    maxWidth: '600px',
    margin: '0 auto',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  };

  const inputStyle = {
    flex: 1,
    border: 'none',
    fontSize: 'clamp(12px, 2vw, 16px)',
    outline: 'none',
    minWidth: '180px',
    height: '100%',
    alignSelf: 'center',
  };

  const footerStyle = {
    textAlign: 'center',
    color: '#333',
    fontSize: 'clamp(12px, 1.8vw, 14px)',
    padding: '80px 0 30px',
  };

  return (
    <div style={containerStyle}>
      <div style={{ ...wrapperStyle, ...fadeInStyle }}>
        <header style={headerStyle}>
          <div style={logoAreaStyle}>
            <a href="/" style={{ display: 'block', height: '100%' }}>
              <img
                src="/Datory_Project_logo.png"
                alt="Logo"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '-140px',
                  transform: 'translateY(-50%)',
                  height: '120px',
                  pointerEvents: 'auto',
                }}
              />
            </a>
          </div>
          <div style={buttonAreaStyle}>
            {isLoggedIn ? (
              <>
                <span style={{ fontWeight: 500 }}>{userName} 님 반갑습니다!</span>
                <button style={signupBtnStyle} onClick={handleLogout}>로그아웃</button>
              </>
            ) : (
              <>
                <button style={loginBtnStyle} onClick={() => navigate("/login")}>로그인</button>
                <button style={signupBtnStyle} onClick={() => navigate("/register")}>회원 가입</button>
              </>
            )}
          </div>
        </header>
      </div>

      <section style={{ ...heroStyle, ...fadeInStyle }}>
        <div style={wrapperStyle}>
          <h1 style={heroTitleStyle}>AI가 당신의 이야기를 듣고 직무와 기업을 추천합니다.</h1>
          <p style={heroDescStyle}>개인 맞춤형 진로 설계를 지금 시작해보세요.</p>
        </div>
      </section>

      <section style={{ ...inputSectionStyle, ...fadeInStyle }}>
        <h2 style={inputTitleStyle}>{typedText}</h2>
        <div style={inputBoxStyle}>
          <input
            type="text"
            style={inputStyle}
            placeholder="간단한 이야기로, 나에게 꼭 맞는 직무를 찾아드립니다."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button
            style={{ ...loginBtnStyle, fontSize: 'clamp(11px, 1.8vw, 14px)', padding: '6px 12px', marginLeft: '10px' }}
            onClick={handleTransition}
          >
            보내기
          </button>
        </div>
      </section>

      <footer style={{ ...footerStyle, ...fadeInStyle }}>
        © 2025 Datory. Empowered by Team 춘삼이, Hanbom High School.
      </footer>
    </div>
  );
}

export default App;