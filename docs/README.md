# Tài liệu – Bản đồ số phường Ô Chợ Dừa

Web PWA bản đồ số 23 tổ dân phố phường Ô Chợ Dừa (Hà Nội). Giai đoạn 1: chỉ xem, dữ liệu từ file tĩnh, triển khai trên Cloudflare Pages.

| Tài liệu | Nội dung |
|---|---|
| [kien-truc.md](kien-truc.md) | Kiến trúc, cấu trúc thư mục, luồng dữ liệu, các module frontend, PWA |
| [du-lieu.md](du-lieu.md) | Các file dữ liệu, định dạng, nguồn gốc, quy trình tạo ranh giới từ CAD |
| [van-hanh.md](van-hanh.md) | Chạy local, build, deploy Cloudflare Pages, cập nhật dữ liệu, mở rộng |
| [../RECAP.md](../RECAP.md) | Tình trạng hiện tại và việc cần làm tiếp (đọc đầu tiên khi mở session mới) |
| [../frontend/README.md](../frontend/README.md) | Hướng dẫn nhanh cho frontend |

## Tính năng đã có (giai đoạn 1)
- Bản đồ Leaflet + OpenStreetMap, tự zoom vừa khít phường, giới hạn vùng kéo bản đồ.
- 23 tổ dân phố: polygon có màu riêng, số tổ ở giữa, hover làm nổi bật.
- Bấm tổ → panel chi tiết: số hộ, nhân khẩu (nếu có), diện tích, bí thư chi bộ, tổ trưởng, cảnh sát khu vực (có nút gọi), địa điểm sinh hoạt, giới thiệu.
- Đường dẫn trực tiếp tới tổ: `#/to/<số tổ>`.
- Tìm kiếm theo số tổ ("tổ 15", "15"), tên tổ hoặc tên người phụ trách (không phân biệt dấu).
- Nút "Thông tin phường", bật/tắt lớp, định vị GPS.
- PWA: cài được, lưu giao diện + dữ liệu + tile OSM để xem lại khi mất mạng.
- Giao diện đáp ứng: panel dạng bảng trượt dưới trên điện thoại, thẻ bên trái trên máy tính.

## Chưa làm
Backend, đăng nhập/phân quyền, UI sửa dữ liệu, lớp điểm (trường học, trạm y tế, công an, nhà sinh hoạt cộng đồng, di tích, cứu hỏa, bãi đỗ xe), hiển thị thành viên Tổ chuyển đổi số. Xem RECAP.md.
