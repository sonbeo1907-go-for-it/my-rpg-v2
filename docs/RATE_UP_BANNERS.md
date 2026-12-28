# Chiêu Mộ tăng cơ hội theo phe

Lịch do `src/core/rate-up.js` lập từ `data/banners.json`. Cập nhật ngày 28/12/2026.

## Chiêu Mộ Đặc Biệt

Mọi người chơi thấy Chiêu Mộ Đặc Biệt ở đầu danh sách và trong băng chuyền màn hình chờ. Banner này luôn mở, dùng Crimson Prisma, chung bảo hiểm và tiến độ Vé Chiêu Mộ với các đợt xoay. Bộ ba đặc biệt được chọn độc lập với hàng đợi của lịch xoay, nên một chủ đề có thể xuất hiện đồng thời ở cả hai vị trí.

Trong bản Tauri, dùng save đã đăng ký Developer và mở **Settings → Chiêu Mộ Đặc Biệt**. Chọn chủ đề và giữ tùy chọn tự động hoặc bỏ dấu chọn để đặt cố định một nhân vật chính và hai người đồng hành. Chọn nhân vật đã có trong bộ ba sẽ hoán đổi hai vị trí. Khi lưu, game kiểm tra lại quyền của save.

- Tệp `data/promotional-banner.json` chứa `groupId` và `featured`. Khi `featured` là `null`, game chọn ngẫu nhiên ba nhân vật thuộc chủ đề vào 00:00 thứ Hai, thứ Năm và Chủ Nhật theo giờ Việt Nam. Chủ đề giữ nguyên. Nhân vật chính luân phiên theo thứ tự xáo trộn, đi hết nhóm rồi mới lặp lại. Mỗi đợt chọn thêm hai người đồng hành. Các save cùng bản game thấy cùng bộ ba trong suốt đợt, kể cả khi mở lại game. Để đặt riêng, dùng mảng ba ID khác nhau theo thứ tự chính, phụ, phụ.
- Bản chạy trong `src-tauri` của repo ghi trực tiếp vào tệp này. Lần build Tauri tiếp theo đóng gói cấu hình làm mặc định. Khi chạy bản phát hành ngoài repo, thay đổi của Developer lưu tại `%LOCALAPPDATA%\NorthernPrisma\promotional-banner.json` và dùng chung cho các save trên máy.
- Khi đổi cấu hình, lịch sử vẫn giữ bộ ba ở thời điểm quay. Bản ghi có `promotional: true`. Bộ ba tự động lưu cả ngày bắt đầu và ngày kết thúc. Khi chuyển đợt, giao dịch cũ hết hiệu lực. Bộ ba chọn tay giữ nguyên cho đến khi lưu cấu hình khác.

## Nguyệt

Từ 27/12/2026, chủ đề Nguyệt tham gia lịch xoay, ưu tiên nhân vật Nguyệt Quang Chúc Phúc và Nguyệt Quang Hé Lộ theo cùng quy tắc chọn người với các nhóm khác. Các nhân vật chính thức khác vẫn có thể xuất hiện. Banner dùng nền vườn hoa của Luna. Nguyệt là chủ đề mặc định của Chiêu Mộ Đặc Biệt. Bianca không xuất hiện ở Liên minh quý tộc, kể cả khi quay ngoài nhóm tăng cơ hội.

## Lịch và hàng đợi

