# Lời Nguyền Của Lọ Lem — Bùng Cháy Và Tro Tàn

**Biên Niên Ký Flagship · Hồ sơ Blair 01 · Đề cương lần hai**
Tài liệu dành cho đội kịch bản và thiết kế. Có tiết lộ toàn bộ vụ án.

> “Tôi có ba việc muốn nhờ. Tiền công thì người đang tìm tôi sẽ trả.”

## Phạm vi đã triển khai

Arthur khéo xử lý việc thường ngày và hay hiểu tình ý của Ash theo nghĩa đen. Blair đảm nhiệm suy luận. Ashlyn giữ khoảng cách với cả hai lúc nhận việc, sau đó mới thân dần. Chỉ dùng liên tưởng cổ tích qua hình ảnh và tên màn. Những lời thoại đề xuất cũ bên dưới nhường ưu tiên cho bản trong `data/blair-cases.js`.

[True Ending — Người còn lại trên hóa đơn](CINDERELLA_TRUE_ENDING.md) đã mở sau kết thường. Đánh thắng Cinderella ở cấp 90 rồi đọc lời khai để nhận khung tên Bên cửa sổ. Ashlyn thuộc nhóm Chiêu Mộ Nhân Vật.

Từ **Biên Niên Ký → Hồ sơ Blair**, chọn chương rồi chọn màn. Mở đầu yêu cầu chiến thắng Bát Kỳ Xà — Đêm Nuốt Trời (`east_ke_08`). Khép trang cuối của Mở đầu sẽ trao Blair một lần và mở vụ Lọ Lem.

- Mở đầu có hai màn truyện và một hiện trường. Vụ Lọ Lem có 18 màn theo tuyến cố định, gồm chín màn truyện, bốn hiện trường với 12 vật chứng, một màn suy luận và bốn trận Lv.55. Các nhánh và phần thưởng đề xuất bên dưới chưa thuộc bản này.
- Ashlyn cùng đi cả ba việc. Cô giúp Blair lần đến người đặt hài và những lá thư, nhưng cắt đi dòng về người nhận hòm giày và lời nhắn đổi chỗ hẹn. Blair đối chiếu các vết cắt sau màn suy luận. Arthur kể lại những gì mình thấy và những gì cậu đã làm cho cô.
- **Ba bà tiên và một chiếc túi** nằm giữa trận giữ thư và dạ vũ. Fiona, Elaine và Arthur đưa Ashlyn đi chọn váy. Người đã qua dạ vũ ở bản cũ có thể đọc lại cảnh này ngay mà vẫn giữ tiến độ.
- Sổ chứng cứ tách theo chương. Mỗi lần nhặt vật chứng được lưu ngay. Màn đối chất yêu cầu chọn đúng ba vật chứng. Thua trận hoặc đóng trang giữa chừng không mở màn sau.
- Blair dùng súng lục hệ Thủy. Đạn Vạch Dấu nạp một Thủy Đạn. Lên Đạn Trong Sương nạp hai và tăng ATK. Phát Súng Khép Hồ Sơ dùng cả ba viên, gây 780% ATK ở Rank 1. Ashlyn chỉ xuất hiện trong truyện.
- Nội dung nằm ở `data/blair-cases.js`. Tiến trình dùng `storyFlags` với tiền tố `blair.` trong `src/core/blair-cases.js`. Trận thuộc nhóm `casebook`, không xuất hiện trong Thảo Phạt hay hầm ngục ngẫu nhiên. Kiểm thử ở `test/blair.test.js` và `e2e/blair.spec.ts`.

## 1. Hướng đã chốt và phần đề xuất

Blair mới chuyển đến làng Arthur. Hoàn thành Prologue chung sẽ nhận Blair, DPS Vật Lý hệ Thủy. Hồ sơ đầu tiên xoay quanh một DPS Vật Lý hệ Hỏa có tên bắt đầu bằng Ash. Cô lớn lên ở tầng lớp dưới đáy, may mắn thoát khỏi viện nghiên cứu của giới thượng lưu sau khi nhiều người đã chết. Không có tiền và chẳng ai nghe lời tố cáo của mình, cô tìm đến Blair. Cô sắp đặt những việc nhỏ để dẫn cuộc điều tra về viện, tự tay giết người, phóng hỏa và cuối cùng chọn thiêu rụi phần đời còn lại cùng kẻ thù.

