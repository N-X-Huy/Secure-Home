import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import {
  checkout,
  getCheckoutQuote,
  getCheckoutStatus,
} from "../services/cartService";
import { formatPrice } from "../services/formatPrice";

function Checkout() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const storageKey = `secure-home.checkout.${user.id || user._id}`;
  const [key, setKey] = useState(() => localStorage.getItem(storageKey));
  const [checking, setChecking] = useState(Boolean(key));
  const [quoted, setQuoted] = useState(null);
  const [refresh, setRefresh] = useState(0);
  // Điền sẵn từ hồ sơ khách hàng (nếu đã lưu); vẫn có thể sửa cho từng đơn.
  const [form, setForm] = useState({
    name: user.name || "",
    phone: user.phone || "",
    address: user.address || "",
    note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [quoteError, setQuoteError] = useState("");

  useEffect(() => {
    let active = true;
    getCheckoutQuote(token)
      .then((quote) => {
        if (active) {
          setQuoted(quote);
          setQuoteError("");
        }
      })
      .catch((error) => {
        if (active) {
          setQuoted(null);
          setQuoteError(error.message);
        }
      });
    return () => {
      active = false;
    };
  }, [token, refresh]);

  useEffect(() => {
    if (!key || !checking || submitting) return;
    let active = true;
    let timer;
    async function poll() {
      try {
        const result = await getCheckoutStatus(key, token);
        if (!active) return;
        if (result.state === "pending") {
          timer = setTimeout(poll, 2000);
          return;
        }
        localStorage.removeItem(storageKey);
        setKey(null);
        setChecking(false);
        if (result.order) {
          navigate(`/order-success/${result.order._id}`, { replace: true });
        } else {
          setError(result.message);
          setRefresh((value) => value + 1);
        }
      } catch (error) {
        if (!active) return;
        if (error.status === 404) {
          setChecking(false);
          setError(
            "Chưa tìm thấy yêu cầu. Bạn có thể gửi lại để tiếp tục cùng lần đặt.",
          );
        } else {
          timer = setTimeout(poll, 2500);
        }
      }
    }
    timer = setTimeout(poll, 600);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, checking, submitting, token, storageKey, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!quoted || submitting || checking) return;
    const requestKey = key || crypto.randomUUID();
    localStorage.setItem(storageKey, requestKey);
    setKey(requestKey);
    setSubmitting(true);
    setError("");
    try {
      const result = await checkout(
        { ...form, key: requestKey, quote: quoted.quote },
        token,
      );
      if (result.state === "pending") {
        setChecking(true);
      } else {
        localStorage.removeItem(storageKey);
        setKey(null);
        if (result.order) {
          navigate(`/order-success/${result.order._id}`, { replace: true });
        } else {
          setError(result.message);
          setQuoted(null);
          setRefresh((value) => value + 1);
        }
      }
    } catch (error) {
      if (error.status === 400 || error.status === 409) {
        localStorage.removeItem(storageKey);
        setKey(null);
        setError(error.message);
        setQuoted(null);
        setRefresh((value) => value + 1);
      } else {
        setChecking(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="workspace-page checkout-page storefront">
      <div className="container">
        <div className="page-heading">
          <Link to="/cart">← Giỏ hàng</Link>
          <h1>Xác nhận đặt hàng</h1>
          <p>Kiểm tra thông tin giao hàng và tổng tiền trước khi đặt.</p>
        </div>
        {checking && (
          <p className="checkout-notice" role="status">
            Đang xác nhận kết quả đặt hàng. Bạn có thể quay lại trang này để
            kiểm tra.
          </p>
        )}
        {error && (
          <p className="form-message error" role="alert">
            {error}
          </p>
        )}
        {quoteError && (
          <div className="checkout-notice" role="alert">
            <p>{quoteError}</p>
            <Link to="/cart">Kiểm tra giỏ hàng</Link>
            <button
              type="button"
              className="text-button"
              onClick={() => setRefresh((value) => value + 1)}
            >
              Tải lại báo giá
            </button>
          </div>
        )}
        {!quoted && !quoteError && !checking && (
          <p role="status">Đang tải báo giá…</p>
        )}
        {quoted && (
          <div className="checkout-layout">
            <form className="checkout-form" onSubmit={handleSubmit}>
              <h2>Thông tin người nhận</h2>
              {!user.phone && !user.address && (
                <p className="form-hint">
                  Mẹo: lưu số điện thoại và địa chỉ trong{" "}
                  <Link to="/profile">Hồ sơ</Link> để lần sau được điền sẵn.
                </p>
              )}
              <label>
                Họ và tên
                <input
                  required
                  maxLength="100"
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label>
                Số điện thoại
                <input
                  required
                  type="tel"
                  maxLength="20"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </label>
              <label>
                Địa chỉ nhận hàng
                <textarea
                  required
                  maxLength="500"
                  rows="3"
                  autoComplete="street-address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                />
              </label>
              <label>
                Ghi chú
                <textarea
                  maxLength="1000"
                  rows="2"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </label>
              <button
                className="btn btn-primary"
                type="submit"
                disabled={submitting || checking}
              >
                {submitting || checking
                  ? "Đang xác nhận…"
                  : "Xác nhận đặt hàng"}
              </button>
            </form>
            <aside className="cart-summary checkout-summary">
              <h2>Tóm tắt đơn hàng</h2>
              <p className="cod-label">Thanh toán khi nhận hàng (COD)</p>
              {quoted.items.map((item, index) => (
                <div className="checkout-line" key={index}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>{formatPrice(item.lineTotal)}</strong>
                </div>
              ))}
              <div>
                <span>Tiền hàng</span>
                <strong>{formatPrice(quoted.subtotal)}</strong>
              </div>
              <div>
                <span>Phí giao hàng</span>
                <strong>{formatPrice(quoted.shippingFee)}</strong>
              </div>
              <div className="cart-total">
                <span>Tổng COD</span>
                <strong>{formatPrice(quoted.total)}</strong>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
export default Checkout;
