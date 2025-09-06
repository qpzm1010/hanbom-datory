// AI가 먼저 던질 환영 메시지와 질문들
const welcomeMessages = [
  {
    greeting: "안녕하세요! 저는 진로 상담 AI 데이토리입니다. 😊",
    question: "현재 어떤 분야에 관심이 있으시거나, 진로에 대한 고민이 있으신가요?"
  },
  {
    greeting: "반갑습니다! 데이토리와 함께 진로를 탐색해보아요. ✨",
    question: "지금 하고 계신 일이나 공부하고 계신 분야가 있다면 알려주세요!"
  },
  {
    greeting: "안녕하세요! 진로 고민을 함께 나눠보는 데이토리입니다. 🌟",
    question: "평소에 어떤 일을 할 때 가장 즐거우시거나 성취감을 느끼시나요?"
  },
  {
    greeting: "환영합니다! 여러분의 꿈과 목표를 응원하는 데이토리예요. 🚀",
    question: "앞으로 5년 후 자신의 모습을 어떻게 그려보고 계신가요?"
  },
  {
    greeting: "안녕하세요! 함께 진로를 고민해보는 데이토리입니다. 💡",
    question: "현재 가장 큰 관심사나 해결하고 싶은 진로 관련 궁금증이 있으신가요?"
  },
  {
    greeting: "반가워요! 진로 상담 전문 AI 데이토리입니다. 🎯",
    question: "어떤 종류의 업무 환경에서 일하고 싶으시나요? (예: 팀워크 중심, 개인 작업, 창의적 환경 등)"
  },
  {
    greeting: "안녕하세요! 여러분의 진로 파트너 데이토리예요. 🤝",
    question: "본인의 강점이나 특별히 잘하는 것이 있다면 무엇인지 알려주세요!"
  },
  {
    greeting: "환영합니다! 진로 탐색을 도와드리는 데이토리입니다. 🔍",
    question: "최근에 관심을 갖게 된 직업이나 산업 분야가 있으신가요?"
  },
  {
    greeting: "안녕하세요! 함께 미래를 설계해보는 데이토리예요. 📈",
    question: "일과 삶의 균형에서 어떤 부분을 가장 중요하게 생각하시나요?"
  },
  {
    greeting: "반갑습니다! 진로 고민 해결사 데이토리입니다. 💪",
    question: "현재 진로나 취업 준비에서 가장 어려운 점이나 막막한 부분이 있다면 무엇인가요?"
  }
];

// 시간대별 맞춤 메시지
const getTimeBasedWelcome = () => {
  const hour = new Date().getHours();
  let timeGreeting = "";
  
  if (hour >= 5 && hour < 12) {
    timeGreeting = "좋은 아침이에요! ☀️";
  } else if (hour >= 12 && hour < 18) {
    timeGreeting = "좋은 오후예요! 🌤️";
  } else if (hour >= 18 && hour < 22) {
    timeGreeting = "좋은 저녁이에요! 🌆";
  } else {
    timeGreeting = "늦은 시간까지 고생이 많으세요! 🌙";
  }
  
  return timeGreeting;
};

// 사용자 유형별 맞춤 질문
const getUserTypeQuestions = () => {
  return [
    {
      type: "student",
      greeting: "학생이시군요! 진로 탐색의 중요한 시기네요. 📚",
      question: "전공이나 관심 분야와 관련해서 어떤 진로를 고려하고 계신가요?"
    },
    {
      type: "jobseeker",
      greeting: "취업 준비 중이시는군요! 응원합니다. 💼",
      question: "어떤 직무나 업계에 관심이 있으시고, 현재 어떤 준비를 하고 계신가요?"
    },
    {
      type: "career_change",
      greeting: "새로운 도전을 준비하고 계시는군요! 용기 있는 선택이에요. 🔄",
      question: "현재 하시는 일과 앞으로 도전하고 싶은 분야에 대해 알려주세요!"
    },
    {
      type: "general",
      greeting: "진로에 대해 함께 고민해보아요! 🤔",
      question: "현재 상황과 앞으로의 계획에 대해 편하게 이야기해주세요!"
    }
  ];
};