**Tên đề xuất là Ashlyn, thường gọi là Ash.** “Lọ Lem” là cái tên độc giả đặt cho hung thủ sau vụ cháy. Ash rất ghét nó. Một lần nữa, người ta nhớ đến một cô gái đi hài thủy tinh rồi quên sạch tên những cô gái đi trước.

Tên riêng, nghề phụ của Blair, luật ma pháp, thời gian, nhân vật đi kèm và nội dung chơi dưới đây là đề xuất cho bản mới. Viện Bạch Kính là tổ chức riêng, độc lập với xưởng của Rhett.

### Điều người chơi khám phá

Ash thuê Blair điều tra những tội ác cô **sắp** gây ra. Cô cần một người đủ giỏi để bắt được mình, đủ ngay thẳng để ghi lại cả những gì bất lợi cho nạn nhân của cô.

Ở nửa đầu, người chơi giúp một cô thợ sửa giày tìm lại gia đình cho những người mất tích. Đến giữa truyện, người chơi phát hiện mỗi lần mình tìm được một địa chỉ, Ash cũng tìm được một người để trả thù. Ở nửa sau, Blair tiếp tục điều tra với một nguyên tắc mới. **Mỗi khi tìm được một cái tên, phải có người đến đó trước Ash.**

## 2. Ai trả tiền cho Blair?

### Việc nhỏ đầu tiên

Blair mới mở văn phòng. Thỉnh thoảng Blair kiếm thêm bằng cách viết lại các vụ đã phá cho mục *Tìm người, tìm vật* của tờ tuần báo phát tới các làng. Ở Prologue, Arthur thấy Blair cắt riêng mẩu đính chính có tên một người đánh xe từng bị buộc oan, đem dán lên đúng chỗ từng dán cáo thị truy tìm. Ash đứng ở cuối hàng, chờ đến khi Arthur dán xong.

Sáng hôm sau, cô đem tới **một chiếc khóa bạc rời khỏi quai giày** cùng một mẩu cáo thưởng của Viện Bạch Kính. Viện đã đăng tin mất một lô mẫu thử sau tai nạn xe. Đơn vị bảo hiểm trả tiền cho người mang về từng món có số khắc, thông qua quầy ký nhận ở trạm xe. Chiếc khóa đúng là đồ thất lạc trong tai nạn ấy.

> **Ash** — Tìm giúp tôi chiếc giày từng gắn cái khóa này.
> **Blair** — Cô cầm ra trạm xe thì được ba đồng bạc.
> **Ash** — Tôi biết. Tôi đọc đến dòng cuối rồi.
> **Blair** — Vậy cô cũng biết họ sẽ hỏi cô nhặt nó ở đâu.
> **Ash** — Dưới gầm một chiếc xe bị lật. Tôi ở trên xe lúc nó lật. Tôi không định lên lại.
> **Arthur** — Trên xe còn ai không?
> **Ash** — Đấy là việc thứ hai.

Ash thừa nhận mình là người bỏ trốn, xin giữ kín chỗ ở. Blair nhận tra nguồn gốc chiếc khóa, tìm hành khách đi cùng và gửi lại một món tư trang cho thân nhân. Ash nhường trọn khoản thưởng. Blair chỉ nhận sau khi kiểm tra cáo thị, báo đúng nguồn gốc món đồ và được quầy xác nhận có thể nhận thay người nhặt. Arthur đi cùng để nhận mặt người đánh xe. Hai đồng cho một ngày công, một đồng dự phòng thuê xe về. Khi việc kéo dài sang ngày thứ hai, Blair muốn gặp Oren để kiểm chứng một chuyện có thể viết thành bài.

**Vì sao viện chịu trả?** Khóa bạc mang mã lô sản phẩm bán cho khách quý. Thu hồi chúng là cách rẻ nhất để viện tránh phải giải thích tại sao đồ của một nhà quý tộc lại nằm trên xe chở thợ lò. Đơn vị bảo hiểm giữ bản sao biên nhận. Viện thu về món đồ, Ash có được điều cô thực sự cần đầu tiên, một tờ giấy có người ngoài viện xác nhận chiếc khóa từng tồn tại.

