import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
import { changePassword, updateProfile } from "../services/accountService";

const roleNames = {
  customer: "Khách hàng",
  employee: "Nhân viên",
  admin: "Quản trị viên",
};

function Message({ state }) {
  if (!state) return null;
  return (
    <p
      className={`form-message ${state.type}`}
      role={state.type === "error" ? "alert" : "status"}
    >
      {state.text}
    </p>
  );
}

function ProfileForm() {
  const { token, user, updateUser } = useAuth();
  const isCustomer = user?.role === "customer";
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const change = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const body = isCustomer ? form : { name: form.name };
      const result = await updateProfile(body, token);
      updateUser({ ...user, ...result.user });
      setMessage({ type: "success", text: result.message });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="checkout-form account-form" onSubmit={handleSubmit}>
      <h2>Thông tin cá nhân</h2>
      <label>
        Email đăng nhập
        <input value={user?.email || ""} disabled readOnly />
      </label>
      <label>
        Họ và tên
        <input
          required
          minLength="2"
          maxLength="100"
          autoComplete="name"
          value={form.name}
          onChange={change("name")}
        />
      </label>
      {isCustomer && (
        <>
          <label>
            Số điện thoại
            <input
              type="tel"
              maxLength="20"
              autoComplete="tel"
              placeholder="Dùng để điền sẵn khi đặt hàng"
              value={form.phone}
              onChange={change("phone")}
            />
          </label>
          <label>
            Địa chỉ nhận hàng mặc định
            <textarea
              rows="3"
              maxLength="500"
              autoComplete="street-address"
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
              value={form.address}
              onChange={change("address")}
            />
          </label>
        </>
      )}
      <Message state={message} />
      <button className="btn btn-primary" type="submit" disabled={saving}>
        {saving ? "Đang lưu…" : "Lưu thay đổi"}
      </button>
    </form>
  );
}

function PasswordForm() {
  const { token, user, login } = useAuth();
  const empty = { currentPassword: "", newPassword: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const change = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.newPassword !== form.confirm) {
      setMessage({ type: "error", text: "Mật khẩu nhập lại không khớp." });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const result = await changePassword(
        {
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        },
        token,
      );
      // Token cũ đã bị thu hồi, dùng token mới để giữ phiên hiện tại.
      login({ token: result.token, user });
      setForm(empty);
      setMessage({ type: "success", text: result.message });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="checkout-form account-form" onSubmit={handleSubmit}>
      <h2>Đổi mật khẩu</h2>
      <label>
        Mật khẩu hiện tại
        <input
          type="password"
          required
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={change("currentPassword")}
        />
      </label>
      <label>
        Mật khẩu mới (tối thiểu 6 ký tự)
        <input
          type="password"
          required
          minLength="6"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={change("newPassword")}
        />
      </label>
      <label>
        Nhập lại mật khẩu mới
        <input
          type="password"
          required
          minLength="6"
          autoComplete="new-password"
          value={form.confirm}
          onChange={change("confirm")}
        />
      </label>
      <Message state={message} />
      <button className="btn btn-primary" type="submit" disabled={saving}>
        {saving ? "Đang đổi…" : "Đổi mật khẩu"}
      </button>
    </form>
  );
}

function Profile() {
  const { user } = useAuth();

  return (
    <main className="workspace-page storefront">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow">TÀI KHOẢN CỦA BẠN</span>
          <h1>Hồ sơ cá nhân</h1>
          <p>
            Quản lý thông tin liên hệ và bảo mật tài khoản trên Secure Home.
          </p>
        </div>

        <section className="profile-card">
          <div className="profile-avatar">
            {(user?.name || "U").trim().charAt(0).toUpperCase()}
          </div>
          <div className="profile-details">
            <h2>{user?.name}</h2>
            <p>{user?.email}</p>
            <span className="role-chip">
              {roleNames[user?.role] || user?.role}
            </span>
          </div>
          <div className="profile-note">
            {user?.role === "customer" ? (
              <Link className="btn btn-outline" to="/account">
                Xem đơn hàng của tôi
              </Link>
            ) : (
              <Link className="btn btn-outline" to="/staff">
                Về khu vực làm việc
              </Link>
            )}
          </div>
        </section>

        <div className="account-grid">
          <ProfileForm />
          <PasswordForm />
        </div>
      </div>
    </main>
  );
}

export default Profile;
