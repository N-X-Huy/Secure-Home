import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { getMyOrder } from "../services/cartService";
import { formatPrice } from "../services/formatPrice";
import StoreImage from "../components/StoreImage";
import { getOrderItemImage } from "../services/productImages";

const statuses = {
  PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", PROCESSING: "Đang chuẩn bị",
  SHIPPING: "Đang giao", DELIVERED: "Đã giao", CANCELLED: "Đã hủy",
  DELIVERY_FAILED: "Giao thất bại", RETURN_PENDING: "Chờ nhận lại", RETURNED: "Đã nhận lại",
};

function OrderSuccess({ confirmation = false }) {
  const { id } = useParams();
  const { token } = useAuth();
  const [result, setResult] = useState(null);
  const current = result?.id === id && result?.token === token ? result : null;

  useEffect(() => {
    if (!id) return;
    let active = true;
    getMyOrder(id, token)
      .then(({ order }) => { if (active) setResult({ id, token, order }); })
      .catch((error) => { if (active) setResult({ id, token, error: error.message }); });
    return () => { active = false; };
  }, [id, token]);

  const order = current?.order;
  return (
    <main className="workspace-page storefront">
      <div className="container">
        <div className="page-heading">
          <Link to="/account">← Lịch sử đơn hàng</Link>
          <h1>{confirmation && order ? "Đặt hàng thành công" : "Chi tiết đơn hàng"}</h1>
          {order && <p>{order.orderCode} · {statuses[order.status] || order.status}</p>}
        </div>
        {confirmation && order && (
          <p className="order-confirmation" role="status">
            Đơn của bạn đã được tiếp nhận. Bạn có thể theo dõi tiến độ trong lịch sử đơn hàng.
          </p>
        )}
        {!id && <p>Chưa có mã đơn để xác nhận.</p>}
        {id && !current && <p role="status">Đang tải đơn hàng…</p>}
        {current?.error && <p className="form-message error" role="alert">{current.error}</p>}
        {order && (
          <div className="checkout-layout order-detail">
            <section className="checkout-form">
              <h2>Sản phẩm đã đặt</h2>
              {order.items.map((item, index) => (
                <div className="order-detail-line" key={index}>
                  <div className="order-line-product">
                    <StoreImage src={getOrderItemImage(item)} alt="" width={64} height={48} className="order-product-image" />
                    <div><strong>{item.name}</strong><p>{item.sku} · {formatPrice(item.unitPrice)} × {item.quantity}</p></div>
                  </div>
                  <strong>{formatPrice(item.lineTotal)}</strong>
                </div>
              ))}
              <h2>Giao đến</h2>
              <p>{order.customer.name} · {order.customer.phone}</p>
              <p>{order.customer.address}</p>
              {order.customer.note && <p>{order.customer.note}</p>}
            </section>
            <aside className="cart-summary">
              <h2>Thanh toán khi nhận hàng</h2>
              <div><span>Tiền hàng</span><strong>{formatPrice(order.subtotal)}</strong></div>
              <div><span>Phí giao hàng</span><strong>{formatPrice(order.shippingFee)}</strong></div>
              <div className="cart-total"><span>Tổng COD</span><strong>{formatPrice(order.total)}</strong></div>
              <Link className="btn btn-primary" to="/products">Tiếp tục mua sắm</Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
export default OrderSuccess;