### Vì sao chọn đúng Blair?

Ba lần Ash mang đơn đến tòa soạn. Lần đầu, cô chỉ có lời kể. Lần thứ hai, viện gửi giấy xác nhận số người cô nêu đều đã mãn hạn học nghề. Lần thứ ba, tòa soạn gửi bản sao đơn cho viện để xin đối chứng. Tối ấy có người đến tìm cô ở chỗ trọ.

Trong những ngày ngủ ở trạm xe, cô đọc được một bài của Blair. Cuối bài là lời xin lỗi vì đã đánh vần sai họ của một người đánh xe. Ash thuộc lòng dòng đính chính ấy. Cô tới làng vì đọc địa chỉ văn phòng mới ở cuối cột báo. Buổi chiều nhìn Arthur dán lại tờ giấy, cô mới quyết định bước vào.

Blair cần một vụ nhỏ có tiền công. Tờ báo cần một vụ án có thể đối chứng. Viện muốn thu hồi đồ thất lạc. Ash là người duy nhất biết ba việc ấy có thể nối với nhau.

### Khi hợp đồng hết hiệu lực

Sau việc thứ ba, Blair trả lại phần tiền xe chưa dùng và kết thúc hợp đồng ngay trước mặt Ash. Từ đây có hai lý do để tiếp tục. Một người vừa bị giết sau khi Blair tìm ra nơi ở cho Ash. Một người sống sót khác sắp được chuyển về viện theo chuyến xe mà Arthur đã nhận ra. Blair báo việc cho đội tuần tra, giao bản sao lời khai và tự đi tìm người còn sống. Trước khi đội tuần tra đến nơi, Ash đã biến mất qua lối chuyển cảnh của nhà hát. Ash mất quyền xem sổ, chỉ định điểm đến hay đi cùng đoàn.

## 3. Những người đi chiếc hài trước Ash

### Phép Ban Ơn

Viện quảng cáo một nghi thức cho phép người mang hài trái bước qua lửa mà không hề hấn. Chiếc hài phải có rãnh truyền phần nhiệt đó vào người đi nó. Chính giới thượng lưu tài trợ nghiên cứu, mua quyền bảo hộ và tổ chức dạ vũ gây quỹ mỗi năm. Khách đầu tiên là con của một gia đình từng mất người trong hỏa hoạn. Một số người vẫn tin nhiệt được chuyển vào bể nước. Một số khác đã ký cả phiếu thay người.

Mỗi khi một người chết, viện chuyển chiếc hài phải sang người tiếp theo, giữ nguyên mã và khai trong sổ rằng cùng một học viên vẫn khỏe mạnh. Người mới phải tập ký tên của người cũ. **Bí mật lớn nhất của chiếc hài là nó đã vừa chân rất nhiều người.** Chuỗi nạn nhân hiện lên qua lớp lót giày, qua tên riêng và qua những việc họ đã làm cho nhau.

| Người | Dấu vết để lại | Người chơi làm gì với nó |
|---|---|---|
| **Lise** từng làm thợ may, thích sửa quần áo có túi thật sâu | Lót giày có một túi nhỏ. Trong đó là tiền công cô dành gửi em trai, thiếu đúng một đồng | Arthur đem trả. Người em nhận ra nút thắt của chị, nhờ Ash vá lại túi rồi thú nhận chính mình đã giới thiệu cô vào viện để được hưởng tiền môi giới |
| **Mina** viết thư hộ cả phòng, hay vẽ con cá ở cuối trang | Ba lá thư đều ký Lise. Lá thứ hai ghi “Hôm nay tôi đã học viết tên mình” bằng nét chữ của Mina | Đối chiếu chữ với sổ học việc. Mẹ Mina đã biết có điều bất thường nhưng vẫn nhận tiền gửi về để nuôi hai con nhỏ |
| **Tess** từng muốn làm thợ đo giày | Khía lên khuôn gỗ một vạch mỗi lần có người mới, ghi cả chiều dài chân và biệt danh | Dùng khuôn xác định chiếc hài từng được nới và chèn lót nhiều lần. Tess chết trước ngày xe lật. Ash từng phải ký nhận bữa sáng thay cô |
| **Nell** chơi đàn ở nhà hát, còn sống | Chỉ người từng ở cùng phòng mới biết cô luôn đánh thiếu tám nhịp để chọc Mina cười | Nell có quyền quyết định có ra làm chứng và có cho đăng tên mình hay không. Cô cũng là người duy nhất dám kể một chuyện Ash muốn giấu |

