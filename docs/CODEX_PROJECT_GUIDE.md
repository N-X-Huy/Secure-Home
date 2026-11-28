# SECURE HOME — CODEX PROJECT GUIDE

> Tài liệu định hướng dành cho Codex và các AI Agent tham gia phát triển dự án Secure Home.
>
> **Ngôn ngữ làm việc:** Tiếng Việt.
> **Nguyên tắc:** Đọc và hiểu dự án trước khi sửa code. Không tự ý viết lại dự án từ đầu.

---

## 1. TỔNG QUAN DỰ ÁN

### 1.1. Giới thiệu

Secure Home là website thương mại điện tử chuyên kinh doanh thiết bị an ninh và nhà thông minh.

Các nhóm sản phẩm chính:

- Camera giám sát.
- Khóa cửa thông minh.
- Chuông cửa có hình.
- Cảm biến an ninh.
- Thiết bị báo động.
- Đầu ghi hình.
- Phụ kiện và thiết bị liên quan.

Mục tiêu là xây dựng một website thương mại điện tử có giao diện chuyên nghiệp, dễ sử dụng, có quy trình mua hàng rõ ràng và hệ thống quản trị phù hợp với hoạt động kinh doanh.

### 1.2. Phạm vi kinh doanh

Secure Home tập trung vào hoạt động:

- Trưng bày và kinh doanh sản phẩm.
- Quản lý danh mục, thương hiệu và sản phẩm.
- Tìm kiếm, lọc và xem chi tiết sản phẩm.
- Quản lý giỏ hàng.
- Đặt hàng và theo dõi đơn hàng.
- Quản lý khách hàng.
- Quản lý nhân viên.
- Quản lý tồn kho.
- Thống kê và báo cáo kinh doanh.

Không tự ý mở rộng dự án sang các nghiệp vụ tư vấn, khảo sát, lắp đặt, bảo trì, bảo dưỡng hoặc quản lý kỹ thuật viên. Chỉ triển khai những nghiệp vụ này khi chủ dự án xác nhận rõ ràng.

---

## 2. CÔNG NGHỆ SỬ DỤNG

### 2.1. Frontend

- React 19.
- Vite 8.
- React Router.
- JavaScript.
- CSS.
- Gọi API thông qua HTTP request.

### 2.2. Backend

- Node.js.
- Express 5.
- MongoDB.
- Mongoose.
- bcryptjs.
- JSON Web Token (JWT).
- dotenv.
- cors.

Backend sử dụng CommonJS.

### 2.3. Database

- MongoDB.
- Mongoose ODM.

Database mặc định trong môi trường phát triển:

`mongodb://127.0.0.1:27017/secure_home`

Đây chỉ là thông tin cấu hình mặc định được ghi nhận. Luôn kiểm tra cấu hình thực tế trong môi trường chạy, không tự ý thay đổi database.

### 2.4. Địa chỉ chạy dự án

| Thành phần | Địa chỉ                   |
| ---------- | ------------------------- |
| Frontend   | http://localhost:5173     |
| Backend    | http://localhost:5000     |
| API        | http://localhost:5000/api |

Các địa chỉ trên là cấu hình phát triển đã được ghi nhận, không phải địa chỉ production.

---

## 3. CẤU TRÚC DỰ ÁN

Dự án được tổ chức thành hai phần chính:

```text
Secure-Home/
├── client/
│   ├── public/
│   │   └── images/
│   │       └── placeholder-product.svg
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── server.js
│   └── package.json
│
├── docs/
├── README.md
├── .gitignore
└── ...
```

Đây là cấu trúc định hướng. Phải kiểm tra cấu trúc thực tế trong workspace trước khi kết luận một file hoặc thư mục đang tồn tại.

Không tự ý tạo lại toàn bộ cấu trúc nếu dự án đã có các thành phần tương ứng.

---

## 4. PHÂN QUYỀN NGƯỜI DÙNG

