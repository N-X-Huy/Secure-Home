# SECURE HOME

Website thương mại điện tử bán thiết bị an ninh và nhà thông minh. Dự án phục vụ mục đích học tập/đồ án, gồm khu vực khách hàng và khu vực quản trị dành cho Employee/Admin.

## 1. Công nghệ

| Thành phần | Công nghệ                                  |
| ---------- | ------------------------------------------ |
| Frontend   | React 19, Vite 8, React Router             |
| Backend    | Node.js, Express 5 (CommonJS)              |
| Database   | MongoDB Atlas hoặc MongoDB local, Mongoose |
| Xác thực   | bcryptjs, JSON Web Token (JWT)             |
| Công cụ    | npm, ESLint, nodemon                       |

## 2. Cấu trúc dự án

```text
Secure-Home/
├── client/                 # React frontend
│   ├── public/images/      # Banner, ảnh sản phẩm và ảnh dự phòng
│   └── src/
│       ├── components/
│       ├── contexts/
│       ├── pages/
│       ├── services/
│       └── styles/
├── server/                 # Express REST API
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   └── utils/
├── docs/                   # Tổng quan, roadmap và hướng dẫn dự án
├── .gitignore
└── README.md
```

## 3. Yêu cầu môi trường

- Windows 10/11 hoặc hệ điều hành có thể chạy Node.js.
- Node.js 20.19+ hoặc 22.12+.
- npm (được cài cùng Node.js).
- Tài khoản MongoDB Atlas có quyền truy cập Project và Cluster của nhóm; hoặc MongoDB local nếu chỉ chạy môi trường riêng.

## 4. Cài đặt dự án

Clone repository:

```powershell
git clone https://github.com/N-X-Huy/Secure-Home.git
cd Secure-Home
```

### 4.1. Cấu hình Backend

Mở terminal thứ nhất:

```powershell
cd server
Copy-Item .env.example .env
```

Mở `server/.env` và điền thông tin kết nối MongoDB cùng JWT secret:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://YOUR_DB_USERNAME:YOUR_DB_PASSWORD@YOUR_CLUSTER_HOST/secure_home?retryWrites=true&w=majority&authSource=admin
JWT_SECRET=replace_with_a_long_random_secret
```

**Lưu ý:**

- Thay `YOUR_DB_USERNAME`, `YOUR_DB_PASSWORD` và `YOUR_CLUSTER_HOST` bằng thông tin Database User và connection string thực tế của Atlas.
- Database dùng chung của nhóm có tên `secure_home`. Nếu nhóm đang cấu hình tên database khác, phải thống nhất và dùng đúng tên đó trong URI.
- Nếu mật khẩu chứa ký tự đặc biệt như `@`, `#`, `/`, `:` hoặc `%`, cần URL-encode phần mật khẩu trước khi đưa vào URI.
- Tạo `JWT_SECRET` đủ dài và khó đoán. Mỗi máy có thể tự tạo secret riêng; không cần dùng chung secret nếu mỗi thành viên chạy backend riêng trên máy của mình.
- Không đưa file `.env` hoặc connection string chứa mật khẩu lên GitHub.

Cài dependencies và chạy backend:

```powershell
npm ci
npm run dev
```

Backend mặc định chạy tại `http://localhost:5000`. Truy cập `http://localhost:5000/` để kiểm tra thông báo API.

### 4.2. Cấu hình MongoDB Atlas cho nhóm

Các bước này do người quản lý Atlas của nhóm thực hiện:

1. Tạo một Project và Cluster dùng chung cho Secure Home.
2. Mời các thành viên vào Project Atlas. Quyền Project chỉ cho phép quản lý tài nguyên Atlas; nó không thay thế Database User dùng bởi ứng dụng.
3. Tạo Database User cho ứng dụng, đặt quyền `readWrite` trên database `secure_home`.
4. Thêm địa chỉ IP công khai của từng thành viên vào **Security → Network Access → IP Access List**.
5. Vào **Connect → Drivers** để lấy connection string và điền vào `MONGODB_URI` trong `.env` của từng máy.

Nhóm có thể dùng một Database User chung để đơn giản hóa cấu hình đồ án. Khi đó, các máy dùng cùng `MONGODB_URI` nhưng vẫn giữ file `.env` riêng trên từng máy. Không gửi mật khẩu qua repository hoặc commit vào Git.

