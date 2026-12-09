import { getCurrentUser, logoutUser } from "../services/authService";
import { useEffect, useState } from "react";
import { AuthContext } from "./authContextValue";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      localStorage.removeItem("user");
      return null;
    }
  });

  const [isAuthReady, setIsAuthReady] = useState(false);

  // Kiểm tra Token với Backend khi tải hoặc làm mới trang.
  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      if (!token) {
        if (active) {
          setIsAuthReady(true);
        }
        return;
      }

      try {
        const result = await getCurrentUser(token);

        if (!active) return;

        setUser(result.user);
        localStorage.setItem("user", JSON.stringify(result.user));
      } catch {
        if (!active) return;

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setToken(null);
        setUser(null);
      } finally {
        if (active) {
          setIsAuthReady(true);
        }
      }
    };

    verifySession();

    return () => {
      active = false;
    };
  }, [token]);

  // Lưu thông tin người dùng sau khi đăng nhập thành công.
  const login = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
    setIsAuthReady(true);
  };

  // Cập nhật thông tin người dùng trong phiên hiện tại (ví dụ sau khi sửa hồ sơ).
  const updateUser = (nextUser) => {
    localStorage.setItem("user", JSON.stringify(nextUser));
    setUser(nextUser);
  };

  // Đăng xuất và xóa dữ liệu phiên đăng nhập.
  const logout = async () => {
    const currentToken = token;

    try {
      if (currentToken) {
        await logoutUser(currentToken);
      }
    } catch (error) {
      // Vẫn đăng xuất ở trình duyệt nếu Backend không phản hồi.
      console.error("Logout request failed:", error.message);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      setToken(null);
      setUser(null);
      setIsAuthReady(true);
    }
  };

  const value = {
    token,
    user,
    login,
    logout,
    updateUser,
    isAuthReady,
    isLoggedIn: Boolean(token && user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