Trên khuôn có mười hai vạch trước vạch của Ash. Đến cuối quyển, mười người được xác nhận đã chết, Nell còn sống, một người vẫn mất tích. Còn những khuôn khác chưa được mở. Để một dòng trống trong sổ khi chưa có chứng cứ.

### Tại sao Ash sống?

Xe chở Ash và Nell gặp nạn trên đường đổi cơ sở. Cửa thùng bật tung đúng phía Ash nằm. Cô chui ra, nghe Nell gọi từ khoang kia. Cô quay lại một lần, thấy đèn của lính áp tải rồi bỏ chạy. Cô nhặt được chiếc khóa rơi dưới gầm. Viện cho thu hồi các khuôn và hài về xưởng ngay hôm đó. Chiếc khóa của Ash vẫn còn trong danh sách treo thưởng. Nell bị đưa đi.

Cô không biết Nell còn sống khi gõ cửa Blair. Trong ba việc đầu, **tìm những người đi cùng xe là lời nhờ vả chân thành nhất**. Chiều đầu biết Nell sống, Ash tìm mua một đôi tất mới cho bạn. Cô vẫn không đủ tiền. Arthur trông quầy giúp bà bán hàng để đổi lấy chúng.

## 4. Từ ba việc vặt đến một vụ án ở thủ đô

**Prologue dài 8–10 phút**. Arthur giúp Blair khiêng tủ đến nhà mới, cùng minh oan cho người đánh xe trong vụ thiếu tiền công. Hoàn tất cảnh dán đính chính thì trao Blair một lần và mở Hồ sơ 01. Giữ cảnh đầu quyển cho lần đầu Ash bước qua cửa.

**Hồ sơ 01 dự kiến 90–110 phút**, sáu chương và đoạn kết. Mỗi chương kết thúc ở một thay đổi mà người chơi có thể thấy trên sổ án.

