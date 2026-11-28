# SECURE HOME — SPRINT ROADMAP

> Kế hoạch rà soát, thiết kế lại và hoàn thiện dự án Secure Home.
>
> **Nguyên tắc triển khai:** Audit trước → Thống nhất nghiệp vụ → Thiết kế UI/UX → Chốt kế hoạch → Triển khai từng Sprint → Kiểm thử tổng thể.

---

# PHẦN I. ĐỊNH HƯỚNG VÀ NGUYÊN TẮC

## 1. Mục tiêu tổng thể

Hoàn thiện Secure Home thành một website thương mại điện tử chuyên kinh doanh thiết bị an ninh và nhà thông minh.

Dự án cần đáp ứng bốn mục tiêu:

1. Nghiệp vụ thương mại điện tử hợp lý và nhất quán.
2. Giao diện hiện đại, chuyên nghiệp, dễ sử dụng.
3. Phân quyền và bảo vệ dữ liệu phù hợp.
4. Code có cấu trúc rõ ràng, dễ bảo trì và có thể giải thích khi bảo vệ đồ án.

## 2. Quyết định đã được chủ dự án xác nhận

- Thiết kế lại cả giao diện khách hàng và dashboard Employee/Admin.
- Được phép đánh giá lại quy trình nghiệp vụ, không bắt buộc giữ nguyên mọi chức năng cũ.
- Không được tự ý thay đổi phạm vi kinh doanh.
- Ưu tiên kiểm tra toàn bộ dự án trước khi chỉnh sửa.
- Sau khi audit mới đề xuất thiết kế và kế hoạch triển khai.
- Không để Codex tự ý sửa code ngay trong giai đoạn audit.

## 3. Quy tắc phạm vi

Secure Home là website bán thiết bị an ninh và nhà thông minh.

Các nghiệp vụ chính:

- Sản phẩm.
- Danh mục.
- Thương hiệu.
- Tìm kiếm và lọc.
- Tài khoản.
- Giỏ hàng.
- Đặt hàng.
- Quản lý đơn hàng.
- Quản lý tồn kho.
- Quản lý khách hàng.
- Quản lý nhân viên.
- Quản trị hệ thống.
- Thống kê và báo cáo.

Không tự ý thêm các nghiệp vụ:

- Tư vấn kỹ thuật.
- Khảo sát công trình.
- Lắp đặt thiết bị.
- Bảo trì, bảo dưỡng.
- Quản lý kỹ thuật viên.

Chỉ thêm khi chủ dự án phê duyệt.

## 4. Vai trò người dùng

Chỉ sử dụng ba role:

- `customer`
- `employee`
- `admin`

Không thêm role `technician`.

---

# PHẦN II. CÁC GIAI ĐOẠN THỰC HIỆN

## PHASE 0 — PROJECT AUDIT

<status>Chưa xác nhận hoàn thành</status>

### Mục tiêu

Hiểu chính xác trạng thái hiện tại của dự án trước khi sửa code.

### Công việc

#### A. Kiểm tra cấu trúc

- Kiểm tra toàn bộ thư mục `client`.
- Kiểm tra toàn bộ thư mục `server`.
- Kiểm tra `package.json`.
- Kiểm tra các thư mục components, pages, services, contexts, models, controllers, routes, middleware.
- Kiểm tra các file cấu hình không chứa thông tin bí mật.
- Kiểm tra các file tài liệu hiện có.

Không đọc nội dung `server/.env`.

#### B. Kiểm tra frontend

- Kiểm tra routing.
- Kiểm tra AuthContext.
- Kiểm tra ProtectedRoute.
- Kiểm tra Header và Footer.
- Kiểm tra các trang sản phẩm.
- Kiểm tra ProductCard.
- Kiểm tra trang chi tiết sản phẩm.
- Kiểm tra giỏ hàng.
- Kiểm tra checkout.
- Kiểm tra trang lịch sử đơn hàng.
- Kiểm tra dashboard.
- Kiểm tra responsive.
- Kiểm tra trạng thái loading, error và empty.

