# Dữ liệu

Nguồn duy nhất là thư mục `data/`. Frontend chỉ nhận bản sao qua `npm run sync-data`.

## Các file
| File | Trạng thái | Mô tả |
|---|---|---|
| `adj-to-dan-pho.geojson` | **chính thức** | 23 polygon tổ dân phố, WGS84 `[lng,lat]`. Người dùng đã nắn tọa độ khớp ảnh nền |
| `tdp-extra.json` | chính thức | Thông tin bổ sung từng tổ (người dùng tự nhập) |
| `thongtinphuong.json` | chính thức | Thông tin phường |
| `poi.geojson` | người dùng đang cập nhật | Điểm tiện ích (trường, y tế, cơ quan…) |
| `to-chuyen-doi-so.json` | nội bộ | 161 thành viên Tổ CĐS (sinh từ xlsx). **Không đưa lên site** vì có SĐT cá nhân |
| `to-dan-pho.geojson` | **bỏ** | Bản do script tạo, lệch ~100 m về đông, ~6 m về bắc |
| `DS-thanh-vien-to-chuyen-doi-so-cong-dong.xlsx` | nguồn | QĐ 1374/QĐ-UBND ngày 03/08/2026 |
| `source/` | nguồn | DWG/DXF, Excel số hộ, ảnh preview, bản sao lưu geojson cũ |

## `adj-to-dan-pho.geojson`
FeatureCollection, mỗi feature là Polygon:
```json
{ "type":"Feature", "id":"tdp-01", "geometry":{...},
  "properties": { "id":"tdp-01", "name":"TDP số 1", "type":"to_dan_pho", "status":"active",
    "centroid":[lng,lat],            // CŨ, lệch – frontend không dùng
    "meta": { "so_ho", "dien_tich_m2", "dien_tich_cad_m2", "so_ho_kt1", "nhan_khau_kt1",
              "so_ho_kt2", "nhan_khau_kt2", "tong_nhan_khau", "phuong_an_sap_xep",
              "to_truong","to_pho","bi_thu","canh_sat_khu_vuc", "do_chinh_xac_ranh_gioi" } } }
```
- `id` dạng `tdp-NN`; số tổ lấy từ id. Đây là khoá nối với `tdp-extra.json`.
- `meta` là dữ liệu cũ từ Excel số hộ (`source/Bảng số hộ dân theo từng tổ - ghép bản đồ.xlsx`). Frontend ưu tiên `tdp-extra`: số hộ = `extra.ho_dan` rồi `meta.so_ho`; diện tích = `meta.dien_tich_m2` (theo Excel).
- `do_chinh_xac_ranh_gioi`: `cad-exact` (21 tổ), `cad-open-polylines-joined` (tổ 6), `provisional-derived` (tổ 15, người dùng đã chỉnh tay nhưng cờ chưa cập nhật).
- Có 7 cặp polygon chồng nhẹ 51–204 m² (theo CAD), chưa xử lý.

## `tdp-extra.json`
Khoá là số tổ (chuỗi `"1"`…`"23"`) cộng hai khoá đặc biệt:
```json
{ "_phuong": { "ubnd": {"ten","dia_chi","dien_thoai":[...],"email"}, "tiep_cong_dan": {...} },
  "_chung":  { "gioi_thieu": "đoạn dùng cho mọi tổ" },
  "5": { "ho_dan": 1277, "nhan_khau": 0, "dia_diem_sinh_hoat": "-",
         "bi_thu": {"ten","dt"}, "to_truong": {"ten","dt"}, "cskv": {"ten","dt"},
         "gioi_thieu": "(tuỳ chọn, ghi đè _chung)", "ghi_chu": "(tuỳ chọn)",
         "sections": [ {"title","body"} ] } }
```
Quy ước: `nhan_khau = 0` hoặc `dia_diem_sinh_hoat = "-"` nghĩa là chưa có số liệu, UI sẽ ẩn. Trường nào không có thì không hiển thị. Thêm trường mới: thêm vào JSON rồi một dòng trong `js/layers/to-dan-pho.js`.

## `thongtinphuong.json`
Mã xã, trung tâm hành chính, diện tích (1,83 km²), dân số, bí thư, chủ tịch UBND, MTTQ, danh sách phường sáp nhập, liên kết. Hiển thị ở panel "Thông tin phường". Diện tích phường lớn hơn tổng 23 tổ (~1,53 km²) vì tính cả hồ/đường ngoài ranh tổ.

