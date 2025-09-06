import React, { useEffect } from 'react';
import { FiX, FiInfo, FiCheckCircle, FiAlertTriangle, FiAlertCircle } from 'react-icons/fi';
import './Modal.css';

/**
 * 개선된 모달 컴포넌트
 * @param {Object} props
 * @param {boolean} props.isOpen - 모달 표시 여부
 * @param {function} props.onClose - 모달 닫기 함수
 * @param {string} props.title - 모달 제목
 * @param {string} props.message - 모달 메시지
 * @param {string} props.type - 모달 타입 (info, success, error, warning)
 * @param {Array} props.buttons - 버튼 배열
 */
const Modal = ({ 
  isOpen, 
  onClose, 
  title = '알림', 
  message, 
  type = 'info',
  buttons = [{ label: '확인', onClick: () => {}, variant: 'primary' }]
}) => {
  // ESC 키로 모달 닫기, Enter 키로 액션 처리
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!isOpen) return;
      
      if (event.key === 'Escape') {
        // ESC: 취소 버튼 또는 모달 닫기
        event.preventDefault();
        const cancelButton = buttons.find(btn => 
          btn.variant === 'secondary' || 
          btn.label === '취소' || 
          btn.value === false
        );
        
        if (cancelButton && cancelButton.onClick) {
          cancelButton.onClick();
        } else {
          onClose();
        }
      } else if (event.key === 'Enter') {
        event.preventDefault();
        
        // 삭제 모달인 경우 Enter로 삭제 실행
        if (type === 'error' && buttons.some(btn => btn.label === '삭제')) {
          const deleteButton = buttons.find(btn => 
            btn.variant === 'danger' || 
            btn.label === '삭제' || 
            btn.value === true
          );
          
          if (deleteButton && deleteButton.onClick) {
            console.log('삭제 모달 Enter 키 처리: 삭제 실행'); // 디버그 로그
            deleteButton.onClick();
            return;
          }
        }
        
        // 일반 모달인 경우 primary 버튼 클릭
        const primaryButton = buttons.find(btn => 
          btn.variant === 'primary' || 
          btn.variant === 'success'
        );
        const targetButton = primaryButton || buttons[0];
        
        if (targetButton && targetButton.onClick) {
          console.log('일반 모달 Enter 키 처리:', targetButton.label); // 디버그 로그
          targetButton.onClick();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    
    // 모달이 열리면 body 스크롤 방지
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose, buttons, type]); // 의존성 유지

  // 모달 닫기 버튼 처리
  const handleCloseClick = () => {
    // 삭제 모달인 경우 취소 버튼 실행
    if (type === 'error' && buttons.some(btn => btn.label === '삭제')) {
      const cancelButton = buttons.find(btn => 
        btn.variant === 'secondary' || 
        btn.label === '취소' || 
        btn.value === false
      );
      
      if (cancelButton && cancelButton.onClick) {
        console.log('삭제 모달 X 버튼 클릭: 취소 실행'); // 디버그 로그
        cancelButton.onClick();
        return;
      }
    }
    
    // 일반 모달인 경우 단순히 닫기
    onClose();
  };
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      // 삭제 모달인 경우 취소 버튼 실행
      if (type === 'error' && buttons.some(btn => btn.label === '삭제')) {
        const cancelButton = buttons.find(btn => 
          btn.variant === 'secondary' || 
          btn.label === '취소' || 
          btn.value === false
        );
        
        if (cancelButton && cancelButton.onClick) {
          console.log('삭제 모달 배경 클릭: 취소 실행'); // 디버그 로그
          cancelButton.onClick();
          return;
        }
      }
      
      // 일반 모달인 경우 단순히 닫기
      onClose();
    }
  };

  // 모달 타입에 따른 아이콘
  const getTypeIcon = () => {
    switch (type) {
      case 'success':
        return <FiCheckCircle />;
      case 'error':
        return <FiAlertCircle />;
      case 'warning':
        return <FiAlertTriangle />;
      default:
        return <FiInfo />;
    }
  };

  // 버튼 variant에 따른 클래스
  const getButtonClass = (variant) => {
    switch (variant) {
      case 'danger':
        return 'modal-btn danger';
      case 'success':
        return 'modal-btn success';
      case 'secondary':
        return 'modal-btn secondary';
      default:
        return 'modal-btn primary';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleBackdropClick}>
      <div className="modal-container" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        {/* 모달 헤더 */}
        <div className="modal-header">
          <button 
            className="modal-close-btn" 
            onClick={handleCloseClick}
            aria-label="모달 닫기"
          >
            <FiX />
          </button>
          
          <div className="modal-title-container">
            <div className={`modal-icon ${type}`}>
              {getTypeIcon()}
            </div>
            <h2 id="modal-title" className="modal-title">
              {title}
            </h2>
          </div>
        </div>

        {/* 모달 바디 */}
        <div className="modal-body">
          <p className="modal-message">
            {message}
          </p>
        </div>

        {/* 모달 푸터 */}
        <div className="modal-footer">
          {buttons.map((button, index) => {
            // 삭제 모달에서 키보드 힌트 표시 로직
            const isDangerButton = button.variant === 'danger' || button.label === '삭제';
            const isCancelButton = button.variant === 'secondary' || button.label === '취소';
            const isDeleteModal = type === 'error' && buttons.some(btn => btn.label === '삭제');
            
            let keyHint = '';
            if (isDeleteModal) {
              if (isDangerButton) keyHint = 'Enter';
              if (isCancelButton) keyHint = 'Esc';
            } else {
              const isPrimary = button.variant === 'primary' || button.variant === 'success';
              const isFirst = index === 0;
              const showEnterHint = isPrimary || (!buttons.some(btn => btn.variant === 'primary' || btn.variant === 'success') && isFirst);
              if (showEnterHint) keyHint = 'Enter';
            }
            
            return (
              <button
                key={index}
                className={getButtonClass(button.variant)}
                onClick={button.onClick}
                disabled={button.disabled}
                aria-label={button.label}
                title={keyHint ? `${button.label} (${keyHint})` : button.label}
              >
                {button.label}
                {keyHint && <span className="key-hint">{keyHint}</span>}
              </button>
            );
          })}
          
          {/* 키보드 단축키 안내 */}
          <div className="modal-keyboard-hints">
            {type === 'error' && buttons.some(btn => btn.label === '삭제') ? (
              <span>Enter: 삭제 | Esc: 취소</span>
            ) : (
              <span>Enter: 확인 | Esc: 닫기</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Modal;