Dự án sử dụng chính xác ba vai trò:

| Role       | Đối tượng     | Quyền hạn tổng quát                                                     |
| ---------- | ------------- | ----------------------------------------------------------------------- |
| `customer` | Khách hàng    | Xem sản phẩm, quản lý giỏ hàng, đặt hàng và xem đơn hàng của chính mình |
| `employee` | Nhân viên     | Thực hiện các nghiệp vụ quản lý được cấp quyền                          |
| `admin`    | Quản trị viên | Quản lý hệ thống và các nghiệp vụ quản trị                              |

### 4.1. Quy tắc bắt buộc

- Người đăng ký tài khoản công khai luôn có role `customer`.
- Không cho phép người dùng tự chọn role `employee` hoặc `admin` khi đăng ký.
- Không thêm role `technician`.
- Quyền hạn phải được kiểm tra ở backend.
- Frontend chỉ chịu trách nhiệm hiển thị giao diện phù hợp với quyền.
- Không xem việc ẩn nút hoặc ẩn trang ở frontend là cơ chế bảo mật.
- Nhân viên và quản trị viên không được mặc nhiên truy cập dữ liệu cá nhân hoặc giỏ hàng của khách hàng.
- Khách hàng chỉ được xem và thao tác trên dữ liệu thuộc tài khoản của mình, trừ những dữ liệu công khai.

---

## 5. KIẾN TRÚC VÀ NGUYÊN TẮC LẬP TRÌNH

### 5.1. Phân chia trách nhiệm

Frontend:

- `pages/`: Các trang giao diện.
- `components/`: Các thành phần dùng chung.
- `contexts/`: Quản lý trạng thái dùng chung.
- `services/`: Gọi API backend.
- `styles/`: CSS và style dùng chung.

Backend:

- `models/`: Định nghĩa cấu trúc dữ liệu MongoDB.
- `controllers/`: Xử lý nghiệp vụ của API.
- `routes/`: Khai báo endpoint.
- `middleware/`: Xác thực, phân quyền và xử lý trung gian.
- `services/`: Các nghiệp vụ dùng chung khi cần thiết.
- `config/`: Cấu hình kết nối và thành phần hệ thống.

Không gom toàn bộ nghiệp vụ vào một file lớn.

### 5.2. Nguyên tắc sửa code

Trước khi sửa một chức năng:

1. Tìm file liên quan.
2. Đọc toàn bộ phần code có liên quan.
3. Kiểm tra các file import và nơi gọi chức năng.
4. Hiểu luồng dữ liệu frontend → API → controller → model → database.
5. Xác định nguyên nhân nếu đang sửa lỗi.
6. Đưa ra phương án sửa.
7. Chỉ sửa những phần cần thiết.
8. Kiểm tra lại những chức năng liên quan.

Ưu tiên tái sử dụng code hiện có.

Không tạo thêm component, service, model hoặc route trùng lặp nếu đã có thành phần đảm nhận nhiệm vụ tương tự.

### 5.3. Nguyên tắc giao tiếp API

- Frontend giao tiếp với backend thông qua API.
- Không kết nối MongoDB trực tiếp từ frontend.
- Backend chịu trách nhiệm xác thực dữ liệu đầu vào.
- Backend chịu trách nhiệm kiểm tra quyền.
- Backend chịu trách nhiệm kiểm soát dữ liệu trả về.
- Không tin tưởng dữ liệu role, user ID, giá sản phẩm hoặc tổng tiền do frontend gửi lên.
- Các giá trị quan trọng phải được backend xác minh hoặc tính toán lại.

---

## 6. QUY TẮC BẢO MẬT

Đây là những quy tắc bắt buộc, không được tự ý bỏ qua.

### 6.1. Tài khoản và xác thực

