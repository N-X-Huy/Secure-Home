import { useEffect, useState } from "react";
import { Link, useMatch, useSearchParams } from "react-router-dom";
import StaffLayout from "../components/StaffLayout";
import { useAuth } from "../contexts/useAuth";
import { formatPrice } from "../services/formatPrice";

const api = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const statusLabels = {
  PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", PROCESSING: "Đang chuẩn bị",
  SHIPPING: "Đang giao", DELIVERED: "Đã giao", CANCELLED: "Đã hủy",
  DELIVERY_FAILED: "Giao thất bại", RETURN_PENDING: "Chờ nhận lại", RETURNED: "Đã nhận lại",
};

async function request(path, token, method = "GET", body) {
  const response = await fetch(api + "/staff/admin" + path, {
    method,
    headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Không thể xử lý yêu cầu.");
  return result;
}

function Metrics({ values }) {
  return <dl className="staff-report-metrics">{values.map(([label, value]) => (
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
  ))}</dl>;
}

function Reports({ data, query, setQuery }) {
  return <>
    <form className="staff-panel staff-report-toolbar" key={query.toString()} onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      setQuery(Object.fromEntries([...form].filter(([, value]) => value)));
    }}>
      <label>Từ ngày<input name="from" type="date" defaultValue={query.get("from") || ""} /></label>
      <label>Đến ngày<input name="to" type="date" defaultValue={query.get("to") || ""} /></label>
      <button className="staff-button">Áp dụng</button>
      {(query.has("from") || query.has("to")) && <button type="button" onClick={() => setQuery({})}>Xóa bộ lọc</button>}
    </form>
    {data && <>
      <section className="staff-panel">
        <h2>Đơn hàng theo ngày đặt</h2>
        <Metrics values={[["Tổng đơn hàng", data.orders.total], ["Tổng giá trị đơn", formatPrice(data.orders.value)]]} />
        <Metrics values={Object.entries(statusLabels).map(([code, label]) => [label, data.orders.statuses[code] || 0])} />
      </section>
      <section className="staff-panel">
        <h2>COD của các đơn trong kỳ</h2>
        <Metrics values={[
          ["COD dự kiến", formatPrice(data.cod.expected)],
          ["COD còn cần thu", formatPrice(data.cod.toCollect)],
          ["Thực thu", formatPrice(data.cod.collected)],
          ["Đã đối soát", formatPrice(data.cod.reconciled)],
          ["Đã thu, chưa đối soát", formatPrice(data.cod.unreconciled)],
          ["Chênh lệch tuyệt đối", formatPrice(data.cod.difference)],
        ]} />
      </section>
      <section className="staff-panel">
        <h2>Tồn kho hiện tại</h2>
        <Metrics values={[
          ["Tổng sản phẩm", data.inventory.total], ["Đang hiển thị", data.inventory.active],
          ["Còn hàng", data.inventory.available + data.inventory.low], ["Sắp hết (trong số còn hàng)", data.inventory.low],
          ["Hết hàng", data.inventory.out],
        ]} />
        <h3>Sản phẩm đang bán cần chú ý</h3>
        {data.inventory.attention.length ? <div className="staff-table-wrap"><table>
          <thead><tr><th>Sản phẩm</th><th>SKU</th><th>Tồn</th><th>Ngưỡng thấp</th></tr></thead>
          <tbody>{data.inventory.attention.map((item) => <tr key={item._id}>
            <td><Link to={`/staff/inventory/${item._id}`}>{item.name}</Link></td><td>{item.sku}</td>
            <td>{item.stock}</td><td>{item.threshold}</td>
          </tr>)}</tbody>
        </table></div> : <p>Không có sản phẩm cần chú ý.</p>}
      </section>
      <section className="staff-panel">
        <h2>Biến động kho theo ngày phát sinh</h2>
        <Metrics values={[
          ["Đã đặt (trừ tồn)", data.inventory.movement.sales],
          ["Đã hoàn từ đơn", data.inventory.movement.returns],
          ["Điều chỉnh tăng", data.inventory.movement.increase],
          ["Điều chỉnh giảm", data.inventory.movement.decrease],
        ]} />
      </section>
    </>}
  </>;
}