#### C. Kiểm tra backend

- Kiểm tra kết nối MongoDB.
- Kiểm tra User Model.
- Kiểm tra Category Model.
- Kiểm tra Brand Model.
- Kiểm tra Product Model.
- Kiểm tra Cart Model.
- Kiểm tra Order Model.
- Kiểm tra auth middleware.
- Kiểm tra role middleware.
- Kiểm tra các API.
- Kiểm tra validation.
- Kiểm tra xử lý lỗi.
- Kiểm tra quyền truy cập dữ liệu.

#### D. Kiểm tra luồng nghiệp vụ

Đánh giá các luồng:

1. Đăng ký và đăng nhập.
2. Xem danh sách sản phẩm.
3. Tìm kiếm và lọc sản phẩm.
4. Xem chi tiết sản phẩm.
5. Thêm vào giỏ hàng.
6. Cập nhật giỏ hàng.
7. Checkout.
8. Tạo đơn hàng.
9. Cập nhật tồn kho.
10. Xem lịch sử đơn hàng.
11. Quản lý sản phẩm.
12. Quản lý đơn hàng.

#### E. Kiểm tra kỹ thuật

- Kiểm tra lỗi code.
- Kiểm tra import/export.
- Kiểm tra các thành phần trùng lặp.
- Kiểm tra các API chưa được sử dụng.
- Kiểm tra các component không còn sử dụng.
- Kiểm tra các dependency.
- Kiểm tra khả năng build frontend.
- Kiểm tra lint frontend.
- Kiểm tra cú pháp backend.
- Kiểm tra khả năng chạy ứng dụng khi có môi trường phù hợp.

Không tự ý cài hoặc nâng cấp dependency.

### Đầu ra bắt buộc

Codex phải báo cáo:

| Nội dung        | Kết quả cần có                       |
| --------------- | ------------------------------------ |
| Cấu trúc dự án  | Cấu trúc thực tế                     |
| Sprint 1        | Chức năng đã có và phần cần kiểm tra |
| Sprint 2        | Chức năng đã có và phần cần kiểm tra |
| Sprint 3        | Chức năng đã có và phần cần kiểm tra |
| Sprint 4 trở đi | Những phần chưa triển khai           |
| Frontend        | Lỗi và thiếu sót                     |
| Backend         | Lỗi và thiếu sót                     |
| Database        | Đánh giá cấu trúc và quan hệ dữ liệu |
| Security        | Các rủi ro phát hiện                 |
| UI/UX           | Các điểm cần cải thiện               |
| Nghiệp vụ       | Các điểm chưa hợp lý                 |
| Đề xuất         | Phương án xử lý và mức độ ưu tiên    |

### Điều kiện hoàn thành

- Có báo cáo audit.
- Có danh sách lỗi và vấn đề.
- Có danh sách chức năng đã xác minh.
- Có danh sách phần chưa xác minh.
- Có đề xuất cải thiện.
- Không có thay đổi code ngoài ý muốn.

**Không được chuyển sang triển khai chỉ vì đã đọc xong code. Phải trình bày kết quả và chờ chủ dự án thống nhất.**

---

## PHASE 1 — BUSINESS ANALYSIS & UI/UX DESIGN

<status>Chưa xác nhận hoàn thành</status>

### Mục tiêu

Đánh giá lại nghiệp vụ và thiết kế tổng thể trước khi triển khai giao diện.

### 1. Phân tích nghiệp vụ

Codex cần đánh giá:

- Quy trình mua hàng.
- Quy trình xử lý đơn hàng.
- Quy trình quản lý sản phẩm.
- Quy trình quản lý tồn kho.
- Quy trình quản lý khách hàng.
- Quy trình quản lý nhân viên.
- Quy trình quản trị.

Với mỗi nghiệp vụ, cần xác định:

1. Ai là người thực hiện?
2. Người đó có quyền gì?
3. Dữ liệu đầu vào là gì?
4. Hệ thống xử lý thế nào?
5. Kết quả đầu ra là gì?
6. Các trường hợp lỗi có thể xảy ra?
7. Có cần xác nhận trước khi thực hiện không?

