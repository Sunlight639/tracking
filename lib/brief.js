// Nhật ký cập nhật: được gắn vào cuối brief khi bấm Xuất brief. Mục này GHI ĐÈ mục 8 của brief.js.
export const BRIEF_LOG = `
## 10. Cập nhật mới nhất (ghi đè mục 8)
- TRẠNG THÁI: đã đủ các tính năng chính của brief, bắt đầu giai đoạn test và sửa.
- Trang (sidebar): Danh sách chương trình (/), Theo dõi tiến độ (/tien-do), Tài liệu PDF (/tai-lieu), Cài đặt chương trình (/cai-dat), Up thông tin (/up-thong-tin). Sidebar có nút Xuất brief và Sao chép.
- Up thông tin: NPP (cập nhật + thêm hoặc thay thế toàn bộ), SP + giá theo tháng (hỏi ghi đè), xem trước, báo lỗi, Xuất Excel. Thư viện xlsx 0.18.5.
- Cài đặt chương trình: quy_dinh_json KM {mua_op, mua_so, mua_dv, tang_so, tang_dv, sp[], ten_loai}; CTTL/CTTB {ds_op, ds_so, ds_dv, sp[], thuong_kieu tien|pt, thuong_so, quy{bat, tb3, muc[{nguong, kieu, so}]}}. Đơn vị: thung, le, loc, vnd, pt.
- Danh sách chương trình: thông báo, ngân sách tháng x miền (VNĐ hoặc số suất), điều chỉnh (goc_id), ẩn/khôi phục, chi phí nhập tay (chốt thay tạm tính cùng tb + mã CT + tháng, bổ sung luôn cộng), bảng có trạng thái và thanh %, 3 cảnh báo.
- Theo dõi tiến độ, 4 tab: Dữ liệu tháng (up 4 file, gộp trên trình duyệt, gửi theo đợt chống nhân đôi, tự tính, Tính lại, xóa tháng, cảnh báo, Sao lưu); Chi phí và ngân sách (tháng + lũy kế, mở theo mã CT và miền); Suất phân bổ; Thưởng NPP + thưởng quý.
- Tài liệu PDF: trang riêng; trái là danh sách TB (gốc + điều chỉnh thụt vào, đếm số PDF), phải là PDF của TB đang chọn (link #id). Tải lên bắt buộc nhập tên, tối đa 50MB, chia đoạn 1,5MB qua phiên resumable của Drive API (pdf.start, pdf.chunk, pdf.finish) vào thư mục "PDF CTKM" (Config drive_pdf); Xem (cửa sổ iframe /preview), Mở tab mới, Tải xuống, Xóa (chuyển thùng rác). Không công khai: muốn xem phải được chia sẻ thư mục Drive.
- Chạy một lần trong Apps Script: setup(), caiDatSaoLuu(), caiDatPDF().
- Apps Script: Code.gs, CaiDat.gs, ThongBao.gs, DuLieu.gs, TinhToan.gs, TienDo.gs, SaoLuu.gs, PDF.gs (file sau dùng Object.assign(API, {...}), nằm dưới Code.gs).
- API: system.*, npp.save/list/mien, sanpham.save/list/catalog, upload.summary, caidat.list/save/delete/pending, thongbao.list/get/save/hide, chiphi.list/save, ngansach.suat, dulieu.begin/append/finish/status/clear, tinh.run, tiendo.chiphi/suat/thuong, backup.now/list, pdf.start/chunk/finish/list/counts/delete.
- Khác brief gốc: PDF là trang riêng thay vì nút trên từng dòng; bảng danh sách chưa có cột số PDF; cửa sổ Chi phí chưa có bảng tổng hợp theo tháng; tab Chi phí chưa áp ưu tiên khi một mã CT thuộc nhiều TB.
- Để sau: đăng nhập; tự tính lại khi đổi cài đặt; suất cộng dồn nhiều tháng; xuất Excel các bảng tiến độ; biểu đồ; nhật ký thay đổi; đổi tên PDF.
`;
