# Frontend – Bản đồ số phường Ô Chợ Dừa

HTML + Tailwind CSS v4 (CLI, build lại khi đổi class) + vanilla JS (ES modules) + Leaflet (vendor cục bộ), PWA.
Thư mục phát hành = `public/`. Không có bundler.

## Chạy local
```
npm install
npm run build        # copy leaflet -> public/vendor, copy data -> public/data, build CSS
npm run serve        # http://localhost:8080
npm run dev:css      # (terminal khác) build lại CSS mỗi khi đổi class
```
Đổi dữ liệu ở `../data` rồi chạy `npm run sync-data`.
Khi sửa JS/CSS, tăng `VERSION` trong `public/sw.js` (hoặc DevTools > Application > Unregister) để tránh cache cũ.

## Cloudflare Pages
- Build command: `cd frontend && npm install && npm run build`
- Build output directory: `frontend/public`
- `public/_headers` đã cấu hình cache (sw.js, index.html và map.html no-cache).

## Dữ liệu (nguồn = `../data`)
| File | Dùng cho | Ghi chú |
|---|---|---|
| `adj-to-dan-pho.geojson` | ranh giới 23 tổ | copy thành `public/data/to-dan-pho.geojson` |
| `tdp-extra.json` | số hộ, bí thư, tổ trưởng, CSKV, giới thiệu | key = số tổ; `_chung`, `_phuong` |
| `thongtinphuong.json` | thông tin phường | |
| `to-chuyen-doi-so.json` | thành viên Tổ CĐS | **chưa công khai** (SĐT cá nhân) |

## Thêm thuộc tính / lớp mới
- Thuộc tính tổ: thêm vào `tdp-extra.json`, rồi 1 dòng trong `js/layers/to-dan-pho.js` (stats / contacts / texts / sections).
- Lớp mới (POI…): tạo `js/layers/<ten>.js` (schema + style) + file `data/<ten>.geojson`; đăng ký trong `main.js` (danh sách lớp).
- Backend sau này: thay `FileAdapter` bằng `ApiAdapter` trong `js/services/data-service.js`.
