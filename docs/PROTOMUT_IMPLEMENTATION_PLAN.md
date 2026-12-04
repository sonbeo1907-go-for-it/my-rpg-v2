## BGM riêng — 01/12/2026

Trận Protomut dùng nhóm `protomut`, phát lặp `/bgm/bgm_protomut.mp3` do người dùng bổ sung. Menu điều kiện vẫn dùng `imprisoned_menu`; không thay nhạc boss của nhiệm vụ Phương Bắc.

# Đối Đầu Thần Bị Giam Cầm — Protomut

Ngày chốt: 29/11/2026. Nguồn: yêu cầu trực tiếp của người dùng, bao gồm các sửa đổi cuối cùng về đầy tầng và mốc 30 điểm. Ảnh chỉ là tham chiếu hình thái thần cổ đại, xiềng xích và Huyết Nguyệt.

## Kế hoạch triển khai

1. Tái dùng bộ chọn điều kiện Khúc Ca; thêm một nhánh Biên Niên Ký riêng, mở sau Đêm Không Yên Dưới Mái Trọ. Không farm lặp, không EXP. Giữ dữ liệu PvE gốc của nội dung cũ.
2. Ba đơn vị theo thứ tự Tay phải / Thân / Tay trái, một sinh vật. Hạ thân kết thúc trận; tay đã hạ không tự hồi sinh. Không yếu nguyên tố tự nhiên, vẫn nhận Sơ Hở và miễn Choáng như siêu trùm.
3. Cuối vòng chung: thân hồi 2% HP, tay còn sống hồi 10%. Sức mạnh thân tăng theo trung bình tỷ lệ HP hai tay, tối đa +100% ATK/MAG; Chúc Phúc tồn tại giảm 75% riêng phần cộng này. Tay trái chỉ che sát thương thường, kể cả diện rộng/phản ứng; sát thương hiệu ứng đi thẳng vào mục tiêu gốc.
4. Huyết Nguyệt mặc định tối đa 60, tăng 2 cuối vòng. Chúc Phúc đang hoạt động trừ 1; nhân vật cấp quyền Chúc Phúc thực sự gây sát thương Nguyệt trong vòng trừ thêm 1. Sàn 0. Không tính xung tự động/hiệu lệnh của chính Chúc Phúc là đòn cá nhân. Giải quyết toàn bộ đòn cuối vòng trước khi chốt tăng tầng và trước khi Chúc Phúc hết hạn.
5. Đại chiêu 800% MAG diện rộng chỉ hợp lệ khi ĐẦY giới hạn hiện tại, tiêu toàn bộ tầng. Báo trước trọn một vòng: đầy cuối R → chuẩn bị R+1 → thi triển trong lượt thân R+2. Sát thương trước, xóa buff sau. Không có ngưỡng 12/10/8/6, không thêm sát thương theo tầng.
6. 18 điều kiện, mỗi điều kiện chọn một mức 1–3 điểm; Lv60/70/80/90 cho 0/2/4/6 điểm, tối đa 60. 9 điều kiện chung và 9 riêng. Huyết Nguyệt Cuộn Trào hạ trần về 50/40/30, không tăng tốc tích. Khô Cạn Sinh Lực và Khiên Giòn giảm 10/20/30%. Điều kiện riêng cuối của thân dùng xuyên RES đại chiêu 15/30/45%, tuyệt đối không hạ ngưỡng sử dụng xuống dưới trần tầng.
7. Thưởng tuần dùng chung series: kỷ lục tuần quyết định tổng Original Prisma, chỉ cấp phần chênh lệch, tối đa 12. Cấu hình playtest: 0/12/20/25/30 điểm → 2/4/7/10/12 viên. Làm mới thứ Hai 00:00 Việt Nam, không giảm tiến trình khi đồng hồ lùi. Biên nhận đơn điệu qua tuần, nhận lại cùng trận không trả thêm. Huy chương/khung tên vĩnh viễn: Đồng30/Bạc40/Vàng50/Prisma60.
8. UI: điều kiện và tổng điểm đọc được trên điện thoại/tay cầm; cảnh báo cơ chế luôn hiện dù tắt log. Khung tên chọn trong hồ sơ. BGM dùng Drageshelmfjall có sẵn; SVG riêng thể hiện thần bị xiềng, hai tay và huyết nguyệt. Giữ bảng chọn màu thương hiệu hiện tại, không áp thẩm mỹ dashboard vào hình minh họa JRPG.

## Mốc chỉ số và vòng đời

Base Lv1: thân 8.000 HP, mỗi tay 4.560 HP. Tăng trưởng superboss hiện hành: Lv90 +50% HP = thân **70.163**, mỗi tay **39.993**. ATK/MAG thân gốc30, khi hai tay đầy đạt60 trước scaling; tham chiếu boss50 →120%. Thân SPD16, phải12, trái20. Cấu hình chiến đấu đóng băng ở đầu trận.

Tất cả hồi HP/tích tầng/chốt cảnh báo chạy đúng một lần sau Vòng Chính và Vòng Phụ. Buff hỗ trợ tay tính theo lượt chính người nhận; Phòng thủ/Choáng vẫn trừ thời hạn như contract. Trận độc lập đặt lại cơ chế; forecast chỉ sửa bản sao. Lưu chiến dịch chỉ lưu sổ thưởng/kỷ lục/khung tên, không lưu trạng thái trận.

## Kiểm chứng bắt buộc

