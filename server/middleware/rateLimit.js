// Giới hạn số lần gọi API trong một khoảng thời gian.
// Dữ liệu lưu trong bộ nhớ của tiến trình: phù hợp khi chạy một server (đồ án/demo).
// Nếu triển khai nhiều server, hãy thay bằng kho lưu chung (ví dụ Redis).
const rateLimit = ({
  windowMs,
  max,
  key = (req) => req.ip,
  // true: chỉ tính các request thất bại (status >= 400) và xóa bộ đếm khi thành công.
  // Phù hợp với đăng nhập: gõ sai mật khẩu quá nhiều lần mới bị khóa tạm.
  countOnlyFailures = false,
  message = "Bạn thao tác quá nhiều lần.",
}) => {
  const entries = new Map();

  // Dọn các bộ đếm đã hết hạn để Map không phình to.
  const cleaner = setInterval(
    () => {
      const now = Date.now();
      for (const [id, entry] of entries) {
        if (entry.resetAt <= now) entries.delete(id);
      }
    },
    Math.min(windowMs, 60_000),
  );
  cleaner.unref();

  return (req, res, next) => {
    if (process.env.RATE_LIMIT_DISABLED === "true") return next();

    const id = String(key(req) ?? req.ip);
    const now = Date.now();
    let entry = entries.get(id);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      entries.set(id, entry);
    }

    if (entry.count >= max) {
      const seconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.set("Retry-After", String(seconds));
      return res.status(429).json({
        message: `${message} Vui lòng thử lại sau ${Math.ceil(seconds / 60)} phút.`,
      });
    }

    if (countOnlyFailures) {
      res.on("finish", () => {
        if (res.statusCode >= 400) entry.count += 1;
        else if (res.statusCode < 400) entries.delete(id);
      });
    } else {
      entry.count += 1;
    }
    next();
  };
};

module.exports = rateLimit;
