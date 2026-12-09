import { useEffect, useState } from "react";
import StaffLayout from "../components/StaffLayout";
import { useAuth } from "../contexts/useAuth";
import { formatPrice } from "../services/formatPrice";

const api = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(token, method = "GET", body) {
  const response = await fetch(api + "/shipping/cod", {
    method,
    headers: {
      ...(token && { Authorization: "Bearer " + token }),
      ...(body && { "Content-Type": "application/json" }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(result.message || "Không thể xử lý yêu cầu.");
  return result;
}

// Cài đặt cửa hàng (chỉ Admin): phí giao hàng áp dụng cho đơn thanh toán khi nhận hàng.
export default function StaffSettings() {
  const { token } = useAuth();
  const [result, setResult] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    request()
      .then(({ fee }) => {
        if (active) setResult({ key: reloadKey, fee });
      })
      .catch((error) => {
        if (active) setResult({ key: reloadKey, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const current = result?.key === reloadKey ? result : null;
  const shown =
    draft ?? (current?.fee !== undefined ? String(current.fee) : "");

  async function handleSubmit(event) {
    event.preventDefault();
    const fee = Number(shown);
    if (shown.trim() === "" || !Number.isSafeInteger(fee) || fee < 0) {
      setMessage({
        type: "error",
        text: "Phí giao hàng phải là số nguyên không âm (đồng).",
      });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const saved = await request(token, "PUT", { fee });
      setResult({ key: reloadKey, fee: saved.fee });
      setDraft(null);
      setMessage({ type: "notice", text: "Đã lưu phí giao hàng mới." });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <StaffLayout
      title="Cài đặt cửa hàng"
      reload={() => {
        setDraft(null);
        setMessage(null);
        setReloadKey((value) => value + 1);
      }}
    >
      <section className="staff-panel">
        <h2>Phí giao hàng (COD)</h2>
        {!current ? (
          <p role="status">Đang tải…</p>
        ) : current.error ? (
          <p className="staff-error" role="alert">
            {current.error}
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="staff-settings-form">
            <p>
              Phí hiện tại: <strong>{formatPrice(current.fee)}</strong>
              {current.fee === 0 && " (miễn phí giao hàng)"}. Áp dụng cho mọi
              đơn mới; các đơn đã đặt giữ nguyên.
            </p>
            <label>
              Phí giao hàng mới (đồng)
              <input
                type="number"
                min="0"
                inputMode="numeric"
                value={shown}
                disabled={saving}
                onChange={(event) => setDraft(event.target.value)}
              />
            </label>
            {message && (
              <p
                className={
                  message.type === "error" ? "staff-error" : "staff-notice"
                }
                role={message.type === "error" ? "alert" : "status"}
              >
                {message.text}
              </p>
            )}
            <button className="staff-button" type="submit" disabled={saving}>
              {saving ? "Đang lưu…" : "Lưu phí giao hàng"}
            </button>
          </form>
        )}
      </section>
    </StaffLayout>
  );
}