- Mật khẩu phải được hash bằng bcryptjs.
- Không lưu mật khẩu dạng văn bản thuần.
- Không trả password hash về frontend.
- JWT phải được xác minh ở backend.
- Các API cần đăng nhập phải sử dụng middleware xác thực.
- Các API nhạy cảm phải kiểm tra quyền tương ứng.
- Không để người dùng tự thay đổi role thông qua request thông thường.

### 6.2. Dữ liệu khách hàng

- Mỗi khách hàng chỉ được xem giỏ hàng của chính mình.
- Mỗi khách hàng chỉ được xem đơn hàng của chính mình.
- Không cho phép sửa hoặc hủy đơn hàng của người khác.
- Không trả về thông tin cá nhân không cần thiết.
- Không để lộ thông tin nhạy cảm trong log hoặc response.

### 6.3. Tồn kho và đơn hàng

- Không tin số lượng tồn kho do frontend gửi lên.
- Kiểm tra tồn kho ở backend trước khi xác nhận đặt hàng.
- Không cho phép số lượng mua vượt quá tồn kho.
- Giá sản phẩm phải được lấy và xác minh từ dữ liệu backend.
- Không tin tổng tiền do frontend tự tính.
- Khi cập nhật trạng thái đơn hàng phải kiểm tra trạng thái hiện tại và trạng thái tiếp theo có hợp lệ hay không.

### 6.4. Thông tin bí mật

TUYỆT ĐỐI KHÔNG:

- Đọc hoặc hiển thị nội dung `server/.env`.
- In JWT secret.
- In mật khẩu database.
- In API key.
- In token đăng nhập thật.
- Đưa thông tin bí mật vào Git.
- Ghi thông tin cá nhân khách hàng vào báo cáo không cần thiết.

Nếu cần kiểm tra cấu hình, chỉ kiểm tra tên biến hoặc trạng thái đã được cấu hình, không in giá trị bí mật.

### 6.5. Database

Không được tự ý:

- Xóa database.
- Xóa collection.
- Xóa dữ liệu người dùng.
- Chạy migration có khả năng mất dữ liệu.
- Chạy seed ghi đè dữ liệu hiện có.
- Thay đổi cấu trúc dữ liệu theo cách phá vỡ tương thích.

Mọi thao tác có nguy cơ mất dữ liệu phải được trình bày và chờ chủ dự án phê duyệt.

---

## 7. TRẠNG THÁI DỰ ÁN ĐƯỢC GHI NHẬN

> Những thông tin dưới đây là trạng thái được ghi nhận trong tài liệu và trao đổi gần nhất. Codex phải kiểm tra workspace thực tế để xác nhận trước khi chỉnh sửa.

### 7.1. Sprint 1 — Nền tảng và xác thực

Đã được báo cáo hoàn thành trong tài liệu trước đó.

Các chức năng đã được triển khai:

- Đăng ký.
- Đăng nhập.
- Đăng xuất.
- Xác thực JWT.
- Hash mật khẩu.
- Khôi phục phiên đăng nhập.
- Phân quyền cơ bản.
- Protected Route.
- Dashboard theo role.

Tài liệu cũ ghi nhận 13/13 trường hợp kiểm thử PASS. Đây là kết quả kiểm thử lịch sử, không được mặc định xem là kết quả kiểm thử hiện tại.

### 7.2. Sprint 2 — Danh mục và sản phẩm

Các thành phần đã được triển khai:

- Category Model.
- Brand Model.
- Product Model.
- API quản lý sản phẩm.
- Tìm kiếm.
- Lọc.
- Sắp xếp.
- Phân trang.
- Trang danh sách sản phẩm.
- Trang chi tiết sản phẩm.
- Product Card.
- Sản phẩm nổi bật, mới và liên quan.

Một số phần đã được chỉnh sửa trước đó, bao gồm xử lý slug, bộ lọc và phân trang.

Cần kiểm tra lại hoạt động thực tế, không mặc định toàn bộ Sprint 2 đã hoàn thiện.

### 7.3. Sprint 3 — Giỏ hàng và đặt hàng

