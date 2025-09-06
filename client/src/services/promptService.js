/**
 * 프롬프트 서비스
 * 
 * 이 파일은 프롬프트를 관리하고 제공하는 서비스를 구현합니다.
 */

import { CAREER_ADVISOR_PROMPT } from '../prompts/systemPrompts';
import { createPrompt } from '../prompts/templates';

class PromptService {
  constructor() {
    this.cache = new Map();
  }
  
  /**
   * 시스템 프롬프트를 가져옵니다.
   * 
   * @param {string} type - 프롬프트 유형 (예: 'career-advisor')
   * @param {Object} variables - 프롬프트에 적용할 변수
   * @returns {Promise<Object>} 프롬프트 객체
   */
  async getSystemPrompt(type, variables = {}) {
    const cacheKey = `${type}-${JSON.stringify(variables)}`;
    
    // 캐시된 프롬프트가 있으면 반환
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }
    
    // 환경에 따라 다른 소스에서 프롬프트 로드
    let basePrompt;
    
    // 현재는 로컬 프롬프트만 사용
    // 추후 서버에서 프롬프트를 가져오는 기능 추가 가능
    basePrompt = this.getLocalPrompt(type);
    
    // 변수 적용하여 프롬프트 생성
    const prompt = createPrompt(basePrompt, variables);
    
    // 캐시에 저장
    this.cache.set(cacheKey, prompt);
    
    return prompt;
  }
  
  /**
   * 로컬에 저장된 프롬프트를 가져옵니다.
   * 
   * @param {string} type - 프롬프트 유형
   * @returns {Object} 프롬프트 객체
   */
  getLocalPrompt(type) {
    switch (type) {
      case 'career-advisor':
        return CAREER_ADVISOR_PROMPT;
      default:
        throw new Error(`Unknown prompt type: ${type}`);
    }
  }
  
  /**
   * 프롬프트 캐시를 초기화합니다.
   */
  clearCache() {
    this.cache.clear();
  }
}

// 싱글톤 인스턴스 생성 및 내보내기
const promptService = new PromptService();
export default promptService;