| Chương | Điều người chơi được nhờ | Ash biết gì, định làm gì | Điều vượt khỏi tính toán của cô |
|---|---|---|---|
| I. **Ba đồng bạc** | Tìm chiếc giày mất khóa. Chép số lên giấy, lĩnh thưởng, tra sổ người nhận sửa hàng | Biết mã lô sẽ dẫn về xưởng của Mara, nơi có khuôn chân. Cần Blair lấy được biên nhận độc lập. Ash nhận ra mã của đôi hài mà viện vẫn dùng trong buổi diễn hằng năm | Mara nhận ra chiếc khóa rồi hỏi “Lần này cô ấy tên gì?” |
| II. **Chuyến xe không chở khách** | Tìm hành khách. Sổ trạm ghi chở khuôn giày. Arthur tìm người đánh xe nhờ nợ tiền cỏ ghi ở lò Tobin | Muốn biết ai còn sống và nơi giữ chứng từ chuyển người. Ash đốt kho xe sau khi nhóm rời đi để chặn chuyến áp tải tiếp theo và buộc chủ kho khai thiệt hại | Người đánh xe ngủ lại để trông hàng, bị thương ở tay. Lửa thiêu mất những thư người nhà gửi vào viện. Xe dự phòng sẽ đón Nell sớm một ngày |
| III. **Gửi lại tiền công** | Tìm người nhà Lise, trả túi tiền. Họ cho xem ba lá thư cùng tên và giấy lĩnh tiền do Oren ký. Tìm Oren để đối chứng | Oren là người buộc Ash ký thay những người đã chết. Cô đã tìm ông nhiều tháng. Khi Blair hẹn được ông, Ash xin đi cùng với tư cách nhân chứng | Oren lấy tiền của gia đình để làm giả giấy mãn hạn. Ông cũng lén giữ bản sao sổ thay người để tự bảo hiểm. Ông đồng ý giao sổ tại dạ vũ |
| IV. **Một đôi găng trắng** | Vào dạ vũ, nhận sổ. Đúng nửa đêm Oren chết vì bỏng trong phòng khóa kín. Găng tay còn nguyên. Người chơi dựng lại vụ án | Ash đã lấy lại hài phải từ xưởng, dùng liên kết Ban Ơn giết Oren trong lúc trình diễn. Cô muốn công chúng tận mắt thấy một người có thể chết trong lửa mà quần áo còn nguyên | Oren đã giao chìa tủ đựng sổ cho người đánh xe. Chính người Ash làm bị thương có quyền quyết định có tin nhóm nữa không |
| V. **Đến trước cô ấy** | Blair chấm dứt hợp đồng. Chia đường cứu Nell và tìm Mara, nhân chứng tiếp theo. Đọc lời khai của Nell, mở tủ, đối chiếu tên | Ash muốn buộc Mara mở lối vào viện và đưa Veyr ra trước đám đông. Đến đây cô mới biết tờ báo định đăng gì | Bản in thử chỉ có chân dung cô. Tít lớn ghi *Lời nguyền của Lọ Lem*. Mười cái tên cô đã giết người để đưa lên báo đều bị cắt vì thiếu chỗ |
| VI. **Mười hai người trước tôi** | Theo Nell vào viện. Tìm các khuôn còn lại, tách đường dẫn nhiệt và đưa học viên ra ngoài. Đối đầu Veyr | Ash quay về nơi mình từng bỏ chạy. Lần này cô đợi Nell đi qua cửa rồi mới quyết định chuyện của mình | Blair và Arthur đã tìm được cách công bố lời khai mà không cần thêm một cái chết. Ash biết điều đó trước khi chọn kết cục |
| Kết. **Xin đính chính** | Trở về làng. Đặt từng cái tên đã xác minh vào đúng chỗ trên khuôn. Đem tờ đính chính ra cổng làng | Trang đầu tuần ấy vẫn là chân dung “Lọ Lem” | Người đầu tiên mang thêm một cái tên đến văn phòng lại là một người từng mua Ban Ơn |

### Giữ cho vụ án công bằng với người chơi

- **Vụ cháy**. Trước khi kho bén lửa, Ash đã bảo Arthur đem đôi tất về quán trọ cất, dù cả nhóm định đợi xe chở Nell ngay ở kho qua đêm. Cô biết họ sẽ không còn đợi ở kho. Người đánh xe nhìn thấy cô quay vào lấy túi tư trang của Lise. Cảnh sau cho thấy vết cháy trên túi. Từng chi tiết riêng lẻ đều có cách giải thích vô tội.
- **Án mạng**. Ở xưởng, Mara chỉ cách phân biệt gót trơn và gót có rãnh. Người chơi kiểm kê thấy một chiếc hài phải thiếu khóa. Lúc nhận việc sửa giày ở hậu trường, Ash có quyền vào phòng thử. Trong lúc thử lễ phục, Oren than giày phải bỗng quá chật sau khi Ash sửa đế giúp ông. Trước giờ diễn, chiếc hài trái cùng lô được đưa ra khỏi tủ trưng bày. Ở buổi diễn, người đi hài trái bước qua lửa. Người chơi có thể đối chiếu mã lô trên biên nhận đầu tiên với gót phải giấu trong giày Oren. Căn phòng khóa kín loại trừ việc đổi giày sau giờ khai tiệc.
- **Chủ ý**. Khi Blair hỏi về khoản thù lao, đối chiếu bản cáo thưởng với tờ Ash đưa. Mẩu giấy được cắt từ đúng trang có bài đính chính và địa chỉ mới. Bên mặt sau còn nét bút của Ash ghi ngày phát hành số báo ngay sau dạ vũ. Đó là lúc người chơi có cơ sở hỏi cô đã chọn Blair từ bao giờ. Lời thú nhận của Ash xác nhận động cơ.
- **Đừng biến nghi ngờ sớm thành lỗi**. Từ chương II cho phép đánh dấu Ash là nghi phạm. Nếu đã đánh dấu, Blair giữ riêng biên nhận và cử Arthur quay lại kho sớm. Người đánh xe được cứu sớm hơn, chủ động giao chìa tủ ở chương V. Nếu chưa đánh dấu, người chơi phải mang thư của gia đình Lise đến cho ông và nghe hết lời trách của ông. Cả hai đường đều mở sổ.
- **Đổi cách chơi ở chương V**. Nếu chọn đi tìm Mara trước, Arthur cứu Nell qua đường xe và người chơi trực tiếp ngăn Ash ra tay lần nữa. Nếu chọn tới Nell trước, Blair đưa Mara vào nơi an toàn và người chơi nghe Nell thuật lại đêm xe lật. Cảnh còn lại được thuật ngắn từ góc nhìn người đồng hành. Lựa chọn quyết định ai đủ tin tưởng để đứng ra nói trước các gia đình.

