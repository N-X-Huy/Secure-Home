import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { cancelMyOrder, getMyOrder } from "../services/cartService";
import { formatPrice } from "../services/formatPrice";
import StoreImage from "../components/StoreImage";
import { getOrderItemImage } from "../services/productImages";

const statuses = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang chuẩn bị",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
  DELIVERY_FAILED: "Giao thất bại",
  RETURN_PENDING: "Chờ nhận lại",
  RETURNED: "Đã nhận lại",
};

const formatTime = (value) =>
  new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

// Các mốc của đơn: đặt hàng, rồi từng lần đổi trạng thái.
function OrderTimeline({ order }) {
  const steps = [
    { key: "created", label: "Đặt hàng thành công", at: order.createdAt },
    ...(order.timeline || []).map((step, index) => ({
      key: `${step.to}-${index}`,
      label: statuses[step.to] || step.to,
      at: step.at,
    })),
  ];
  return (
    <ol className="order-timeline" aria-label="Tiến trình đơn hàng">
      {steps.map((step, index) => (
        <li
          key={step.key}
          className={index === steps.length - 1 ? "is-current" : ""}
        >
          <strong>{step.label}</strong>
          <time dateTime={step.at}>{formatTime(step.at)}</time>
        </li>
      ))}
    </ol>
  );
}

function CancelOrder({ orderId, token, onCancelled }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleCancel(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { order } = await cancelMyOrder(orderId, reason.trim(), token);
      onCancelled(order);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-outline order-cancel-trigger"
        onClick={() => setOpen(true)}
      >
        Hủy đơn hàng
      </button>
    );
  }
  return (
    <form className="order-cancel" onSubmit={handleCancel}>
      <p>
        Đơn chưa được xác nhận nên bạn có thể hủy. Hàng sẽ được trả lại kho.
      </p>
      <label>
        Lý do (không bắt buộc)
        <textarea
          rows="2"
          maxLength="300"
          value={reason}
          disabled={busy}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      {error && (
        <p className="form-message error" role="alert">
          {error}
        </p>
      )}
      <div className="order-cancel__actions">
        <button type="submit" className="btn btn-danger" disabled={busy}>
          {busy ? "Đang hủy…" : "Xác nhận hủy đơn"}
        </button>
        <button
          type="button"
          className="text-button"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          Giữ đơn
        </button>
      </div>
    </form>
  );
}

function OrderSuccess({ confirmation = false }) {
  const { id } = useParams();
  const { token } = useAuth();
  const [result, setResult] = useState(null);
  const current = result?.id === id && result?.token === token ? result : null;

  useEffect(() => {
    if (!id) return;
    let active = true;
    getMyOrder(id, token)
      .then(({ order }) => {
        if (active) setResult({ id, token, order });
      })
      .catch((error) => {
        if (active) setResult({ id, token, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [id, token]);

  const order = current?.order;
  const showConfirmation =
    confirmation && order && order.status !== "CANCELLED";
  return (
    <main className="workspace-page storefront">
      <div className="container">
        <div className="page-heading">
          <Link to="/account">← Lịch sử đơn hàng</Link>
          <h1>
            {showConfirmation ? "Đặt hàng thành công" : "Chi tiết đơn hàng"}
          </h1>
          {order && (
            <p>
              {order.orderCode} ·{" "}
              <span
                className={`order-status status-${order.status.toLowerCase()}`}
              >
                {statuses[order.status] || order.status}
              </span>
            </p>
          )}
        </div>
        {showConfirmation && (
          <p className="order-confirmation" role="status">
            Đơn của bạn đã được tiếp nhận. Bạn có thể theo dõi tiến độ trong
            lịch sử đơn hàng.
          </p>
        )}
        {!id && <p>Chưa có mã đơn để xác nhận.</p>}
        {id && !current && <p role="status">Đang tải đơn hàng…</p>}
        {current?.error && (
          <p className="form-message error" role="alert">
            {current.error}
          </p>
        )}
        {order && (
          <div className="checkout-layout order-detail">
            <section className="checkout-form">
              <h2>Sản phẩm đã đặt</h2>
              {order.items.map((item, index) => (
                <div className="order-detail-line" key={index}>
                  <div className="order-line-product">
                    <StoreImage
                      src={getOrderItemImage(item)}
                      alt=""
                      width={64}
                      height={48}
                      className="order-product-image"
                    />
                    <div>
                      <strong>{item.name}</strong>
                      <p>
                        {item.sku} · {formatPrice(item.unitPrice)} ×{" "}
                        {item.quantity}
                      </p>
                    </div>
                  </div>
                  <strong>{formatPrice(item.lineTotal)}</strong>
                </div>
              ))}
              <h2>Giao đến</h2>
              <p>
                {order.customer.name} · {order.customer.phone}
              </p>
              <p>{order.customer.address}</p>
              {order.customer.note && <p>{order.customer.note}</p>}
              <h2>Tiến trình đơn hàng</h2>
              <OrderTimeline order={order} />
            </section>
            <aside className="cart-summary">
              <h2>Thanh toán khi nhận hàng</h2>
              <div>
                <span>Tiền hàng</span>
                <strong>{formatPrice(order.subtotal)}</strong>
              </div>
              <div>
                <span>Phí giao hàng</span>
                <strong>{formatPrice(order.shippingFee)}</strong>
              </div>
              <div className="cart-total">
                <span>Tổng COD</span>
                <strong>{formatPrice(order.total)}</strong>
              </div>
              {order.canCancel && (
                <CancelOrder
                  orderId={order._id}
                  token={token}
                  onCancelled={(updated) =>
                    setResult({ id, token, order: updated })
                  }
                />
              )}
              <Link className="btn btn-primary" to="/products">
                Tiếp tục mua sắm
              </Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
export default OrderSuccess;
