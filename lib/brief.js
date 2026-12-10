// NGUỒN DUY NHẤT của brief. Mỗi lần thêm/sửa chức năng: cập nhật file này (mục 7 và 8).
const BRIEF = `# BRIEF: WEB QUẢN LÝ VÀ THEO DÕI CHƯƠNG TRÌNH KHUYẾN MÃI

## 1. Mục tiêu
Web nội bộ (dự án mẫu): lưu thông báo CTKM kèm PDF và ngân sách A&P theo tháng x miền; theo dõi chi phí thực tế (nhập tay + tự tính từ file hệ thống hằng tháng) so với ngân sách; theo dõi suất phân bổ; tính thưởng NPP (CTTL, CTTB, thưởng quý); cảnh báo vượt ngân sách và quá hạn chưa quyết toán. Dùng từ 11/2026.

## 2. Nguyên tắc và công nghệ
- Miền -> Vùng -> NPP. Một thông báo có nhiều CT, mỗi CT một mã CT duy nhất.
- Tiền dấu chấm (177.654), số lượng dấu phẩy (1,000), tháng 11/2026.
- Next.js (GitHub + Vercel) + Google Apps Script + Google Sheets + Google Drive. Trình duyệt gọi /api/gas (Vercel) -> Apps Script. Tính toán chỉ ở Apps Script.
- Chưa đăng nhập (dự án mẫu, chấp nhận). Cảnh báo chỉ trên web.
- Giao diện pastel nhẹ: nền #F6F7FB, sidebar lavender, mỗi trang một màu (sky, mint, peach, butter); hồng = vượt, vàng = sắp vượt. Font Be Vietnam Pro.
- Cách làm: gửi code hoàn chỉnh cả file dạng copy, test rồi sửa dần. Người làm không biết code.

## 3. Các trang và flow
- Up thông tin: NPP (Mã NPP bắt buộc, Tên NPP, Tên vùng, Tên miền; mặc định cập nhật + thêm, tick "thay thế toàn bộ"); sản phẩm + giá thùng theo tháng (Mã SP, Tên SP, lẻ/lốc, lẻ/thùng, giá thùng; up lại cùng tháng hỏi rồi ghi đè). Xem trước, báo dòng lỗi, tên cột không phân biệt hoa thường/dấu. Chỉ hiện dòng đếm + nút Xuất Excel đúng định dạng file up.
- Cài đặt chương trình: Mã CT (không đổi sau khi tạo), tên viết tắt, phân loại (CTKM, Ontop, CTTL, CTTB, CT khác), cách tính (Theo hệ thống | Tự nhập tay). CTKM/Ontop/khác: "Mua [toán tử][số][đơn vị] tặng [số][thùng|lẻ|lốc|VNĐ|%]" + danh mục SP. CTTL: điều kiện doanh số + thưởng (cố định hoặc % doanh số). CTTB: như CTTL + phải đạt trưng bày (mã trong 7.2 = mã CT). Thưởng quý (CTTL, CTTB): nhiều mức ngưỡng; CTTB có ô "đạt trưng bày đủ 3 tháng" (mặc định bật). Mục "CT chưa cài đặt" để cài nhanh.
- Danh sách chương trình (trang chính): thông báo (số TB duy nhất, tên, nội dung, hình thức, từ-đến ngày, nhiều mã CT); ngân sách tháng x miền nhập VNĐ hoặc số suất (chọn mã CT chuẩn), luôn lưu VNĐ; thông báo điều chỉnh cộng vào gốc (cho số âm); ẩn/khôi phục; chi phí nhập tay (mã CT, loại tạm tính|chốt|bổ sung, miền, từ-đến, tính vào tháng, số tiền, ghi chú); PDF nhiều file lên Drive (tối đa 50MB, chia đoạn 1,5MB), xem nhanh; bảng danh sách có trạng thái, thanh %, tìm kiếm, lọc; khung cảnh báo đầu trang.
- Theo dõi tiến độ (chọn tháng): (1) Dữ liệu tháng: up 2.2, 5.1, 7.2, phân bổ; lọc + gộp trên trình duyệt, gửi theo đợt, ghi đè theo tháng; tự tính sau khi lưu + nút Tính lại; cảnh báo tính toán; sao lưu (tay + tự động 17h thứ 4, thứ 7, giữ 20 bản). (2) Chi phí và ngân sách theo thông báo, mã CT, miền. (3) Suất phân bổ theo mã CT x vùng. (4) Thưởng NPP + bảng thưởng quý ở tháng 3, 6, 9, 12.
- Sidebar có nút "Xuất brief" (tải .md) và "Sao chép"; brief kèm số dòng hiện có của từng tab nếu đã kết nối Apps Script.

## 4. Công thức
- Giá lẻ = giá thùng / lẻ trên thùng. Quy đổi lẻ: thùng = lẻ/thùng, lốc = lẻ/lốc, lẻ = 1. Giá theo tháng dữ liệu, thiếu thì cảnh báo.
- Chi phí hệ thống (CT "Theo hệ thống"), ghi theo mã CT x miền của NPP x tháng. CTKM/Ontop/khác trên mọi dòng 5.1 của mã CT: tặng %/VNĐ = tổng Tiền CK; tặng hàng = tổng (SL KM lẻ x giá lẻ).
- Chỉ số doanh số NPP (danh mục SP, file 2.2): VNĐ = tổng Doanh Số; lẻ = tổng SL lẻ; thùng = tổng SL lẻ / lẻ trên thùng; lốc = tổng SL lẻ / lẻ trên lốc.
- CTTL: đạt ngưỡng -> thưởng cố định hoặc % x Doanh Số danh mục. CTTB: phải đạt trưng bày (7.2 Trade chấm = Dat) VÀ doanh số. Chi phí = tổng thưởng.
- Thưởng quý (chỉ tháng 3, 6, 9, 12; cần đủ 3 tháng): chỉ số = tổng 3 tháng; nhận mức CAO NHẤT có ngưỡng <= chỉ số; thưởng cố định hoặc % x Doanh Số 3 tháng; CTTB bật điều kiện thì phải đạt trưng bày cả 3 tháng. Quý 1 = 4-5-6, quý 2 = 7-8-9, quý 3 = 10-11-12, quý 4 = 1-2-3 năm sau (Q4/2026 = 01-03/2027).
- Suất đã dùng: mỗi Số Đơn Hàng Gốc có Tiền CK > 0 tính 1 suất theo (mã CT, vùng, NPP). So phân bổ cùng (mã CT, vùng) trong tháng: >= 80% Sắp đầy, >= 100% Vượt định biên.
- Giá trị 1 suất: tặng hàng = SL tặng x lẻ quy đổi x giá lẻ, bình quân trên SP áp dụng (giá tháng đó, chưa có thì tháng gần nhất); tặng VNĐ = số tiền; CTTL/CTTB = thưởng cố định; loại % thì bắt buộc nhập VNĐ. Ngân sách = số suất x giá trị suất, làm tròn.
- Ngân sách TB = gốc + điều chỉnh. Chi phí TB = chi phí hệ thống các mã CT của TB + nhập tay (xem quy tắc chốt ở mục 7). Mã CT ở nhiều TB: ưu tiên TB bao trùm tháng, rồi TB tạo sớm hơn. % = chi phí / ngân sách (ngân sách 0 thì bỏ). Vàng từ 80%, đỏ từ 100%.
- Đã quyết toán = có khoản "chốt". Quá hạn chưa quyết toán = qua ngày kết thúc, chưa chốt, và có CT tính tay hoặc chưa cài đặt.

## 5. Dữ liệu (Google Sheet, 17 tab, khai báo trong SCHEMA của Code.gs)
Config, ThongBao, ThongBao_MaCT, NganSach, ChiPhiTay, PDF, CaiDatCT, NPP, SanPham, DoanhSo22, KM51, Suat51, TrungBay72, PhanBo, ChiPhiHT, ThuongNPP, ThuongQuy. Mã lưu dạng chữ; ngày 2026-11-27; tháng 2026-11.

## 6. Bài học kỹ thuật
- Gộp và lọc Brand rỗng trên trình duyệt trước khi gửi (giới hạn 10 triệu ô).
- Request Vercel tối đa ~4,5MB: chia đợt; PDF ~1,5MB mỗi đoạn.
- Sửa Apps Script: triển khai "Phiên bản mới" trên cùng bản triển khai để link không đổi.
- Đổi cột: sửa SCHEMA rồi chạy setup(). Lệnh API dạng nhom.viec. Múi giờ dự án GMT+7. Apps Script giới hạn ~6 phút mỗi lần chạy.

## 7. Quyết định đã chốt
- Khoản "chốt" THAY THẾ các khoản "tạm tính" cùng mã CT + tháng; "bổ sung" luôn cộng thêm.
- Đếm suất: tạm giữ điều kiện Tiền CK > 0 (cần kiểm tra lại với CT tặng hàng).
- Cho up bù dữ liệu tháng 10/2026 để tính thưởng quý 3/2026.
- Chuẩn hóa tên miền/vùng khi so sánh (bỏ dấu, khoảng trắng thừa, không phân biệt hoa thường); cảnh báo ngân sách "mồ côi" khi danh sách miền thay đổi.
- Không thêm bảo mật (dự án mẫu).

## 8. Trạng thái xây dựng
- Đã có: khung Next.js, giao diện pastel + sidebar, 4 trang dạng khung, cổng /api/gas, Code.gs (SCHEMA 17 tab, setup, system.ping, system.stats), nút Xuất brief.
- Chưa làm: chức năng thật của 4 trang, up/gộp file, tính toán, PDF, sao lưu.

## 9. Để ngỏ và giả định
- Để sau: đăng nhập; chặn mã CT thuộc nhiều TB; tự tính lại khi đổi cài đặt; suất cộng dồn nhiều tháng; xuất Excel bảng tiến độ; biểu đồ; nhật ký thay đổi.
- Giả định: thưởng % tính trên cột Doanh Số 2.2; một mã CT thuộc một TB gốc.
`;

export function buildBrief(stats) {
  let out = BRIEF + '\n_Xuất lúc: ' + new Date().toLocaleString('vi-VN') + '_\n';
  if (stats) out += '\n## Phụ lục: số dòng hiện có\n' + Object.entries(stats).map(([k, v]) => '- ' + k + ': ' + v).join('\n') + '\n';
  return out;
}
