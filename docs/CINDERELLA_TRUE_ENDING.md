# Hồ sơ Blair 01 · True Ending — Người còn lại trên hóa đơn

**Đã triển khai. Có tiết lộ kết thường và hậu cảnh.**

## Nhân vật và nhịp chiến đấu

- Ashlyn thuộc nhóm Chiêu Mộ Nhân Vật và có thể nhận bằng Vé Chiêu Mộ theo quy tắc chung. Kết truyện trao khung tên **Bên cửa sổ**. Khi khép hậu cảnh, bản sao phiếu cân cùng cuống lệnh điều xe trong Ngăn tủ mở thêm **1 ô trang bị cho Blair**. Thắng trận cuối vẫn cần đọc hết hậu cảnh. Mỗi vụ chỉ thưởng một lần. Save cũ đã đủ hai kỷ vật của cùng vụ tự nhận ô khi tải, tối đa 6 ô. Chiêu Mộ Cơ Bản giữ nguyên danh sách.
- Đầu trận, đồng hồ chỉ 0 giờ. Khi một đồng đội khác gây sát thương lên HP hoặc khiên địch, Ashlyn còn sống được cộng 3 giờ một lần mỗi vòng chung. Sát thương định kỳ có chủ sở hữu cũng được tính. Nhiều hit, Lượt Thêm và Vòng Phụ cùng dùng hạn mức đó. Hai kỹ năng thứ hai và ba tăng riêng 3 giờ mỗi lần thi triển. Trần 12 giờ.
- Mũi Khâu Cuối luôn hồi 50% ATK. Đủ 12 giờ thì đặt lại đồng hồ, hồi đầy MP và đổi tên hiển thị thành Cinderella. Tám vòng tính cả vòng biến hình, không phụ thuộc số lượt hành động hay choáng. Trong dạng, đồng hồ ngừng chạy, ATK căn bản +12, ATK +60%, Bạo Kích theo ATK. Hết dạng, gục hoặc kết thúc trận thì quy tắc kết thúc dạng chung có hiệu lực. Khi chuyển phòng trong chuỗi liên tục áp dụng quy tắc giữ dạng chung.
- Chuyển dạng toàn màn hình dùng minh họa `public/art/ashlyn-midnight.png`. Hai kim gặp nhau ở XII, xích bung ra, để lộ mái tóc trắng tro, vòng gai, váy trắng, đai lá nguyệt quế gắn đồng hồ và đôi kiếm kim đồng hồ giữa lửa. Đồng hồ, dây xích, lửa và tàn tro được vẽ riêng trong `ashlyn-midnight.ts`.
- Kim Giờ Xuyên Giáp giảm DEF 30% trong 5 vòng. Chiêu thứ hai gắn 3 Sơ Hở Hỏa. Đúng Nửa Đêm gây 200% và 420% ATK toàn địch, sau đó 750% ATK vào đúng mục tiêu đã chọn. VFX toàn màn hình theo tốc độ trận, bỏ qua khi giảm chuyển động.
- Blair có Bạo Kích theo ATK căn bản. Đòn vật lý bạo kích bỏ qua 20% DEF.
- Nhạc riêng của trận là `public/bgm/cinderella_boss.mp3`. Cơ chế hai gót nằm ở `src/core/cinderella.js`. Xả đơn bằng 45% HP tối đa. Xả diện rộng bằng 7,5% HP tối đa mỗi vạch, tối đa 60% trước khiên. Kiểm thử ở `test/cinderella.test.js` và `e2e/blair.spec.ts`.

## Công thức từ kết thường

Khép trang **Xin đính chính** ở cuối vụ Lọ Lem mở **Gót Hài Tro Đỏ** tại Thợ Rèn. Save đã có `blair.end` nhận quyền rèn ngay. Gear IV đặc biệt này cho +8 ATK căn bản ở mọi dạng. Trong dạng chiến đấu, đòn Hỏa được cộng 40 điểm phần trăm sát thương Bạo Kích theo trần chung. Nếu đánh trúng điểm yếu Hỏa tự nhiên hoặc Sơ Hở Hỏa, đòn đó còn được nhân 1,4 kể cả khi không bạo kích. Gear không tiêu thêm Sơ Hở.

