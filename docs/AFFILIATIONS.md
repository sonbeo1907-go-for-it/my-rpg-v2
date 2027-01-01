# Phe phái và thành viên

Bảng nhóm theo `affiliation` trong [dữ liệu nhân vật](../data/characters.json). Mỗi nhân vật xuất hiện một lần. Nhãn tiếng Việt lấy từ [danh mục](../src/core/catalog.js). Những người chưa có phe nằm ở hàng riêng.

Hội Thợ Săn thống nhất `affiliation` và thẻ thành viên thành `hunter_guild`. Amelia và Yufina còn thuộc Học viện Ma pháp, Elise còn thuộc Giáo đoàn Mikaielis. Trường `secondaryAffiliation` giữ các phe này trên trang nhân vật và khi xét nhóm chiêu mộ. [Gilbert và Huy Chương Truy Săn](HUNTERS_GUILD.md) xét phe chính.

Một nhân vật có thể có thêm thẻ thành viên. Ví dụ, Stella thuộc Kị sĩ Sư đoàn Viễn Chinh và có thêm thẻ Học viện Ma pháp. Elma thuộc Học viện Ma pháp. Khi kiểm tra trang bị hoặc điều kiện tăng cơ hội, xem cả trường mà quy tắc thực sự sử dụng.

<!-- roster:start -->
| Mã phe | Tên hiển thị | Số lượng | Thành viên |
| --- | --- | ---: | --- |
| `—` | Chưa gắn phe | 66 | Ashlyn, Morskaya, [Nhân vật phổ thông](CHARACTER_CATALOG.md) · 8 nghề, 64 biến thể |
| `black_rose_mafia` | Băng đảng Mafia Hoa Hồng Đen | 2 | Isabelle D'vorak, Viktor |
| `capital_knights` | Kị sĩ đoàn Thủ đô | 22 | Albedo Dragun, Benard, Cerise, Charlemagnes, Cyrus, Gahallad, Gawain, Geoffrey, Iwayn, Lanceveil, Lionel, Magaret, Mandred, Nikita, Percival, Rivia, Roland, Sandra, Sieg, Siesta, Valery, Victorina |
| `capital_theater` | Nhà Hát Thủ Đô | 1 | Robina |
| `destiny_heralds` | Sứ giả Định Mệnh | 1 | Chelsea |
| `drageshelmfjall_merchants` | Hội Thương Nhân Drageshelmfjall | 2 | Enciodes, Myonne |
| `expedition_corps` | Kị sĩ Sư đoàn Viễn Chinh | 10 | Anabel, Angelica, Ardelia, Belochkin, Chen, Hildegard, Melpiphia, Patricia, Stella, Vilgard |
| `house_marquis` | Gia tộc Marquis | 2 | Kanade Hanasato, Wilson Marquis |
| `house_ranoc` | Gia tộc Ranoc | 4 | Helena Ranoc, Kyle Ranoc, Leonardo Ranoc, Lisbeth Ranoc |
| `house_valmont` | Gia tộc Valmont | 9 | Bianca Valmont, Bryan, Cedric, Ellen, Heimdall Valmont, Lucien Valmont, Lyon, Sabrina, Seraphine Valmont |
| `hunter_guild` | Hội Thợ Săn | 27 | Amelia, Ares, Brant, Chloe, Clara, Dain, Danisa, Elise, Ember, Flammelapis, Freya, Galliard, Gilbert, Gregory Bennett, Henrris, Iris, Joshua, Judy, Karin, Logia, Rowan, Senya, Sylva, Takeshi, Tywin, Yufina, Yumia |
| `keijo_mountains` | Núi Keijo | 1 | Izuna |
| `keijo_shrine` | Đền Keijo | 3 | Amiya, Kaguya, Tsukiha |
| `lampkeepers` | Người Giữ Đèn | 3 | Elsavetta, Flynn, Phyllis |
| `mage_circle` | Giới pháp sư | 1 | Aldric Vortan |
| `magic_academy` | Học viện Ma pháp | 22 | Ariel, Artesia, Auguste, Aurora, Charlotte, Clark, Drake, Elma, Finmel, Fran, Gairyu, Kimberly, Kreider, Luka, Lumine, Mariel, Monica, Nikola Altes, Rotary, Ruby, Shimoe Eri, Xyannua |
| `moonlight_bloodline` | Dòng máu Nguyệt Quang | 2 | Luna, Shashthi |
| `northern_forest` | Khu rừng phương Bắc | 1 | Minerva |
| `northern_village` | Làng Phía Bắc | 11 | Armie, Arthur, Astraea, Benedict, Blair, Elaine, Fiona, Garrek, Kai, Remulia, Tobin Ironroot |
| `orphanage` | Cô nhi viện | 1 | Verena |
| `rhett_research_facility` | Viện Nghiên Cứu Tự Xưng của Rhett | 5 | Aisha, Amaryllis, Arden, Noelle Model 4.0, Rhett |
| `time_travelers` | Lữ khách thời không | 1 | Astoria |
| `vertosse_clan` | Gia tộc Vertosse | 4 | Genevieve, Noctis, Selene Vertosse, Simon |
| `wanderer` | Lãng khách | 1 | Mori |
| `witch_garden` | Khu Vườn Phù Thủy | 3 | Maria, Nicole, Skadi |
| `youkai_hunters` | Hội Thợ Săn Yêu Quái | 7 | Akane, Miyuki, Qilin, Shion, Susanoo, Yinguang, Yukino |
| `youkai_hunters_guntai` | Hội Thợ Săn Yêu Quái / Quân đội Keijo | 1 | Chiyoko |
<!-- roster:end -->

## Cập nhật dữ liệu

Giữ nguyên mã phe khi thay nhãn. Thêm phe mới vào `AFFILIATION_LABELS` và kiểm tra bằng `node --test test/affiliations.test.js`. Chạy `node scripts/update-character-docs.mjs` để tạo lại bảng trên và [danh sách nhân vật](CHARACTER_CATALOG.md).

## Vì sao có tên "Viện Nghiên Cứu Tự Xưng của Rhett"

Bản tiếng Anh là *Rhett's self-proclaimed research facility*. Chọn "tự xưng" để giữ sắc thái tự phong của Rhett thay vì dịch thành một học viện ngang hàng Học viện Ma pháp. Slug `rhett_research_facility` giữ trung tính nếu sau này đổi nhãn.

## Mặc định trang danh sách nhân vật

`/characters` mở với `ownership=owned`, `sort=level`, `direction=desc`: chỉ người đã sở hữu, Level cao nhất trước. Người chơi đổi được mọi lựa chọn; chọn "Tất cả" ghi `ownership=all` xuống URL để không bị mặc định kéo lại. Nhãn "Sở hữu" không có trong bộ chọn đội hình vì màn đó đã giới hạn theo quyền sở hữu.