Các thành phần đã được triển khai:

- Giỏ hàng theo tài khoản khách hàng.
- Thêm sản phẩm vào giỏ.
- Cập nhật số lượng.
- Xóa sản phẩm.
- Checkout.
- Đặt hàng COD.
- Lưu lịch sử đơn hàng.
- Lưu snapshot thông tin sản phẩm trong đơn hàng.
- Cập nhật tồn kho.
- Xóa giỏ hàng sau khi đặt hàng thành công.

Tuy nhiên, các chức năng này cần được kiểm thử tích hợp và kiểm thử giao diện thực tế.

Những giới hạn đã được ghi nhận:

- Chỉ hỗ trợ thanh toán COD.
- Chưa có giao dịch MongoDB đa tài liệu (multi-document transaction).
- Chưa có hệ thống quản lý trạng thái đơn hàng hoàn chỉnh cho nhân viên và admin.
- Chưa có hủy đơn theo quy trình hoàn chỉnh.
- Chưa có mã giảm giá.
- Chưa có quy tắc vận chuyển theo khu vực.

### 7.4. Kết quả kiểm tra gần nhất

Theo xác nhận của chủ dự án:

- `npm run lint` trong thư mục `client` đã chạy thành công.
- `npm run build` trong thư mục `client` đã chạy thành công.
- Không có lỗi được báo cáo trong hai lệnh trên.

Đây là kết quả do chủ dự án cung cấp. Codex vẫn cần kiểm tra lại khi bắt đầu audit nếu cần xác nhận trạng thái hiện tại.

### 7.5. Tài liệu kiểm thử

File `docs/sprint3-test-checklist.md` đã được chủ dự án xác nhận là đã xóa.

Không yêu cầu chủ dự án cung cấp lại file này.

Nếu cần kiểm thử Sprint 3, hãy xây dựng checklist mới dựa trên code thực tế và các tiêu chí trong `SPRINT_ROADMAP.md`.

### 7.6. Những phần chưa được xác nhận hoàn thành

- Quản lý đơn hàng dành cho nhân viên và admin.
- Quy trình cập nhật trạng thái đơn hàng.
- Quản lý tồn kho hoàn chỉnh.
- Quản lý người dùng.
- Dashboard thống kê.
- Thanh toán trực tuyến.
- Đánh giá sản phẩm.
- Kiểm thử end-to-end.
- Rà soát bảo mật toàn hệ thống.
- Hoàn thiện tài liệu và chuẩn bị demo.

Không được tự đánh dấu những phần này là hoàn thành nếu chưa có bằng chứng.

---

## 8. QUY TẮC GIAO DIỆN

### 8.1. Phong cách thiết kế

Định hướng màu sắc:

- Dark Navy.
- White.
- Teal.

Phong cách:

- Hiện đại.
- Chuyên nghiệp.
- Rõ ràng.
- Dễ sử dụng.
- Phù hợp website thương mại điện tử thiết bị an ninh.

### 8.2. Phân biệt giao diện

Cần phân biệt hai khu vực:

**Customer Storefront**

- Tập trung vào trải nghiệm mua hàng.
- Dễ tìm kiếm và xem sản phẩm.
- Thông tin sản phẩm rõ ràng.
- Giỏ hàng và checkout dễ sử dụng.
- Responsive trên desktop, tablet và mobile.

**Employee/Admin Dashboard**

- Tập trung vào quản trị và xử lý nghiệp vụ.
- Có sidebar hoặc hệ thống điều hướng phù hợp.
- Bảng dữ liệu dễ đọc.
- Bộ lọc và tìm kiếm phù hợp.
- Có trạng thái loading, empty và error.
- Có xác nhận trước các thao tác quan trọng.

Không sử dụng một bố cục giống hệt nhau cho storefront và dashboard.

### 8.3. Hình ảnh sản phẩm

Placeholder hiện được ghi nhận:

`client/public/images/placeholder-product.svg`