- HP Lv60–90; điều kiện không sửa content gốc; đủ18 điều kiện/max60.
- Thân chết thắng, tay chết không hồi; hồi cuối vòng một lần kể cả Extra.
- Sức mạnh tay đầy/một tay/both0; giảm khi Chúc Phúc hoạt động.
- Tăng tầng2/1/0, phân biệt người cấp quyền/Hé Lộ/xung tự động; vòng cuối Chúc Phúc vẫn tính.
- Không thể dùng đại chiêu trước đầy; cả cap60 và cap30, chuẩn bị trọn vòng, tiêu hết tầng, forecast không sửa trận.
- Che normalDamage đơn/diện rộng/nhiều hit; effectDamage không bị che; tay chết không che tiếp.
- Crit giảm sau trần; hồi HP/khiên giảm đúng, MP không bị giảm theo.
- Sổ thưởng idempotent, rollback persist thất bại, reset tuần Việt Nam, cap chia sẻ; save cũ/split-save roundtrip.
- UI mở khóa/khóa, chọn mức, quay lại giữ lựa chọn, cảnh báo, kết quả, chọn khung tên. Validate, typecheck, test và build.


## Bản triển khai

- Dữ liệu: trials/encounters/enemies/abilities/statuses/music; engine riêng imprisoned-god.js, sổ thưởng imprisoned-rewards.js. Tái sử dụng selector, battle outcome, status clock, heal/shield và claim transaction hiện hành.
- 9 điều kiện riêng được cấu hình đủ3 mức. Điều kiện thứ hai của Thân là **Phán Quyết Không Dung Thứ**: xuyên RES15/30/45%; không thay quy tắc đầy tầng.
- Hộ Giá CD1 theo contract kỹ năng (dùng R → sẵn R+2), khiên riêng CD2 (R→R+3). Tương ứng nhịp phòng thủ luân phiên. Buff hỗ trợ hai tay tồn tại2 lượt chính người nhận. Các kỹ năng boss không tốn MP; thanh MP không giới hạn một cuộc chiến dài.
- Quyền thưởng tuần: chiến thắng2;12điểm4;20điểm7;25điểm10;30điểm12 Original Prisma. Đây là tổng quyền nhận trong tuần, không cộng mỗi mốc. Huy chương/khung tên Đồng30/Bạc40/Vàng50/Prisma60. Khung chọn trong Hồ sơ màn hình chờ; không có chỉ số chiến đấu.
- Trinh sát hiển thị sức mạnh Thân lúc cả hai tay đầy HP. Thanh Huyết Nguyệt và sức mạnh động luôn hiện trong trận, kể cả khi Battle Logs tắt. Đổi điều kiện/độ khó trong trang không cấp thưởng.
- Art SVG riêng theo hình tham chiếu; ảnh bộ phận được cắt từ cùng hình. Menu dùng bt2_drageshelmfjall, trận dùng boss_drageshelmfjall. Không thêm tệp âm thanh giả.
- Các test chỉ dùng chiến dịch giả và thư mục tạm; không sửa save người dùng. Thay đổi schema là trường tùy chọn, không đổi phiên bản save hoặc tên EXE/AppData.

## Phạm vi kiểm thử

test/protomut.test.js:26 ca, gồm tiến trình vòng thật, Extra, full cap/chuẩn bị/tiêu toàn bộ, forecast, cover theo loại sát thương, HP mốc90, Crit, modifier, thưởng chênh lệch, tuần Việt Nam, rollback và save cũ/mới.

e2e/protomut.spec.ts: khóa/mở trang; chọn18 điều kiện; trinh sát HP; desktop/tablet/mobile; đi-về Đội hình giữ URL; xuất chiến/HUD; chọn khung tên, khóa mốc chưa đạt, lưu qua reload. Bộ hồi quy Khúc Ca vẫn được chạy riêng. Native tests có roundtrip imprisonedLedger và chứng minh chỉ progression thay đổi khi cập nhật sổ này.


## Kết quả nghiệm thu — 29/11/2026

- Validate nội dung: đạt. TypeScript: đạt. Toàn bộ engine: **2270/2270**. Native: **17/17**, gồm roundtrip chỉ thay progression. UI trên frontend production: **8/8**, bao gồm ba ca Protomut và năm ca hồi quy Khúc Ca.
- Đã xem ảnh thực ở1440/768/390px, không tràn ngang. Sau vòng xem ảnh, nút bắt đầu trên mobile được giữ ở cạnh dưới, nút desktop đặt trước phần thưởng, các bộ phận có ảnh cắt riêng. Chọn mức và đi-về Đội hình giữ nguyên qua query URL.
- Dùng direction builder/no-sidebar từ design-taste-frontend, giữ palette/type JRPG hiện có. Inspector vẫn nhận diện các đặc trưng UI cũ: viền/shadow logo chữ, chữ phụ nhỏ và button vàng có inset. Giữ chúng để đồng bộ với yêu cầu logo/brand trước đó; không coi đó là lý do đổi toàn bộ giao diện của game. Probe font trên snapshot có cảnh báo fallback; ảnh nghiệm thu chính dùng trình duyệt chạy bản production thật. Không có metric hoặc phần thưởng giả trong UI.
- Đã cập nhật Graphify local, không dùng semantic/cloud extraction.
- Build frontend production và **EXE release** thành công: src-tauri/target/release/northern-prisma.exe. Không tạo installer, không tự mở game, không sửa save người dùng, không commit/push.
