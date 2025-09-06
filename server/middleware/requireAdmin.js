const requireAdmin = (req, res, next) => {
  // 인증 미들웨어가 먼저 실행되어야 함
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: '인증이 필요합니다.'
    });
  }

  // 관리자 권한 확인
  if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
    return res.status(403).json({
      success: false,
      message: '관리자 권한이 필요합니다.'
    });
  }

  next();
};

module.exports = requireAdmin;
