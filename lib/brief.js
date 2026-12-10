// Nhật ký cập nhật: được gắn vào cuối brief khi bấm Xuất brief. Mục này GHI ĐÈ mục 8 của brief.js.
export const BRIEF_LOG = `
## 10. Cập nhật mới nhất (ghi đè mục 8)
- Đã có: khung web, giao diện pastel, nút Xuất brief, cổng /api/gas.
- Đã có: Up thông tin (đọc Excel/CSV bằng xlsx 0.18.5, xem trước, báo lỗi, NPP cập nhật hoặc thay thế, SP theo tháng có hỏi ghi đè, Xuất Excel).
- Đã có: Cài đặt chương trình. quy_dinh_json: KM {mua_op, mua_so, mua_dv, tang_so, tang_dv, sp[], ten_loai}; CTTL/CTTB {ds_op, ds_so, ds_dv, sp[], thuong_kieu tien|pt, thuong_so, quy{bat, tb3, muc[{nguong, kieu, so}]}}. Đơn vị: thung, le, loc, vnd, pt.
- Đã có: Danh sách chương trình (thông báo, ngân sách VNĐ/suất, điều chỉnh, ẩn, chi phí nhập tay, bảng danh sách, 3 cảnh báo). Chi phí tay: chốt thay tạm tính cùng tb + mã CT + tháng, bổ sung luôn cộng. ChiPhiHT gán về TB gốc chứa mã CT.
- Đã có: Theo dõi tiến độ phần 1. Up 4 file (2.2, 5.1, 7.2, phân bổ), lọc và gộp trên trình duyệt (lib/monthly.js); 5.1 tách thành KM51 và Suat51 (suất = số đơn gốc có tổng Tiền CK > 0); 7.2 chỉ lấy Kỳ trùng tháng và Trade chấm = Dat; gửi theo đợt 3.000 dòng, thử lại 3 lần, Apps Script bỏ qua đợt đã ghi (Config dl|tháng|bảng = dang|đợt hoặc xong|tổng); trạng thái từng file; xóa dữ liệu tháng; tự tính sau mỗi lần up + nút Tính lại; danh sách cảnh báo tính toán (Config warn|tháng).
- Tính toán (TinhToan.gs, tinh.run): chi phí KM/Ontop/khác theo 4.2 (tặng %/VNĐ = Tiền CK, tặng hàng = SL KM x giá thùng / lẻ trên thùng); CTTL/CTTB theo NPP ghi ThuongNPP (chi_so, dat, ly_do, thuong); thưởng quý ở tháng 3, 6, 9, 12, tên quý dạng 2026-Q3 (tháng 3/2027 = 2026-Q4), mức cao nhất đạt được, CTTB tb3 cần đạt trưng bày 3 tháng; mọi thưởng cộng vào ChiPhiHT theo mã CT x miền NPP; NPP không có trong danh sách ghi miền "Không rõ miền".
- Apps Script: Code.gs, CaiDat.gs, ThongBao.gs, DuLieu.gs, TinhToan.gs (file sau dùng Object.assign(API, {...}), nằm dưới Code.gs).
- API thêm: dulieu.begin, dulieu.append, dulieu.finish, dulieu.status, dulieu.clear, tinh.run.
- Chưa làm (phần 2): bảng Chi phí và ngân sách, Suất phân bổ, Thưởng NPP + thưởng quý trên trang tiến độ; PDF lên Drive; sao lưu tự động; bảng tổng hợp chi phí theo tháng trong cửa sổ Chi phí.
`;