Nếu dùng chung một Database User, cần hiểu rằng tất cả thành viên đang chia sẻ cùng thông tin đăng nhập database. Chỉ chia sẻ trong nhóm và đổi mật khẩu nếu thông tin bị lộ.

MongoDB Atlas tạo database/collection khi ứng dụng ghi dữ liệu lần đầu; không cần tự tạo database rỗng trước.

### 4.3. Cấu hình Frontend

Mở terminal thứ hai tại thư mục gốc dự án:

```powershell
cd client
npm ci
npm run dev
```

Mở URL Vite hiển thị trong terminal, mặc định là `http://localhost:5173`.

Frontend gọi Backend tại `http://localhost:5000/api` theo cấu hình mặc định trong service. Nếu thay đổi địa chỉ backend, kiểm tra cấu hình `VITE_API_URL` và CORS `CLIENT_URL` tương ứng.

## 5. Các lệnh kiểm tra

Frontend, chạy trong `client/`:

```powershell
npm run lint
npm run build
```

Backend, chạy trong `server/`:

```powershell
node --check server.js
node --test tests/*.test.js
```

Bộ integration test hiện kết nối tới MongoDB local tại `127.0.0.1:27017` (một số test cho phép cấu hình cổng qua `SPRINT2_MONGO_PORT`). Test tạo database tạm có tên riêng và xóa dữ liệu test sau khi hoàn tất. Cần có MongoDB local đang chạy để thực hiện; **không đổi test sang database Atlas dùng chung của nhóm**.

## 6. Vai trò người dùng

| Role       | Chức năng tổng quát                                                                  |
| ---------- | ------------------------------------------------------------------------------------ |
| `customer` | Xem/tìm kiếm sản phẩm, quản lý giỏ hàng, đặt hàng COD và xem đơn hàng của chính mình |
| `employee` | Truy cập dashboard và thực hiện nghiệp vụ quản lý được cấp quyền                     |
| `admin`    | Quản trị hệ thống, nhân viên, báo cáo và các nghiệp vụ được phân quyền               |

Đăng ký công khai luôn tạo tài khoản `customer`. Không nhận role `employee` hoặc `admin` từ dữ liệu đăng ký do frontend gửi lên. Quyền truy cập phải được kiểm tra ở backend.

## 7. Nghiệp vụ chính

- Danh mục, thương hiệu và catalogue sản phẩm.
- Tìm kiếm, lọc và xem chi tiết sản phẩm.
- Đăng ký, đăng nhập và phân quyền.
- Giỏ hàng và đặt hàng thanh toán khi nhận hàng (COD).
- Khách hàng xem lịch sử và chi tiết đơn hàng của chính mình.
- Employee/Admin quản lý đơn hàng theo quyền.
- Quản lý sản phẩm, danh mục, thương hiệu và tồn kho.
- Admin quản lý nhân viên, báo cáo và các nghiệp vụ quản trị.

Dự án hiện tập trung vào bán sản phẩm trực tuyến và COD; không mặc định bao gồm dịch vụ khảo sát, lắp đặt, bảo trì hoặc quản lý kỹ thuật viên.

## 8. Tài liệu trong repository

- `docs/project-overview.md`: tổng quan mục tiêu, vai trò và kiến trúc.

## 9. Lưu ý bảo mật và dữ liệu

- Không commit `server/.env`, mật khẩu MongoDB, JWT secret, token hoặc dữ liệu khách hàng thật.
- Chỉ commit `server/.env.example` với giá trị mẫu, không chứa thông tin đăng nhập thật.
- Không dùng tài khoản Atlas đăng nhập Project làm Database User cho ứng dụng.
- Không mở Network Access toàn bộ Internet (`0.0.0.0/0`) chỉ để tiện kết nối; ưu tiên thêm IP của từng thành viên.
- Frontend hiện lưu access token trong `localStorage`; đây là lựa chọn đơn giản cho đồ án/demo, có rủi ro nếu xảy ra XSS và không nên xem là cấu hình production hoàn chỉnh.
- Website hiện hỗ trợ thanh toán COD, không nhập thông tin thẻ ngân hàng.
- Khi nhiều thành viên cùng thao tác trên database chung, thay đổi dữ liệu của người này sẽ xuất hiện với người khác. Không dùng dữ liệu thật hoặc xóa/sửa dữ liệu chung khi chưa thống nhất trong nhóm.