Không tạo chức năng chỉ để làm giao diện trông đầy đủ. Mọi chức năng cần có mục đích nghiệp vụ rõ ràng.

### 2. Thiết kế Customer Storefront

Định hướng các trang:

- Trang chủ.
- Danh sách sản phẩm.
- Chi tiết sản phẩm.
- Giỏ hàng.
- Thanh toán.
- Kết quả đặt hàng.
- Lịch sử đơn hàng.
- Chi tiết đơn hàng.
- Đăng nhập.
- Đăng ký.
- Hồ sơ cá nhân.

Đánh giá xem có cần bổ sung trang hoặc thành phần nào không trước khi triển khai.

### 3. Thiết kế Employee/Admin Dashboard

Đánh giá và đề xuất:

- Dashboard tổng quan.
- Quản lý sản phẩm.
- Quản lý danh mục.
- Quản lý thương hiệu.
- Quản lý đơn hàng.
- Quản lý tồn kho.
- Quản lý khách hàng.
- Quản lý nhân viên.
- Thống kê và báo cáo.

Không mặc định tất cả vai trò đều có quyền truy cập mọi chức năng.

### 4. Nguyên tắc UI/UX

Phong cách:

- Dark Navy.
- White.
- Teal.
- Hiện đại.
- Chuyên nghiệp.
- Dễ đọc.
- Dễ thao tác.

Yêu cầu:

- Responsive.
- Navigation rõ ràng.
- Form dễ sử dụng.
- Bảng dữ liệu dễ đọc.
- Bộ lọc hợp lý.
- Loading state.
- Empty state.
- Error state.
- Success feedback.
- Confirmation cho thao tác quan trọng.

### Đầu ra bắt buộc

- Sơ đồ nghiệp vụ.
- Danh sách chức năng theo role.
- Cấu trúc trang khách hàng.
- Cấu trúc dashboard.
- Đề xuất UI/UX.
- Danh sách chức năng cần giữ, sửa, bỏ hoặc bổ sung.
- Lý do của từng thay đổi lớn.

### Điều kiện hoàn thành

Chủ dự án đã xem và đồng ý với phương án nghiệp vụ và thiết kế.

---

## PHASE 2 — REBASELINE SPRINT

<status>Đã cập nhật kế hoạch 5 Sprint — chờ chủ dự án xác nhận trước khi triển khai</status>

### Mục tiêu

Sau audit và phân tích nghiệp vụ, cập nhật lại kế hoạch Sprint dựa trên tình trạng code thực tế.

Codex cần phân loại từng chức năng:

- Đã hoàn thiện và kiểm thử.
- Đã có code nhưng chưa kiểm thử.
- Có code nhưng cần sửa.
- Chưa triển khai.
- Không còn cần thiết.
- Cần quyết định từ chủ dự án.

Không triển khai lại những chức năng đã hoạt động tốt.

### Đầu ra

Một kế hoạch Sprint mới bao gồm:

- Mục tiêu.
- Phạm vi.
- Chức năng.
- Backend cần làm.
- Frontend cần làm.
- Database cần thay đổi.
- Phụ thuộc giữa các chức năng.
- Tiêu chí nghiệm thu.
- Test cases.

Phải chờ chủ dự án xác nhận kế hoạch trước khi bắt đầu các thay đổi lớn.

---

# PHẦN III. KẾ HOẠCH 5 SPRINT

Kế hoạch này thay thế thứ tự 7 Sprint dự kiến. Số Sprint dưới đây thuộc kế hoạch mới. Các kết quả audit theo số Sprint cũ vẫn là bằng chứng về hiện trạng. Cả 5 Sprint đang chờ xác nhận kế hoạch trước khi bắt đầu.

## Quy tắc nghiệp vụ áp dụng xuyên suốt

