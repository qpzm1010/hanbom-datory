// App.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { useModal } from './contexts/ModalContext';
import AdminDebugTool from './components/AdminDebugTool'; // 디버깅 도구 추가
import authService from './services/authService'; // authService 추가

function App() {
  const { showSuccess } = useModal();
  const navigate = useNavigate();
  const [showContent, setShowContent] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');

  const textList = [
    'AI에게 당신의 진로 고민을 털어놓아 보세요.',
    'AI가 당신에게 어울릴 진로를 찾아드립니다.',
    '쉽고 빠르게 나에게 맞는 진로 찾기.',
    '내가 뭘 좋아하는지도 잘 모르겠다면? 함께 찾아봐요!',
    '단 1분, 나에게 맞는 진로를 추천받아 보세요.',
    '지금의 고민이, 내일의 길이 될 수 있어요.',
    '진로, 혼자 고민하지 마세요. 같이 얘기해봐요.',
  ];

  useEffect(() => {
    // Reset body and html margins/padding
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.documentElement.style.margin = '0';
    document.documentElement.style.padding = '0';
    
    // Prevent any sidebar or unwanted elements from showing
    document.body.style.overflow = 'auto';
    document.body.style.position = 'static';
    
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    // 모바일 최적화 CSS 추가
    const style = document.createElement('style');
    style.textContent = `
      @media (max-width: 768px) {
        .mobile-hide-logo {
          display: none !important;
        }
        .mobile-full-width {
          flex: 1 !important;
          width: 100% !important;
          justify-content: center !important;
        }
      }
    `;
    document.head.appendChild(style);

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

    // 초기 메시지만 저장
    localStorage.setItem('initialMessage', inputValue.trim());
    navigate('/chat');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    showSuccess('로그아웃 되었습니다.');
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
    width: '100vw',
    minHeight: '100vh',
    overflowX: 'hidden',
    position: 'relative',
    display: 'block',
    background: 'linear-gradient(135deg, #f8f9ff 0%, #ffffff 50%, #f5f7ff 100%)',
  };

  const wrapperStyle = {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 clamp(10px, 3vw, 20px)', // 반응형 패딩
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  };

//헤더 박스 스타일 - 모바일 최적화
  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 'clamp(16px, 4vw, 32px)', // 반응형 패딩
    flexWrap: 'wrap',
    width: '100%',
    background: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(10px)',
    borderBottom: '1px solid rgba(107, 92, 246, 0.1)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
    transition: 'all 0.3s ease',
    gap: 'clamp(8px, 2vw, 16px)', // 반응형 간격
  };

  const logoAreaStyle = {
    display: 'flex',
    position: 'relative',
    width: 'clamp(80px, 15vw, 100px)', // 반응형 로고 크기
    height: 'clamp(20px, 4vw, 26px)',
    flexShrink: 0,
    marginLeft: '-2px',
  };

  const buttonAreaStyle = {
    display: 'flex',
    gap: 'clamp(4px, 1.5vw, 8px)', // 반응형 간격
    marginRight: 'clamp(0px, 5vw, 40px)',
    flexShrink: 0,
    alignItems: 'center',
    flexWrap: 'wrap', // 모바일에서 버튼 줄바꿈 허용
  };

  const baseButtonStyle = {
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    border: 'none',
    borderRadius: 'clamp(8px, 2vw, 12px)', // 반응형 둥근 모서리
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: 'clamp(11px, 2.5vw, 16px)', // 반응형 폰트 크기
    padding: 'clamp(8px, 2vw, 10px) clamp(12px, 3vw, 20px)', // 반응형 패딩
    position: 'relative',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(107, 92, 246, 0.15)',
    whiteSpace: 'nowrap', // 텍스트 줄바꿈 방지
  };

//로그인 버튼 스타일 - 모던하게 개선
  const loginBtnStyle = {
    ...baseButtonStyle,
    background: 'linear-gradient(135deg, #6B5CF6 0%, #8B7CF6 100%)',
    color: 'white',
    transform: 'translateY(0)',
  };

//회원가입 버튼 스타일 - 모던하게 개선
  const signupBtnStyle = {
    ...baseButtonStyle,
    background: 'linear-gradient(135deg, #6B5CF6 0%, #8B7CF6 100%)',
    color: '#fff',
    transform: 'translateY(0)',
  };

//히어로 섹션 스타일 - 모바일 최적화
  const heroStyle = {
    background: 'linear-gradient(to right, #2b2e72, #a6b1ff)',
    color: '#fff',
    padding: 'clamp(40px, 8vw, 60px) clamp(15px, 4vw, 20px) clamp(30px, 6vw, 40px) clamp(15px, 4vw, 20px)', // 반응형 패딩
    margin: '0',
    textAlign: 'center',
    position: 'relative',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
  };

  const heroTitleStyle = {
    fontSize: 'clamp(1.25rem, 4vw, 2.5rem)', // 더 넓은 범위의 반응형 폰트
    fontWeight: 700,
    marginBottom: '8px',
    lineHeight: 1.3,
    transition: 'all 0.3s ease-in-out',
    letterSpacing: '-0.02em',
    textAlign: 'center',
    maxWidth: '1000px',
    margin: '0 auto 8px auto',
    wordBreak: 'keep-all', // 한글 단어 단위로 줄바꿈
  };

  const heroDescStyle = {
    fontSize: 'clamp(0.875rem, 2.5vw, 1.5rem)', // 더 넓은 범위의 반응형 폰트
    fontWeight: 400,
    margin: '0 auto',
    lineHeight: 1.6,
    transition: 'all 0.3s ease-in-out',
    opacity: 0.9,
    letterSpacing: '-0.01em',
    textAlign: 'center',
    maxWidth: '800px',
    color: 'rgba(255, 255, 255, 0.9)',
    wordBreak: 'keep-all', // 한글 단어 단위로 줄바꿈
  };

  const inputSectionStyle = {
    textAlign: 'center',
    padding: 'clamp(40px, 8vw, 60px) clamp(15px, 4vw, 20px) clamp(30px, 6vw, 40px)', // 반응형 패딩
    background: 'rgba(255, 255, 255, 0.8)',
    backdropFilter: 'blur(10px)',
  };

  const inputTitleStyle = {
    fontSize: 'clamp(16px, 3vw, 24px)', // 반응형 폰트 크기
    fontWeight: 600,
    marginBottom: 'clamp(20px, 4vw, 30px)', // 반응형 마진
    minHeight: 'clamp(24px, 4vw, 28px)', // 반응형 최소 높이
    color: '#1a1a1a',
    letterSpacing: '-0.01em',
    wordBreak: 'keep-all', // 한글 단어 단위로 줄바꿈
  };

  const inputBoxStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    border: '2px solid rgba(107, 92, 246, 0.1)',
    borderRadius: 'clamp(12px, 3vw, 16px)', // 반응형 둥근 모서리
    padding: 'clamp(12px, 3vw, 16px) clamp(16px, 4vw, 24px)', // 반응형 패딩
    width: 'clamp(280px, 90vw, 700px)', // 반응형 너비
    maxWidth: '700px',
    margin: '0 auto',
    boxShadow: '0 8px 32px rgba(107, 92, 246, 0.12)',
    transition: 'all 0.3s ease',
    position: 'relative',
    overflow: 'hidden',
    gap: 'clamp(8px, 2vw, 12px)', // 반응형 간격
  };

  const inputStyle = {
    flex: 1,
    border: 'none',
    fontSize: 'clamp(14px, 2.5vw, 18px)', // 반응형 폰트 크기
    outline: 'none',
    minWidth: 'clamp(180px, 40vw, 200px)', // 반응형 최소 너비
    height: '100%',
    alignSelf: 'center',
    color: '#333',
    fontWeight: 400,
    background: 'transparent',
  };

  const footerStyle = {
    textAlign: 'center',
    color: '#666',
    fontSize: 'clamp(11px, 2vw, 14px)', // 반응형 폰트 크기
    padding: 'clamp(60px, 10vw, 80px) 0 clamp(20px, 4vw, 30px)', // 반응형 패딩
    background: 'linear-gradient(135deg, #f8f9ff 0%, #ffffff 50%, #f5f7ff 100%)',
    fontWeight: 400,
  };

  return (
    <div style={containerStyle}>
      <header style={{ ...headerStyle, ...fadeInStyle }}>
        {/* 로고 영역 - 모바일에서 숨김 */}
        <div style={logoAreaStyle} className="mobile-hide-logo">
          <a href="/" style={{ display: 'block', height: '100%' }}>
            <img
              src="/Datory_Project_logo.png"
              alt="Logo"
              style={{
                display: 'flex',
                position: 'absolute',
                top: '50%',
                left: '0px',
                transform: 'translateY(-50%)',
                height: '120px',
                pointerEvents: 'auto',
                transition: 'transform 0.3s ease',
              }}
              onMouseEnter={(e) => e.target.style.transform = 'translateY(-50%) scale(1.05)'}
              onMouseLeave={(e) => e.target.style.transform = 'translateY(-50%) scale(1)'}
            />
          </a>
        </div>

        {/* 버튼 영역 */}
        <div style={buttonAreaStyle} className="mobile-full-width">
          {isLoggedIn ? (
            <>
              {/* 사용자 정보 */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'clamp(6px, 1.5vw, 8px)',
                padding: 'clamp(6px, 1.5vw, 8px) clamp(12px, 3vw, 16px)',
                background: 'linear-gradient(135deg, rgba(107, 92, 246, 0.1) 0%, rgba(139, 124, 246, 0.05) 100%)',
                borderRadius: 'clamp(12px, 2.5vw, 16px)',
                border: '1px solid rgba(107, 92, 246, 0.2)',
                fontSize: 'clamp(12px, 2.5vw, 14px)',
                color: '#6B5CF6',
                fontWeight: 600,
                whiteSpace: 'nowrap'
              }}>
                <span style={{ fontSize: 'clamp(14px, 2.5vw, 16px)' }}>👋</span>
                <span>{userName}님</span>
              </div>

              {/* 채팅하기 버튼 */}
              <button 
                style={{
                  ...baseButtonStyle,
                  background: 'linear-gradient(135deg, #6B5CF6 0%, #8B7CF6 100%)',
                  color: 'white'
                }}
                onClick={() => navigate('/chat')}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(107, 92, 246, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(107, 92, 246, 0.15)';
                }}
              >
                채팅하기
              </button>

              {/* 로그아웃 버튼 */}
              <button 
                style={{
                  ...baseButtonStyle,
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  color: 'white'
                }}
                onClick={handleLogout}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(239, 68, 68, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(239, 68, 68, 0.15)';
                }}
              >
                로그아웃
              </button>

              {/* 관리자 버튼 */}
              {(() => {
                const token = localStorage.getItem('token');
                if (token) {
                  try {
                    const decoded = jwtDecode(token);
                    if (decoded.role === 'admin') {
                      return (
                        <button 
                          style={{
                            ...baseButtonStyle,
                            background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)',
                            color: 'white'
                          }} 
                          onClick={() => {
                            setTimeout(() => {
                              navigate("/admin");
                            }, 100);
                          }}
                          onMouseEnter={(e) => {
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.boxShadow = '0 6px 20px rgba(255, 107, 107, 0.4)';
                          }}
                          onMouseLeave={(e) => {
                            e.target.style.transform = 'translateY(0)';
                            e.target.style.boxShadow = '0 2px 8px rgba(255, 107, 107, 0.15)';
                          }}
                        >
                          관리자
                        </button>
                      );
                    }
                  } catch (error) {
                    console.error('토큰 디코딩 실패:', error);
                  }
                }
                return null;
              })()}
            </>
          ) : (
            <>
              <button 
                style={loginBtnStyle} 
                onClick={() => navigate("/login")}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 4px 16px rgba(107, 92, 246, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(107, 92, 246, 0.15)';
                }}
              >
                로그인
              </button>
              <button 
                style={signupBtnStyle} 
                onClick={() => navigate("/register")}
                onMouseEnter={(e) => {
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 4px 16px rgba(107, 92, 246, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 2px 8px rgba(107, 92, 246, 0.15)';
                }}
              >
                회원가입
              </button>
            </>
          )}
        </div>
      </header>

      <div style={{ ...wrapperStyle, ...fadeInStyle }}>
      </div>

      <section style={{ ...heroStyle, ...fadeInStyle }}>
        <div style={wrapperStyle}>
          <h1 style={heroTitleStyle}>AI가 당신의 이야기를 듣고 진로와 직무를 추천합니다.</h1>
          <p style={heroDescStyle}>개인 맞춤형 진로 설계를 지금 시작해보세요.</p>
        </div>
      </section>

      <section style={{ ...inputSectionStyle, ...fadeInStyle }}>
        <h2 style={inputTitleStyle}>{typedText}</h2>
        <div 
          style={inputBoxStyle}
          onMouseEnter={(e) => {
            e.target.style.borderColor = 'rgba(107, 92, 246, 0.3)';
            e.target.style.boxShadow = '0 12px 40px rgba(107, 92, 246, 0.18)';
          }}
          onMouseLeave={(e) => {
            e.target.style.borderColor = 'rgba(107, 92, 246, 0.1)';
            e.target.style.boxShadow = '0 8px 32px rgba(107, 92, 246, 0.12)';
          }}
        >
          <input
            type="text"
            style={inputStyle}
            placeholder="간단한 이야기로, 나에게 딱 맞는 진로를 찾아드립니다."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button
            style={{ 
              ...loginBtnStyle, 
              fontSize: 'clamp(12px, 1.8vw, 16px)', 
              padding: '8px 16px', 
              marginLeft: '12px',
              borderRadius: '12px'
            }}
            onClick={handleTransition}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 4px 16px rgba(107, 92, 246, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 2px 8px rgba(107, 92, 246, 0.15)';
            }}
          >
            전송
          </button>
        </div>
      </section>

      <footer style={{ ...footerStyle, ...fadeInStyle }}>
        © 2025 Datory. Empowered by Team Datory, Hanbom High School.
      </footer>
      
      {/* 개발 환경에서만 디버깅 도구 표시 (관리자 계정으로 로그인한 경우에만) */}
      {process.env.NODE_ENV !== 'production' && authService.isAdmin() && <AdminDebugTool />}
    </div>
  );
}

export default App;