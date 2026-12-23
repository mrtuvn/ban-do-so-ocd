# Vận hành

## Yêu cầu
Node.js ≥ 20 (đã dùng 24) và npm. Python 3.12 chỉ cần khi xử lý lại CAD/Excel.

## Chạy local
```
cd frontend
npm install
npm run build        # = vendor + sync-data + build:css
npm run serve        # http://localhost:8080
```
Khi sửa class Tailwind trong `index.html`, `map.html` hoặc `public/js/**`: chạy `npm run dev:css` (terminal riêng) hoặc `npm run build:css`. Tailwind quét `public/index.html`, `public/map.html` và `public/js` (khai báo bằng `@source` trong `src/styles/input.css`), nên class mới chỉ xuất hiện sau khi build lại.

## Cập nhật dữ liệu
1. Sửa file trong `data/` (`adj-to-dan-pho.geojson`, `tdp-extra.json`, `thongtinphuong.json`).
2. `npm run sync-data` (copy vào `frontend/public/data`; `adj-to-dan-pho.geojson` được đổi tên thành `to-dan-pho.geojson`).
3. Tăng `VERSION` trong `public/sw.js` nếu muốn thiết bị cũ lấy dữ liệu mới ngay (dữ liệu dùng network-first nên thường tự cập nhật khi có mạng).
4. Deploy.

## Deploy Cloudflare Pages
- Build command: `cd frontend && npm install && npm run build`
- Build output directory: `frontend/public`
- Thư mục gốc dự án phải gồm cả `data/` (script sync đọc `../data`).
- Header cache nằm ở `public/_headers`.
- Chỉ dữ liệu trong `sync-data.mjs` mới được xuất bản. **Không thêm** `to-chuyen-doi-so.json` hay `source/` vào danh sách đó nếu chưa có quyết định công khai.

## Lỗi thường gặp
| Hiện tượng | Nguyên nhân / cách xử |
|---|---|
| Sửa JS/CSS nhưng trình duyệt vẫn chạy bản cũ | Service worker cache. Tăng `VERSION` trong `sw.js` hoặc DevTools → Application → Service Workers → Unregister + xoá Cache Storage |
| Class Tailwind mới không có tác dụng | Chưa build lại CSS (`npm run build:css`) |
| Không có dữ liệu / lỗi "Không tải được…" | Chưa chạy `npm run sync-data`, hoặc mở file bằng `file://` thay vì server |
| Thiếu ảnh marker/layer của Leaflet | Chưa chạy `npm run vendor` |
| Bản đồ trống tile | Mạng chặn `tile.openstreetmap.org` |

## Mở rộng
### Thêm thuộc tính cho tổ
1. Thêm vào `tdp-extra.json` (ví dụ `"to_pho": {"ten","dt"}`).
2. Thêm một dòng vào `contacts`, `stats` hoặc `texts` trong `js/layers/to-dan-pho.js`. Hoặc dùng `sections: [{title, body}]` để không cần sửa code.

### Thêm lớp điểm (POI, cứu hỏa, bãi xe…)
1. Điền `data/poi.geojson` (hoặc file riêng `data/<ten>.geojson`), thêm vào `sync-data.mjs`.
2. Tạo `js/layers/<ten>.js` (nhãn, icon/màu theo `type`, schema trường) và hàm tạo lớp tương tự `to-dan-pho-layer.js` (dùng `L.marker`/`L.circleMarker`, cluster nếu nhiều).
3. Thêm hàm đọc vào `DataService` (`getFeatureCollection(layer)` đã có sẵn).
4. Đăng ký trong `main.js` (`mapView.addLayer`, danh sách `layerDefs` để có công tắc bật/tắt).
5. Thêm file mới vào `SHELL_FILES`/`DATA_FILES` trong `sw.js`, tăng `VERSION`.

### Chuyển sang backend
Viết `ApiAdapter` có cùng các hàm với `FileAdapter` (`getLayerGeoJSON`, `getExtra`, `getWard`) và truyền vào `new DataService(adapter)`. UI không phải đổi.

## Lưu ý vận hành
- Tile OSM công cộng chỉ phù hợp lưu lượng nhẹ; khi tăng người dùng nên chuyển sang nhà cung cấp tile riêng (đổi `CONFIG.tiles` trong `js/core/config.js`).
- Dữ liệu cá nhân (SĐT): kiểm tra chính sách công khai trước khi xuất bản.
- Biểu tượng PWA là SVG tạm; iOS cần PNG 180/192/512.
