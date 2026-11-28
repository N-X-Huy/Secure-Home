import { useEffect, useState } from "react";
import { Link, useMatch, useNavigate, useParams, useSearchParams } from "react-router-dom";
import StaffLayout from "../components/StaffLayout";
import { useAuth } from "../contexts/useAuth";
import { formatPrice } from "../services/formatPrice";
import { createProduct, updateProduct } from "../services/productService";

const api = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const catalog = "/staff/catalog";

async function request(path, token, method = "GET", body) {
  const response = await fetch(api + path, {
    method,
    headers: { Authorization: "Bearer " + token, ...(body && { "Content-Type": "application/json" }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Không thể xử lý yêu cầu.");
  return result;
}

const time = (value) => new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const signed = (value) => value > 0 ? "+" + value : value;
const states = { pending: "Chờ duyệt", approved: "Đã duyệt", rejected: "Đã từ chối" };

function Options({ rows }) {
  return rows.map((row) => <option key={row._id} value={row._id}>{row.name}{row.isActive === false ? " (đã lưu trữ)" : ""}</option>);
}

function ProductList({ products, pagination, options, inventory, query, setQuery }) {
  const base = inventory ? "/staff/inventory" : "/staff/products";
  function change(key, value) {
    const params = new URLSearchParams(query);
    if (key !== "page") params.delete("page");
    if (value) params.set(key, value);
    else params.delete(key);
    setQuery(params);
  }
  return (
    <>
      {!inventory && <Link className="staff-back" to={base + "/new"}>+ Thêm sản phẩm</Link>}
      <form className="staff-filters" key={query.get("search")} onSubmit={(e) => {
        e.preventDefault();
        change("search", new FormData(e.currentTarget).get("search").trim());
      }}>
        <label>Tìm theo tên hoặc SKU<input type="search" name="search" defaultValue={query.get("search") || ""} /></label>
        <label>Danh mục<select value={query.get("category") || ""} onChange={(e) => change("category", e.target.value)}>
          <option value="">Tất cả</option><Options rows={options.categories} />
        </select></label>
        <label>Thương hiệu<select value={query.get("brand") || ""} onChange={(e) => change("brand", e.target.value)}>
          <option value="">Tất cả</option><Options rows={options.brands} />
        </select></label>
        {inventory ? <label>Tình trạng tồn<select value={query.get("stock") || ""} onChange={(e) => change("stock", e.target.value)}>
          <option value="">Tất cả</option><option value="low">Sắp hết</option><option value="out">Hết hàng</option><option value="pending">Có yêu cầu chờ duyệt</option>
        </select></label> : <label>Yêu cầu ẩn<select value={query.get("visibility") || ""} onChange={(e) => change("visibility", e.target.value)}>
          <option value="">Tất cả</option><option value="pending">Chờ duyệt</option>
        </select></label>}
        <button className="staff-button">Tìm kiếm</button>
      </form>
      <section className="staff-panel">
        <h2>{pagination.total} sản phẩm</h2>
        {products.length ? <div className="staff-table-wrap"><table>
          <thead><tr><th>Sản phẩm</th><th>Danh mục</th><th>Thương hiệu</th><th>Giá</th><th>Tồn kho</th><th>Hiển thị</th></tr></thead>
          <tbody>{products.map((p) => <tr key={p._id}>
            <td><Link to={base + "/" + p._id}>{p.name}</Link><small>{p.sku}</small></td>
            <td>{p.category?.name || "Chưa có"}</td><td>{p.brand?.name || "Chưa có"}</td>
            <td>{formatPrice(p.price)}</td><td>{p.stock} {p.stock === 0 ? "· Hết hàng" : p.stock <= (p.lowStockThreshold ?? 5) ? "· Sắp hết" : ""}</td>
            <td>{p.isActive ? "Đang bán" : "Đã ẩn"}{p.visibilityRequest?.status === "pending" && <small>Chờ duyệt ẩn</small>}</td>
          </tr>)}</tbody>
        </table></div> : <p>Không có sản phẩm phù hợp.</p>}
        {pagination.totalPages > 1 && <nav className="staff-pagination" aria-label="Phân trang sản phẩm">
          <button disabled={pagination.page <= 1} onClick={() => change("page", pagination.page - 1)}>Trước</button>
          <span>Trang {pagination.page} / {pagination.totalPages}</span>
          <button disabled={pagination.page >= pagination.totalPages} onClick={() => change("page", pagination.page + 1)}>Tiếp</button>
        </nav>}
      </section>
    </>
  );
}

function ProductForm({ product, options, save, busy }) {
  const imageList = (product?.images || []).map((image) => image.url).join("\n");
  return (
    <form className="staff-panel staff-action-form" onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const urls = String(form.get("images")).split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
      const data = {
        name: form.get("name"), sku: form.get("sku"), brand: form.get("brand"),
        category: form.get("category"), price: Number(form.get("price")), description: form.get("description"),
      };
      if (urls.join("\n") !== imageList) {
        data.images = urls.map((url, index) => ({
          ...product?.images?.find((image) => image.url === url), url, isPrimary: index === 0,
        }));
      }
      save(data);
    }}>
      <h2>{product ? "Thông tin sản phẩm" : "Sản phẩm mới"}</h2>
      <div className="staff-fields">
        <label>Tên sản phẩm<input name="name" defaultValue={product?.name} maxLength="200" required /></label>
        <label>SKU<input name="sku" defaultValue={product?.sku} maxLength="50" required /></label>
        <label>Danh mục<select name="category" defaultValue={product?.category || ""} required><option value="">Chọn danh mục</option><Options rows={options.categories} /></select></label>
        <label>Thương hiệu<select name="brand" defaultValue={product?.brand || ""} required><option value="">Chọn thương hiệu</option><Options rows={options.brands} /></select></label>
        <label>Giá bán (₫)<input name="price" type="number" step="any" min="0" defaultValue={product?.price} required /></label>
      </div>
      <label>Mô tả<textarea name="description" defaultValue={product?.description} rows="4" required /></label>
      <label>Đường dẫn ảnh, mỗi dòng một ảnh<textarea name="images" defaultValue={imageList} rows="3" /></label>
      {!product && <p>Sản phẩm mới bắt đầu với tồn kho bằng 0.</p>}
      <button className="staff-button" disabled={busy}>Lưu sản phẩm</button>
    </form>
  );
}

function Visibility({ product, admin, send, busy }) {
  const pending = product.visibilityRequest?.status === "pending";
  return <section className="staff-panel">
    <h2>Hiển thị tại cửa hàng</h2>
    <p>{product.isActive ? "Đang bán" : "Đã ẩn"}</p>
    {pending && <p>Yêu cầu ẩn của {product.visibilityRequest.requestedBy}: {product.visibilityRequest.reason}</p>}
    {!admin && product.isActive && !pending && <form className="staff-action-form" onSubmit={(e) => {
      e.preventDefault();
      send("/visibility", "POST", { reason: new FormData(e.currentTarget).get("reason") });
    }}>
      <label>Lý do đề nghị ẩn<input name="reason" maxLength="400" required /></label>
      <button type="submit" disabled={busy}>Gửi yêu cầu</button>
    </form>}
    {admin && <form className="staff-action-form" onSubmit={(e) => {
      e.preventDefault();
      send("/visibility", "PATCH", {
        action: e.nativeEvent.submitter.value, reason: new FormData(e.currentTarget).get("reason"),
      });
    }}>
      {pending && <label>Lý do nếu từ chối<input name="reason" maxLength="400" /></label>}
      <div className="staff-inline-actions">
        <button className="staff-button" disabled={busy} value={product.isActive || pending ? "hide" : "show"}>
          {pending ? "Duyệt và ẩn" : product.isActive ? "Ẩn sản phẩm" : "Hiện sản phẩm"}
        </button>
        {pending && <button disabled={busy} value="reject">Từ chối yêu cầu</button>}
      </div>
    </form>}
  </section>;
}

function Inventory({ product, history, admin, send, busy }) {
  const requests = [...(product.inventoryRequests || [])].reverse();
  return (
    <>
      <form className="staff-panel staff-action-form" onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        send("/inventory", "POST", { delta: Number(form.get("delta")), reason: form.get("reason") });
      }}>
        <h2>{product.name} · Tồn khả dụng {product.stock}</h2>
        <p>Ngưỡng sắp hết: {product.lowStockThreshold ?? 5}. Nhập số dương để tăng tồn hoặc số âm để giảm tồn.</p>
        <label>Mức điều chỉnh<input name="delta" type="number" step="1" required /></label>
        <label>Lý do<input name="reason" maxLength="400" required /></label>
        <button className="staff-button" disabled={busy}>Gửi yêu cầu</button>
      </form>
      <section className="staff-panel">
        <h2>Yêu cầu điều chỉnh</h2>
        {!requests.length && <p>Chưa có yêu cầu.</p>}
        <ol className="staff-history">{requests.map((entry) => <li key={entry._id}>
          <strong>{signed(entry.delta)} · {states[entry.status]}</strong>
          <small>{entry.requestedBy} · {time(entry.requestedAt)}</small>
          <p>{entry.reason}</p>
          {entry.decidedBy && <small>{entry.decidedBy} · {time(entry.decidedAt)} {entry.decisionReason && "· " + entry.decisionReason}</small>}
          {admin && entry.status === "pending" && <form className="staff-action-form" onSubmit={(e) => {
            e.preventDefault();
            send("/inventory/" + entry._id, "PATCH", {
              action: e.nativeEvent.submitter.value, reason: new FormData(e.currentTarget).get("reason"),
            });
          }}>
            <label>Lý do nếu từ chối<input name="reason" maxLength="400" /></label>
            <div className="staff-inline-actions">
              <button className="staff-button" disabled={busy} value="approve">Duyệt</button>
              <button disabled={busy} value="reject">Từ chối</button>
            </div>
          </form>}
        </li>)}</ol>
      </section>
      <section className="staff-panel">
        <h2>Biến động gần đây</h2>
        {!history.length && <p>Chưa có biến động được ghi nhận.</p>}
        <ol className="staff-history">{history.map((entry, index) => <li key={index}>
          <strong>{signed(entry.delta)} · {entry.kind === "sale" ? "Đặt hàng" : entry.kind === "return" ? "Hoàn tồn từ đơn" : "Điều chỉnh đã duyệt"}</strong>
          <small>{time(entry.at)}{entry.by && " · " + entry.by}{entry.orderCode && " · " + entry.orderCode}</small>
          {entry.stockBefore !== undefined && <p>{entry.stockBefore} → {entry.stockAfter} · {entry.reason}</p>}
        </li>)}</ol>
      </section>
    </>
  );
}

