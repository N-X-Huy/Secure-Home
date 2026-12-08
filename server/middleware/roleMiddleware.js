// khai báo hàm authorize
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    //Kiểm tra người dùng đã đăng nhập chưa
    if (!req.user) {
      return res.status(401).json({
        message: "Bạn cần đăng nhập để thực hiện thao tác này.",
      });
    }

    // Kiểm tra vai trò của người dùng
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Bạn không có quyền truy cập chức năng này.",
      });
    }

    next();
  };
};

module.exports = authorize;
