class EmbeddingService {
  constructor() {
    this.enabled = false; // 일시적으로 비활성화
    console.log('Embedding Service initialized (disabled)');
  }

  async createEmbedding(text) {
    console.log('Embedding creation called but disabled');
    // 임베딩 비활성화 상태에서는 null 반환
    return null;
  }

  async storeEmbedding(text, metadata) {
    // console.log('Embedding storage called but disabled'); // 로그 제거
    return null;
  }

  async searchSimilar(queryEmbedding, topK = 5) {
    console.log('Similarity search called but disabled');
    return [];
  }

  async isEnabled() {
    return this.enabled;
  }

  enable() {
    this.enabled = true;
    console.log('Embedding Service enabled');
  }

  disable() {
    this.enabled = false;
    console.log('Embedding Service disabled');
  }
}

module.exports = EmbeddingService;
