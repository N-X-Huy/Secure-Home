import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useMatch,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { getCart } from "../services/cartService";
import {
  CartIcon,
  ChevronDownIcon,
  CloseIcon,
  MenuIcon,
  SearchIcon,
  ShieldIcon,
  UserIcon,
} from "./Icons";

const NAV_ITEMS = [
  { to: "/", label: "Trang chủ", end: true },
  { to: "/products", label: "Sản phẩm" },
  { to: "/about", label: "Giới thiệu" },
  { to: "/contact", label: "Liên hệ" },
];

/* ---------- Header khu vực nhân viên / quản trị (giữ nguyên như cũ) ---------- */
function StaffHeader() {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const catalogPage = location.pathname === "/products";
  const initialSearch = catalogPage
    ? new URLSearchParams(location.search).get("search") || ""
    : "";

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const workspacePath = user?.role === "customer" ? "/account" : "/staff";

  return (
    <header className="header">
      <div className="container">
        <div className="header-top">
          <div className="logo">
            <Link to="/">
              <h2>SECURE HOME</h2>
              <span>Smart Security Solutions</span>
            </Link>
          </div>

          <form
            className="search-box"
            onSubmit={(event) => {
              event.preventDefault();
              const term = new FormData(event.currentTarget)
                .get("search")
                .trim();
              const query = new URLSearchParams(
                catalogPage ? location.search : "",
              );
              query.delete("page");
              if (term) query.set("search", term);
              else query.delete("search");
              navigate({ pathname: "/products", search: query.toString() });
            }}
          >
            <input
              type="search"
              aria-label="Tìm kiếm thiết bị"
              placeholder="Tìm kiếm thiết bị an ninh..."
              key={initialSearch}
              name="search"
              defaultValue={initialSearch}
            />
            <button type="submit">Tìm kiếm</button>
          </form>

          <div className="header-actions">
            {isLoggedIn ? (
              <>
                <Link to="/profile" className="user-greeting">
                  Xin chào, {user.name}
                </Link>
                <Link to={workspacePath}>
                  {user.role === "customer" ? "Đơn hàng" : "Khu vực của tôi"}
                </Link>
                <button
                  type="button"
                  className="logout-button"
                  onClick={handleLogout}
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link to="/login">Đăng nhập</Link>
                <Link to="/register">Đăng ký</Link>
              </>
            )}
            {isLoggedIn && user?.role === "customer" && (
              <Link to="/cart" className="header-cart-link">
                Giỏ hàng
              </Link>
            )}
          </div>
        </div>
      </div>

      <nav className="navbar" aria-label="Điều hướng chính">
        <div className="container">
          <NavLink to="/" end>
            Trang chủ
          </NavLink>
          <NavLink to="/products">Sản phẩm</NavLink>
          <Link to="/products">Giải pháp an ninh</Link>
        </div>
      </nav>
    </header>
  );
}

/* ---------- Header cửa hàng (giao diện mới) ---------- */
function ShopHeader() {
  const { user, token, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [cartTotal, setCartTotal] = useState(0);
  const userMenuRef = useRef(null);

  const canUseCart = isLoggedIn && user?.role === "customer";
  const cartCount = canUseCart ? cartTotal : 0;
  const workspacePath = user?.role === "customer" ? "/account" : "/staff";
  const initialSearch =
    location.pathname === "/products"
      ? new URLSearchParams(location.search).get("search") || ""
      : "";

  // Số lượng giỏ hàng: tải lại khi đổi trang hoặc khi giỏ hàng thay đổi.
  useEffect(() => {
    if (!canUseCart || !token) return undefined;
    let active = true;
    const load = () =>
      getCart(token)
        .then(({ cart }) => {
          if (active) setCartTotal(cart?.items?.length || 0);
        })
        .catch(() => {});
    load();
    window.addEventListener("cart:changed", load);
    return () => {
      active = false;
      window.removeEventListener("cart:changed", load);
    };
  }, [canUseCart, token, location.pathname]);

  // Đóng menu người dùng khi bấm ra ngoài hoặc nhấn Escape.
  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const close = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") return;
      if (
        event.type === "mousedown" &&
        userMenuRef.current?.contains(event.target)
      )
        return;
      setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [userMenuOpen]);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate("/", { replace: true });
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const term = new FormData(event.currentTarget).get("search").trim();
    const query = new URLSearchParams();
    if (term) query.set("search", term);
    setSearchOpen(false);
    setMenuOpen(false);
    navigate({ pathname: "/products", search: query.toString() });
  };

  return (
    <header className="sh-header">
      <div className="sh-header__bar">
        <Link to="/" className="sh-logo" onClick={() => setMenuOpen(false)}>
          <ShieldIcon size={26} />
          <span>SecureHome</span>
        </Link>

        {searchOpen ? (
          <form className="sh-search" role="search" onSubmit={handleSearch}>
            <SearchIcon size={18} />
            <input
              type="search"
              name="search"
              autoFocus
              defaultValue={initialSearch}
              placeholder="Tìm kiếm thiết bị an ninh..."
              aria-label="Tìm kiếm thiết bị"
              onKeyDown={(event) =>
                event.key === "Escape" && setSearchOpen(false)
              }
            />
            <button
              type="button"
              className="sh-search__close"
              aria-label="Đóng tìm kiếm"
              onClick={() => setSearchOpen(false)}
            >
              <CloseIcon size={18} />
            </button>
          </form>
        ) : (
          <nav
            className={`sh-nav${menuOpen ? " is-open" : ""}`}
            aria-label="Điều hướng chính"
          >
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="sh-actions">
          {!searchOpen && (
            <button
              type="button"
              className="sh-icon-btn"
              aria-label="Tìm kiếm"
              onClick={() => setSearchOpen(true)}
            >
              <SearchIcon size={21} />
            </button>
          )}

          {(!isLoggedIn || user?.role === "customer") && (
            <Link
              to="/cart"
              className="sh-icon-btn"
              aria-label={
                cartCount ? `Giỏ hàng, ${cartCount} sản phẩm` : "Giỏ hàng"
              }
            >
              <CartIcon size={21} />
              {cartCount > 0 && (
                <span className="sh-badge">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
          )}

          {isLoggedIn ? (
            <div className="sh-user" ref={userMenuRef}>
              <button
                type="button"
                className="sh-user__button"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                onClick={() => setUserMenuOpen((open) => !open)}
              >
                <span className="sh-user__avatar" aria-hidden="true">
                  {(user.name || "?").trim().charAt(0).toUpperCase()}
                </span>
                <span className="sh-user__name">{user.name}</span>
                <ChevronDownIcon size={16} />
              </button>
              {userMenuOpen && (
                <div className="sh-user__menu" role="menu">
                  <Link
                    role="menuitem"
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    Hồ sơ của tôi
                  </Link>
                  <Link
                    role="menuitem"
                    to={workspacePath}
                    onClick={() => setUserMenuOpen(false)}
                  >
                    {user.role === "customer"
                      ? "Đơn hàng của tôi"
                      : "Khu vực của tôi"}
                  </Link>
                  <button type="button" role="menuitem" onClick={handleLogout}>
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="sh-login">
              <UserIcon size={16} />
              <span>Đăng nhập</span>
            </Link>
          )}

          <button
            type="button"
            className="sh-icon-btn sh-menu-toggle"
            aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={menuOpen}
            onClick={() => {
              setSearchOpen(false);
              setMenuOpen((open) => !open);
            }}
          >
            {menuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Header() {
  const staffPage = useMatch("/staff/*");
  return staffPage ? <StaffHeader /> : <ShopHeader />;
}

export default Header;