## Mở lại hồ sơ

Điều kiện duy nhất là khép trang cuối **Xin đính chính** của vụ Lọ Lem (`blair.end`). Giữ nguyên kết thường và cho đọc lại cả hai kết. Vụ án tiếp tục vào sáng hôm Arthur dọn bàn cạnh cửa sổ. Lần này, người thuê Blair là gia đình một người đã mua hài.

## Câu hỏi Blair bỏ sót

> “Arthur, khi một bà mẹ trả tiền mua giày cho con, anh cho rằng bà sẽ còn phải trả tiền gì vào tháng sau?”
>
> “Con bé lớn nhanh lắm à?”
>
> “Trong ba năm liền, cứ đến ngày mồng một là chân cô bé lại dài ra đúng hai đồng bạc.”

Bà cụ trong đoạn kết đã nộp phí **giữ cỡ** suốt ba năm, kể cả sáu tháng sau khi con gái ngồi xe lăn và thôi mang hài. Một dòng nhỏ trên phiếu mới nhất ghi đã chuyển nơi lĩnh tiền sau vụ cháy. Blair đặt các hóa đơn cạnh sổ thay người. Những lần phụ thu để “đo lại” trùng ngày thay người ở giường 17. Vị hầu tước tài trợ nhà phát chẩn vẫn thu tiền để duy trì một người mang gót phải thay cho mỗi khách hàng. Sau khi viện cháy, ông đã chuyển những người còn sống đến một cơ sở khác.

Khi Blair lật cuốn sổ lần đầu, anh đã đếm số người chết. Lần này anh hỏi **ai vừa lĩnh tiền nuôi người thứ mười hai**. Giữ đúng số người trước Ashlyn, gồm mười người đã chết, Nell và một người chưa rõ tung tích.

## Lộ trình trên bàn hồ sơ

Giữ ba lớp menu. Sau kết thường, thêm dải **Blair đề nghị xét lại** ở cuối danh sách màn vụ Lọ Lem. Khi mở, dải này trải thành sáu màn bên phải. Sổ chứng cứ bên trái giữ 12 vật chứng cũ, thêm ngăn **Tài liệu bổ sung**. Chỉ hiện tên màn đã mở. Không để tên boss, tranh hay Bách Khoa tiết lộ Ashlyn trước màn đối mặt.

| Màn | Cách chơi | Diễn biến |
|---|---|---|
| 1. Chiếc ghế bên cửa sổ | Truyện | Arthur dọn chỗ xong thì Blair đẩy tập hóa đơn của bà cụ sang. Một biên lai có dấu nhận tiền sau khi viện cháy. |
| 2. Một đôi giày, hai người trả giá | Sắp xếp chứng cứ | Người chơi cùng Blair đọc lại ba nhóm vật chứng. Khôi phục các dòng bị viết tắt trên sổ đối chiếu. |
| 3. Chuyến xe chở tro | Khám nghiệm | Theo địa chỉ thu phí đến sân sau nhà phát chẩn. Thu phiếu cân, bảng chấm công và tờ khai của người kéo xe. |
| 4. Người thứ mười hai | Truyện | Người thợ mất tích tự kể chuyện đêm cháy. Blair xin phép ghi lời khai. Arthur cùng Elaine đưa các thợ khác ra bằng lối giao hàng. |
| 5. Bên kia tấm kính | Đối chất | Tìm thấy Ashlyn và vị hầu tước trong phòng trình diễn. Ông ta đã bị tước vũ khí. Ash yêu cầu Arthur tránh đường. |
| 6. Cinderella · Lv.90 | Superboss, sau đó là hậu cảnh ngay trong màn | Đánh bại Ashlyn, phá bộ giáp dẫn nhiệt. Người chơi khép hồ sơ sau khi đọc lời khai của cô. Đây là trận cuối cùng. |

### Bảng đối chiếu

