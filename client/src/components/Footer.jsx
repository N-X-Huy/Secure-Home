import { Link, useMatch } from "react-router-dom";
import { MailIcon, MapPinIcon, PhoneIcon, ShieldIcon } from "./Icons";
import { CONTACT_INFO } from "../services/contactInfo";

function StaffFooter() {
  return (
    <footer className="footer">
      <div className="container footer-content">
        <div>
          <h3>SECURE HOME</h3>
          <p>Smart Security Solutions</p>
          <p>Giải pháp an ninh thông minh cho gia đình và doanh nghiệp.</p>
        </div>
        <div>
          <h4>Hỗ trợ khách hàng</h4>
          <p>Hướng dẫn chọn thiết bị</p>
          <p>Thông tin đơn hàng</p>
          <p>Chính sách bảo hành</p>
        </div>
        <div>
          <h4>Liên hệ</h4>
          <p>Email: sẽ cập nhật</p>
          <p>Hotline: sẽ cập nhật</p>
          <p>Thời gian: 08:00 – 17:30</p>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} Secure Home. All rights reserved.
      </div>
    </footer>
  );
}

function Footer() {
  const staffPage = useMatch("/staff/*");
  if (staffPage) return <StaffFooter />;

  return (
    <footer className="sh-footer">
      <div className="sh-footer__grid">
        <div className="sh-footer__brand">
          <Link to="/" className="sh-logo sh-logo--light">
            <ShieldIcon size={26} />
            <span>SecureHome</span>
          </Link>
          <p>
            Chuyên cung cấp thiết bị an ninh chất lượng cao, giải pháp an toàn
            cho ngôi nhà và doanh nghiệp của bạn.
          </p>
        </div>

        <div>
          <h4>Liên kết nhanh</h4>
          <Link to="/">Trang chủ</Link>
          <Link to="/products">Sản phẩm</Link>
          <Link to="/about">Giới thiệu</Link>
          <Link to="/contact">Liên hệ</Link>
        </div>

        <div>
          <h4>Danh mục sản phẩm</h4>
          <Link to="/products?category=camera-giam-sat">Camera giám sát</Link>
          <Link to="/products?category=khoa-cua-thong-minh">
            Khóa cửa thông minh
          </Link>
          <Link to="/cart">Giỏ hàng</Link>
          <Link to="/account">Lịch sử đơn hàng</Link>
        </div>

        <div>
          <h4>Thông tin liên hệ</h4>
          <p>
            <MapPinIcon size={16} /> {CONTACT_INFO.address}
          </p>
          <p>
            <PhoneIcon size={16} /> {CONTACT_INFO.phone}
          </p>
          <p>
            <MailIcon size={16} /> {CONTACT_INFO.email}
          </p>
        </div>
      </div>
      <div className="sh-footer__bottom">
        © {new Date().getFullYear()} Secure Home. Tất cả quyền được bảo lưu.
      </div>
    </footer>
  );
}

export default Footer;