- **Đơn hàng và COD.** Theo dõi riêng trạng thái thực hiện đơn và trạng thái thu tiền. Luồng chính của đơn là Chờ xác nhận → Đã xác nhận → Đang chuẩn bị → Đang giao → Đã giao. Hủy thông thường chỉ ở Chờ xác nhận hoặc Đã xác nhận, trước khi xuất hàng. COD đi từ Chưa thu → Đã thu, chờ đối soát → Đã đối soát. Chênh lệch chuyển sang Cần đối soát. Đơn đã đóng mà chưa thu tiền được ghi nhận Không phát sinh thu. Báo cáo phân biệt giá trị đơn, COD đã thu và COD đã đối soát.
- **Phí giao hàng.** Admin cấu hình một mức cố định. Backend lấy mức đang áp dụng, tính tổng COD từ tiền hàng và phí giao, rồi lưu mức phí cùng tổng tiền tại thời điểm đặt. Thay đổi cấu hình chỉ áp dụng cho đơn mới. Nếu giá, phí hoặc số lượng thay đổi so với bản khách vừa xác nhận, yêu cầu khách xem và xác nhận lại.
- **Giao thất bại và hoàn tồn.** Sau lần giao đầu tiên thất bại, cho phép tối đa hai lần giao lại. Nếu cả hai lần giao lại đều thất bại, chuyển sang Chờ nhận lại. Mỗi lần giao có kết quả và lý do. Khi thực nhận, kiểm đếm theo từng dòng hàng và chỉ hoàn tồn phần được xác nhận còn bán được. Hàng hỏng, thiếu hoặc chưa kiểm tra được ghi nhận riêng. Hoàn tồn không vượt số lượng đã xuất và xác nhận lặp không làm tăng tồn lần nữa. Đơn hủy trước xuất chỉ hoàn tồn một lần sau khi xác nhận hàng còn bán được.
- **Quyền vận hành.** Employee được xem và xử lý các đơn trong hệ thống theo quy tắc chuyển trạng thái, không cần phân công theo nhân viên. Employee có thể ghi nhận bằng chứng thu COD, cập nhật catalogue, xem tồn và đề nghị điều chỉnh. Admin có toàn quyền xử lý ngoại lệ đơn hàng, đối soát COD, cấu hình phí giao, quyết định ngừng bán hoặc lưu trữ sản phẩm và duyệt điều chỉnh tồn. Thao tác ngoại lệ lưu người thực hiện, thời điểm và lý do. Customer chỉ truy cập giỏ và đơn của mình. API sửa sản phẩm không dùng để ghi đè tồn.
- **Phạm vi chung.** Thiết kế lại Storefront và Dashboard, giữ các chức năng đã kiểm chứng và ưu tiên vấn đề ảnh hưởng đến nghiệp vụ, dữ liệu hoặc phân quyền. Kế hoạch chỉ bao gồm bán thiết bị và COD. Thanh toán online, lắp đặt và bảo trì nằm ngoài phạm vi.

## SPRINT 1 — XÁC MINH NỀN TẢNG

### Mục tiêu

Xác minh nền tảng xác thực, phân quyền và catalogue trước khi thay đổi checkout.

### Chức năng cụ thể

- Kiểm tra đăng ký, đăng nhập, khôi phục phiên, đăng xuất và bảo vệ API theo ba role.
- Xác minh quyền sở hữu giỏ và đơn. Sửa lỗi phân quyền hoặc phiên ảnh hưởng đến luồng chính.
- Sửa phân trang, tìm kiếm từ Header, đồng bộ bộ lọc với URL và hiển thị sản phẩm ngừng bán.

### Phạm vi không thực hiện

Checkout mới, thay đổi tồn kho, xử lý đơn cho staff và thiết kế lại toàn bộ giao diện.

### Phụ thuộc

Kế hoạch được duyệt và có môi trường kiểm thử cách ly với tài khoản cho ba role.

### Điều kiện nghiệm thu

- Đăng ký công khai luôn tạo Customer. API trả 401 khi thiếu phiên hợp lệ và 403 khi sai role. Token cũ bị từ chối sau khi đăng xuất thành công.
- Hai Customer không thể đọc hoặc sửa giỏ, đơn của nhau. Customer không truy cập được API quản trị.
- Tìm kiếm và bộ lọc kết hợp cho kết quả đúng. Số sản phẩm trả về khớp thông tin phân trang. Sản phẩm ngừng bán không xuất hiện ở danh sách hoặc chi tiết công khai.

