# The Prisma Origin

Game nhập vai chiến thuật theo lượt bằng tiếng Việt. Bạn chọn bốn đồng đội, sắp thứ tự hành động theo tốc độ và phối hợp kỹ năng, Liên kích cùng Chúc Phúc. Đấu Trường dùng đội do máy điều khiển và hoạt động ngoại tuyến.

## Bắt đầu chơi

Trên Windows, mở **The Prisma Origin** sau khi cài đặt hoặc chạy `src-tauri/target/release/northern-prisma.exe` nếu đã có bản build. Chọn hồ sơ rồi vào Đội Hình. Để thử một đội mới, vào **Biên Niên Ký → Khu Luyện Tập** và chỉnh bù nhìn trước trận.

| Bạn muốn | Xem hướng dẫn |
| --- | --- |
| Xem chỉ số gốc, hệ và nguồn chiêu mộ | [Danh sách nhân vật](docs/CHARACTER_CATALOG.md) · [Phe phái](docs/AFFILIATIONS.md) |
| Dùng Elma để đánh nhiều mục tiêu | [Điện Tích và Quá Tải](docs/ELMA.md) |
| Lên cấp 60 và mở Sức Mạnh Tăng Cường | [Cấp độ và Đột Phá](docs/LEVEL_PROGRESSION.md) |
| Xem cách tính Bạo Kích và đo sát thương | [Bạo Kích](docs/CRITICAL_DAMAGE.md) · [Khu Luyện Tập](docs/TRAINING_GROUND.md) |
| Tra tỷ lệ quay, bảo hiểm và đổi tài nguyên | [Chiêu Mộ](docs/CRIMSON_PRISMA.md) · [Tiệm](docs/PRISMA_CORE.md) |
| Tiếp tục điều tra cùng Blair sau vụ Lọ Lem | [Bellhaven và cách viết lại hồi ký](docs/BELLHAVEN.md#hướng-dẫn-người-chơi) |
| Chiêu mộ Morskaya và mở trang bị Bellhaven | [Kỹ năng, hồi phục và điều kiện mở khóa](docs/MORSKAYA.md) |
| Xem các chế độ và điều kiện mở | [Tổng quan](docs/GAMEPLAY_STATUS.md) · [Mục lục](docs/INDEX.md) |

## Sao lưu hồ sơ Windows

Đóng game trước khi sao lưu. Sao chép cả thư mục `%LOCALAPPDATA%\NorthernPrisma`, gồm `profiles.json` và các thư mục `saves/savedata<N>/`. Trong mỗi hồ sơ, `manifest.json` tham chiếu tới nhiều tệp dữ liệu. Tệp `savedata<N>.json` cũ chỉ phản ánh tiến trình trước khi chuyển đổi. Bản web lưu riêng trong trình duyệt. Xem [cách lưu và khôi phục](docs/DESKTOP_SAVES.md).

## Chạy từ mã nguồn

Dùng Node.js 22 trở lên và npm. Chạy các lệnh sau tại thư mục chứa `package.json`.

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở [localhost:3001](http://localhost:3001). Giao diện dùng React và Next.js App Router, xuất tĩnh vào `out/`. Luật chiến đấu và tiến trình nằm trong `src/core/`. Nội dung được khai báo trong `data/`.

### Kiểm tra

```powershell
npm.cmd run validate
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Khi máy chủ xem trước đã chạy, dùng một cửa sổ PowerShell khác để kiểm thử giao diện bằng Playwright.

```powershell
$env:TEST_BASE_URL='http://127.0.0.1:3002'
npm.cmd run test:e2e
```

### Đóng gói Windows

Cần Rust MSVC, Microsoft C++ Build Tools, Windows SDK và WebView2. Đóng bản game đang chạy trước khi ghi đè EXE. Tauri 2 dùng các lệnh sau.

```powershell
npm.cmd run desktop:dev
npm.cmd run desktop:check
npm.cmd run desktop:build -- --no-bundle   # Chỉ tạo EXE
npm.cmd run desktop:build                 # Tạo thêm bộ cài NSIS
```

Bộ cài nằm trong `src-tauri/target/release/bundle/nsis/`. Xem [quy trình phát hành](docs/RELEASE_RUNBOOK.md).

### Đóng góp

Đọc [bàn giao](docs/HANDOFF.md), [quy tắc engine](docs/ENGINE_RULES.md) và [hướng dẫn nội dung](docs/CONTENT_GUIDE.md). Khi sửa thời hạn hoặc phản ứng, đối chiếu [vòng đời chiến đấu](docs/COMBAT_LIFECYCLE_CONTRACT.md). Dùng hồ sơ thử riêng. Giữ nguyên ID và đường dẫn cũ để đọc được các bản lưu trước đây.
