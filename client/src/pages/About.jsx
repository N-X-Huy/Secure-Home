import { Link } from "react-router-dom";
import { CheckIcon } from "../components/Icons";

function About() {
  return (
    <main className="storefront info-page">
      <div className="sh-container">
        <div className="shop-title">
          <h1>Giới Thiệu</h1>
          <p>
            Secure Home – giải pháp an ninh thông minh cho gia đình và doanh
            nghiệp.
          </p>
        </div>

        <div className="info-card">
          <p>
            Secure Home là cửa hàng trực tuyến chuyên cung cấp thiết bị an ninh
            và nhà thông minh: camera giám sát, khóa cửa thông minh, cảm biến và
            các phụ kiện liên quan. Chúng tôi giúp bạn chọn đúng thiết bị cho
            không gian của mình với thông tin sản phẩm rõ ràng và quy trình đặt
            hàng đơn giản.
          </p>
          <ul className="info-list">
            <li>
              <CheckIcon size={18} /> Sản phẩm chính hãng, thông số minh bạch.
            </li>
            <li>
              <CheckIcon size={18} /> Đặt hàng nhanh, thanh toán khi nhận hàng.
            </li>
            <li>
              <CheckIcon size={18} /> Theo dõi đơn hàng ngay trong tài khoản.
            </li>
          </ul>
          <Link to="/products" className="sh-btn sh-btn--purple">
            Xem sản phẩm
          </Link>
        </div>
      </div>
    </main>
  );
}

export default About;
