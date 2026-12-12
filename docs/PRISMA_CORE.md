# Prisma Core

Tiệm hiển thị danh mục gói và tỷ lệ đổi. Thanh toán thật chưa kết nối. Bản thử dùng biên nhận giả lập để kiểm tra cấp Core, thẻ tháng và lưu số dư.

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

Đổi Original Prisma theo lô 2 Core để số dư Original vẫn là số nguyên. Mỗi giao dịch đổi ghi cả hai số dư cùng lúc.

## Kết nối thanh toán thật

Danh mục gói nằm trong dữ liệu kinh tế. Khi tích hợp thanh toán, nhận và đối soát đơn qua máy chủ theo tài khoản, mã gói, số tiền và kênh thanh toán. Mỗi mã giao dịch được cấp một lần. Ví, kỳ hạn và quyền lợi thẻ tháng phải lấy từ trạng thái đã xác thực của tài khoản khi thanh toán thật mở. Xử lý hoàn tiền theo đơn gốc và chốt điều kiện cho phép mua thẻ kế tiếp trước khi bật bán. Bản desktop hiện dùng lưu cục bộ để kiểm thử giao dịch và màn đổi Core.