## SPRINT 2 — CHECKOUT COD VÀ CUSTOMER STOREFRONT

### Mục tiêu

Đảm bảo checkout có thể gửi lại an toàn và hoàn thiện trải nghiệm mua hàng của Customer.

### Chức năng cụ thể

- Admin cấu hình phí giao cố định. Backend xác minh giá và tồn, tính tổng COD và lưu snapshot giá, phí, thông tin giao hàng và các dòng đã đặt.
- Ưu tiên MongoDB transaction nếu môi trường hỗ trợ để chốt đơn, trừ tồn và tất toán đúng các dòng giỏ. Áp dụng idempotency cho cả hai phương án.
- Nếu môi trường không hỗ trợ transaction, dùng checkout record bền vững, khóa idempotency theo khách và lần đặt, cùng kiểm soát phiên bản giỏ. Trừ tồn có điều kiện và ghi dấu giữ hàng trong cùng cập nhật từng sản phẩm. Lưu quyết định chốt hoặc hoàn tác để tiến trình phục hồi có thể tiếp tục an toàn. Ràng buộc duy nhất theo checkout bảo đảm tối đa một đơn. Đồng bộ lại giỏ nếu bước này lỗi sau khi đơn đã lưu.
- Thiết kế lại trang chủ, catalogue, chi tiết sản phẩm, giỏ, checkout, xác nhận đơn và khu vực tài khoản. Thêm chi tiết đơn theo quyền sở hữu, phản hồi khi giỏ thay đổi và tra lại trạng thái checkout khi kết quả chưa rõ.

### Phạm vi không thực hiện

Phí theo vùng, thanh toán online, màn hình vận hành đơn cho staff và báo cáo COD.

### Phụ thuộc

Sprint 1 đạt nghiệm thu. Cần xác minh khả năng hỗ trợ transaction ở môi trường triển khai và chuẩn bị môi trường kiểm thử lỗi có quyền ghi.

### Điều kiện nghiệm thu

- Backend tính đúng tổng COD. Đổi phí cấu hình không làm đổi phí của đơn cũ. Khách được yêu cầu xác nhận lại khi giá, phí hoặc số lượng thay đổi.
- Hai khách tranh phần tồn cuối không làm tồn âm. Gửi lại cùng một checkout trả cùng kết quả và tạo tối đa một đơn.
- Thử lỗi giữa các bước giữ tồn, tạo đơn, hoàn tác và tất toán giỏ. Phương án sử dụng phải phục hồi nhất quán, tránh trừ hoặc hoàn hai lần và giữ phần giỏ thêm sau đó.
- Trang xác nhận chỉ báo thành công khi có đơn đã lưu. Storefront hoàn thành luồng mua và xem đơn trên desktop và mobile.

## SPRINT 3 — DASHBOARD XỬ LÝ ĐƠN VÀ COD

### Mục tiêu

Cho Employee và Admin vận hành đơn COD, theo dõi giao hàng và xử lý hàng trả có lịch sử.

### Chức năng cụ thể

- Tạo bố cục Dashboard riêng, hàng đợi đơn, tìm theo mã, lọc theo ngày và trạng thái, xem chi tiết và lịch sử.
- Cho Employee xem và xử lý đơn trong hệ thống theo trạng thái. Cho Admin xử lý ngoại lệ có lý do.
- Hỗ trợ hủy trước xuất, ghi nhận lần giao thất bại, giao lại tối đa hai lần, chờ nhận lại, kiểm hàng và hoàn tồn phần còn bán được.
- Ghi chứng từ thu COD riêng với trạng thái đơn. Admin xác nhận đối soát và xử lý chênh lệch.

### Phạm vi không thực hiện

Phân công đơn theo nhân viên, tích hợp hãng vận chuyển và quản lý điều chỉnh kho ngoài luồng đơn.