- Giờ Việt Nam, đổi đợt lúc 00:00. Thứ Hai–Tư: một banner; thứ Năm–Bảy: một banner thuộc nhóm khác đợt đầu tuần. Chủ Nhật: hai banner thuộc hai nhóm khác nhau. **Mỗi banner luôn có ba nhân vật: một chính, hai phụ.** Quy tắc Chủ Nhật hai người đã được người dùng thay bằng ba người.
- Sáu nhóm gồm Hội Thợ Săn, Học viện Ma pháp, Kị sĩ đoàn Thủ đô, Liên minh quý tộc, Hồn Kiếm và Nguyệt. Phe kép Hội Thợ Săn/Học viện thuộc cả hai nhóm. Hồn Kiếm xét tag, không xét nguyên tố chính hoặc tên.
- Chính + một phụ thuộc nhóm. Với xác suất 50%, phụ còn lại lấy từ ngoài nhóm; nếu không, lấy trong nhóm. Mọi lựa chọn không trùng và đều là nhân vật gacha chính thức. Danh sách tăng cơ hội lấy từ `roster` và `rosterAdditions` đã đến ngày hiệu lực.
- FIFO chung giữ **15 ID nhân vật**, không phải 15 banner hay 15 ngày. Chọn ba người khi hàng đợi cũ vẫn còn nguyên, sau đó nối vào cuối và bỏ đầu dư. Không dequeue trước để lấy lại người cũ ngay trong cùng đợt. Hai banner Chủ Nhật xét nối tiếp, nên không thể trùng nhau. Hàng đợi tính từ lịch, không từ việc người chơi có đăng nhập hoặc quay hay không.
- Chỉ chọn nhóm còn ít nhất ba ứng viên chưa trong queue; không phá luật chống lặp nếu nhóm nhỏ chưa đủ người. Không đảm bảo mỗi nhóm xuất hiện đều nhau; Hồn Kiếm hiện có ít thành viên hơn, có thể vắng nhiều đợt.

## Lịch offline tái lập

Mốc thứ Hai 02/11/2026, seed và roster cố định trong cấu hình phiên bản1. Replay các đợt đến ngày hiện tại tạo cùng lịch trên mọi hồ sơ, kể cả nhiều ngày không mở game. Cache chỉ là tối ưu bộ nhớ, không phải nguồn sự thật; dữ liệu trả ra được clone. Không dùng RNG chiến đấu hoặc RNG phần thưởng để lập lịch.

`roster` được chốt riêng: thêm nhân vật vào pool thường không âm thầm viết lại lịch quá khứ. Muốn đổi roster/phe/seed phải thiết kế revision lịch và mốc hiệu lực; không sửa seed hoặc epoch giữa đợt rồi tuyên bố lịch vẫn bất biến. Bản này chưa có scheduler máy chủ hay công cụ quản trị lịch. Đồng hồ hệ điều hành quyết định ngày; chưa chống chỉnh giờ trong game offline.

Trang đang mở cập nhật khi qua nửa đêm, trở lại tab hoặc focus cửa sổ. Xác nhận đổi tài nguyên bị đóng khi banner đổi; tầng transaction kiểm lại banner đang hiệu lực trước RNG/chi phí để thao tác cũ không mua nhầm đợt.

## Tỷ lệ, bảo hiểm và lịch sử

Mỗi lượt tốn 1 Crimson Prisma. Nhánh chính thức chiếm 1% trước bảo hiểm. Trong nhánh này, nhân vật chính chiếm 25%, mỗi nhân vật phụ chiếm 12,5%, các nhân vật còn lại chia đều 50%. Xem [bảng tỷ lệ và nguồn nhận](CRIMSON_PRISMA.md).

Bộ đếm `character` dùng chung cho hai banner Chủ Nhật và các đợt kế tiếp. Sau 99 lượt liên tiếp chưa nhận nhân vật chính thức, lượt 100 bảo đảm nhân vật chính thức với cùng tỷ lệ tăng cơ hội. Chiêu Mộ Cơ Bản có bộ đếm `standard` riêng. Cả hai đặt lại khi ra nhân vật chính thức, kể cả bản trùng.

Hồ sơ cũ chuyển tiến độ Nhân Vật cao nhất còn lưu sang bộ đếm chung. `lastSummon.rateUp` lưu đợt, nhóm, danh sách ba người, ngày bắt đầu và kết thúc cùng phiên bản để xem lại đúng kết quả. Xem lại giữ nguyên tài nguyên và bảo hiểm.

## Hình và thao tác

Khi vào Chiêu Mộ, game nạp trước `gacha_reveal_ost.mp3` nếu đã bật nhạc. Khi lưu lượt quay thành công, màn “Prisma đang thức giấc…” phát từ mốc 1,65 giây của tệp để bỏ khoảng lặng đầu bài. Nhạc tiếp tục qua các thẻ đến màn kết quả. Nếu thay tệp, kiểm tra lại `startAt` trong `data/music.json`.

