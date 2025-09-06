const pool = require('../database/db');

/**
 * 시스템 로그 기록 유틸리티
 */
class Logger {
  /**
   * 로그 기록
   * @param {string} level - 로그 레벨 (info, warning, error, success)
   * @param {string} message - 로그 메시지
   * @param {object} details - 추가 세부 정보
   * @param {string} userId - 사용자 ID (선택사항)
   * @param {string} ipAddress - IP 주소 (선택사항)
   * @param {string} userAgent - User Agent (선택사항)
   */
  static async log(level, message, details = null, userId = null, ipAddress = null, userAgent = null) {
    try {
      await pool.query(`
        INSERT INTO system_logs (level, message, details, user_id, ip_address, user_agent)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [
        level,
        message,
        details ? JSON.stringify(details) : null,
        userId,
        ipAddress,
        userAgent
      ]);
      
      console.log(`[${level.toUpperCase()}] ${message}`, details || '');
    } catch (error) {
      console.error('로그 기록 실패:', error);
    }
  }

  /**
   * 정보 로그
   */
  static async info(message, details = null, userId = null, req = null) {
    const ipAddress = req?.ip || req?.connection?.remoteAddress;
    const userAgent = req?.get('User-Agent');
    await this.log('info', message, details, userId, ipAddress, userAgent);
  }

  /**
   * 성공 로그
   */
  static async success(message, details = null, userId = null, req = null) {
    const ipAddress = req?.ip || req?.connection?.remoteAddress;
    const userAgent = req?.get('User-Agent');
    await this.log('success', message, details, userId, ipAddress, userAgent);
  }

  /**
   * 경고 로그
   */
  static async warning(message, details = null, userId = null, req = null) {
    const ipAddress = req?.ip || req?.connection?.remoteAddress;
    const userAgent = req?.get('User-Agent');
    await this.log('warning', message, details, userId, ipAddress, userAgent);
  }

  /**
   * 오류 로그
   */
  static async error(message, details = null, userId = null, req = null) {
    const ipAddress = req?.ip || req?.connection?.remoteAddress;
    const userAgent = req?.get('User-Agent');
    await this.log('error', message, details, userId, ipAddress, userAgent);
  }

  /**
   * 사용자 활동 로그
   */
  static async userActivity(userId, action, details = null, req = null) {
    const message = `사용자 활동: ${action}`;
    await this.info(message, { action, ...details }, userId, req);
  }

  /**
   * 관리자 활동 로그
   */
  static async adminActivity(userId, action, details = null, req = null) {
    const message = `관리자 활동: ${action}`;
    await this.info(message, { action, admin: true, ...details }, userId, req);
  }

  /**
   * 시스템 이벤트 로그
   */
  static async systemEvent(event, details = null) {
    const message = `시스템 이벤트: ${event}`;
    await this.info(message, { event, system: true, ...details }, 'system');
  }
}

module.exports = Logger;
