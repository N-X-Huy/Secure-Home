const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const request = async (path, token, method, body) => {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Đã xảy ra lỗi. Vui lòng thử lại.");
  }
  return data;
};

// Cập nhật họ tên, số điện thoại, địa chỉ mặc định.
export const updateProfile = (profile, token) =>
  request("/auth/me", token, "PATCH", profile);

// Đổi mật khẩu. Server trả về token mới cho phiên hiện tại.
export const changePassword = (passwords, token) =>
  request("/auth/me/password", token, "PATCH", passwords);
