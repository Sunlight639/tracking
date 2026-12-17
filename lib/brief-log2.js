// Nhật ký cập nhật phần 2: được nối sau brief-log.js khi bấm Xuất brief
export const BRIEF_LOG2 = `
## 12. Cập nhật tiếp ngày 17/12/2026 (ưu tiên hơn các mục phía trên nếu khác)
- QUY ƯỚC: mỗi lần chỉnh code xong phải cập nhật brief. Luôn gửi code hoàn chỉnh cả file.
- FILE BRIEF: lib/brief.js, lib/brief-log.js, lib/brief-log2.js; nút xuất ở components/ExportBrief.js. Đã thêm lib/brief-log2.js để sửa lỗi build "Module not found: ../lib/brief-log2".
- FILE 5.1: đã up được. Vùng đọc ở cột G (Tên vùng). File 5.1 không có cột Miền, miền lấy theo danh sách NPP.
- ĐANG LỖI: tab Theo dõi suất CT có định biên nhưng số đơn và tiền chiết khấu bằng 0 (mã 26FRO78T11_01). Chưa rõ nguyên nhân.
- ĐANG LỖI: thử 2 mã CT dùng chung 1 Tên CT thì không ra kết quả. Chưa xem SuatCT.gs.
- CẦN KIỂM TRA: tên vùng trong file 5.1 thật nằm ở cột nào; Tên CT trong file Phân bổ có khớp cột B file Tên CT không; dữ liệu tab Don51 và TenCT.

### Đã chốt, CHƯA LÀM: ngân sách theo từng mã CT
- Mỗi mã CT có ngân sách riêng (tháng x Toàn quốc hoặc miền, nhập VNĐ hoặc số suất).
- Thông báo KHÔNG được nhập ngân sách. Ngân sách thông báo = tổng ngân sách các mã CT bên trong.
- Tab Chi phí và Tổng quan theo dõi chi phí, ngân sách, % theo từng mã CT, rồi cộng lên thông báo.
- Giả định: ngân sách cũ nhập ở cấp thông báo phải nhập lại theo mã CT; điều chỉnh ngân sách cũng nhập theo mã CT.
`;
