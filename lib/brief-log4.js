// Phần cập nhật brief MỚI NHẤT (gắn sau brief-log3.js khi bấm Xuất brief). Từ nay ghi thay đổi mới vào file này.
export const BRIEF_LOG4 = `

## 22. CT nền: nút quay lại và đồng bộ doc51.js (18/12/2026)
- NÚT QUAY LẠI (components/CTNenView.js): cửa sổ chi tiết CT nền có nút "← Về danh sách vùng" hoặc "← Về danh sách NPP" lùi đúng một cấp (đơn -> NPP -> vùng -> CT); phím Esc cũng lùi một cấp (đang ở cấp CT thì Esc đóng cửa sổ); nút Đóng thoát hẳn. Đường dẫn (tên CT > vùng > NPP) vẫn bấm để nhảy về cấp đó.
- LỖI ĐÃ SỬA (lib/doc51.js, bộ đọc 5.1 dạng CSV): bảng đơn hàng trước đây thiếu ma_npp, ma_sp, sl_km (chỉ monthly.js của Excel có). Hậu quả với CSV: chi tiết đơn không có số hộp (màn hình báo up lại); NPP của đơn ghép theo TÊN NPP nên tên lệch thì đơn rơi vào vùng "(Chưa có trong danh sách NPP)", làm số đơn theo vùng khác số hộp theo vùng. Nay doc51.js ghi giống hệt monthly.js, cùng khóa gộp (đơn đã dùng suất: mã CT | vùng | mã đơn | tên NPP | mã NPP | mã SP của CT nền; các đơn còn lại gộp theo mã CT | vùng | tên NPP | mã NPP | mã SP của CT nền). Phải up lại 5.1 dạng CSV để có dữ liệu mới.
- CÁCH ĐẾM ĐƠN CT NỀN (giữ nguyên, là GIẢ ĐỊNH cần người dùng xác nhận): 1 đơn = 1 cặp (vùng, mã đơn ở cột W "Số Đơn hàng Gốc") có dòng "Hàng KM" với số lượng KM (cột AI) lớn hơn 0 (hoặc pos = 1 với dữ liệu cũ); nhiều dòng cùng mã đơn chỉ tính 1 đơn; đếm riêng theo mã CT nền, theo vùng và theo NPP (CTNen.gs đếm tập (vùng, mã đơn) khác nhau). Nếu sau khi up lại số đơn vẫn lệch, cần một ví dụ cụ thể (mã CT, tháng, số đơn đang hiện, số đơn đúng).
- LƯU Ý: mỗi khi sửa quy tắc 5.1 phải sửa CẢ HAI: lib/doc51.js (CSV) và lib/monthly.js (Excel). Chưa xác nhận app/tien-do/page.js đang gọi doc51.js cho file .csv như mục 11 ghi (người dùng chưa gửi bản page.js hiện tại).
`;