Blair gỡ từng ghim và trải giấy theo thứ tự ngày tháng. Mỗi hàng cho một câu hỏi. Chọn vật chứng rồi chọn vị trí đặt, hỗ trợ cả chuột và tay cầm. Có thể nhấc ra và xem mặt sau. Không cần kéo thả chính xác. Giấy đúng chỗ có nét bút nối hai dòng tương ứng, kèm lời giải của Blair. Ghép sai chỉ nhận gợi ý, giữ các cặp đã đúng.

| Câu hỏi của Blair | Vật chứng cần đặt cạnh nhau | Kết luận và dữ kiện cần hiển thị |
|---|---|---|
| Ai đặt hài, ai ký nhận? | Biên nhận số 17 + Đơn mua Ban Ơn | Hầu tước đứng tên đơn số 17. Veyr nhận đôi đầu tiên cho con gái. Trên bản lật của hai giấy có cùng con dấu quỹ phát chẩn. Hai đơn khác nhau dẫn về một quỹ. |
| Tại sao một người lại có mười ba cỡ chân? | Khuôn chân + Khuôn của Tess + Sổ thay người | Đặt biệt danh cạnh từng vạch. Trên bản sao của sổ, ngày đổi cỡ trùng ngày bàn giao. Dòng người mất tích có dấu chuyển đi, bỏ trống ô khai tử. |
| Ai còn nhận tiền sau đám cháy? | Tập hóa đơn của bà cụ + Sổ thay người + Lệnh điều xe | Mã nơi nhận phí mới trùng mã bến trên lệnh điều xe. Dấu lĩnh tiền mang số thợ ở dòng bỏ trống. Blair khoanh nhà phát chẩn. |

Cho phép dùng lại một vật chứng qua bản sao. Bổ sung các dấu, ngày và mã bến trên bản phóng to **trước** khi đặt câu hỏi. Dữ liệu lấy từ định nghĩa hồ sơ, không phụ thuộc việc save cũ có lưu hình ảnh hoặc văn bản. Mỗi kết luận là một điểm lưu. Giữ nguyên phần suy luận về cái chết của Oren ở tuyến thường.

## Đêm trong lò

Phần này giải thích khoảng thời gian Arthur đứng ngoài cửa. Không sửa hành động của Ashlyn, cái chết của Oren, bàn tay bỏng của người đánh xe hay việc cô chủ động kéo Veyr vào lửa.

- Phiếu cân cho thấy một xe tro bị từ chối vào kho vì quá tải. Trên bảng chấm công, người kéo xe là người thợ thứ mười hai. Cô từng thông máng xỉ cho viện, biết cửa vét tro nằm dưới sàn buồng lò. Khi nghe tiếng chốt sập và tiếng Nell gọi Ash, cô mở chốt dưới và kéo được người gần mình nhất ra. Veyr đã chết. Chiếc xe chở Ashlyn bị thương tới nhà phát chẩn, nơi cô được điều đến làm việc. Đặt một dấu niêm trên phiếu cân ghi ngày xảy ra vụ cháy để nối hai mốc thời gian.
- Cho người thợ tự nói tên mình. Cô muốn lấy lại sổ lương và đưa những người khác về. Cô giận Ashlyn vì đã đốt nơi duy nhất còn ghi địa chỉ gia đình họ. Trước khi cho Blair đăng lời khai, cô yêu cầu anh đọc lại từng chữ.
- Ashlyn đã có cơ hội bỏ đi sau khi tỉnh lại. Cô chọn ở lại đợi người đến thu sổ. Khi Blair và Arthur tới, cô đã lấy được sổ và chặn được hầu tước. Các nhân chứng đã an toàn. Đây là lần đầu cô có thể công bố toàn bộ sự thật mà không phải giết thêm ai. Cô vẫn muốn giết ông ta.

> **Ashlyn** — Anh đã có sổ. Tôi cũng chẳng còn gì phải giấu anh, Blair ạ. Anh đưa mọi người ra đi.
>
> **Blair** — Còn cô?
>
> **Ashlyn** — Tôi xin anh đừng viết rằng tôi làm việc này thay họ. Tôi đã hỏi rồi. Chẳng ai nhờ tôi cả.
>
> **Arthur** — Ash, ông ta bỏ kiếm xuống rồi.
>
> **Ashlyn** — Em biết. Thế nên em mới xin anh tránh ra.

