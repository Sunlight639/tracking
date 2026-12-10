// Nhật ký cập nhật: được gắn vào cuối brief khi bấm Xuất brief. Mục này GHI ĐÈ mục 8 của brief.js.
export const BRIEF_LOG = `
## 10. Cập nhật mới nhất (ghi đè mục 8)
- Đã có: khung web pastel, nút Xuất brief, cổng /api/gas.
- Đã có: Up thông tin; Cài đặt chương trình (quy_dinh_json: KM {mua_op, mua_so, mua_dv, tang_so, tang_dv, sp[], ten_loai}; CTTL/CTTB {ds_op, ds_so, ds_dv, sp[], thuong_kieu tien|pt, thuong_so, quy{bat, tb3, muc[{nguong, kieu, so}]}}); Danh sách chương trình (thông báo, ngân sách VNĐ/suất, điều chỉnh, ẩn, chi phí tay, 3 cảnh báo).
- Đã có: Theo dõi tiến độ, 4 tab. (1) Dữ liệu tháng: up 2.2, 5.1, 7.2, phân bổ, gộp trên trình duyệt, gửi theo đợt 3.000 dòng chống nhân đôi, tự tính sau khi up, Tính lại, xóa tháng, cảnh báo tính toán, khung Sao lưu. (2) Chi phí và ngân sách: mỗi TB gốc có ngân sách/chi phí tháng và lũy kế + thanh %; bấm dòng để mở theo mã CT (hệ thống, nhập tay; tháng, lũy kế) và theo miền; 3 ô cảnh báo. (3) Suất phân bổ: theo mã CT x vùng (so tên vùng đã chuẩn hóa), trạng thái Còn suất | Sắp đầy | Vượt định biên | Ngoài phân bổ | Chưa phân bổ, tìm kiếm, lọc vùng cần chú ý. (4) Thưởng NPP: nhóm theo mã CT, số đạt/chưa đạt, lý do, tổng thưởng; tháng 3, 6, 9, 12 có bảng thưởng quý.
- Tính toán (TinhToan.gs): chi phí hệ thống theo mục 4.2, thưởng tháng, thưởng quý (tên quý 2026-Q3; tháng 3/2027 = 2026-Q4).
- Giả định ở tab Chi phí: chi phí hệ thống của TB lấy mọi ChiPhiHT có mã CT thuộc TB (chưa áp ưu tiên khi một mã CT ở nhiều TB).
- Sao lưu (SaoLuu.gs): copy Google Sheet vào thư mục Drive "Sao lưu CTKM" (mã thư mục ở Config drive_backup), giữ 20 bản; chạy caiDatSaoLuu() một lần để tạo lịch 17h thứ 4 và thứ 7 (hàm saoLuuTuDong).
- Apps Script: Code.gs, CaiDat.gs, ThongBao.gs, DuLieu.gs, TinhToan.gs, TienDo.gs, SaoLuu.gs (file sau dùng Object.assign(API, {...}), nằm dưới Code.gs).
- API thêm: tiendo.chiphi, tiendo.suat, tiendo.thuong, backup.now, backup.list.
- Chưa làm (lượt sau): PDF trên trang Danh sách chương trình (nhiều PDF, nhập tên tài liệu, tối đa 50MB, chia đoạn 1,5MB lên Drive, xem nhanh, mở tab mới, tải, xóa); bảng tổng hợp chi phí theo tháng trong cửa sổ Chi phí.
`;
