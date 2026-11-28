# SECURE HOME

Website thương mại điện tử chuyên kinh doanh thiết bị an ninh và nhà thông minh: camera giám sát, khóa cửa thông minh, chuông cửa có hình, cảm biến, thiết bị báo động và đầu ghi hình.

## Công nghệ

- Frontend: React 19, Vite 8, React Router
- Backend: Node.js, Express 5
- Database: MongoDB, Mongoose
- Authentication: bcryptjs, JWT
- Tooling: ESLint, nodemon

## Cấu trúc

```text
Secure-Home/
├── client/
│   ├── public/images/          # Ảnh placeholder, thay bằng ảnh thật sau
│   └── src/
│       ├── components/
│       ├── contexts/
│       ├── pages/
│       ├── services/
│       └── styles/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── utils/
└── docs/
```

## Yêu cầu môi trường

- Node.js tương thích với các phiên bản dependency trong `package-lock.json` (khuyến nghị Node.js 20.19+).
- MongoDB Community Server đang chạy.
- npm.

## Cài đặt trên Windows

### 1. Backend

```powershell
cd D:\Secure-Home\server
Copy-Item .env.example .env
```

Mở `server/.env` và cấu hình:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/secure_home
JWT_SECRET=your_long_random_secret_at_least_32_characters
```

Tự tạo JWT secret ngẫu nhiên. Không gửi `.env` cho AI, không commit `.env` lên GitHub.

```powershell
npm install
npm run dev
```

Backend: `http://localhost:5000`.

### 2. Frontend

Mở cửa sổ PowerShell khác:

```powershell
cd D:\Secure-Home\client
npm install
npm run dev
```

Mở URL Vite hiển thị trong terminal, mặc định `http://localhost:5173`.

### 3. Kiểm tra chất lượng code

```powershell
cd D:\Secure-Home\client
npm run lint
npm run build
```

Backend có thể kiểm tra cú pháp từng file JavaScript bằng `node --check <file>`.

## API hiện có

| Method          | Endpoint                                          | Quyền                     |
| --------------- | ------------------------------------------------- | ------------------------- |
| POST            | `/api/auth/register`                              | Công khai                 |
| POST            | `/api/auth/login`                                 | Công khai                 |
| POST            | `/api/auth/logout`                                | JWT hợp lệ                |
| GET             | `/api/auth/me`                                    | JWT hợp lệ                |
| GET             | `/api/dashboard/customer`                         | customer                  |
| GET             | `/api/dashboard/employee`                         | employee                  |
| GET             | `/api/dashboard/admin`                            | admin                     |
| GET             | `/api/categories`                                 | Công khai                 |
| GET             | `/api/brands`                                     | Công khai                 |
| GET             | `/api/products`                                   | Công khai                 |
| GET             | `/api/products/:id`                               | Công khai                 |
| POST/PUT/DELETE | `/api/categories`, `/api/brands`, `/api/products` | employee/admin theo route |
| GET/POST        | `/api/cart`                                       | customer + JWT            |
| POST            | `/api/cart/items`                                 | customer + JWT            |
| PATCH/DELETE    | `/api/cart/items/:itemId`                         | customer + JWT            |
| POST            | `/api/orders/checkout`                            | customer + JWT            |
| GET             | `/api/orders/checkout/quote`                      | customer + JWT            |
| GET             | `/api/orders/checkout/status/:key`                | customer + JWT            |
| GET             | `/api/orders/my`                                  | customer + JWT            |
| GET             | `/api/orders/my/:id`                              | Chủ sở hữu đơn + JWT      |
| GET             | `/api/shipping/cod`                               | Công khai                 |
| PUT             | `/api/shipping/cod`                               | admin + JWT               |

API được bảo vệ nhận token qua header:

```http
Authorization: Bearer <access_token>
```

## Vai trò

- `customer`: xem sản phẩm, quản lý giỏ hàng, checkout, xem lịch sử đơn hàng.
- `employee`: dashboard nhân viên và các nghiệp vụ được cấp quyền.
- `admin`: quản trị hệ thống.

