// index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ModalProvider } from './contexts/ModalContext';
import App from './App';
import ChatPage from './pages/ChatPage'; // 이 경로가 맞는지 확인
import LoginPage from './pages/login'; // 이 경로가 맞는지 확인
import RegisterPage from './pages/Register'; // 이 경로가 맞는지 확인
import AdminPage from './pages/Admin'; // 기존 관리자 페이지
// import NewAdminPage from './pages/NewAdmin'; // 새로운 관리자 페이지
// import AdminRenewal from './pages/AdminRenewal'; // ChatPage 디자인 기반 관리자 페이지
// import AdminFinal from './pages/AdminFinal'; // 최종 깔끔한 관리자 페이지
// import AdminNew from './pages/AdminNew'; // 완전히 새로운 관리자 페이지
// import AdminModern from './pages/AdminModern'; // 모던한 관리자 페이지
import DatabaseManager from './pages/DatabaseManager'; // 데이터베이스 관리 페이지 추가
import AdminRoute from './components/AdminRoute'; // 관리자 전용 라우트 컴포넌트 추가
import './styles/mobile.css'; // 전역 모바일 최적화 CSS 추가

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <BrowserRouter>
    <ModalProvider>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        {/* <Route path="/admin" element={
          <AdminRoute>
            <AdminModern />
          </AdminRoute>
        } /> */}
        {/* <Route path="/admin-new" element={
          <AdminRoute>
            <AdminNew />
          </AdminRoute>
        } />
        <Route path="/admin-old" element={
          <AdminRoute>
            <AdminFinal />
          </AdminRoute>
        } />
        <Route path="/admin/renewal" element={
          <AdminRoute>
            <AdminRenewal />
          </AdminRoute>
        } />
        <Route path="/admin/new" element={
          <AdminRoute>
            <NewAdminPage />
          </AdminRoute>
        } />
        <Route path="/admin/old" element={
          <AdminRoute>
            <AdminPage />
          </AdminRoute>
        } /> */}
        <Route path="/admin/database" element={
          <AdminRoute>
            <DatabaseManager />
          </AdminRoute>
        } />
      </Routes>
    </ModalProvider>
  </BrowserRouter>
);