Arthur đứng lại. Cậu đủ hiểu điều cô sắp làm. Cậu vẫn tưởng lý do cô ngập ngừng là vết bỏng ở tay. Blair phụ trách suy luận và giữ bản gốc. Không có lựa chọn tỏ tình hay kiểm tra điểm thân mật.

## Superboss Cinderella · Lv.90

Tên chỉ hiện trên khung boss và tên màn. Ashlyn dùng gót thép, cước pháp và bộ giáp thử nghiệm còn nối với bàn dẫn nhiệt ở phòng trình diễn. Mỗi đòn để lại một vệt than có hình đế giày. Trong kính, vết đỏ hiện ở bên đối diện. Đánh vật lý Hỏa. Không yêu cầu nhân vật, nguyên tố hay Chúc Phúc cụ thể. Không mở bộ kỹ năng chơi được của Ashlyn.

**Thông số thử nghiệm** dùng HP v2, mục tiêu khoảng 160.000 HP tại Lv.90, SPD 22. Hai mốc chặn HP ở 70% và 35%. Dừng sát thương dư của cả hành động tại mốc, chuyển pha sau các phản ứng. Bắt đầu nhịp cơ chế mới ở vòng chung kế tiếp. Dự kiến 14–22 vòng với đội cuối game, cần đo lại trên engine.

### Quy luật đôi hài

Bảng nhỏ đặt dưới thanh HP. Nửa trái mang dấu chân trên lửa, nửa phải mang vết bỏng. Một đường sáng có mũi tên nối hai bên. Luôn hiện chữ chỉ mục tiêu, lượng nhiệt và thời điểm xả. Dùng hình dạng khác nhau để đọc được khi tắt VFX.

1. **100–70% · Thí nghiệm của Mara.** Đầu vòng lẻ trong pha, báo trước một đồng đội làm người mang gót phải. Đòn đạp lửa của Ashlyn tích nhiệt ở gót trái. Cuối vòng kế tiếp, gót phải xả một đòn Hỏa vào người đã báo. Nếu người đó dùng Phòng Thủ trong hai vòng này, nhiệt đi xuống sàn và giáp của Ashlyn nhận thêm 20% sát thương trong một vòng chung kế tiếp. Lần đầu, Blair chỉ vào rãnh gót và nhắc lại thí nghiệm sáp.
2. **70–35% · Đổi người.** Thêm một mục tiêu phụ là Khóa dẫn nhiệt, khoảng 6.000 HP mỗi chu kỳ. Khóa đổi người nhận sang đồng đội kế bên sau vòng báo đầu tiên. Hiện trước cả hai tên và mũi tên đổi hướng. Phá khóa trong hai vòng hủy đòn xả và mở cùng cửa sổ phản kích. Cũng có thể phòng thủ bằng người nhận cuối, hoặc dùng khiên để chịu đòn. Khóa không bắt buộc phải hạ để qua pha.
3. **35–0% · Tám nhịp bỏ trống.** Hai gót sáng cùng lúc. Tám vạch sáng gợi bài hát của Nell. Mỗi 1.000 sát thương thực lên giáp trong hai vòng làm tắt một vạch, tính cả đòn liên kích và sát thương hiệu ứng. Khi còn vạch, cuối chu kỳ gây một đòn Hỏa diện rộng mạnh theo số vạch còn lại, có thể đỡ bằng khiên. Tắt đủ tám vạch thì không xả. Mọi cách gây sát thương đều có giá trị, không yêu cầu đúng tám hit. Ở 0 HP, giáp vỡ, Ashlyn còn sống. Hủy mọi đòn đã báo trước khi chạy hậu cảnh.