### Cảnh Blair hiểu mình được thuê để làm gì

> **Blair** — Lúc cô nhờ tôi tìm Oren, cô đã định giết ông ấy chưa?
> **Ash** — Rồi.
> **Blair** — Cô biết tôi sẽ tìm ra cô.
> **Ash** — Tôi đã đọc bảy vụ của Blair.
> **Blair** — Tám.
> **Ash** — Vụ thứ tám họ chỉ in có nửa trang.
>
> **Arthur** — Cô cũng đọc cả vụ ấy à?
> **Ash** — Tôi đếm xem nửa trang thì đủ chỗ cho bao nhiêu cái tên.

Để người chơi lật tờ in thử ở chương V. Trang giấy mở ra đúng nửa trang. Dưới chân dung Ash chỉ còn một dòng quảng cáo tuyển học viên của Viện Bạch Kính.

## 5. Những người có thể làm Ash đổi ý

| Nhân vật | Điều họ muốn | Cách thể hiện trong cảnh |
|---|---|---|
| **Ashlyn** | Đưa tên từng người ra ánh sáng và bắt những kẻ đã hưởng lợi phải sợ. Cô thường viện lý do đầu tiên để che giấu lý do thứ hai | Nhớ cỡ chân, cách viết tên, món nợ vụn của từng người. Mỗi lần nói dối lại kể một chuyện hoàn toàn có thật rồi dừng giữa chừng |
| **Blair** | Xác minh được từng dòng mình viết. Khi thấy bản in, Blair phải nhận phần trách nhiệm vì từng cho rằng chỉ cần viết đúng là đủ | Thường đặt hai tờ giấy cạnh nhau, chờ người đối diện tự chỉ ra chỗ sai. Lần này đến lượt Ash làm thế với bản báo |
| **Arthur** | Giữ người còn sống khỏi trở thành cái giá cho một vụ án hay | Tự tay thay băng cho người đánh xe, sau đó bắt Ash đến nhìn bàn tay ấy. Cậu giận nhất khi cô đã tính luôn mình sẽ cứu ai |
| **Nell** | Muốn được tự quyết định khi nào gia đình biết mình còn sống | Từ chối để Ash kể hộ chuyện ở viện. Đánh thiếu tám nhịp trong buổi gặp gia đình để dành chỗ cho câu hát Mina từng chen vào |
| **Mara** | Muốn giữ xưởng và bảo vệ những học việc mà bà vẫn trả lương | Bà sửa hài sao cho đỡ đau, rồi tiếp tục nhận đơn mới. Chính bà dạy Ash đóng giày. Bà giao khuôn khi biết trên tờ tuyển dụng tiếp theo đã có tên người học việc của mình |
| **Oren** | Muốn đổi sổ lấy quyền miễn truy cứu. Blair chưa từng hứa cho ông điều đó | Đọc vanh vách số tiền từng gia đình đã trả, không nhận ra Ash khi cô quỳ xuống sửa giày |
| **Veyr** | Muốn duy trì hệ thống kể cả khi phải giao nộp vài cá nhân. Ông từng cứu con gái mình bằng chính đôi hài đầu tiên | Biết chính xác con mình đã chịu bỏng bao lâu. Không biết tên người nhận phần nhiệt thay cô bé. Ông đề nghị đưa Ash nhận lại tên tuổi và quyền làm chủ xưởng nếu cô ký xác nhận chưa từng có người thứ hai |

### Chuyện Ash không dám kể

