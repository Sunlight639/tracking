// Nhật ký cập nhật: được gắn vào cuối brief khi bấm Xuất brief. Mục này GHI ĐÈ mục 8 của brief.js.
export const BRIEF_LOG = `
## 10. Cập nhật mới nhất (ghi đè mục 8)
- TRẠNG THÁI: đã đủ tính năng theo brief, đã kết nối Vercel <-> Apps Script, đang test.
- Trang (sidebar): Danh sách chương trình (/), Theo dõi tiến độ (/tien-do), Tài liệu PDF (/tai-lieu), Cài đặt chương trình (/cai-dat), Up thông tin (/up-thong-tin). Sidebar có Xuất brief và Sao chép.
- MỚI: phân loại "CT nền". Cài đặt như CTKM (mua ... tặng ..., đơn vị tặng mặc định lẻ, chọn danh mục SP). File 5.1: cột N = mã CT (phần trước dấu phẩy), AE = loại hàng, AI = Số Lượng KM (đơn vị nhỏ nhất), AK = Tiền CK. CT nền chỉ lấy dòng AE = "Hàng KM" (nhận cột AE theo vị trí cột thứ 31, báo lỗi nếu có CT nền mà AE không có "Hàng KM"); chi phí = SL x giá lẻ; mỗi đơn gốc có hàng KM (SL > 0) tính 1 suất. Ontop và CT khác giữ nguyên: suất = đơn gốc có tổng Tiền CK > 0. Phân loại dòng làm lúc up 5.1 (lib/monthly.js đọc caidat.list), nên cài CT nền sau hoặc đổi loại thì phải up lại 5.1.
- Up thông tin: NPP (cập nhật + thêm hoặc thay thế toàn bộ), SP + giá theo tháng (hỏi ghi đè), xem trước, báo lỗi, Xuất Excel. Thư viện xlsx 0.18.5.
- Cài đặt chương trình: quy_dinh_json KM/Ontop/CT nền/CT khác {mua_op, mua_so, mua_dv, tang_so, tang_dv, sp[], ten_loai}; CTTL/CTTB {ds_op, ds_so, ds_dv, sp[], thuong_kieu tien|pt, thuong_so, quy{bat, tb3, muc[{nguong, kieu, so}]}}. Đơn vị: thung, le, loc, vnd, pt.
- Danh sách chương trình: thông báo, ngân sách tháng x miền (VNĐ hoặc số suất), điều chỉnh (goc_id), ẩn/khôi phục, cột số PDF + nút PDF, 3 cảnh báo. Cửa sổ Chi phí: bảng tổng hợp theo tháng + bảng nhập khoản (chốt thay tạm tính cùng tb + mã CT + tháng, bổ sung luôn cộng).
- Theo dõi tiến độ, 4 tab: Dữ liệu tháng (up 4 file, gộp trên trình duyệt, gửi theo đợt chống nhân đôi, tự tính, Tính lại, xóa tháng, cảnh báo, Sao lưu); Chi phí và ngân sách; Suất phân bổ; Thưởng NPP + thưởng quý.
- Tài liệu PDF: trang riêng; tối đa 50MB, chia đoạn 1,5MB qua Drive API resumable, thư mục "PDF CTKM".
- Chạy một lần trong Apps Script: setup(), caiDatSaoLuu(), caiDatPDF(). Code.gs phải đứng đầu danh sách file.
- Apps Script: Code.gs, CaiDat.gs, ThongBao.gs, DuLieu.gs, TinhToan.gs, TienDo.gs, SaoLuu.gs, PDF.gs, ChiPhiThang.gs, KiemTra.gs (doGet để kiểm tra link /exec).
- Còn đơn giản hơn brief: tab Chi phí ở trang tiến độ chưa áp ưu tiên khi mã CT ở nhiều TB; "Chưa phân bổ" chỉ hiện khi phân bổ = 0; tab Thưởng không liệt kê NPP không có doanh số; chưa có cảnh báo ngân sách "mồ côi".
- Cần kiểm tra bằng dữ liệu thật: số dạng 1.234.567 trong CSV có thể bị đọc sai; vị trí cột AE trong 5.1; giả định mục 9.
- Để sau: đăng nhập; tự tính lại khi đổi cài đặt; suất cộng dồn nhiều tháng; xuất Excel các bảng tiến độ; biểu đồ; nhật ký thay đổi; đổi tên PDF.
`;