// 랜덤 환영 메시지 선택
const getRandomWelcomeMessage = () => {
  const randomIndex = Math.floor(Math.random() * welcomeMessages.length);
  const timeGreeting = getTimeBasedWelcome();
  const selectedMessage = welcomeMessages[randomIndex];
  
  return {
    fullMessage: `${timeGreeting}\n\n${selectedMessage.greeting}\n\n${selectedMessage.question}`,
    greeting: selectedMessage.greeting,
    question: selectedMessage.question,
    timeGreeting: timeGreeting
  };
};

// 특별한 날짜별 메시지 (선택사항)
const getSpecialDateMessage = () => {
  const today = new Date();
  const month = today.getMonth() + 1;
  const date = today.getDate();
  
  // 특별한 날짜들
  if (month === 1 && date === 1) {
    return "새해 복 많이 받으세요! 🎊 새로운 한 해, 새로운 진로 계획을 세워보는 건 어떨까요?";
  } else if (month === 3 && (date >= 1 && date <= 31)) {
    return "취업 시즌이네요! 📋 많은 분들이 새로운 시작을 준비하는 시기예요.";
  } else if (month === 9 && (date >= 1 && date <= 30)) {
    return "하반기 채용 시즌입니다! 💪 새로운 기회를 찾아보는 건 어떨까요?";
  }
  
  return null;
};

// 메인 환영 메시지 생성 함수
const generateWelcomeMessage = (userInfo = null) => {
  const specialMessage = getSpecialDateMessage();
  const welcomeData = getRandomWelcomeMessage();
  
  let finalMessage = welcomeData.fullMessage;
  
  // 특별한 날짜 메시지가 있으면 추가
  if (specialMessage) {
    finalMessage = `${specialMessage}\n\n${finalMessage}`;
  }
  
  // 사용자 정보가 있으면 개인화
  if (userInfo && userInfo.name) {
    finalMessage = finalMessage.replace("안녕하세요!", `안녕하세요, ${userInfo.name}님!`);
  }
  
  return {
    message: finalMessage,
    type: 'welcome',
    timestamp: new Date().toISOString(),
    components: {
      timeGreeting: welcomeData.timeGreeting,
      greeting: welcomeData.greeting,
      question: welcomeData.question,
      specialMessage: specialMessage
    }
  };
};

// 후속 질문 생성 (대화가 막힐 때 사용)
const generateFollowUpQuestions = () => {
  const followUps = [
    "혹시 다른 궁금한 점이 있으시거나, 더 자세히 알고 싶은 분야가 있나요?",
    "지금까지 이야기한 내용 중에서 더 깊이 탐구해보고 싶은 부분이 있으신가요?",
    "진로 결정에 있어서 가장 중요하게 생각하는 요소는 무엇인가요?",
    "현재 가장 큰 고민이나 해결하고 싶은 문제가 있다면 무엇인가요?",
    "앞으로의 계획이나 목표에 대해 더 구체적으로 이야기해볼까요?",
    "혹시 진로 선택에 영향을 주는 특별한 상황이나 조건이 있으신가요?",
    "관심 있는 분야의 전문가나 멘토를 만나본 경험이 있으신가요?",
    "진로 탐색 과정에서 가장 도움이 되었던 경험이나 정보는 무엇이었나요?"
  ];
  
  const randomIndex = Math.floor(Math.random() * followUps.length);
  return followUps[randomIndex];
};

module.exports = {
  generateWelcomeMessage,
  getRandomWelcomeMessage,
  getUserTypeQuestions,
  generateFollowUpQuestions,
  getTimeBasedWelcome,
  getSpecialDateMessage
};
