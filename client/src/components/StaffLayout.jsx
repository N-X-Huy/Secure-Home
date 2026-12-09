import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import "../pages/StaffDashboard.css";

export default function StaffLayout({ title, reload, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="staff-shell">
      <aside className="staff-sidebar">
        <Link to="/staff" className="staff-logo">
          Secure Home
        </Link>
        <nav aria-label="Điều hướng nhân sự">
          <NavLink to="/staff" end>
            Tổng quan
          </NavLink>
          <NavLink to="/staff/orders">Đơn hàng và COD</NavLink>
          <NavLink to="/staff/products">Sản phẩm</NavLink>
          <NavLink to="/staff/catalog">Danh mục và thương hiệu</NavLink>
          <NavLink to="/staff/inventory">Tồn kho</NavLink>
          {user.role === "admin" && (
            <>
              <NavLink to="/staff/reports">Báo cáo</NavLink>
              <NavLink to="/staff/employees">Nhân viên</NavLink>
              <NavLink to="/staff/settings">Cài đặt</NavLink>
            </>
          )}
          <Link to="/">Về cửa hàng</Link>
        </nav>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate("/login", { replace: true });
          }}
        >
          Đăng xuất
        </button>
      </aside>
      <main className="staff-main">
        <header className="staff-heading">
          <div>
            <h1>{title}</h1>
            <p>
              {user.name} ·{" "}
              {user.role === "admin" ? "Quản trị viên" : "Nhân viên"}
            </p>
          </div>
          <button type="button" onClick={reload}>
            Tải lại
          </button>
        </header>
        {children}
      </main>
    </div>
  );
}
