# SECURE HOME – Tổng quan dự án

## 1. Giới thiệu

Secure Home là website thương mại điện tử chuyên kinh doanh thiết bị an ninh và nhà thông minh, gồm camera giám sát, khóa cửa thông minh, chuông cửa có hình, cảm biến, thiết bị báo động, đầu ghi hình và phụ kiện.

Phạm vi hiện tại tập trung vào bán sản phẩm trực tuyến. Không tự mở rộng sang quy trình khảo sát/lắp đặt/bảo trì tại nhà hoặc quản lý kỹ thuật viên nếu nhóm chưa thống nhất thay đổi phạm vi.

## 2. Nhóm người dùng

- **Khách hàng (`customer`)**: đăng ký/đăng nhập, xem và tìm kiếm sản phẩm, quản lý giỏ hàng, đặt hàng COD, xem lịch sử đơn.
- **Nhân viên (`employee`)**: truy cập khu vực nhân viên và các nghiệp vụ quản lý được Backend cấp quyền.
- **Quản trị viên (`admin`)**: quản trị hệ thống và được cấp quyền quản lý dữ liệu.

Đăng ký công khai chỉ tạo tài khoản `customer`. Không nhận role từ client.

## 3. Kiến trúc

- Frontend: React + Vite + React Router.
- Backend: Node.js + Express REST API.
- Database: MongoDB + Mongoose.
- Authentication: bcryptjs + JWT.
- Frontend không kết nối MongoDB trực tiếp; mọi thao tác dữ liệu đi qua Backend API.

## 4. Cấu trúc thư mục

- `client/`: giao diện, component, context và API service.
- `server/`: REST API, model, controller, middleware, config và tiện ích.
- `docs/`: kế hoạch Sprint, trạng thái, checklist và hướng dẫn AI.

## 5. Nghiệp vụ chính theo Sprint

1. Nền tảng, tài khoản, xác thực và phân quyền.
2. Sản phẩm, danh mục, thương hiệu và hiển thị catalogue.
3. Giỏ hàng, checkout COD và lịch sử đơn hàng khách hàng.
4. Quản lý đơn hàng và luồng trạng thái.
5. Thanh toán mở rộng, đánh giá sản phẩm.
6. Dashboard và quản trị.
7. Kiểm thử, bảo mật và hoàn thiện.
