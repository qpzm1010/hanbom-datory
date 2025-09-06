const mysql = require('mysql2/promise');
const { v4: uuidv4 } = require('uuid');
const { OpenAI } = require('openai');

class RAGService {
  constructor() {
    this.enabled = process.env.RAG_ENABLED === 'true' || false;
    
    // OpenAI API 키가 있을 때만 초기화
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim() !== '') {
      const openaiConfig = {
        apiKey: process.env.OPENAI_API_KEY
      };
      
      // OpenRouter 사용 시 베이스 URL 설정
      if (process.env.OPENAI_BASE_URL) {
        openaiConfig.baseURL = process.env.OPENAI_BASE_URL;
      }
      
      this.openai = new OpenAI(openaiConfig);
      this.hasOpenAI = true;
      console.log('✅ OpenRouter API 연결 설정 완료');
    } else {
      this.openai = null;
      this.hasOpenAI = false;
      console.log('⚠️  OpenAI API 키가 설정되지 않음 - 더미 응답 모드로 작동');
    }
    
    this.dbConfig = {
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      charset: 'utf8mb4'
    };

    console.log(`RAG Service initialized (${this.enabled ? 'enabled' : 'disabled'})`);
  }

  async generateResponse(message, userId, chatId) {
    if (!this.enabled) {
      console.log('RAG Service disabled - using context-aware AI response');
      return await this.generateContextAwareResponse(message, userId, chatId);
    }

    // RAG 로직은 나중에 구현
    console.log('RAG Service enabled but not fully implemented - using context-aware response');
    return await this.generateContextAwareResponse(message, userId, chatId);
  }

  async generateContextAwareResponse(message, userId, chatId) {
    try {
      // 채팅 히스토리 조회
      const chatHistory = await this.getChatHistory(chatId, 10); // 최근 10개 메시지
      
      // OpenAI API가 없으면 더미 응답 반환
      if (!this.hasOpenAI) {
        return this.getContextAwareDummyResponse(message, chatHistory);
      }

      // 컨텍스트를 포함한 메시지 구성
      const messages = this.buildContextMessages(chatHistory, message);

      const completion = await this.openai.chat.completions.create({
        model: 'openai/gpt-3.5-turbo',
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7
      });

      return {
        response: completion.choices[0].message.content,
        retrievedChunks: [],
        searchId: uuidv4(),
        processingTime: 0,
        contextUsed: chatHistory.length
      };

    } catch (error) {
      console.error('Context-aware AI response generation error:', error);
      
      // 크레딧 부족이나 API 오류 시 더미 응답 반환
      if (error.status === 402) {
        console.log('⚠️  OpenRouter 크레딧 부족 - 컨텍스트 인식 더미 응답 모드로 전환');
      }
      
      const chatHistory = await this.getChatHistory(chatId, 10).catch(() => []);
      return this.getContextAwareDummyResponse(message, chatHistory);
    }
  }

  async getChatHistory(chatId, limit = 10) {
    try {
      const connection = await mysql.createConnection(this.dbConfig);
      
      const [rows] = await connection.execute(
        `SELECT message, response, timestamp 
         FROM msg 
         WHERE chatId = ? 
         ORDER BY timestamp DESC 
         LIMIT ?`,
        [chatId, limit]
      );
      
      await connection.end();
      
      // 시간순으로 정렬 (오래된 것부터)
      return rows.reverse();
      
    } catch (error) {
      console.error('채팅 히스토리 조회 오류:', error);
      return [];
    }
  }

  buildContextMessages(chatHistory, currentMessage) {
    const messages = [
      {
        role: 'system',
        content: `너는 '데이토리(Datory)'라는 이름의 직무 추천, 진로 상담 전문 AI 챗봇이야.

너의 주요 역할은 다음과 같아:
1. 사용자와의 이전 대화 내용을 기억하고 연속성 있는 상담을 제공
2. 사용자가 들려주는 경험, 고민, 강점, 흥미, 성격, 가치관 등을 종합적으로 분석
3. 그 성향에 적합한 직무를 추천하며 구체적인 준비 방법을 안내
4. 이전 대화에서 언급된 내용을 참고하여 더 개인화된 조언 제공
5. 마지막에는 사용자가 다음으로 고민해볼 만한 질문 1개를 제안

말투는 공감하고 배려하는 따뜻한 상담사처럼 해줘.
이전 대화 내용이 있다면 "앞서 말씀하신 ~" 같은 표현으로 연결성을 보여줘.`
      }
    ];

    // 채팅 히스토리를 메시지로 변환
    chatHistory.forEach(chat => {
      if (chat.message) {
        messages.push({
          role: 'user',
          content: chat.message
        });
      }
      if (chat.response) {
        messages.push({
          role: 'assistant',
          content: chat.response
        });
      }
    });

    // 현재 메시지 추가
    messages.push({
      role: 'user',
      content: currentMessage
    });

    return messages;
  }

  getContextAwareDummyResponse(message, chatHistory) {
    // 이전 대화에서 키워드 추출
    const previousContext = this.analyzePreviousContext(chatHistory);
    
    // 현재 메시지 키워드 분석
    const keywords = {
      career: ['진로', '직업', '취업', '직무', '커리어', '일자리'],
      study: ['공부', '학습', '교육', '전공', '학과', '수업'],
      tech: ['개발', '프로그래밍', '코딩', 'IT', '컴퓨터', '소프트웨어'],
      design: ['디자인', '그래픽', 'UI', 'UX', '웹디자인'],
      business: ['경영', '마케팅', '영업', '사업', '창업'],
      greeting: ['안녕', '하이', '헬로', '처음', '반가'],
      followup: ['그래서', '그럼', '그런데', '또', '더', '계속']
    };

    let category = 'general';
    const lowerMessage = message.toLowerCase();
    
    for (const [key, words] of Object.entries(keywords)) {
      if (words.some(word => lowerMessage.includes(word))) {
        category = key;
        break;
      }
    }

    // 컨텍스트 기반 응답 생성
    let contextReference = '';
    if (previousContext.topics.length > 0) {
      contextReference = `앞서 ${previousContext.topics.join(', ')}에 대해 이야기해주셨는데, `;
    }

    const responses = {
      career: {
        greeting: `${contextReference}진로에 대한 추가 질문이 있으시군요! 🎯`,
        analysis: "이전 대화를 바탕으로 보면, 더 구체적인 방향을 잡아가고 계시는 것 같아요.",
        recommendation: "지금까지의 대화 내용을 종합해서 맞춤형 조언을 드리고 싶지만, 현재 시스템 제한이 있네요.",
        next: "어떤 부분을 더 자세히 알고 싶으신가요?"
      },
      followup: {
        greeting: `${contextReference}이어서 질문해주시는군요! 💭`,
        analysis: "연속적인 대화로 더 깊이 있는 상담이 가능할 텐데요.",
        recommendation: "이전 맥락을 고려한 답변을 드리고 싶지만, 현재는 제한적입니다.",
        next: "구체적으로 어떤 점이 더 궁금하신가요?"
      },
      general: {
        greeting: `안녕하세요! ${previousContext.messageCount > 0 ? '계속해서 ' : ''}데이토리와 상담해보세요! 🤖`,
        analysis: previousContext.messageCount > 0 ? "지금까지의 대화를 바탕으로 더 나은 조언을 드리고 싶어요." : "새로운 상담을 시작해보겠습니다.",
        recommendation: "개인화된 상담을 위해서는 AI 기능이 필요합니다.",
        next: "어떤 주제로 이야기하고 싶으신가요?"
      }
    };

    const response = responses[category] || responses.general;
    
    let historyContext = '';
    if (chatHistory.length > 0) {
      historyContext = `\n\n📚 **이전 대화 요약** (${chatHistory.length}개 메시지):`;
      chatHistory.slice(-3).forEach((chat, index) => {
        if (chat.message) {
          historyContext += `\n${index + 1}. 질문: "${chat.message.substring(0, 50)}${chat.message.length > 50 ? '...' : ''}"`;
        }
      });
    }
    
    const fullResponse = `${response.greeting}

💭 **현재 메시지**: "${message}"

🔍 **분석**: ${response.analysis}

💡 **제안**: ${response.recommendation}

❓ **다음 질문**: ${response.next}${historyContext}

---
⚠️ **현재 상태**: OpenRouter 크레딧 부족으로 제한된 서비스 제공 중
💡 **개선점**: 크레딧 충전 시 전체 대화 맥락을 분석한 개인화된 AI 상담 가능
💳 **해결 방법**: https://openrouter.ai/settings/credits 에서 크레딧 충전`;
    
    return {
      response: fullResponse,
      retrievedChunks: [],
      searchId: uuidv4(),
      processingTime: 0,
      contextUsed: chatHistory.length
    };
  }

  analyzePreviousContext(chatHistory) {
    const topics = [];
    let messageCount = chatHistory.length;
    
    const topicKeywords = {
      '진로 상담': ['진로', '직업', '취업', '직무'],
      '기술 분야': ['개발', '프로그래밍', 'IT', '코딩'],
      '디자인 분야': ['디자인', 'UI', 'UX'],
      '학습 계획': ['공부', '학습', '교육'],
      '비즈니스': ['경영', '마케팅', '사업']
    };
    
    chatHistory.forEach(chat => {
      if (chat.message) {
        for (const [topic, keywords] of Object.entries(topicKeywords)) {
          if (keywords.some(keyword => chat.message.includes(keyword))) {
            if (!topics.includes(topic)) {
              topics.push(topic);
            }
          }
        }
      }
    });
    
    return { topics, messageCount };
  }

  async searchRelevantDocuments(query, topK = 5) {
    console.log('Document search called but RAG disabled');
    return [];
  }

  async storeDocument(content, metadata) {
    console.log('Document storage called but RAG disabled');
    return null;
  }
}

module.exports = RAGService;