Nell hỏi vì sao Ash giết Oren khi ông đã chịu giao sổ. Ash trả lời rằng ông có thể đổi ý. Nell hỏi lại liệu cô có giết ông nếu cuốn sổ đã nằm trong tay Blair từ hôm trước.

Để im lặng một nhịp.

> **Ash** — Có.

Đây là lần đầu cô trả lời trọn vẹn một câu hỏi của Nell. Giữ nguyên câu ấy kể cả khi người chơi đã cứu được mọi nhân chứng.

## 6. Trận đấu và nhân vật Flagship

Đề xuất bốn trận chính. Giữ chỗ cho điều tra ở chương I và khoảng lặng sau vụ giết Oren. Không cho người chơi trực tiếp ra lệnh sát hại một người rồi giả vờ đó là bất ngờ.

| Chương | Trận | Mục tiêu và ý nghĩa |
|---|---|---|
| II | **Kho xe trong lửa** | Mở lối cho Arthur đưa người đánh xe ra. Thư cháy dở xuất hiện trong cảnh sau trận. Không giấu manh mối bắt buộc sau điều kiện tốc độ |
| III | **Tiền công lần cuối** | Đám thu hồi của viện đến lấy lại thư của Lise. Dùng thử Ash cùng Arthur. Sau trận cô lặng lẽ khâu lại cái túi đựng tiền. Đến chương IV người chơi mới hiểu tại sao cô quyết giữ nó |
| V | **Chuyến xe dự phòng** hoặc **Trước cửa hiệu giày** | Đường đến Nell đối đầu lính áp tải. Đường đến Mara đối đầu Ash, buộc cô hạ vũ khí khi mất thế đánh. Cùng phần thưởng, một trận cho mỗi lượt đọc |
| VI | **Veyr và Lò Ban Ơn** | Tước quyền chuyển thương tổn, mở đường cứu học viên, đánh bại Veyr. Đội tự do, không yêu cầu sở hữu Ash, hệ cụ thể hay Chúc Phúc |

### Veyr và Lò Ban Ơn

1. **Đặc quyền**. Veyr đứng giữa hai khóa gót. Dây sáng và biểu tượng trái, phải cho biết khóa đang chịu đòn thay ông. Tấn công trực tiếp khóa hiệu quả hơn. Khóa hấp thụ đòn đánh, người bị giam không trở thành mục tiêu của người chơi.
2. **Đổi người**. Dừng HP một lần tại 60%. Hai van mở. Nhận ra dấu rãnh đã học ở hiệu giày để ngắt đường dẫn trước hồi chuông. Chọn nhầm kích một đòn diện rộng và cho thử lại. Ngắt hai lần để cô lập lò.
3. **Lối ra**. Tại 40%, 20% và 0% HP của Veyr, từng chốt cửa bung ra. Cho phép đi qua nhiều mốc bằng một chuỗi. Khi cửa cuối mở, mọi người đã an toàn. Kết thúc chiến đấu trước khi Ash đưa ra lựa chọn cuối.

**DPS Vật Lý hệ Hỏa**. Ash dùng kìm gắp than dài tách thành hai đoản đao. Cô từng phải vớt than còn đỏ ra khỏi tro để bán. Trong trận, cô kẹp và bẻ điểm chịu lực rồi mới nhả lửa qua vết nứt trên lưỡi. Đề xuất giữ ba động tác **Nhặt Than Hồng**, **Thử Hài** và **Đến Hồi Chuông Cuối**. Khi cô là đối thủ, người chơi nhận ra chính chuỗi đòn mình vừa dùng ở chương III. Chưa chốt thông số, cách sở hữu lâu dài hoặc banner.

## 7. Kết — Xin đính chính

Mara giao các khuôn cho Arthur. Từng gia đình giữ bản sao phần hồ sơ của người thân. Blair đã nhờ những người đánh xe đem lời mời đối chứng tới từng làng. Nell đứng ở phía bên kia cửa và gọi Ash. Cô gái từng bỏ chạy trong đêm xe lật quay lại kiểm đếm cho đến khi thấy đủ người.

Veyr đã thua. Ông chìa tay để Blair bắt giữ. Ash có thể đi cùng Nell, ra làm chứng và chịu xét xử về cái chết của Oren. Cửa vẫn mở. **Cho người chơi thấy cô có một ngày mai.**

