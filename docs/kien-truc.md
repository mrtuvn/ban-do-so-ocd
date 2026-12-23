# Kiến trúc

## Nguyên tắc
- **Tĩnh hoàn toàn**: HTML + Tailwind CSS v4 (CLI) + vanilla JS (ES modules), không bundler. Thư mục phát hành là `frontend/public/`.
- **Dữ liệu tách khỏi UI**: UI chỉ gọi `DataService`. Hiện đọc file qua `FileAdapter`; khi có backend chỉ thay bằng `ApiAdapter`.
- **Schema-driven**: mỗi lớp bản đồ có một file định nghĩa (style + danh sách trường hiển thị). Thêm thuộc tính = sửa dữ liệu + một dòng schema, không sửa logic UI.
- **Không CDN**: Leaflet được copy vào `public/vendor/` để chạy offline.
- **An toàn DOM**: dữ liệu luôn đi qua `h()` (`js/core/dom.js`) tạo node text, không dùng `innerHTML`.

## Cấu trúc thư mục
```
data/                      nguồn dữ liệu duy nhất (xem du-lieu.md)
frontend/
  package.json             scripts: build, build:css, dev:css, vendor, sync-data, serve
  scripts/                 vendor.mjs, sync-data.mjs, serve.mjs
  src/styles/input.css     đầu vào Tailwind (theme màu brand, style tooltip nhãn tổ)
  public/                  THƯ MỤC PHÁT HÀNH
    index.html             PORTAL: h1 "Ứng dụng Ô Chợ Dừa Số" + lưới biểu tượng ứng dụng (hiện có: Bản đồ số → map.html)
    map.html               màn hình bản đồ (Tailwind class trực tiếp)
    app.css                sinh ra bởi Tailwind (không sửa tay)
    sw.js, manifest.webmanifest, _headers, icons/icon.svg
    vendor/leaflet/        sinh ra bởi `npm run vendor`
    data/                  sinh ra bởi `npm run sync-data`
    js/
      main.js              khởi động, nối các thành phần
      core/config.js       cấu hình (tên app, tile URL, zoom, thư mục dữ liệu)
      core/dom.js          h(), định dạng số/diện tích, tel:, bỏ dấu tiếng Việt
      services/data-service.js   DataService + FileAdapter
      map/map.js           lớp bọc Leaflet (MapView)
      layers/to-dan-pho.js        định nghĩa lớp (màu, tiêu đề, schema trường)
      layers/to-dan-pho-layer.js  tạo L.geoJSON, chọn/bỏ chọn tổ
      ui/panel.js          DetailPanel + wardNodes (nội dung panel phường)
      ui/search.js         tìm kiếm có gợi ý
tools/                     script Python xử lý CAD/Excel (xem du-lieu.md)
backend/                   chưa tạo (giai đoạn 2)
```

## Luồng dữ liệu
```
data/adj-to-dan-pho.geojson ┐
data/tdp-extra.json         ├─ npm run sync-data → public/data/*
data/thongtinphuong.json    ┘
   ↓ fetch
FileAdapter → DataService.getToDanPho(): gộp feature + extra theo số tổ
   → properties.no (số tổ), properties.extra (thông tin bổ sung)
   → createToDanPhoLayer() → L.geoJSON → MapView
   → bấm tổ → toDanPho.renderBody() → DetailPanel
```
`getToDanPho()` lấy số tổ từ `feature.id` (`tdp-05` → 5) rồi gắn `extra = tdp-extra[5]`. `_chung` (giới thiệu chung) và `_phuong` (UBND, tiếp công dân) được trả kèm.

## Các thành phần chính
- **MapView**: tạo bản đồ (zoomSnap 0,25 để vừa khít), tile OSM, `addLayer/setVisible/fit/lockTo/locate`. UI không gọi Leaflet trực tiếp ngoài lớp này và controller lớp.
- **Lớp tổ dân phố**: màu theo góc vàng `hsl(no*137.5 % 360)` nên mỗi tổ một màu ổn định. Ba trạng thái style: thường, hover, đang chọn. Controller có `select(no)`, `clear()`, `bounds()`.
- **Schema lớp** (`layers/to-dan-pho.js`): `stats` (ô số liệu), `contacts` (người phụ trách + SĐT), `texts` (đoạn văn, `collapse` để gập), `sections` (khối tuỳ ý từ `tdp-extra.sections`), `searchText`, `title`, `color`.
- **DetailPanel**: dùng chung cho panel tổ và panel phường; mobile là bảng trượt từ dưới (tối đa 55–70% chiều cao), `md+` là thẻ bên trái 24rem. Khi mở panel, bản đồ chừa vùng đệm (`MapView.padding`) để tổ được chọn không bị che.
- **Tìm kiếm**: bỏ dấu + hạ chữ thường; nhập số hoặc "tổ N" thì so khớp số tổ, còn lại tìm trong `searchText` (tên tổ, tổ trưởng, bí thư, CSKV). Tối đa 8 kết quả.
- **Định tuyến**: hash `#/to/N`; `hashchange` chọn tổ; bỏ chọn dùng `history.replaceState`.

## PWA / service worker (`public/sw.js`)
| Loại | Chiến lược |
|---|---|
| App shell (HTML/JS/CSS/vendor) | precache khi cài; stale-while-revalidate |
| `data/*` | network-first, rơi về cache khi mất mạng |
| Tile `tile.openstreetmap.org` | cache-first, giữ tối đa 800 tile (xoá cái cũ nhất) |
- Phiên bản cache nằm ở hằng `VERSION`. **Khi sửa JS/CSS phải tăng `VERSION`** (hoặc Unregister trong DevTools), nếu không trình duyệt có thể chạy file cũ.
- Khi thêm file JS mới phải thêm vào `SHELL_FILES`; thêm file dữ liệu mới vào `DATA_FILES`.
- Biểu tượng hiện là SVG tạm; iOS cần PNG (xem RECAP).

## Triển khai
Cloudflare Pages: build `cd frontend && npm install && npm run build`, output `frontend/public`. `_headers`: `sw.js`, `index.html` và `map.html` không cache, `vendor/*` cache 1 năm, `data/*` cache 5 phút.

## Giai đoạn 2 (dự kiến, chưa làm)
`backend/` riêng: Node + PostgreSQL/PostGIS, JSONB cho thuộc tính mở rộng; tài khoản admin/leader/staff, phạm vi dữ liệu theo tổ, CRUD, audit. Frontend chỉ thêm `ApiAdapter` và lớp auth; trường dữ liệu có thể gắn cờ `public` để ẩn thông tin nhạy cảm theo vai trò.
