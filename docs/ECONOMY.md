# Kinh tế và quyền sở hữu — hiện hành

Nguồn: economy.json, banners.json, blacksmith.json, gearEffects.json; economy.js, quest-rewards.js, bounty-rewards.js, shop-daily.js. Đây là thông số playtest hiện tại, không cam kết cân bằng kinh tế cuối.

## Chiêu Mộ và quyền sở hữu

Đội khởi đầu có Arthur, Iris, Takeshi, Elaine, Garrek và Fiona. Kiểm tra quyền sở hữu qua `unlockedCharacterIds`.

| Loại | Chi phí mỗi lần | Phân bố trước bảo hiểm |
| --- | --- | --- |
| Cơ Bản | 1 Prisma | 93,5% trang bị, 5% phổ thông, 1,5% chính thức |
| Nhân Vật | 1 Crimson Prisma | 97% phổ thông, 3% chính thức |

Mỗi loại có bảo hiểm ở lượt 100. Ra nhân vật chính thức, kể cả bản trùng, đặt lại bộ đếm tương ứng. Các đợt Nhân Vật dùng chung tiến độ. Quay 10 xử lý tuần tự. Đổi Vé và nhận thưởng truyện giữ nguyên bộ đếm.

- Bản trùng mở thêm một ô thường tới tối đa sáu ô. Bản phổ thông cho 1 Pure Prisma, bản chính thức cho 10.
- Cứ 300 lượt Nhân Vật nhận 1 Vé Chiêu Mộ để chọn một nhân vật chưa sở hữu trong Tiệm.
- Có thể đổi 600 Coin lấy 1 Prisma hoặc 1 Prisma Core lấy 1 Crimson Prisma. Xác nhận đổi phần thiếu và quay trong cùng giao dịch. Lưu kết quả trước khi phát hoạt ảnh.
- Xem [tỷ lệ và nguồn Crimson Prisma](CRIMSON_PRISMA.md), [lịch theo phe](RATE_UP_BANNERS.md) và [Prisma Core](PRISMA_CORE.md).

## Thưởng Quest

Mức gốc normal50 Coin hoặc5 Vụn, boss150 Coin hoặc15 Vụn, mỗi nhánh50%; nhân hệ số độ khó từ progressionRules. Thưởng lần đầu riêng vẫn nhận đầy đủ. Tier không đổi theo nhánh được roll.

Truy Nã đã clear lần đầu, từLv25:40%Coin,40%Vụn,20%Blueprint. Nhánh Blueprint lần lượt1/3/5 ởLv25/35/45, không nhân hệ số tiền.10 Blueprint mở một trong20 công thức Trấn mới ởShop; không tự tặng món. Sáu starter và các Trấn từ truyện giữ nguồn riêng, gồm Monica/Victorina/Sieg/Chelsea/Artesia.

Siêu trùm1000 Coin theo policy; Arena không thưởng PvE/XP/daily. Chronicle giải thưởng ở kết thúc scene, không nhận Coin/XP Quest từ combat event. Dungeon thưởng cả chuyến, không cộng thưởng Quest từng phòng.

## Thợ Rèn

- Phân rã gear chưa dùng: T1→5, T2→15, T3→40 Vụn; không phân rã món đang lắp hoặc bị khóa bởi pending.
- Trấn craft:10000 Coin+2400 Vụn+3 Pure+1 Original; ô riêng, yêu cầu sở hữu nhân vật và công thức. Món thưởng Quest có luật riêng.
- T4 chỉ số:1200 Vụn+8000 Coin+1T3, chọn dòng chính; dòng phụ ngẫu nhiên có thể trùng dòng chính.
- T4 hiệu ứng phổ thông:2400 Vụn+12000 Coin+1T3. Đặc biệt:3200 Vụn+18000 Coin+1T3 và mở công thức.
- Tái rèn phụ450 Vụn+2500 Coin; giữ cũ miễn phí nhưng không hoàn phí roll, không đổi dòng chính. Pending lưu bền vững, không reroll khi tải lại.

Shop đổi10 Pure→1 Original tối đa3/ngày/hồ sơ. Original còn từ mốc daily6; không mô tả phải farm Ảo Ảnh đã gỡ. Xem DAILY_COMMISSIONS, T4_FORGE, BOUNTY_GEAR, BLUEPRINT_EXCLUSIVES.

Mọi thưởng/vật liệu/ledger lưu cùng transaction trước publish. Retry không roll lại nhánh thưởng; dữ liệu thật không được dùng làm fixture test.
