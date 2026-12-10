// Nhật ký cập nhật: được gắn vào cuối brief khi bấm Xuất brief. Mục này GHI ĐÈ mục 8 của brief.js.
export const BRIEF_LOG = `
## 10. Cập nhật mới nhất (ghi đè mục 8)
- Đã có: khung web, giao diện pastel, nút Xuất brief, cổng /api/gas.
- Đã có: trang Up thông tin (đọc Excel/CSV bằng xlsx 0.18.5, xem trước, báo dòng lỗi, lưu NPP cập nhật hoặc thay thế, lưu SP theo tháng có hỏi ghi đè, Xuất Excel).
- Đã có: trang Cài đặt chương trình (mã CT khóa khi sửa; phân loại; cách tính he_thong | tay; quy định KM "mua ... tặng ..."; CTTL/CTTB điều kiện doanh số + thưởng tiền hoặc %; thưởng quý nhiều mức dùng đơn vị của điều kiện doanh số; CTTB có ô trưng bày đủ 3 tháng; chọn SP có tìm kiếm lấy từ tháng SP mới nhất; mục CT chưa cài đặt; danh sách tóm tắt, tìm, sửa, xóa).
- Cấu trúc quy_dinh_json: KM {mua_op, mua_so, mua_dv, tang_so, tang_dv, sp[], ten_loai}; CTTL/CTTB {ds_op, ds_so, ds_dv, sp[], thuong_kieu tien|pt, thuong_so, quy{bat, tb3, muc[{nguong, kieu, so}]}}. Đơn vị: thung, le, loc, vnd, pt.
- Apps Script tách file: Code.gs (SCHEMA, read_, write_, API, doPost) + mỗi trang một file .gs dùng Object.assign(API, {...}), file mới phải nằm dưới Code.gs. Hiện có: CaiDat.gs.
- API: system.ping, system.stats, npp.save, npp.list, sanpham.save, sanpham.list, sanpham.catalog, upload.summary, caidat.list, caidat.save, caidat.delete, caidat.pending.
- Chưa làm: Danh sách chương trình, up 4 file tháng, tính toán, Theo dõi tiến độ, PDF, sao lưu.
- Bước tiếp theo: trang Danh sách chương trình (lượt sau), rồi Theo dõi tiến độ + tính toán (lượt cuối).
`;
