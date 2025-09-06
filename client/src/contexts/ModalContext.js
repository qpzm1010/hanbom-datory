import React, { createContext, useState, useContext } from 'react';
import Modal from '../components/Modal';

// 모달 컨텍스트 생성
const ModalContext = createContext();

/**
 * 개선된 모달 컨텍스트 제공자
 * @param {Object} props
 * @param {React.ReactNode} props.children - 자식 컴포넌트
 */
export const ModalProvider = ({ children }) => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    buttons: [],
  });

  const [currentResolve, setCurrentResolve] = useState(null);

  // 모달 열기
  const openModal = ({ title, message, type = 'info', buttons = [] }) => {
    return new Promise((resolve) => {
      setCurrentResolve(() => resolve);
      
      const enhancedButtons = buttons.map(button => ({
        ...button,
        onClick: () => {
          if (button.onClick) button.onClick();
          resolve(button.value !== undefined ? button.value : button.label);
          closeModal();
        }
      }));

      setModalState({
        isOpen: true,
        title,
        message,
        type,
        buttons: enhancedButtons.length > 0 ? enhancedButtons : [
          { 
            label: '확인', 
            variant: 'primary',
            onClick: () => {
              resolve('confirm');
              closeModal();
            }
          }
        ],
      });
    });
  };

  // 모달 닫기
  const closeModal = () => {
    setModalState(prev => ({ ...prev, isOpen: false }));
    if (currentResolve) {
      currentResolve('cancel');
      setCurrentResolve(null);
    }
  };

  // 확인 모달 (기본)
  const showAlert = (message, title = '알림') => {
    return openModal({
      title,
      message,
      type: 'info',
      buttons: [
        { label: '확인', variant: 'primary', value: 'ok' }
      ]
    });
  };

  // 확인/취소 모달
  const showConfirm = (message, title = '확인') => {
    return openModal({
      title,
      message,
      type: 'warning',
      buttons: [
        { label: '취소', variant: 'secondary', value: false },
        { label: '확인', variant: 'primary', value: true }
      ]
    });
  };

  // 성공 모달
  const showSuccess = (message, title = '성공') => {
    return openModal({
      title,
      message,
      type: 'success',
      buttons: [
        { label: '확인', variant: 'success', value: 'ok' }
      ]
    });
  };

  // 에러 모달
  const showError = (message, title = '오류') => {
    return openModal({
      title,
      message,
      type: 'error',
      buttons: [
        { label: '확인', variant: 'danger', value: 'ok' }
      ]
    });
  };

  // 경고 모달
  const showWarning = (message, title = '경고') => {
    return openModal({
      title,
      message,
      type: 'warning',
      buttons: [
        { label: '확인', variant: 'primary', value: 'ok' }
      ]
    });
  };

  // 삭제 확인 모달
  const showDeleteConfirm = (message = '정말로 삭제하시겠습니까?', title = '삭제 확인') => {
    return openModal({
      title,
      message,
      type: 'error',
      buttons: [
        { label: '취소', variant: 'secondary', value: false },
        { label: '삭제', variant: 'danger', value: true }
      ]
    });
  };

  // 커스텀 모달
  const showCustom = ({ title, message, type, buttons }) => {
    return openModal({ title, message, type, buttons });
  };

  const contextValue = {
    openModal,
    closeModal,
    showAlert,
    showConfirm,
    showSuccess,
    showError,
    showWarning,
    showDeleteConfirm,
    showCustom,
    isOpen: modalState.isOpen
  };

  return (
    <ModalContext.Provider value={contextValue}>
      {children}
      <Modal
        isOpen={modalState.isOpen}
        onClose={closeModal}
        title={modalState.title}
        message={modalState.message}
        type={modalState.type}
        buttons={modalState.buttons}
      />
    </ModalContext.Provider>
  );
};

/**
 * 모달 컨텍스트 훅
 * @returns {Object} 모달 관련 함수들
 */
export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};

export default ModalContext;
