# RECAP – Bản đồ số phường Ô Chợ Dừa (cập nhật 2026-12-23)

Đọc file này đầu tiên khi mở session mới. Ngôn ngữ làm việc với người dùng: tiếng Việt.

## Mục tiêu
Web PWA bản đồ số 23 tổ dân phố phường Ô Chợ Dừa (Hà Nội): ranh giới tổ, thông tin quản lý (bí thư, tổ trưởng, CSKV, số hộ, diện tích) và các điểm tiện ích (trường học, trạm y tế, công an, nhà sinh hoạt cộng đồng, di tích; sau này cứu hỏa, bãi đỗ xe).
Triển khai: **Cloudflare Pages** (hosting tĩnh).

## Quyết định đã chốt
- Giai đoạn 1: **chưa có backend**, chỉ xem, dữ liệu từ file tĩnh. **Chưa làm đăng nhập/phân quyền** (người dùng nói chưa vội; không giả lập bảo mật phía client). Phân quyền admin/leader/staff chốt sau.
- Frontend: HTML + Tailwind CSS v4 (CLI, build lại khi đổi class, không CDN) + vanilla JS ES modules + Leaflet (vendor cục bộ) + OSM tile, PWA. Không bundler.
- Dữ liệu: GeoJSON theo lớp + JSON bổ sung, truy cập qua `DataService` (FileAdapter; sau này đổi `ApiAdapter`).
- Sửa dữ liệu bằng cách sửa file ở `data/`, chưa có UI sửa.
- Mở rộng thuộc tính: schema-driven (xem `frontend/public/js/layers/to-dan-pho.js`).
- Plan gốc đã duyệt: `C:\Users\DELL\.claude\plans\x-y-d-ng-t-ng-peaceful-cupcake-of-73c81f3b-3c89-411d-bea3-1bbafd00ecbf.md` (backend đề xuất Node + PostgreSQL/PostGIS, JSONB cho meta – giai đoạn 2).

## Cấu trúc
```
data/                  nguồn dữ liệu duy nhất
  adj-to-dan-pho.geojson   RANH GIỚI CHÍNH THỨC 23 tổ (người dùng đã nắn khớp ảnh nền) – WGS84
  to-dan-pho.geojson       bản cũ do script tạo (lệch ~100 m đông, ~6 m bắc) – KHÔNG dùng
  tdp-extra.json           thông tin bổ sung từng tổ (người dùng tự nhập); key = số tổ; _chung, _phuong
  thongtinphuong.json      thông tin phường
  poi.geojson              10 điểm (người dùng đang cập nhật); toạ độ đang [lat,lon], frontend tự đảo
  to-chuyen-doi-so.json    161 thành viên Tổ CĐS (sinh từ xlsx) – CHƯA công khai (SĐT cá nhân)
  DS-thanh-vien-to-chuyen-doi-so-cong-dong.xlsx
  source/                  DWG/DXF gốc, Excel số hộ, ảnh preview, bản sao lưu geojson cũ
frontend/              web PWA (xem frontend/README.md)
  public/              thư mục phát hành (Cloudflare: output = frontend/public)
  src/styles/input.css Tailwind input; scripts/ vendor, sync-data, serve
backend/               CHƯA tạo (giai đoạn 2)
tools/                 script Python xử lý CAD (đa số là script thăm dò dùng 1 lần)
  build_tdp.py, build_members.py là script chính; còn lại là probe*, match_area*, render*, t15, join, sheets*
```

