/**
 * 프롬프트 템플릿 유틸리티
 * 
 * 이 파일은 프롬프트 템플릿을 생성하고 관리하는 유틸리티 함수를 제공합니다.
 */

/**
 * 기본 프롬프트에 변수를 적용하여 새로운 프롬프트를 생성합니다.
 * 
 * @param {Object} basePrompt - 기본 프롬프트 객체 (role, content 포함)
 * @param {Object} variables - 치환할 변수 객체 (key-value 쌍)
 * @returns {Object} 변수가 적용된 새로운 프롬프트 객체
 */
export const createPrompt = (basePrompt, variables = {}) => {
  let content = basePrompt.content;
  
  // 변수 치환
  Object.entries(variables).forEach(([key, value]) => {
    content = content.replace(new RegExp(`{{${key}}}`, 'g'), value);
  });
  
  return {
    ...basePrompt,
    content
  };
};

/**
 * 여러 프롬프트 조각을 결합하여 하나의 프롬프트를 생성합니다.
 * 
 * @param {Object} basePrompt - 기본 프롬프트 객체
 * @param {Array} fragments - 추가할 프롬프트 조각 배열
 * @returns {Object} 결합된 프롬프트 객체
 */
export const combinePrompts = (basePrompt, fragments = []) => {
  const combinedContent = [
    basePrompt.content,
    ...fragments.map(fragment => fragment.content || fragment)
  ].join('\n\n');
  
  return {
    ...basePrompt,
    content: combinedContent
  };
};

export default {
  createPrompt,
  combinePrompts
};
