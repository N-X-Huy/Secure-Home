import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { getMyOrders } from "../services/cartService";
import { formatPrice } from "../services/formatPrice";
import StoreImage from "../components/StoreImage";
import { getOrderItemImage } from "../services/productImages";
const statusNames = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPING: "Đang giao hàng",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
  DELIVERY_FAILED: "Giao thất bại",
  RETURN_PENDING: "Chờ nhận lại",
  RETURNED: "Đã nhận lại",
};

const FILTERS = [
  { key: "all", label: "Tất cả", statuses: null },
  {
    key: "active",
    label: "Đang xử lý",
    statuses: ["PENDING", "CONFIRMED", "PROCESSING"],
  },
  {
    key: "shipping",
    label: "Đang giao",
    statuses: ["SHIPPING", "DELIVERY_FAILED"],
  },
  { key: "delivered", label: "Đã giao", statuses: ["DELIVERED"] },
  {
    key: "closed",
    label: "Đã hủy / hoàn",
    statuses: ["CANCELLED", "RETURN_PENDING", "RETURNED"],
  },
];

function CustomerDashboard() {
  const { token, user } = useAuth();
  const [result, setResult] = useState(null);
  const [filter, setFilter] = useState("all");
  const current = result?.token === token ? result : null;
  const orders = current?.orders || [];
  const allowed = FILTERS.find((item) => item.key === filter)?.statuses;
  const visibleOrders = allowed
    ? orders.filter((order) => allowed.includes(order.status))
    : orders;

  useEffect(() => {
    let active = true;
    getMyOrders(token)
      .then((data) => {
        if (active) setResult({ token, orders: data.orders || [] });
      })
      .catch((error) => {
        if (active) setResult({ token, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="workspace-page storefront">
      <div className="container">
        <div className="page-heading">
          <h1>Xin chào, {user?.name}</h1>
          <p>Quản lý tài khoản và các đơn hàng thiết bị an ninh của bạn.</p>
        </div>
        <nav className="account-links" aria-label="Tài khoản khách hàng">
          <Link className="btn btn-outline" to="/profile">
            Hồ sơ cá nhân
          </Link>
          <Link className="btn btn-outline" to="/cart">
            Giỏ hàng
          </Link>
        </nav>

        <section className="order-history">
          <div className="section-heading-row">
            <div>
              <h2>Lịch sử đơn hàng</h2>
            </div>
            <Link to="/products">Mua sắm tiếp →</Link>
          </div>
          {!current ? (
            <p role="status">Đang tải đơn hàng…</p>
          ) : current.error ? (
            <p className="form-message error" role="alert">
              {current.error}
            </p>
          ) : !orders.length ? (
            <p>Bạn chưa có đơn hàng nào.</p>
          ) : (
            <>
              <div
                className="order-filters"
                role="group"
                aria-label="Lọc đơn hàng theo trạng thái"
              >
                {FILTERS.map((item) => {
                  const count = item.statuses
                    ? orders.filter((order) =>
                        item.statuses.includes(order.status),
                      ).length
                    : orders.length;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      className={filter === item.key ? "is-active" : ""}
                      aria-pressed={filter === item.key}
                      onClick={() => setFilter(item.key)}
                    >
                      {item.label} ({count})
                    </button>
                  );
                })}
              </div>
              {!visibleOrders.length ? (
                <p>Không có đơn hàng nào trong mục này.</p>
              ) : (
                <div className="order-history-list">
                  {visibleOrders.map((order) => (
                    <article className="order-history-item" key={order._id}>
                      <StoreImage
                        src={getOrderItemImage(order.items[0])}
                        alt=""
                        width={64}
                        height={48}
                        className="order-product-image"
                        loading="lazy"
                      />
                      <div>
                        <Link to={`/account/orders/${order._id}`}>
                          <strong>{order.orderCode}</strong>
                        </Link>
                        <span>
                          {new Date(order.createdAt).toLocaleString("vi-VN")}
                        </span>
                      </div>
                      <div>
                        <span>{order.items.length} sản phẩm</span>
                        <strong>{formatPrice(order.total)}</strong>
                      </div>
                      <span
                        className={`order-status status-${order.status.toLowerCase()}`}
                      >
                        {statusNames[order.status] || order.status}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
export default CustomerDashboard;
