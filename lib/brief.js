// Nhật ký cập nhật: được gắn vào cuối brief khi bấm Xuất brief. Mục này GHI ĐÈ mục 8 của brief.js.
export const BRIEF_LOG = `
## 10. Cập nhật mới nhất (ghi đè mục 8)
- TRẠNG THÁI: đã đủ tính năng theo brief, đã kết nối Vercel <-> Apps Script, đang test và bổ sung.
- Trang (sidebar): Danh sách chương trình (/), Theo dõi tiến độ (/tien-do), Tài liệu PDF (/tai-lieu), Cài đặt chương trình (/cai-dat), Up thông tin (/up-thong-tin). Sidebar có Xuất brief và Sao chép.
- Phân loại CT: CTKM, Ontop, CT nền, CTTL, CTTB, CT khác. CT nền: chỉ lấy dòng 5.1 có cột AE = "Hàng KM", số lượng tặng ở cột AI (đơn vị nhỏ nhất), chi phí = SL x giá lẻ, mỗi đơn gốc có hàng KM tính 1 suất. Ontop/CT khác: suất = đơn gốc có Tiền CK (AK) > 0. Phải cài CT nền trước khi up 5.1; đổi loại thì up lại 5.1.
- File 5.1 nhận cột THEO VỊ TRÍ (giống app tham khảo của người dùng): E = tên NPP, G = tên vùng, N = mã CT (phần trước dấu phẩy), W = mã đơn hàng, AE = loại hàng, AK = tiền chiết khấu; còn Mã NPP, Mã SP, Số Lượng KM đọc theo tên tiêu đề. Số đọc bằng hàm n() hỗ trợ 150.000, 1.234.567, 1,234.56, 1.234,56.
- MỚI: tab "Theo dõi suất CT" (components/SuatCTView.js, SuatCT.gs) theo mẫu dashboard tham khảo. Gộp theo TÊN CT (nhiều mã CT cùng tên tính chung) qua file Tên CT (2 cột: Mã CT, Tên CT; mỗi mã một tên; lấy bản của tháng gần nhất; chưa up thì coi mã CT là tên). Ghép phân bổ và 5.1 bằng Tên vùng + Tên CT. Một đơn gốc = 1 suất cho mỗi Tên CT + vùng nếu có ít nhất một dòng AK > 0; tổng chiết khấu cộng mọi dòng của đơn; đơn nhiều NPP thì suất giao NPP đầu tiên có AK > 0; thiếu mã đơn thì cộng tiền nhưng không tính suất; dòng không có phân bổ bị bỏ qua. Bảng: Vùng (kèm miền và Cơ cấu CT), Định biên, Số đơn (bấm xem danh sách đơn), Chênh lệch = số đơn - định biên, % sử dụng, Doanh số (ẩn nếu chưa cấu hình), Tiền chiết khấu, Trạng thái (Bình thường, Sắp đầy từ 80%, Vượt định biên từ 100%). Có tab danh mục theo Tên CT, xem theo vùng hoặc theo NPP, lọc trạng thái, tìm kiếm, dòng tổng từng CT và tổng cộng.
- Cột Doanh số: hằng COT_DOANH_SO ở đầu lib/monthly.js (chữ cột Excel, hiện để trống). Giá trị cộng theo dòng 5.1; nếu cột là giá trị cả đơn lặp ở mỗi dòng thì sẽ bị cộng nhiều lần, cần sửa.
- Bảng mới: TenCT (thang, ma_ct, ten_ct), Don51 (thang, ma_ct, vung, ma_don, npp, tien_ck, doanh_so, pos) gộp theo mã CT + vùng + mã đơn + NPP. File Phân bổ: cột thứ 3 có thể tên "Tên CT" hoặc "Mã CT". Tab "Suất theo mã CT" cũ vẫn giữ.
- Apps Script: Code.gs (đứng đầu), CaiDat.gs, ThongBao.gs, DuLieu.gs, TinhToan.gs, TienDo.gs, SaoLuu.gs, PDF.gs, ChiPhiThang.gs, KiemTra.gs, SuatCT.gs (đứng cuối). Chạy một lần: setup(), caiDatSaoLuu(), caiDatPDF(); sau khi thêm SuatCT.gs chạy lại setup().
- API thêm: tiendo.suatct, tiendo.suatdon.
- Chưa làm: lưu danh sách NPP theo tháng (đã yêu cầu); ngân sách mồ côi; tab Chi phí chưa áp ưu tiên khi mã CT ở nhiều TB.
- Cần kiểm tra bằng dữ liệu thật: số dòng Don51 có thể lớn nếu file 5.1 có nhiều đơn (giới hạn 10 triệu ô Google Sheet); cột Doanh số; vị trí cột AE và các cột E, G, N, W, AK.
- Để sau: đăng nhập; tự tính lại khi đổi cài đặt; suất cộng dồn nhiều tháng; xuất Excel các bảng tiến độ; biểu đồ.
`;