> **Ash** — Bài lần này có kể chuyện tôi bỏ Nell lại không?
> **Blair** — Tôi phải hỏi Nell trước.
> **Ash** — Ừ. Lẽ ra tôi cũng phải hỏi.

Cô nhờ Arthur đưa cho em trai Lise cái túi rỗng cậu đã gửi lại để cô vá. Cô bỏ vào đó đồng bạc còn thiếu, phần tiền xe Blair trả lại. Rồi cô quay về phía Veyr. Hồi chuông nổi lên. Ash khóa mình và Veyr trong lò, thiêu rụi phần đời còn lại cùng ông. Dừng nhạc ở tiếng Nell đập cửa. Không trao huy hiệu cho hành động này.

### Cảnh cuối ở cổng làng

Tờ báo vẫn dùng tên “Lọ Lem”. Ở đúng chỗ Arthur từng dán lời đính chính trong Prologue, người chơi đặt lại từng mẩu chân dung đời thường do các gia đình gửi tới. Lise may túi. Mina vẽ cá. Tess đo giày. Chỗ người mất tích để trống. Nell tự chọn phần được viết về mình.

Một bà khách già mang đến chiếc hài trái. Bà nói mình đã mua nó cho con gái. Arthur hỏi bà còn nhớ tên người đi chiếc bên phải không. Bà lắc đầu, rồi lấy trong túi ra những hóa đơn cũ.

Blair kéo thêm một chiếc ghế đến cạnh bàn. Người chơi mở trang hồ sơ kế tiếp.

**Sau phần thưởng**, bưu kiện chứa sáu chiếc khuy xà cừ và mẩu giấy “Tôi đã khâu đủ sáu cái áo. Vì sao vẫn còn một đứa chưa về?” dẫn vào **6 chiếc áo lông vũ trắng và 1 lời hứa**. Giữ vụ thứ ba **Một giấc ngủ mộng mơ không bao giờ kết thúc** độc lập cho đến khi có đề cương riêng.

## 8. Kế hoạch sản xuất

1. **Dựng thử Prologue và chương I**. Kiểm tra xem người chơi giải thích được ai trả tiền, vì sao viện thu khóa và vì sao Ash chọn Blair. Nhận Blair đúng một lần sau Prologue, kể cả khi xem lại.
2. **Dựng sổ án và hiện trường**. Ba mục gồm vật chứng, lời khai và dòng thời gian. Thử cho người chưa đọc đáp án phát hiện Ash từ chương II. Cho phép ghim nghi phạm, ghép sai và xem lại nguồn. Không bắt người chơi tin một suy luận đã bị chính họ bác bỏ.
3. **Viết trọn tuyến và hai nhánh chương V**. Theo dõi ai đang giữ khóa, biên nhận, khuôn, thư, chìa tủ và sổ gốc. Kiểm tra từng câu thoại theo lượng thông tin mỗi người có. Duyệt riêng sự đồng ý của Nell và tình trạng người đánh xe.
4. **Dựng bốn trận, cảnh dùng thử và bản in nửa trang**. Cần hai biến thể trận thứ ba. Thử điều khiển bằng tay cầm, tắt âm thanh và giảm chuyển động. Biểu tượng gót có chữ và hình, tám nhịp thiếu có bản ghi trực quan.
5. **Tích hợp Biên Niên Ký**. Tái sử dụng kệ sách, cảnh truyện, địa điểm làng và lò Tobin. Bổ sung sổ án, lựa chọn có ghi nhớ, đội dùng thử và điều phối khóa. Giữ tuyến chính cố định. Tách cờ nhận Blair, điểm tiếp tục, manh mối và biên nhận thưởng. Kiểm tra lưu giữa hai nhánh, tải lại, xem lại và thua trận.
6. **Duyệt kết**. Người chơi cần phân biệt điều Ash muốn, điều cô đạt được và cái giá người khác phải trả. Nếu người chơi tưởng cô bắt buộc phải chết để cứu Nell, sửa lại cách dựng cảnh mở cửa. Khung tên **Xin Đính Chính** và màn hình chờ **Văn Phòng Sau Giếng** là đề xuất thưởng hoàn tất. Chưa chốt thưởng tiền tệ.