### Phụ thuộc

Sprint 2 có đơn COD, snapshot và cơ chế biến động tồn có thể truy vết, gửi lại an toàn.

### Điều kiện nghiệm thu

- Employee xem và xử lý đơn mà không cần được phân công. Customer chỉ xem đơn của mình. API từ chối chuyển trạng thái trái quy tắc.
- Thất bại ở lần giao lại thứ hai chuyển đơn sang Chờ nhận lại. Giao thất bại chưa làm tăng tồn. Nhận hàng chỉ hoàn phần đạt kiểm tra và xác nhận lặp không hoàn hai lần.
- Đánh dấu Đã giao không tự ghi tiền đã thu. Chênh lệch COD được chuyển đến Admin và mọi thao tác ngoại lệ có lịch sử.

## SPRINT 4 — QUẢN LÝ CATALOGUE VÀ TỒN KHO

### Mục tiêu

Cung cấp màn hình quản lý catalogue và điều chỉnh tồn đúng quyền, có lịch sử.

### Chức năng cụ thể

- Quản lý sản phẩm, danh mục và thương hiệu. Admin quyết định ngừng bán hoặc lưu trữ đối tượng đã được tham chiếu.
- Cho Employee xem tồn, kiểm đếm và đề nghị điều chỉnh. Cho Admin duyệt hoặc từ chối, xử lý hàng thiếu/hỏng và xem lịch sử.
- Điều chỉnh tồn theo số tăng hoặc giảm có lý do. Hiển thị hàng hết và hàng dưới ngưỡng tồn thấp.

### Phạm vi không thực hiện

Quản lý đa kho, nhập mua từ nhà cung cấp và quản lý hồ sơ khách hàng độc lập.

### Phụ thuộc

Sprint 3 có bố cục Dashboard cùng lịch sử tồn từ checkout, hủy và nhận lại hàng.

### Điều kiện nghiệm thu

- Quyền sửa catalogue, ngừng bán và duyệt tồn được kiểm tra tại API. Employee không ghi đè tồn qua API sản phẩm.
- Mỗi điều chỉnh được duyệt chỉ áp dụng một lần, ghi đủ người thực hiện và lý do, giữ tồn nguyên không âm khi chạy đồng thời với checkout.
- Sản phẩm ngừng bán biến mất khỏi catalogue công khai, lịch sử đơn vẫn đọc được và Customer có thể gỡ dòng không khả dụng khỏi giỏ.

## SPRINT 5 — BÁO CÁO VÀ NGHIỆM THU

### Mục tiêu

Hoàn thiện quản trị nhân viên, báo cáo và xác minh toàn bộ luồng COD trên cả hai giao diện.

### Chức năng cụ thể

- Báo cáo số đơn theo trạng thái, tồn kho, tổng giá trị đơn, COD đã thu và COD đã đối soát theo kỳ.
- Bổ sung quản lý nhân viên cho Admin và kiểm tra quyền với các thao tác quản trị.
- Kiểm thử tích hợp, các ca cạnh tranh và phục hồi, phân quyền, giao diện responsive và cập nhật tài liệu demo.

### Phạm vi không thực hiện

Thanh toán online, đánh giá sản phẩm, mã giảm giá, lắp đặt và bảo trì.

### Phụ thuộc

Sprint 3–4 cung cấp lịch sử trạng thái đơn, sự kiện COD và biến động tồn để đối chiếu báo cáo.

### Điều kiện nghiệm thu

- Báo cáo khớp dữ liệu đối chiếu, tách được giá trị đơn và hai mốc thu, đối soát COD.
- Chỉ Admin truy cập được chức năng quản lý nhân viên. Các luồng chính từ Customer đến Employee/Admin và các ca lỗi trọng yếu có kết quả kiểm thử.
- Lint, build và kiểm tra cú pháp đạt. Storefront và Dashboard được kiểm tra trên desktop, tablet và mobile.

---

# PHẦN IV. QUY TẮC KIỂM THỬ VÀ NGHIỆM THU

## 1. Không đánh đồng các trạng thái