## Đã làm được
1. Phân tích DXF (VN-2000 Hà Nội, CM 105°00', k=0,9999; X=Đông, Y=Bắc). 21/23 tổ khớp diện tích Excel chính xác với polygon layer `CHI GIOIdiep`. Tổ 6 = nối 2 polyline hở (`7B9A60CD`+`7B9A6BC1`). Tổ 15 dựng tạm từ phần trống, người dùng đã tự chỉnh trong `adj-to-dan-pho.geojson`.
2. Người dùng nắn tọa độ → `adj-to-dan-pho.geojson` (dịch ~+100 m Đông). Frontend dùng bản này (`sync-data` copy thành `public/data/to-dan-pho.geojson`).
3. Frontend chạy tốt (đã test Chrome desktop + mobile bằng iframe 390 px): bản đồ, 23 tổ có màu + số, chọn tổ → panel chi tiết (số hộ, diện tích, bí thư/tổ trưởng/CSKV có nút gọi, giới thiệu), deep link `#/to/N`, tìm kiếm (số tổ, tên người), nút thông tin phường, bật/tắt lớp, định vị GPS, service worker + manifest + `_headers`.
4. `frontend/README.md` có hướng dẫn chạy và deploy.
5. (2026-12-09) **Lớp POI + chú thích**: `js/layers/poi.js` (schema kind → icon/màu), `poi-layer.js` (marker divIcon, mỗi kind một layerGroup), `getPoi()` trong data-service (tự đảo [lat,lon]), legend trong thẻ 🗂️ (checkbox + ký hiệu + số lượng), panel chi tiết POI + chỉ đường, tìm kiếm POI, sw.js v3. Đã test Chrome desktop: 10 marker, legend, bật/tắt, panel, tìm kiếm OK; chưa test mobile.

6. (2026-12-23) **Rà dữ liệu POI + làm mờ ngoài phường**: kiểm tra `osm` qua API OSM (đa số id sai/đã xoá/trùng → đã gỡ, chỉ giữ UBND `node/13136496644` và công an trụ sở `way/1350645039`); kiểm tra `to_dan_pho` bằng point-in-polygon (sửa THCS Cát Linh 23→3). `MapView.setFocusMask()` (map.js) phủ lớp mờ `CONFIG.mask` lên mọi thứ ngoài 23 tổ (canvas destination-out). sw.js v5. Đã test desktop + iframe 390 px.

7. (2026-12-23) **Chỉ đường + bản đồ offline + xin quyền vị trí**:
   - `data/duong-di.json` (sinh bởi `tools/build_roads.py`, cần mạng; đồ thị đường OSM quanh phường +350 m, ~700 KB) → `services/routing.js` (A*, 2 chế độ đi bộ / xe máy tôn trọng đường một chiều, bước rẽ theo tên đường) chạy hoàn toàn trên thiết bị.
   - `ui/location.js`: **không tự lấy vị trí**. Bấm 📍 hoặc "Chỉ đường" → kiểm tra Permissions API: đã cấp thì dùng luôn; chưa quyết định thì hộp thoại giải thích, chọn "Cho phép/Không"; bị chặn thì hướng dẫn mở lại. Vị trí không gửi đi, không lưu.
   - `ui/navigation.js`: panel `#nav-panel`, nút "Bắt đầu dẫn đường" mới bật watchPosition (banner bước tiếp theo, tính lại đường khi lệch >60 m, báo đến nơi).
   - `layers/offline-roads.js`: tự vẽ đường + tên phố khi mất mạng / ô OSM không tải được (huy hiệu "Đang ngoại tuyến"). SW v11 precache dữ liệu đường; ảnh nền OSM giờ tải CORS (`crossOrigin`) nên SW mới cache được (trước đây là opaque nên không cache).
   - Ảnh nền OSM chỉ có sẵn offline ở vùng đã xem khi có mạng (không tải hàng loạt vì chính sách tile OSM); vùng chưa xem dùng bản đồ tự vẽ.
   - Cập nhật dữ liệu đường: chạy lại `python -I tools/build_roads.py` rồi `npm run sync-data`.

8. (2026-12-23) **Portal + ẩn dữ liệu tổ**: `index.html` giờ là portal (h1 "Ứng dụng Ô Chợ Dừa Số", biểu tượng "Bản đồ số" → `map.html`; thêm ứng dụng = thêm thẻ `<a>` trong lưới). Bản đồ chuyển nguyên sang `map.html`; link cũ `/#/to/N` tự chuyển sang `map.html#/to/N`. Panel chi tiết tổ: Số hộ, Diện tích và Giới thiệu đang ẩn bằng `hidden: true` trong `js/layers/to-dan-pho.js` (bỏ cờ để hiện lại; dữ liệu giữ nguyên). Tailwind quét cả `map.html`. Nút 🏠 (`#home-btn`, góc trên trái `map.html`) quay về portal. SW v14.

9. (2026-12-23) **Sửa 2 lỗi sau deploy Cloudflare**: (a) ảnh nền hiện "Access blocked – tile usage policy": do `_headers` có `Referrer-Policy: no-referrer` → OSM không nhận Referer. ĐÃ ĐỔI thành `strict-origin-when-cross-origin`; KHÔNG được đặt lại no-referrer. Lưu ý OSM trả ảnh chặn với HTTP 200 nên SW từng cache nhầm → đổi cache ô thành `tiles-v2`. (b) `/map.html` lỗi, `/map` chạy: Cloudflare Pages tự 308 `/map.html` → `/map`, SW cache phản hồi đã chuyển hướng rồi trả cho điều hướng → trình duyệt từ chối. SW v15 có `clean()` bỏ cờ `redirected` khi lưu/trả. `scripts/serve.mjs` giờ giả lập pretty URLs của Cloudflare (`/x.html` → 308 `/x`) để test cục bộ.

## Nguyên tắc riêng tư về vị trí (người dùng chốt 2026-12-23 – KHÔNG được vi phạm khi sửa code)
- Chỉ dùng vị trí để dẫn đường/hiển thị bạn trên bản đồ. Không lưu (không localStorage/IndexedDB/cookie), không gửi đi đâu (không fetch/beacon kèm toạ độ; link Google Maps chỉ chứa điểm đến), không phân tích/theo dõi.
- Không tự lấy vị trí: chỉ gọi geolocation sau khi người dùng bấm 📍/"Chỉ đường" VÀ đồng ý (qua `ensureLocationPermission`). Không dùng `map.locate()` hay gọi `navigator.geolocation` trực tiếp ngoài `ui/location.js`.
- Mọi header bảo mật mới phải kiểm tra với ô OSM (cần Referer) trước khi deploy.
- Chỉ khi đang mở ứng dụng: theo dõi liên tục dừng ngay khi ẩn tab/khoá màn hình/pagehide và KHÔNG tự bật lại; kết thúc chỉ đường thì xoá dấu vị trí. Có chỉ báo "đang dùng vị trí" khi theo dõi. `_headers`: `Permissions-Policy: geolocation=(self)`.

## Quyết định mới (2026-12-23)
- **Không làm backend** vào lúc này (chốt). Giữ UI hiện tại, chưa cập nhật mockup. Chưa thêm di tích / cứu hỏa / bãi đỗ xe.
- Vùng ngoài phường hiển thị tối thiểu (lớp mờ). Không hiển thị chi tiết ngoài ranh giới.
- Trụ sở UBND phường dùng chung với UBND phường Đống Đa → địa chỉ/tên OSM ghi "phường Đống Đa" **không phải lỗi**; điểm UBND nằm ngoài ranh giới 23 tổ (~115 m), `to_dan_pho` để trống là đúng.

## Cần làm tiếp (theo thứ tự gợi ý)
1. Chờ mockup từ người dùng (chưa vội, giữ UI hiện tại).
2. **POI**: khi người dùng cập nhật xong `poi.geojson` → sửa toạ độ về `[lon,lat]`, rà dữ liệu nghi sai (UBND ghi "phường Đống Đa", `osm` trùng ở 3 trường, `to_dan_pho` rỗng), thêm di tích; sau đó điểm cứu hỏa, bãi đỗ xe. Cân nhắc cluster nếu nhiều điểm, test mobile.
3. Chưa kiểm tra: PWA offline thật, cache tile, nút GPS, panel thông tin phường (chỉ test chạy, chưa soi kỹ), Lighthouse, deploy thử Cloudflare Pages.
4. Icon PWA hiện là SVG tạm – cần PNG 192/512 (+ maskable) cho iOS/Android.
5. Quyết định về dữ liệu công khai: SĐT bí thư/tổ trưởng/CSKV trong `tdp-extra.json` đang hiển thị công khai; `to-chuyen-doi-so.json` chưa đưa lên site (cần hỏi người dùng nếu muốn hiển thị, nên gắn cờ `public` theo trường).
6. Tile OSM công cộng chỉ hợp lưu lượng nhẹ → cân nhắc nhà cung cấp tile riêng khi tăng truy cập.
7. Giai đoạn 2 (chưa làm): `backend/`, auth + role admin/leader/staff (phạm vi dữ liệu theo tổ), CRUD, audit.

## Lưu ý dữ liệu / vấn đề đã biết
- `adj-to-dan-pho.geojson`: `properties.meta` vẫn là dữ liệu cũ (từ Excel `data/source/Bảng số hộ dân...xlsx`), flag `do_chinh_xac_ranh_gioi` của tổ 15 vẫn `provisional-derived` dù người dùng đã chỉnh; `properties.centroid` cũ (lệch) – frontend không dùng. Số hộ/diện tích hiển thị ưu tiên `tdp-extra.ho_dan`, rồi `meta.so_ho`.
- Excel số hộ: cột H (tổng số hộ cũ) lệch cột K ở tổ 5, 12, 16, 17, 18; đang dùng cột K.
- `tdp-extra.json`: `nhan_khau = 0` nghĩa là chưa có số liệu (UI ẩn). Tổ 13 và 5 có bí thư = tổ trưởng cùng người; xlsx Tổ CĐS thiếu/trùng vài chức danh (tổ 13 thiếu bí thư và tổ trưởng, tổ 5 thiếu tổ trưởng, 4 tổ có 2 CSKV). Hai SĐT bất thường trong xlsx Tổ CĐS: tổ 5 Đỗ Minh Tú (9 số), tổ 17 Trần Tiến Mạnh (có dấu cách).
- Diện tích phường 1,83 km² (thongtinphuong) lớn hơn tổng 23 tổ (~1,53 km²) – chênh do hồ/đường ngoài ranh, không phải lỗi.
- 7 cặp polygon chồng nhẹ (51–204 m²) trong dữ liệu CAD, chưa sửa.
- Service worker dùng stale-while-revalidate cho JS/CSS: khi sửa code phải tăng `VERSION` trong `frontend/public/sw.js` hoặc Unregister SW trong DevTools, nếu không thấy bản cũ.
- Máy chỉ đọc được DXF (không đọc DWG). File CAD mới nhất: `data/source/Bản đồ 23 tổ dân phố-8122026.dxf`. DXF này có nhiều bản sao từng tổ ở x > 587.000 (trang in từng tổ) – bỏ qua khi trích.

## Lệnh nhanh
```
cd frontend
npm install ; npm run build ; npm run serve      # http://localhost:8080
npm run dev:css                                   # build CSS liên tục khi đổi class
```
Python (tools/): đã cài ezdxf, pyproj, shapely, openpyxl, matplotlib. Khi in tiếng Việt dùng `sys.stdout.reconfigure(encoding="utf-8")`.