**Nhịp trận.** Mỗi chu kỳ gồm hai vòng chung, tính cả vòng báo. Lượt Thêm và Vòng Phụ không đẩy đồng hồ. Xả một lần sau hành động và các phản ứng cuối vòng, trước lúc hết hiệu lực Phòng Thủ của cơ chế. Ghi nhận lệnh Phòng Thủ đã thực hiện của từng người trong chu kỳ, kể cả trước khi đổi người. Nếu người được đánh dấu gục thì hủy phần xả đơn lên người đó. Choáng có thể chặn đòn nạp chủ động, không tự xóa nhiệt đã nạp. Xóa dấu, khóa và nhiệt khi chuyển pha, thua, thoát hoặc thắng. Tạm thoát giữ như trận PvE hiện hành. Auto ưu tiên phòng thủ cho người sẽ nhận nhiệt và đánh khóa nếu có thể.

**Mục tiêu cân bằng.** Dùng đội Lv.60 có và không có khiên để đo. Xả đơn không xử lý nên mất khoảng 40–55% HP của một DPS đầy máu có DEF trung bình. Đòn diện rộng đủ tám vạch khoảng 55–65% mỗi người trước khiên. Tránh ghép thêm đòn mạnh cùng nhịp xả. Hiệu chỉnh HP, ngưỡng dập nhiệt và hệ số thực sau khi thử đội đơn mục tiêu, AoE, phản công, phép, vật lý và Nguyệt.

## Hậu cảnh · Ngày ra làm chứng

Khi giáp vỡ, Ashlyn vẫn còn đủ sức với lấy thanh kiếm của hầu tước. Cô nhặt nó lên, dùng mũi kiếm cạy chốt cửa phòng nhân chứng rồi đặt kiếm xuống. Để cô tự làm điều cuối cùng ấy. Người đánh xe từ chối lời xin lỗi. Nell đồng ý ra làm chứng về viện, đồng thời yêu cầu ghi cả vụ đốt kho. Blair giữ hai bản khai riêng. Ashlyn chịu xét xử. Không ấn định án phạt ở đây.

Arthur được vào thăm trước buổi lấy lời khai. Ash nhìn hai chiếc bánh trên bàn.

> **Ashlyn** — Anh dậy từ lúc nào thế?
>
> **Arthur** — Năm giờ. Lần trước anh nói nhầm. Sáu giờ rưỡi là họ bán hết rồi.
>
> **Ashlyn** — Mai anh lại đến được không?
>
> **Arthur** — Anh hỏi rồi. Ở đây họ cho gửi đồ ăn cả tuần một lần đấy.
>
> **Ashlyn** — Thế thì mai anh cứ đến tay không.

Khép bằng tiếng ghế kéo sát cửa sổ. Không thêm lời giải thích tình cảm. Dòng cuối trong hồ sơ là chữ ký do chính Ashlyn viết dưới lời khai, thay cho những cái tên cô từng bị ép ký hộ.

## Kế hoạch triển khai và kiểm thử

1. Thêm nhóm màn hậu truyện trong hồ sơ hiện tại, tách khỏi danh sách 18 màn và tiến độ kết thường. Kiểm tra quyền mở ở cả trang, ghi tiến độ và tạo trận. Save mới và cũ có `blair.end` đều mở được. Chỉ cờ kết vụ Lọ Lem hợp lệ mới mở, không dùng tên màn vì Prologue cũng có **Xin đính chính**.
2. Tạo bảng đối chiếu, lưu từng hàng đúng cùng tiến độ hồ sơ. Xác thực đủ chứng cứ và kết luận trước khi mở địa điểm. Kiểm tra thoát giữa chừng, đọc lại, thao tác sai và điều hướng tay cầm.
3. Khai báo một trận `casebook` cố định Lv.90, không vào danh sách Thảo Phạt, farm hoặc hầm ngẫu nhiên. Victory mở hậu cảnh. Thua cho thử lại từ trước trận, không phải giải lại. Sau chiến thắng, tải lại vào thẳng hậu cảnh nếu chưa đọc hết.
4. Kiểm thử hai mốc HP với nhiều hit, đổi người, mục tiêu gục, Phòng Thủ, khiên, choáng, Vòng Phụ, Lượt Thêm, tạm thoát và kết liễu đúng vòng xả. Kiểm tra không lộ boss qua Bách Khoa trước lần gặp. Mở khung tên **Bên cửa sổ** khi khép truyện lần đầu. Thời gian hạ boss còn cần đo trên nhiều đội hình.