function CatalogGroups({ options, admin, save, remove, busy }) {
  const [selected, select] = useState(null);
  return <div className="staff-detail">
    {[["categories", "Danh mục"], ["brands", "Thương hiệu"]].map(([kind, title]) => <section key={kind} className="staff-panel">
      <h2>{title}</h2>
      {!options[kind].length && <p>Chưa có dữ liệu.</p>}
      <ul className="staff-history">{options[kind].map((entry) => <li key={entry._id}>
        <div className="staff-inline-actions">
          <strong>{entry.name}</strong>
          {entry.isActive === false && <small>Đã lưu trữ</small>}
          {admin && <>
            <button type="button" disabled={busy} onClick={() => select({ kind, entry })}>Sửa</button>
            <button type="button" disabled={busy} onClick={() => {
              if (entry.isActive === false) {
                if (window.confirm(`Xóa vĩnh viễn “${entry.name}”?`)) remove(kind, entry._id);
              } else if (window.confirm(`Lưu trữ “${entry.name}”?`)) {
                save(kind, entry._id, { isActive: false });
              }
            }}>{entry.isActive === false ? "Xóa" : "Lưu trữ"}</button>
          </>}
        </div>
        {entry.description && <p>{entry.description}</p>}
      </li>)}</ul>
      {admin && <button type="button" onClick={() => select({ kind })}>Thêm {title.toLowerCase()}</button>}
      {selected?.kind === kind && <form className="staff-action-form" key={selected.entry?._id || "new"} onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        save(kind, selected.entry?._id, {
          name: form.get("name"), description: form.get("description"),
          ...(selected.entry && { isActive: form.has("active") }),
        }, () => select(null));
      }}>
        <label>Tên<input name="name" defaultValue={selected.entry?.name} maxLength="100" required /></label>
        <label>Mô tả<textarea name="description" defaultValue={selected.entry?.description} /></label>
        {selected.entry && <label className="staff-check"><input name="active" type="checkbox" defaultChecked={selected.entry.isActive !== false} /> Đang sử dụng</label>}
        <button className="staff-button" disabled={busy}>Lưu {title.toLowerCase()}</button>
      </form>}
    </section>)}
  </div>;
}