Khi thiếu Prisma hoặc Crimson Prisma, hộp xác nhận hiển thị chi phí đổi phần thiếu và số dư sau đổi. Nếu không đủ Prisma Core, nút **Xem gói Core** mở Tiệm. Hủy hoặc mở Tiệm đều giữ nguyên tài nguyên.

Sáu cảnh nền gồm rừng, đài thiên văn, thành lũy, vũ hội, cổng đền và vườn hoa của Luna. Dùng silhouette theo role đang có cho ba người được chọn; đây là hình tượng vai trò, chưa phải chân dung riêng. Bố cục phân cấp lấy cảm hứng banner Arknights, không sao chép artwork của trò chơi đó. Giữ palette/font/Prisma của dự án.

Tavern luôn hiện splash theo đợt. Chủ Nhật carousel trượt sau mỗi10giây, có chấm chọn trực tiếp (chấm đang xem tô đậm) và dừng, dừng khi hover/focus/tabẩn và tôn trọng reduced-motion. Click mở đúng banner; đổi banner trong Chiêu Mộ không tiêu tiền. Nhân vật và tỷ lệ lấy cùng dữ liệu với transaction. Danh sách đầy đủ nằm trong disclosure, cuộn riêng để hạn chế trang dài trên điện thoại. Art không che chữ/nút.

## Balance Hồn Kiếm cùng bản

- Amiya: đầu vòng +1; ít nhất **3** thành viên Hồn Kiếm gồm bản thân → +2 và hồi **3% MP tối đa toàn đội còn sống**, floor theo engine, không vượt MP tối đa. Tính theo thành phần đội, gồm thành viên đã gục; Amiya phải sống, choáng không chặn nội tại. Vòng1 có áp dụng; Vòng Phụ không kích thêm. Không tăng theo Rank.
- Tsukiha: burst từ200% còn175% mỗi hit, vẫn3hit trả MP /4hit trả4Hồn Kiếm. Nhất Kiếm đơn lẻ giữ200%.
- Bỏ dòng “Linh hỏa trước cổng Keijo”. Khi đội có native mở rộng trần của Kaguya, nhãn bảng thành **Hồn Kiếm Chúc Phúc**, không đổi ID tài nguyên/nguyên tố hoặc tên cơ chế khác.

## Kiểm chứng

`test/rate-up.test.js`: lịch Việt Nam,100tuần FIFO, nhóm Chủ Nhật, xác suất biên, bảo hiểm dùng chung qua các đợt, quay 10 và lưu hồ sơ. `test/soul-quartet.test.js`: hồi MP qua tiến trình vòng thật, choáng, KO, không kích ở Extra Turn; `test/sword-soul.test.js`: scale mới. `e2e/rate-up.spec.ts`: desktop/tablet/mobile, link Tavern, carousel10s, giao dịch/lịch sử và xác nhận quá nửa đêm. Bộ summon cũ chọn rõ `standard` để không nhầm lane pity mới.

`rosterAdditions` cho phép Miyuki vào danh sách tăng cơ hội từ 09/11/2026, không viết lại đợt đang mở. Cấu hình này là cách bổ sung roster theo ngày hiệu lực thay vì sửa lịch quá khứ.

06/11/2026: Về Chiêu Mộ từ kết quả/reveal dùng bannerId (hoặc rateUp.id trong snapshot). Banner thường trở về `?banner=standard`; banner rate-up còn hoạt động trở về đúng đợt.

## Vé Chiêu Mộ — 06/11/2026
Mỗi 300 lượt quay **rate-up** mới nhận 1 Vé Chiêu Mộ. `gacha.rateUpMileage` cộng dồn qua mọi banner/đợt, không reset khi ra nhân vật hoặc banner hết hạn; banner thường không tính. Save cũ thiếu trường này mặc định0, không trả vé theo totalPulls lịch sử. Vé cộng cùng giao dịch quay, không cấp khi xem lại kết quả. Một vé chọn một nhân vật chưa sở hữu trong pool Shop, thay hoàn toàn nguồn đổi120Pure; không nhận bản trùng, không thay pity. Vé ở Túi đồ có khung cầu vồng/lấp lánh và link dùng tại Shop.