- Không để ảnh lỗi hoặc đường dẫn ảnh giả.
- Không tự ý sử dụng ảnh không có quyền sử dụng.
- Có thể đề xuất nguồn ảnh phù hợp, nhưng phải kiểm tra nguồn và cách sử dụng.
- Nếu chưa có ảnh phù hợp, sử dụng placeholder thống nhất.

---

## 9. QUY TRÌNH LÀM VIỆC BẮT BUỘC CỦA CODEX

### Giai đoạn 1: Audit

- Đọc README.
- Đọc CODEX_PROJECT_GUIDE.md.
- Đọc SPRINT_ROADMAP.md.
- Kiểm tra cấu trúc dự án.
- Kiểm tra các chức năng đã có.
- Kiểm tra frontend và backend.
- Kiểm tra các luồng nghiệp vụ.
- Xác định lỗi, thiếu sót và rủi ro.

Trong giai đoạn audit, chỉ đọc và phân tích. Không tự ý sửa code.

### Giai đoạn 2: Báo cáo và đề xuất

Trình bày:

1. Cấu trúc dự án thực tế.
2. Những chức năng đã có.
3. Những chức năng còn thiếu.
4. Những lỗi phát hiện được.
5. Những rủi ro bảo mật.
6. Những điểm chưa hợp lý trong nghiệp vụ.
7. Những điểm cần cải thiện UI/UX.
8. Đề xuất kế hoạch triển khai.

Phân biệt rõ:

- Đã xác minh.
- Chưa xác minh.
- Có vấn đề.
- Đề xuất thay đổi.

Không tự ý biến đề xuất thành quyết định.

### Giai đoạn 3: Chờ phê duyệt

Chủ dự án sẽ xem xét báo cáo và xác nhận phương án.

Không bắt đầu triển khai các thay đổi lớn trước khi được đồng ý.

### Giai đoạn 4: Triển khai

- Làm từng chức năng.
- Chia thành các phần nhỏ.
- Kiểm tra sau mỗi phần.
- Không sửa lan man sang các module không liên quan.
- Không tự ý thay đổi công nghệ hoặc dependency.
- Không xóa chức năng đang hoạt động nếu chưa đánh giá tác động.
- Không tuyên bố hoàn thành nếu chưa kiểm thử.

### Giai đoạn 5: Báo cáo

Sau mỗi nhiệm vụ, báo cáo:

- Đã kiểm tra file nào.
- Đã thay đổi file nào.
- Đã thêm hoặc sửa chức năng gì.
- Lý do thay đổi.
- Lệnh kiểm tra đã chạy.
- Kết quả kiểm tra.
- Lỗi còn tồn tại.
- Những việc cần chủ dự án quyết định.

---

## 10. NGUYÊN TẮC QUAN TRỌNG NHẤT

1. Không viết lại dự án từ đầu.
2. Không tự ý thay đổi phạm vi kinh doanh.
3. Không tự ý thêm role.
4. Không tự ý xóa dữ liệu.
5. Không đọc hoặc tiết lộ thông tin bí mật.
6. Không bỏ qua kiểm tra backend authorization.
7. Không chỉ sửa giao diện mà bỏ qua nghiệp vụ.
8. Không chỉ sửa backend mà bỏ qua trải nghiệm người dùng.
9. Không tạo code trùng lặp.
10. Không đánh dấu hoàn thành khi chưa có bằng chứng kiểm thử.
11. Luôn giải thích các thay đổi bằng tiếng Việt.
12. Ưu tiên giải pháp đơn giản, dễ bảo trì và phù hợp với trình độ của nhóm sinh viên.

**Mục tiêu cuối cùng:** Hoàn thiện Secure Home thành một website thương mại điện tử có nghiệp vụ hợp lý, giao diện chuyên nghiệp, bảo mật ở mức phù hợp với phạm vi đồ án và có thể trình bày, giải thích được trước giảng viên.