Mỗi chức năng phải được đánh dấu theo một trong các trạng thái:

| Trạng thái   | Ý nghĩa                                      |
| ------------ | -------------------------------------------- |
| NOT STARTED  | Chưa triển khai                              |
| IN PROGRESS  | Đang triển khai                              |
| IMPLEMENTED  | Đã có code nhưng chưa đủ bằng chứng kiểm thử |
| TESTING      | Đang kiểm thử                                |
| PASS         | Đã kiểm thử đạt tiêu chí                     |
| BLOCKED      | Bị chặn bởi vấn đề hoặc phụ thuộc            |
| NEEDS REVIEW | Cần chủ dự án xem xét                        |

Chỉ được đánh dấu PASS khi có bằng chứng kiểm thử.

## 2. Phân biệt kiểm tra code và kiểm thử nghiệp vụ

Ví dụ:

- `npm run build` thành công không chứng minh checkout hoạt động.
- `node --check` thành công không chứng minh API trả về đúng dữ liệu.
- Trang hiển thị được không chứng minh backend phân quyền chính xác.
- API trả về HTTP 200 không chứng minh nghiệp vụ đúng.

Cần kết hợp:

- Kiểm tra code.
- Kiểm thử API.
- Kiểm thử database.
- Kiểm thử giao diện.
- Kiểm thử quyền.
- Kiểm thử các trường hợp lỗi.

## 3. Báo cáo sau mỗi Sprint

Mỗi Sprint cần có báo cáo:

1. Mục tiêu Sprint.
2. Phạm vi đã thống nhất.
3. Những chức năng đã hoàn thành.
4. File đã thay đổi.
5. API đã thêm hoặc sửa.
6. Database đã thay đổi.
7. Các test cases.
8. Kết quả kiểm thử.
9. Lỗi còn tồn tại.
10. Những phần chưa hoàn thành.
11. Đề xuất cho Sprint tiếp theo.

Không tự ý chuyển Sprint khi các chức năng quan trọng còn lỗi hoặc chưa được nghiệm thu.

---

# PHẦN V. CÁCH CODEX PHẢI TRIỂN KHAI

## 1. Trước khi bắt đầu

- Đọc CODEX_PROJECT_GUIDE.md.
- Đọc SPRINT_ROADMAP.md.
- Kiểm tra code thực tế.
- Xác định đúng Sprint và phạm vi.
- Đưa ra kế hoạch sửa đổi.

## 2. Trong khi triển khai

- Chia công việc thành nhiệm vụ nhỏ.
- Không sửa toàn bộ dự án trong một lần.
- Không thay đổi kiến trúc nếu chưa cần thiết.
- Không tự ý cài dependency.
- Không xóa code cũ khi chưa đánh giá tác động.
- Không sửa file ngoài phạm vi mà không giải thích.
- Giữ tính tương thích giữa frontend và backend.
- Kiểm tra sau từng nhóm thay đổi.

## 3. Sau khi triển khai

- Chạy các lệnh kiểm tra phù hợp.
- Kiểm thử chức năng liên quan.
- Kiểm tra những chức năng có nguy cơ bị ảnh hưởng.
- Báo cáo rõ kết quả.
- Ghi nhận lỗi còn lại.
- Chờ chủ dự án xác nhận trước khi chuyển sang nhiệm vụ lớn tiếp theo.

---

# PHẦN VI. ĐỊNH HƯỚNG CUỐI CÙNG

Thứ tự ưu tiên của dự án:

1. Đúng nghiệp vụ.
2. Đúng dữ liệu.
3. Đúng phân quyền.
4. Hoạt động ổn định.
5. Giao diện chuyên nghiệp.
6. Code dễ bảo trì.
7. Tài liệu và khả năng trình bày.

Không hy sinh bảo mật hoặc tính đúng đắn của nghiệp vụ chỉ để hoàn thành giao diện nhanh hơn.

**Codex không được tự quyết định thay chủ dự án đối với các thay đổi lớn về nghiệp vụ, kiến trúc, database hoặc phạm vi chức năng.**
