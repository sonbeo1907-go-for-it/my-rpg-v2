# Prisma Core

Tiệm hiển thị danh mục gói và tỷ lệ đổi. Thanh toán thật chưa kết nối. Hồ sơ được cấp quyền nhà phát triển có thể nhận thử gói Core và thẻ tháng trong Tiệm.

| Gói | Giá | Nhận |
| --- | ---: | --- |
| 1 Core | 10.000 ₫ | 1 Core |
| 5 Core | 50.000 ₫ | 5 Core và tặng 1 |
| 10 Core | 100.000 ₫ | 10 Core và tặng 3 |
| Thẻ tháng | 110.000 ₫ | 1 Core mỗi ngày đăng nhập trong 30 ngày |

Mức tặng của hai gói nhiều Core là cấu hình đề xuất. Thẻ tháng tính ngày theo giờ Việt Nam. Nhận Core đầu tiên ngày kích hoạt, các ngày còn lại tự nhận khi đăng nhập. Ngày bỏ lỡ không cộng bù. Mỗi hồ sơ có một thẻ còn hiệu lực tại một thời điểm.

| Chi phí | Nhận |
| --- | --- |
| 1 Prisma Core | 1 Crimson Prisma |
| 1 Prisma Core | 5 Pure Prisma |
| 2 Prisma Core | 1 Original Prisma |

Quầy đổi Prisma Core nằm ở tab **Đổi thông thường**. Tab **Prisma Core** hiển thị các gói và Thẻ tháng. Khi game đã lưu thưởng đăng nhập Thẻ tháng, tinh thể Core xuất hiện cùng số Core vừa nhận và tiến độ của thẻ. Ba ô đổi Crimson, Pure và Original đều mở hộp thoại chọn số lượng, xem tổng chi phí và xác nhận. Mỗi lượt đổi Original từ Core dùng 2 Core. Đổi Original từ Pure vẫn có hạn mức 3 lượt mỗi ngày, tính theo số viên nhận. Mỗi giao dịch đổi ghi cả hai số dư cùng lúc.

## Mua thử trên desktop

Mỗi hồ sơ có một `save_id` riêng, hiển thị ở **Settings → Mã save**. Khi mở hồ sơ cũ, game ghi mã này vào save và giữ mã khi khôi phục bản sao lưu.

Tạo một tệp JSON trên máy và thêm các mã được cấp quyền vào danh sách `save_ids`.

```json
{
  "save_ids": ["00000000-0000-4000-8000-000000000001"]
}
```

Đặt `PRISMA_DEVELOPER_FILE` thành đường dẫn tuyệt đối tới tệp JSON hoặc tới thư mục chứa `save_ids.json`. Windows chấp nhận biến cấp người dùng hoặc cấp hệ thống. Game ưu tiên biến của tiến trình khi có, sau đó đọc cấu hình Windows cấp người dùng rồi cấp hệ thống. Mở lại tab Prisma Core để thấy nút **Nhận thử** trên hồ sơ có mã trong danh sách. Game đọc lại tệp khi người chơi mua. Có thể thu hồi quyền bằng cách xóa mã khỏi danh sách.

## Kết nối thanh toán thật

Danh mục gói nằm trong dữ liệu kinh tế. Khi tích hợp thanh toán, nhận và đối soát đơn qua máy chủ theo tài khoản, mã gói, số tiền và kênh thanh toán. Mỗi mã giao dịch được cấp một lần. Ví, kỳ hạn và quyền lợi thẻ tháng phải lấy từ trạng thái đã xác thực của tài khoản khi thanh toán thật mở. Xử lý hoàn tiền theo đơn gốc và chốt điều kiện cho phép mua thẻ kế tiếp trước khi bật bán. Bản desktop hiện dùng lưu cục bộ để kiểm thử giao dịch và màn đổi Core.
