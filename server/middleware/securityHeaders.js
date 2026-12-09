// Một số header bảo mật cơ bản cho API (thay cho thư viện bên ngoài).
const securityHeaders = (req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
  });
  next();
};

module.exports = securityHeaders;