function Employees({ data, query, setQuery, save, busy }) {
  const [editing, setEditing] = useState(null);
  const adding = editing === "new";
  function page(number) {
    const next = new URLSearchParams(query);
    next.set("page", number);
    setQuery(next);
  }
  return <>
    <div className="staff-panel staff-report-toolbar">
      <form className="staff-report-toolbar" key={query.get("search")} onSubmit={(event) => {
        event.preventDefault();
        const search = new FormData(event.currentTarget).get("search").trim();
        setQuery(search ? { search } : {});
      }}>
        <label>Tìm theo tên hoặc email<input name="search" type="search" defaultValue={query.get("search") || ""} /></label>
        <button>Tìm kiếm</button>
      </form>
      <button type="button" className="staff-button" onClick={() => setEditing("new")}>Thêm nhân viên</button>
    </div>
    {editing && <form key={adding ? "new" : editing._id} className="staff-panel staff-action-form" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const body = { name: form.get("name"), email: form.get("email") };
      if (adding) body.password = form.get("password");
      save(adding ? "" : "/" + editing._id, adding ? "POST" : "PATCH", body, () => setEditing(null));
    }}>
      <h2>{adding ? "Tài khoản nhân viên mới" : "Sửa thông tin nhân viên"}</h2>
      <div className="staff-fields">
        <label>Họ tên<input name="name" minLength={2} maxLength={100} defaultValue={adding ? "" : editing.name} required /></label>
        <label>Email<input name="email" type="email" maxLength={254} defaultValue={adding ? "" : editing.email} required /></label>
      </div>
      {adding && <label>Mật khẩu ban đầu<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>}
      <div className="staff-report-toolbar">
        <button className="staff-button" disabled={busy}>Lưu nhân viên</button>
        <button type="button" onClick={() => setEditing(null)}>Đóng</button>
      </div>
    </form>}
    {data && <section className="staff-panel">
      <h2>{data.pagination.total} nhân viên</h2>
      {data.employees.length ? <div className="staff-table-wrap staff-employee-table"><table>
        <thead><tr><th>Họ tên</th><th>Email</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
        <tbody>{data.employees.map((employee) => <tr key={employee._id}>
          <td>{employee.name}</td><td>{employee.email}</td><td>{employee.isActive ? "Đang hoạt động" : "Đã vô hiệu hóa"}</td>
          <td><div className="staff-report-toolbar">
            <button type="button" disabled={busy} onClick={() => setEditing(employee)}>Sửa</button>
            <button type="button" disabled={busy} onClick={() => {
              const label = employee.isActive ? "Vô hiệu hóa" : "Kích hoạt";
              if (window.confirm(label + " tài khoản " + employee.name + "?")) {
                save("/" + employee._id, "PATCH", { isActive: !employee.isActive });
              }
            }}>{employee.isActive ? "Vô hiệu hóa" : "Kích hoạt"}</button>
          </div></td>
        </tr>)}</tbody>
      </table></div> : <p>Không có nhân viên phù hợp.</p>}
      {data.pagination.totalPages > 1 && <nav className="staff-pagination" aria-label="Phân trang nhân viên">
        <button disabled={data.pagination.page <= 1} onClick={() => page(data.pagination.page - 1)}>Trước</button>
        <span>Trang {data.pagination.page} / {data.pagination.totalPages}</span>
        <button disabled={data.pagination.page >= data.pagination.totalPages} onClick={() => page(data.pagination.page + 1)}>Tiếp</button>
      </nav>}
    </section>}
  </>;
}

export default function StaffAdmin() {
  const { token } = useAuth();
  const isReport = Boolean(useMatch("/staff/reports"));
  const [query, setQuery] = useSearchParams();
  const [result, setResult] = useState(null);
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const path = (isReport ? "/reports?" : "/employees?") + query.toString();
  const current = result?.path === path && result?.token === token && result?.revision === revision ? result : null;
  const refresh = () => setRevision((value) => value + 1);

  useEffect(() => {
    let active = true;
    request(path, token)
      .then((data) => { if (active) setResult({ path, token, revision, data }); })
      .catch((error) => { if (active) setResult({ path, token, revision, error: error.message }); });
    return () => { active = false; };
  }, [path, token, revision]);

  async function save(suffix, method, body, done) {
    setBusy(true);
    setFeedback(null);
    try {
      await request("/employees" + suffix, token, method, body);
      done?.();
      setFeedback({ path, message: "Đã cập nhật tài khoản." });
      refresh();
    } catch (error) {
      setFeedback({ path, error: true, message: error.message });
    } finally {
      setBusy(false);
    }
  }

  return <StaffLayout title={isReport ? "Báo cáo" : "Quản lý nhân viên"} reload={refresh}>
    {feedback?.path === path && <p className={feedback.error ? "staff-error" : "staff-notice"} role={feedback.error ? "alert" : "status"}>{feedback.message}</p>}
    {current?.error && <p className="staff-error" role="alert">{current.error}</p>}
    {!current && <p role="status">Đang tải…</p>}
    {isReport ? <Reports data={current?.data} query={query} setQuery={setQuery} /> :
      <Employees data={current?.data} query={query} setQuery={setQuery} save={save} busy={busy} />}
  </StaffLayout>;
}