export default function StaffCatalog() {
  const { token, user } = useAuth();
  const { id } = useParams();
  const inventory = useMatch("/staff/inventory/*");
  const groups = useMatch("/staff/catalog");
  const navigate = useNavigate();
  const [query, setQuery] = useSearchParams();
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const path = groups || id === "new" ? "" : id ? "/products/" + id : "/products?" + query.toString();
  const key = (inventory ? "inventory" : groups ? "catalog" : id === "new" ? "new" : "products") + path;
  const current = result?.key === key && result.token === token && result.reload === reload ? result : null;
  const admin = user.role === "admin";

  useEffect(() => {
    let active = true;
    Promise.all([
      request(catalog + "/options", token),
      path ? request(catalog + path, token) : Promise.resolve({}),
    ]).then(([options, data]) => { if (active) setResult({ key, token, reload, options, data }); })
      .catch((error) => { if (active) setResult({ key, token, reload, error: error.message }); });
    return () => { active = false; };
  }, [key, path, token, reload]);

  function refresh() { setReload((value) => value + 1); }

  async function mutate(operation, next) {
    setBusy(true);
    setFeedback(null);
    try {
      const data = await operation();
      setFeedback({ key, message: data.message || "Đã lưu." });
      if (next) next(data);
      refresh();
    } catch (error) {
      setFeedback({ key, error: true, message: error.message });
    } finally {
      setBusy(false);
    }
  }

  const title = groups ? "Danh mục và thương hiệu" : inventory ? "Tồn kho" : "Quản lý sản phẩm";
  const send = (suffix, method, body) => mutate(() => request(catalog + path + suffix, token, method, body));
  return <StaffLayout title={title} reload={refresh}>
    {id && <Link className="staff-back" to={inventory ? "/staff/inventory" : "/staff/products"}>← Quay lại danh sách</Link>}
    {feedback?.key === key && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "staff-error" : "staff-notice"}>{feedback.message}</p>}
    {!current ? <p role="status">Đang tải…</p> : current.error ? <p className="staff-error" role="alert">{current.error}</p> :
      groups ? <CatalogGroups options={current.options} admin={admin} busy={busy}
        remove={(kind, itemId) => mutate(() => request(catalog + "/options/" + kind + "/" + itemId, token, "DELETE"))}
        save={(kind, itemId, body, next) => mutate(() => request("/" + kind + (itemId ? "/" + itemId : ""), token, itemId ? "PUT" : "POST", body), next)} /> :
      !id ? <ProductList {...current.data} options={current.options} inventory={inventory} query={query} setQuery={setQuery} /> :
      inventory ? <Inventory {...current.data} admin={admin} busy={busy} send={send} /> :
      <>
        <ProductForm product={current.data.product} options={current.options} busy={busy}
          save={(body) => mutate(() => id === "new" ? createProduct(body, token) : updateProduct(id, body, token),
            id === "new" ? ({ product }) => navigate("/staff/products/" + product._id, { replace: true }) : null)} />
        {current.data.product && <Visibility product={current.data.product} admin={admin} busy={busy} send={send} />}
      </>}
  </StaffLayout>;
}
