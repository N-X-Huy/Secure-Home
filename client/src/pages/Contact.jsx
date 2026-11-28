import { CONTACT_INFO } from "../services/contactInfo";
import { MailIcon, MapPinIcon, PhoneIcon } from "../components/Icons";

function Contact() {
  return (
    <main className="storefront info-page">
      <div className="sh-container">
        <div className="shop-title">
          <h1>Liên Hệ</h1>
          <p>
            Cần hỗ trợ chọn thiết bị hoặc theo dõi đơn hàng? Hãy liên hệ với
            chúng tôi.
          </p>
        </div>

        <ul className="contact-cards">
          <li>
            <MapPinIcon size={22} />
            <div>
              <strong>Địa chỉ</strong>
              <span>{CONTACT_INFO.address}</span>
            </div>
          </li>
          <li>
            <PhoneIcon size={22} />
            <div>
              <strong>Điện thoại</strong>
              <span>{CONTACT_INFO.phone}</span>
            </div>
          </li>
          <li>
            <MailIcon size={22} />
            <div>
              <strong>Email</strong>
              <span>{CONTACT_INFO.email}</span>
            </div>
          </li>
        </ul>
        <p className="contact-hours">{CONTACT_INFO.hours}</p>
      </div>
    </main>
  );
}

export default Contact;
