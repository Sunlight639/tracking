// Nhật ký cập nhật: được gắn vào cuối brief khi bấm Xuất brief. Mục này GHI ĐÈ mục 8 của brief.js.
export const BRIEF_LOG = `
## 10. Cập nhật mới nhất (ghi đè mục 8)
- Đã có: khung web, giao diện pastel, nút Xuất brief, cổng /api/gas.
- Đã có: Up thông tin (đọc Excel/CSV bằng xlsx 0.18.5, xem trước, báo lỗi, lưu NPP cập nhật hoặc thay thế, SP theo tháng có hỏi ghi đè, Xuất Excel).
- Đã có: Cài đặt chương trình (quy định KM, CTTL, CTTB, thưởng quý nhiều mức, chọn SP có tìm kiếm, CT chưa cài đặt). quy_dinh_json: KM {mua_op, mua_so, mua_dv, tang_so, tang_dv, sp[], ten_loai}; CTTL/CTTB {ds_op, ds_so, ds_dv, sp[], thuong_kieu tien|pt, thuong_so, quy{bat, tb3, muc[{nguong, kieu, so}]}}. Đơn vị: thung, le, loc, vnd, pt.
- Đã có: Danh sách chương trình. Thông báo (số TB duy nhất, mã CT nhập cách nhau dấu phẩy); ngân sách tháng x miền nhập VNĐ hoặc số suất (giá trị 1 suất tính ở Apps Script theo mục 4.5, % thì báo phải nhập VNĐ); thông báo điều chỉnh (goc_id, cộng ngân sách vào gốc, dòng thụt vào, ngày mặc định theo gốc); ẩn/khôi phục (ẩn kèm điều chỉnh); chi phí nhập tay dạng bảng sửa trực tiếp (tính vào tháng tự lấy theo đến ngày); bảng danh sách có trạng thái, mã CT chưa cài tô vàng, thanh % (xanh, vàng từ 80%, hồng từ 100%), tìm kiếm, lọc trạng thái, hiện đã ẩn; 3 ô cảnh báo kèm số TB.
- Tính ở Apps Script (thongbao.list): ngân sách gốc + điều chỉnh; chi phí = chi phí tay (chốt thay tạm tính cùng tb + mã CT + tháng, bổ sung luôn cộng) + ChiPhiHT gán về gốc chứa mã CT (ưu tiên bao trùm tháng, rồi tạo sớm hơn); da_chot; co_tay (có CT tính tay, chưa cài hoặc không có mã CT).
- Apps Script tách file: Code.gs (SCHEMA, read_, write_, API, doPost) + CaiDat.gs + ThongBao.gs, mỗi file dùng Object.assign(API, {...}) và nằm dưới Code.gs.
- API: system.ping, system.stats, npp.save, npp.list, npp.mien, sanpham.save, sanpham.list, sanpham.catalog, upload.summary, caidat.list, caidat.save, caidat.delete, caidat.pending, thongbao.list, thongbao.get, thongbao.save, thongbao.hide, chiphi.list, chiphi.save, ngansach.suat.
- Chưa làm: PDF (Drive), bảng tổng hợp chi phí theo tháng trong cửa sổ Chi phí, up 4 file tháng, tính chi phí hệ thống và thưởng, Theo dõi tiến độ, sao lưu.
- Bước tiếp theo (lượt cuối): Theo dõi tiến độ + tính toán + PDF + sao lưu.
`;