## `poi.geojson`
FeatureCollection các `Point`, thuộc tính **phẳng**:

| Trường | Ý nghĩa |
|---|---|
| `kind` | loại điểm, quyết định icon/màu/chú thích (xem bảng dưới) |
| `name` | tên (bắt buộc) |
| `id` | tuỳ chọn; thiếu thì tự gán |
| `address`, `principal` (hiệu trưởng), `phone`/`dien_thoai`, `to_dan_pho` (số tổ, link sang tổ), `approx` (true = vị trí gần đúng) | hiển thị ở panel |
| trường khác | tự hiện ở panel (key đổi `_` thành khoảng trắng), `osm` bị ẩn |

`kind` đã khai báo trong `frontend/public/js/layers/poi.js`: `school`, `health`, `office`, `military-office`, `community`, `heritage`, `fire`, `parking`. `kind` lạ vẫn hiển thị (icon 📍 xám, nhãn = tên kind). Thêm loại mới = thêm 1 dòng trong `poi.kinds`. Chú thích (legend) chỉ liệt kê loại có trong dữ liệu, kèm số lượng, và dùng làm bộ lọc bật/tắt.

**Toạ độ phải là `[kinh độ, vĩ độ]`** (vd `[105.82, 21.02]`). File hiện đang ghi `[lat, lon]`; frontend tự đảo và ghi `console.warn`, nên nên sửa luôn trong file nguồn.

## Quy trình tạo ranh giới từ CAD (đã thực hiện)
1. Máy chỉ đọc được **DXF** (không đọc DWG). File mới nhất: `source/Bản đồ 23 tổ dân phố-8122026.dxf`.
2. Hệ toạ độ CAD: VN-2000 múi Hà Nội (kinh tuyến trục 105°00', k = 0,9999), đơn vị mét, X = Đông, Y = Bắc.
3. Ranh tổ nằm ở layer `CHI GIOIdiep`. Ghép bằng cách khớp **diện tích polygon với cột "Diện tích (m2)" trong Excel**: 21/23 tổ khớp sai số < 0,05%.
4. Tổ 6 = hai polyline hở `7B9A60CD` và `7B9A6BC1` nối đầu cuối (đúng 62.768,3 m²). Tổ 15 không có polygon sẵn → dựng tạm từ phần trống giữa các tổ, người dùng chỉnh lại tay.
5. DXF mới có thêm nhiều bản sao từng tổ ở X > 587.000 (trang in riêng) → chỉ lấy vùng 584.000 < X < 587.000.
6. Chuyển WGS84 bằng pyproj (tmerc + tham số TOWGS84 VN-2000). Kết quả bị lệch ~100 m so với ảnh nền; người dùng nắn tay thành `adj-to-dan-pho.geojson`. **Nếu chạy lại `build_tdp.py` thì kết quả vẫn là bản lệch**, không ghi đè bản adj.

## Script trong `tools/`
- `build_tdp.py`: DXF + Excel → `data/to-dan-pho.geojson` (bản cũ, lệch). Chỉ để tham khảo/tái tạo.
- `build_members.py`: xlsx Tổ CĐS → `data/to-chuyen-doi-so.json` (cảnh báo SĐT không đủ 10 số).
- Các file còn lại (`inspect_dxf`, `find_to`, `probe*`, `match_area*`, `render*`, `sheets*`, `join`, `t15`) là script thăm dò dùng một lần.
- Cần Python 3.12 + `ezdxf pyproj shapely openpyxl matplotlib`. Khi in tiếng Việt: `sys.stdout.reconfigure(encoding="utf-8")`.

## Vấn đề dữ liệu đã biết
- Excel số hộ: cột H lệch cột K ở tổ 5, 12, 16, 17, 18; đang dùng cột K.
- Tổ 13 và tổ 5: bí thư trùng tổ trưởng cùng một người (đúng như nhập trong `tdp-extra.json`).
- xlsx Tổ CĐS: tổ 13 thiếu bí thư và tổ trưởng; tổ 5 thiếu tổ trưởng; 4 tổ (4, 5, 19, 22) có hai CSKV. SĐT bất thường: tổ 5 Đỗ Minh Tú (9 số), tổ 17 Trần Tiến Mạnh (có dấu cách).
- Số điện thoại bí thư/tổ trưởng/CSKV trong `tdp-extra.json` hiện hiển thị công khai trên site.