Đăng ký công khai luôn tạo `customer`. Không nhận `role` từ dữ liệu đăng ký của client. Không tự ý thêm lại role `technician` nếu chưa có quyết định thay đổi phạm vi dự án.

## Tài liệu dự án

- `docs/project-overview.md`: mục tiêu và kiến trúc.
- `docs/functional-diagram.md`: sơ đồ chức năng.
- `docs/sprint-plan.md`: phạm vi và trạng thái Sprint.
- `docs/CURRENT_STATUS.md`: trạng thái kỹ thuật mới nhất.
- `docs/AI_WORKING_GUIDE.md`: nguyên tắc làm việc dành cho AI.
- `docs/AI_HANDOFF.md`: hướng dẫn bàn giao cho AI khác.
- `docs/sprint3-test-checklist.md`: kiểm thử giỏ hàng và đặt hàng.

## Lưu ý bảo mật

- Không chia sẻ/commit `.env`, JWT secret, mật khẩu hoặc dữ liệu khách hàng thật.
- Password được hash bằng bcrypt.
- JWT hiện có thời hạn 1 ngày; logout tăng `tokenVersion` để vô hiệu hóa token cũ.
- Frontend hiện lưu token trong `localStorage`, phù hợp đồ án/demo nhưng có rủi ro XSS. Không xem đây là cấu hình production hoàn chỉnh.
- Admin cấu hình phí COD bằng `PUT /api/shipping/cod` với JSON chứa trường `fee` là số nguyên không âm. Phí mặc định là 0 cho đến khi được cấu hình. Mỗi đơn giữ phí áp dụng tại thời điểm đặt.
- Checkout ưu tiên transaction trên replica set hoặc cụm sharded có hỗ trợ session. Trên standalone, backend lưu bản ghi checkout và tự phục hồi các bước dở dang. Các dấu giữ, bán hoặc hoàn tồn trên tài liệu sản phẩm được giữ để chặn cập nhật lặp.
- Kiểm thử checkout bằng `node --test tests/checkout.integration.test.js` trong thư mục `server`. Bộ kiểm thử dùng database tạm trên MongoDB local, mặc định cổng 27017, và xóa database tạm sau khi chạy.
- Thanh toán hiện chỉ hỗ trợ COD; không nhập thông tin thẻ ngân hàng vào website.

## Demo và nghiệm thu

- Dùng môi trường demo có tài khoản thuộc ba vai trò và sản phẩm có tồn đã được duyệt. Catalogue chính thức được khởi tạo với tồn bằng 0.
- Đăng ký và đăng nhập bằng Customer. Kiểm tra tìm kiếm, bộ lọc, giỏ, đặt COD rồi mở chi tiết đơn vừa tạo.
- Đăng nhập Employee. Xác nhận đơn, chuẩn bị, bàn giao và xác nhận giao. Ghi số tiền thực thu cùng mã chứng từ. Dùng đơn khác để thử giao thất bại, nhận lại và hoàn tồn.
- Đăng nhập Admin. Đối soát COD, duyệt điều chỉnh tồn và mở **Báo cáo** để đối chiếu số liệu. Bộ lọc đơn và COD dùng ngày đặt đơn. Biến động kho dùng ngày phát sinh theo giờ Việt Nam, còn số tồn là ảnh chụp hiện tại. Tổng giá trị đơn kể cả đơn đã hủy. COD còn cần thu chỉ bao gồm các đơn chưa ghi nhận khoản thu và chưa đóng.
- Trong **Nhân viên**, tạo tài khoản thử, đăng nhập ở cửa sổ khác, vô hiệu hóa từ Admin và kiểm tra phiên cũ bị từ chối. Kích hoạt lại rồi đăng nhập mới.
- Chạy bộ kiểm thử tích hợp từ thư mục `server` bằng `node --test tests/*.test.js`. Bộ kiểm thử tạo database tạm, tách khỏi dữ liệu demo.
