import { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { formatPrice } from "../services/formatPrice";
import StaffLayout from "../components/StaffLayout";

const api = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const statusNames = {
  PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", PROCESSING: "Đang chuẩn bị",
  SHIPPING: "Đang giao", DELIVERED: "Đã giao", CANCELLED: "Đã hủy",
  DELIVERY_FAILED: "Giao thất bại", RETURN_PENDING: "Chờ nhận lại", RETURNED: "Đã nhận lại",
};
const codNames = {
  UNPAID: "Chưa thu", COLLECTED: "Đã thu, chờ đối soát", RECONCILED: "Đã đối soát",
  REVIEW: "Cần đối soát", NOT_DUE: "Không phát sinh thu",
};
const actionNames = {
  confirm: "Xác nhận đơn", process: "Bắt đầu chuẩn bị", ship: "Bàn giao vận chuyển",
  delivered: "Xác nhận đã giao", failed: "Ghi nhận giao thất bại", redeliver: "Giao lại",
  recall: "Yêu cầu nhận lại sớm", receive: "Xác nhận nhận lại và hoàn tồn",
  cancel: "Hủy đơn và hoàn tồn", collect: "Ghi nhận thu COD", reconcile: "Xác nhận đối soát",
  retry: "Tiếp tục hoàn tồn",
};

async function request(path, token, body) {
  const response = await fetch(api + "/staff/orders" + path, {
    headers: {
      Authorization: "Bearer " + token,
      ...(body && { "Content-Type": "application/json" }),
    },
    ...(body && { method: "PATCH", body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Không thể tải dữ liệu đơn hàng.");
  return data;
}

function availableActions(order, admin) {
  if (order.pending) return ["retry"];
  const byStatus = {
    PENDING: ["confirm", "cancel"], CONFIRMED: ["process", "cancel"],
    PROCESSING: admin ? ["ship", "cancel"] : ["ship"], SHIPPING: ["delivered", "failed"],
    DELIVERY_FAILED: admin ? ["redeliver", "recall"] : ["redeliver"], RETURN_PENDING: ["receive"],
    DELIVERED: order.cod.state === "UNPAID" ? ["collect"] : [],
  };
  const actions = byStatus[order.status] || [];
  return admin && ["COLLECTED", "REVIEW"].includes(order.cod.state) ? [...actions, "reconcile"] : actions;
}

const dateLabel = (date) => new Date(date).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

function OrderFilters({ query, setQuery }) {
  function update(name, value) {
    const params = new URLSearchParams(query);
    params.delete("page");
    if (value) params.set(name, value);
    else params.delete(name);
    setQuery(params, { replace: true });
  }

  return (
    <form className="staff-filters" key={query.get("search")} onSubmit={(e) => {
      e.preventDefault();
      update("search", new FormData(e.currentTarget).get("search").trim());
    }}>
      <label>Tìm đơn<input type="search" name="search" defaultValue={query.get("search") || ""} placeholder="Mã đơn, tên hoặc số điện thoại" /></label>
      <label>Trạng thái đơn<select value={query.get("status") || ""} onChange={(e) => update("status", e.target.value)}>
        <option value="">Tất cả</option>
        {Object.entries(statusNames).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select></label>
      <label>Thu COD<select value={query.get("cod") || ""} onChange={(e) => update("cod", e.target.value)}>
        <option value="">Tất cả</option>
        {Object.entries(codNames).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
      </select></label>
      <label>Ngày đặt<input type="date" value={query.get("date") || ""} onChange={(e) => update("date", e.target.value)} /></label>
      <button className="staff-button">Tìm kiếm</button>
    </form>
  );
}

function OrderList({ data, overview, query, setQuery }) {
  const { orders, stats, pagination } = data;
  const metrics = [
    ["Tổng đơn hàng", stats.total], ["Chờ xác nhận", stats.counts.PENDING || 0],
    ["Đang giao", stats.counts.SHIPPING || 0], ["Đã giao", stats.counts.DELIVERED || 0],
    ["Đã hủy", stats.counts.CANCELLED || 0],
  ];
  function page(number) {
    const params = new URLSearchParams(query);
    params.set("page", number);
    setQuery(params);
  }

  return (
    <>
      {overview && (
        <div className="staff-metrics">
          {metrics.map(([label, value]) => <div className="staff-panel" key={label}><span>{label}</span><strong>{value}</strong></div>)}
        </div>
      )}
      <div className="staff-cod-summary">
        {[["Tổng giá trị đơn", stats.value], ["COD đã thu", stats.collected], ["COD đã đối soát", stats.reconciled]].map(
          ([label, value]) => <div key={label}><span>{label}</span><strong>{formatPrice(value)}</strong></div>,
        )}
      </div>
      <section className="staff-panel">
        <h2>{overview ? "Đơn hàng gần đây" : "Danh sách đơn hàng"}</h2>
        {orders.length ? (
          <div className="staff-table-wrap">
            <table>
              <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Ngày đặt</th><th>Trạng thái</th><th>Thu COD</th><th>Tổng tiền</th></tr></thead>
              <tbody>{(overview ? orders.slice(0, 5) : orders).map((order) => (
                <tr key={order._id}>
                  <td><Link to={`/staff/orders/${order._id}`}>{order.orderCode}</Link></td>
                  <td>{order.customer.name}</td><td>{dateLabel(order.createdAt)}</td>
                  <td><span className="staff-tag">{statusNames[order.status]}</span></td>
                  <td>{codNames[order.cod]}</td><td>{formatPrice(order.total)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>Không có đơn hàng phù hợp.</p>}
        {!overview && pagination.totalPages > 1 && (
          <nav className="staff-pagination" aria-label="Phân trang đơn">
            <button disabled={pagination.page <= 1} onClick={() => page(pagination.page - 1)}>Trước</button>
            <span>Trang {pagination.page} / {pagination.totalPages}</span>
            <button disabled={pagination.page >= pagination.totalPages} onClick={() => page(pagination.page + 1)}>Tiếp</button>
          </nav>
        )}
      </section>
    </>
  );
}

function OrderActions({ order, admin, update, saving }) {
  const actions = availableActions(order, admin);
  const [action, setAction] = useState("");
  if (!actions.length) return null;
  const selected = actions.includes(action) ? action : "";
  const needsNote = ["cancel", "failed", "recall", "receive"].includes(selected) ||
    (selected === "reconcile" && order.cod.state === "REVIEW");

  return (
    <form className="staff-panel staff-action-form" onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      update({
        action: selected,
        note: form.get("note") || "",
        ...(selected === "cancel" && { available: form.has("available") }),
        ...(selected === "collect" && { amount: Number(form.get("amount")), reference: form.get("reference") }),
        ...(selected === "receive" && { inspection: order.items.map((_, index) => ({
          received: Number(form.get("received-" + index)), sellable: Number(form.get("sellable-" + index)),
        })) }),
      });
    }}>
      <h2>Xử lý đơn</h2>
      {order.pending && <p role="status">Đơn đang chờ hoàn tồn. Chọn tiếp tục để hoàn tất.</p>}
      <label>Thao tác<select required value={selected} onChange={(e) => setAction(e.target.value)}>
        <option value="">Chọn thao tác</option>
        {actions.map((key) => <option value={key} key={key}>{actionNames[key]}</option>)}
      </select></label>
      {selected === "cancel" && <label className="staff-check"><input type="checkbox" name="available" required /> Xác nhận hàng còn trong kho và bán được</label>}
      {selected === "collect" && (
        <div className="staff-fields">
          <label>Số tiền thực thu (₫)<input name="amount" type="number" min="0" step="any" required defaultValue={order.total} /></label>
          <label>Mã chứng từ<input name="reference" required maxLength="160" /></label>
        </div>
      )}
      {selected === "receive" && order.items.map((item, index) => (
        <fieldset key={index}>
          <legend>{item.name} · Đã xuất {item.quantity}</legend>
          <div className="staff-fields">
            <label>Thực nhận<input type="number" name={`received-${index}`} min="0" max={item.quantity} defaultValue="0" required /></label>
            <label>Còn bán được<input type="number" name={`sellable-${index}`} min="0" max={item.quantity} defaultValue="0" required /></label>
          </div>
        </fieldset>
      ))}
      {selected && selected !== "retry" && selected !== "collect" && (
        <label>{needsNote ? "Lý do / ghi chú bắt buộc" : "Ghi chú"}<textarea name="note" rows="2" maxLength="500" required={needsNote} /></label>
      )}
      <button className="staff-button" disabled={!selected || saving}>{saving ? "Đang lưu…" : "Xác nhận thao tác"}</button>
    </form>
  );
}

function OrderDetail({ detail, admin, update, saving }) {
  const { order, checkoutPending } = detail;
  return (
    <>
      <Link className="staff-back" to="/staff/orders">← Danh sách đơn</Link>
      <div className="staff-detail">
        <section className="staff-panel">
          <h2>{order.orderCode}</h2>
          <p><span className="staff-tag">{statusNames[order.status]}</span> · {dateLabel(order.createdAt)}</p>
          {order.attempts > 0 && <p>Số lần giao đã bắt đầu: {order.attempts} / 3</p>}
          <h3>Sản phẩm đã đặt</h3>
          <ul className="staff-items">{order.items.map((item, index) => (
            <li key={index}>
              <span><strong>{item.name}</strong><small>{item.sku} · {item.quantity} × {formatPrice(item.unitPrice)}</small>
                {order.inspection?.[index] && <small>Nhận {order.inspection[index].received} · Hoàn tồn {order.inspection[index].sellable} · Không đạt {order.inspection[index].received - order.inspection[index].sellable} · Thiếu {item.quantity - order.inspection[index].received}</small>}
              </span>
              <strong>{formatPrice(item.lineTotal)}</strong>
            </li>
          ))}</ul>
          <p>Tiền hàng {formatPrice(order.subtotal)} · Phí giao {formatPrice(order.shippingFee)}</p>
          <p><strong>Tổng COD {formatPrice(order.total)}</strong></p>
        </section>
        <section className="staff-panel">
          <h2>Giao hàng và thu COD</h2>
          <p><strong>{order.customer.name}</strong> · {order.customer.phone}</p>
          <p>{order.customer.address}</p>
          {order.customer.note && <p>Ghi chú: {order.customer.note}</p>}
          <h3>{codNames[order.cod.state]}</h3>
          {order.cod.amount !== undefined && <p>Thực thu: {formatPrice(order.cod.amount)}</p>}
          {order.cod.reference && <p>Chứng từ: {order.cod.reference}</p>}
        </section>
      </div>
      {checkoutPending ? <p className="staff-panel" role="status">Checkout đang tất toán. Tải lại đơn trước khi xử lý.</p> :
        <OrderActions key={`${order._id}:${order.__v}`} order={order} admin={admin}
          update={(body) => update({ ...body, version: order.__v ?? 0 })} saving={saving} />}
      <section className="staff-panel">
        <h2>Lịch sử xử lý</h2>
        {order.history.length ? (
          <ol className="staff-history">
            {[...order.history].reverse().map((entry, index) => {
              const names = entry.type === "cod" ? codNames : statusNames;
              return <li key={index}>
                <strong>{names[entry.from]} → {names[entry.to]}</strong>
                <small>{entry.actor} · {dateLabel(entry.at)}</small>
                {entry.note && <p>{entry.note}</p>}
                {entry.cod && <small>{formatPrice(entry.cod.amount)} · {entry.cod.reference}</small>}
              </li>;
            })}
          </ol>
        ) : <p>Chưa có thay đổi sau khi tạo đơn.</p>}
      </section>
    </>
  );
}

export default function StaffDashboard() {
  const { user, token } = useAuth();
  const location = useLocation();
  const { id } = useParams();
  const [query, setQuery] = useSearchParams();
  const overview = location.pathname === "/staff";
  const path = id ? "/" + encodeURIComponent(id) : overview ? "" : "?" + query.toString();
  const [result, setResult] = useState(null);
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState(null);
  const current = result?.path === path && result?.token === token && result?.reload === reload ? result : null;

  useEffect(() => {
    let active = true;
    request(path, token)
      .then((data) => { if (active) setResult({ path, token, reload, data }); })
      .catch((error) => { if (active) setResult({ path, token, reload, error: error.message }); });
    return () => { active = false; };
  }, [path, token, reload]);

  async function update(body) {
    setSaving(true);
    setActionError(null);
    try {
      const { order } = await request(path, token, body);
      setResult({ path, token, reload, data: { order, checkoutPending: false } });
    } catch (error) {
      setActionError({ path, message: error.message });
      setReload((version) => version + 1);
    } finally {
      setSaving(false);
    }
  }

  return (
    <StaffLayout title={id ? "Chi tiết đơn hàng" : overview ? "Tổng quan" : "Đơn hàng và COD"}
      reload={() => setReload((version) => version + 1)}>
        {!overview && !id && <OrderFilters query={query} setQuery={setQuery} />}
        {actionError?.path === path && <p className="staff-error" role="alert">{actionError.message}</p>}
        {!current ? <p role="status">Đang tải…</p> : current.error ? <p className="staff-error" role="alert">{current.error}</p> :
          id ? <OrderDetail detail={current.data} admin={user.role === "admin"} update={update} saving={saving} /> :
            <OrderList data={current.data} overview={overview} query={query} setQuery={setQuery} />}
    </StaffLayout>
  );
}
