import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import StoreImage from "../components/StoreImage";
import { getProductImages } from "../services/productImages";
import {
  getCart,
  getShippingFee,
  updateCartItem,
  removeCartItem,
} from "../services/cartService";

import { formatPrice } from "../services/formatPrice";

function Cart() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [shippingFee, setShippingFee] = useState(null);

  // Tải giỏ hàng khi component được hiển thị hoặc Token thay đổi.
  useEffect(() => {
    let active = true;
    getShippingFee()
      .then(({ fee }) => { if (active) setShippingFee(fee); })
      .catch(() => { if (active) setShippingFee(null); });

    getCart(token)
      .then((result) => {
        if (!active) return;

        setCart(result.cart || { items: [] });
        setError("");
      })
      .catch((err) => {
        if (!active) return;

        setError(err.message || "Không thể tải giỏ hàng.");
        setCart({ items: [] });
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  // Tính tổng tiền sản phẩm trong giỏ hàng.
  const subtotal = useMemo(
    () =>
      (cart.items || []).reduce((sum, item) => {
        const product = item.product;

        if (!product) return sum;

        const price =
          product.salePrice && product.salePrice < product.price
            ? product.salePrice
            : product.price;

        return sum + price * item.quantity;
      }, 0),
    [cart.items],
  );

  // Cập nhật số lượng sản phẩm.
  const changeQuantity = async (item, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;

    try {
      setBusyId(item._id);

      const result = await updateCartItem(item._id, quantity, token);

      setCart(result.cart);
      setError("");
    } catch (err) {
      setError(err.message || "Không thể cập nhật số lượng sản phẩm.");
    } finally {
      setBusyId("");
    }
  };

  // Xóa sản phẩm khỏi giỏ hàng.
  const removeItem = async (itemId) => {
    try {
      setBusyId(itemId);

      const result = await removeCartItem(itemId, token);

      setCart(result.cart);
      setError("");
    } catch (err) {
      setError(err.message || "Không thể xóa sản phẩm.");
    } finally {
      setBusyId("");
    }
  };

  if (loading) {
    return (
      <main className="workspace-page">
        <div className="container">
          <p>Đang tải giỏ hàng...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="workspace-page cart-page storefront">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">YOUR SHOPPING CART</span>
          <h1>Giỏ hàng</h1>
          <p>Kiểm tra sản phẩm trước khi tiến hành đặt hàng.</p>
        </div>

        {error && (
          <p className="form-message error" role="alert">
            {error}
          </p>
        )}

        {cart.items.length === 0 ? (
          <section className="empty-state">
            <h2>Giỏ hàng của bạn đang trống</h2>
            <p>Hãy khám phá các thiết bị an ninh của Secure Home.</p>

            <Link className="btn btn-primary" to="/products">
              Tiếp tục mua sắm
            </Link>
          </section>
        ) : (
          <div className="cart-layout">
            <section className="cart-items">
              {cart.items.map((item) => {
                const product = item.product;

                if (!product) return (
                  <article className="checkout-notice" key={item._id}>
                    <p>Sản phẩm này không còn khả dụng.</p>
                    <button type="button" className="text-button danger-text" disabled={Boolean(busyId)} onClick={() => removeItem(item._id)}>Xóa khỏi giỏ</button>
                  </article>
                );

                const price =
                  product.salePrice && product.salePrice < product.price
                    ? product.salePrice
                    : product.price;

                return (
                  <article className="cart-item" key={item._id}>
                    <StoreImage
                      src={getProductImages(product)[0]?.url}
                      alt={product.name}
                    />

                    <div className="cart-item-info">
                      <Link to={`/products/${product._id}`}>
                        <h2>{product.name}</h2>
                      </Link>

                      <span className="cart-item-sku">Mã: {product.sku}</span>

                      <span>Đơn giá: {formatPrice(price)}</span>
                      <strong>Thành tiền: {formatPrice(price * item.quantity)}</strong>

                      {!product.isActive && (
                        <span className="stock-warning">
                          Sản phẩm đã ngừng kinh doanh
                        </span>
                      )}

                      {product.stock < item.quantity && (
                        <span className="stock-warning">
                          Kho hiện còn {product.stock}
                        </span>
                      )}
                    </div>

                    <div className="cart-item-controls">
                      <label htmlFor={`quantity-${item._id}`}>Số lượng</label>

                      <input
                        id={`quantity-${item._id}`}
                        type="number"
                        min="1"
                        max={product.stock}
                        value={item.quantity}
                        disabled={busyId === item._id}
                        onChange={(event) =>
                          changeQuantity(item, Number(event.target.value))
                        }
                      />

                      <button
                        type="button"
                        className="text-button danger-text"
                        disabled={busyId === item._id}
                        onClick={() => removeItem(item._id)}
                      >
                        Xóa
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="cart-summary">
              <h2>Tóm tắt đơn hàng</h2>

              <div>
                <span>Tạm tính</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <div>
                <span>Phí vận chuyển</span>
                <strong>{shippingFee === null ? "Tính khi đặt hàng" : formatPrice(shippingFee)}</strong>
              </div>

              <div className="cart-total">
                <span>{shippingFee === null ? "Tạm tính" : "Tổng dự kiến"}</span>
                <strong>{formatPrice(subtotal + (shippingFee ?? 0))}</strong>
              </div>

              <button
                className="btn btn-primary"
                type="button"
                onClick={() => navigate("/checkout")}
              >
                Tiến hành đặt hàng
              </button>

              <Link to="/products" className="continue-shopping">
                Tiếp tục mua sắm
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default Cart;
