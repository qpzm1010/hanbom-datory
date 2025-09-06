# 🚀 DATORY - AI 채팅 서비스

> **엔터프라이즈급 AI 채팅 플랫폼**  
> 구글 제미나이 AI와 완전한 사용자 관리 시스템을 갖춘 프로덕션 레디 서비스

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](https://github.com/your-repo/datory)
[![Version](https://img.shields.io/badge/version-2.1.0-blue)](https://github.com/your-repo/datory)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Node.js](https://img.shields.io/badge/node.js-18+-green)](https://nodejs.org/)
[![React](https://img.shields.io/badge/react-18+-blue)](https://reactjs.org/)
[![MySQL](https://img.shields.io/badge/mysql-8.0+-orange)](https://mysql.com/)

---

## 🎯 프로젝트 소개

**DATORY**는 구글 제미나이 AI를 활용한 엔터프라이즈급 AI 채팅 플랫폼입니다. 실시간 AI 대화, 완전한 사용자 관리 시스템, 그리고 직관적인 관리자 대시보드를 제공합니다.

### 🌟 핵심 가치
- **🤖 구글 제미나이 AI**: 비용 효율적이고 강력한 AI 대화 엔진
- **🎨 모던 UI/UX**: 직관적이고 반응형인 사용자 인터페이스
- **🔒 엔터프라이즈 보안**: JWT 기반 인증 및 role 기반 권한 관리
- **⚡ 실시간 경험**: 자연스러운 AI 타이핑 효과 및 실시간 데이터 동기화
- **📊 완전한 관리**: 포괄적인 관리자 대시보드 및 사용자 관리 시스템

---

## ✨ 주요 기능

### 🎭 사용자 기능
- **💬 AI 채팅**: 구글 제미나이 Pro 기반 지능형 대화
- **⌨️ 타이핑 효과**: 실제 사람이 타이핑하는 것 같은 자연스러운 AI 응답
- **💾 채팅 기록**: 데이터베이스 기반 영구 채팅 기록 저장
- **🔐 계정 관리**: 안전한 회원가입 및 로그인 시스템
- **📱 반응형 디자인**: 모든 디바이스에서 완벽한 사용자 경험

### 👨‍💼 관리자 기능
- **📊 실시간 대시보드**: 시스템 통계 및 사용자 활동 모니터링
- **👥 사용자 관리**: 완전한 CRUD 기능 및 역할 관리
- **🔍 실시간 검색**: 다중 조건 검색 및 필터링
- **📈 시각적 통계**: 역할 분포 차트 및 활동 통계
- **💬 메시지 모니터링**: 모든 채팅 메시지 실시간 모니터링
- **⚙️ 시스템 설정**: 포괄적인 시스템 관리 도구

---

## 🏗️ 시스템 아키텍처

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │    │  Node.js Server │    │  MySQL Database │
│                 │    │                 │    │                 │
│  • UI/UX        │◄──►│  • REST API     │◄──►│  • Users        │
│  • State Mgmt   │    │  • JWT Auth     │    │  • Messages     │
│  • Real-time    │    │  • Gemini AI    │    │  • Chats        │
│  • Admin Panel  │    │  • Security     │    │  • Sessions     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 기술 스택

#### Frontend
- **React 18+**: 모던 컴포넌트 기반 UI 프레임워크
- **React Router**: SPA 라우팅 관리
- **Axios**: HTTP 클라이언트
- **CSS3**: 모던 스타일링 및 애니메이션

#### Backend
- **Node.js**: 서버 사이드 JavaScript 런타임
- **Express.js**: 웹 애플리케이션 프레임워크
- **JWT**: JSON Web Token 기반 인증
- **bcrypt**: 비밀번호 해싱

#### Database
- **MySQL 8.0+**: 관계형 데이터베이스
- **Connection Pooling**: 효율적인 데이터베이스 연결 관리

#### External APIs
- **Google Gemini AI**: AI 대화 엔진 (구글 제미나이 Pro)
- **이전 버전**: OpenAI GPT → 비용 효율성을 위해 제미나이로 변경

---

## 🚀 빠른 시작

### 전제 조건
- Node.js 18.0 이상
- MySQL 8.0 이상
- npm 또는 yarn
- Google AI Studio API 키

### 1분 설치
```bash
# 저장소 클론
git clone https://github.com/your-repo/datory.git
cd datory

# 의존성 설치
npm install

# 환경 설정
cp .env.example .env
# .env 파일을 편집하여 설정 완료

# 데이터베이스 설정
mysql -u root -p < database/schema.sql

# 서버 시작
npm run dev

# 클라이언트 시작 (새 터미널)
cd client && npm start
```

🎉 **완료!** 브라우저에서 `http://localhost:3000`으로 접속하세요.

---

## 🔧 환경 설정

### 서버 환경 변수 (.env)
```env
# 서버 설정
PORT=5000
NODE_ENV=production

# 데이터베이스 설정
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=datory

# JWT 설정
JWT_SECRET=your_super_secret_jwt_key_here

# AI API 설정
GEMINI_API_KEY=your_gemini_api_key_here
AI_PROVIDER=gemini

# CORS 설정
CORS_ORIGIN=http://localhost:3000
```

### Google Gemini API 키 발급
1. [Google AI Studio](https://makersuite.google.com/app/apikey) 접속
2. 새 API 키 생성
3. `.env` 파일의 `GEMINI_API_KEY`에 설정

---

## 🤖 AI 기능

### 구글 제미나이 AI 특징
- **비용 효율성**: OpenAI 대비 저렴한 요금
- **한국어 지원**: 뛰어난 한국어 처리 성능
- **빠른 응답**: 실시간 대화에 최적화
- **긴 컨텍스트**: 대화 맥락 유지

### AI 프롬프트 설정
- **직무 추천**: 진로 상담 전문 AI 챗봇
- **성향 분석**: 사용자 특성 기반 맞춤 추천
- **현실적 조언**: 구체적인 준비 방법 제시

---

## 📊 버전 히스토리

### v2.1.0 (2025-07-13) - 제미나이 업그레이드
- **🤖 AI 엔진 변경**: OpenAI GPT → Google Gemini Pro
- **💰 비용 최적화**: API 호출 비용 대폭 절감
- **⚡ 성능 향상**: 응답 속도 및 안정성 개선
- **🔧 백엔드 리팩토링**: AI API 호출 구조 개선

### v2.0.0 (2025-07-12) - 엔터프라이즈 완성
- **🛡️ 보안 강화**: 다층 보안 검증 시스템
- **👥 사용자 관리**: 완전한 CRUD 및 권한 관리
- **📊 관리자 대시보드**: 실시간 통계 및 모니터링
- **🎨 UI/UX 개선**: 모던 디자인 및 애니메이션

---

## 🛡️ 보안

### 인증 및 권한
- **JWT 토큰**: 안전한 세션 관리
- **Role-based Access**: 역할 기반 접근 제어
- **토큰 만료**: 자동 토큰 갱신 및 만료 처리

### 데이터 보안
- **비밀번호 암호화**: bcrypt 해싱 (salt rounds: 10)
- **SQL Injection 방지**: 매개변수화된 쿼리 사용
- **XSS 방지**: 입력 데이터 검증 및 이스케이프

---

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다.

---

## 📞 지원 및 문의

- **이메일**: support@datory.com
- **문서**: [https://docs.datory.com](https://docs.datory.com)
- **이슈 트래커**: [GitHub Issues](https://github.com/your-repo/datory/issues)

---

<div align="center">

**⭐ 이 프로젝트가 도움이 되었다면 Star를 눌러주세요! ⭐**

**Made with ❤️ by DATORY Team**

**© 2025 DATORY Team. All rights reserved.**

</div>
