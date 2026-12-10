import PageShell from '../../components/PageShell';
export default function Page() {
  return <PageShell title="Theo dõi tiến độ" desc="Chọn tháng, up dữ liệu và xem chi phí, suất, thưởng NPP." color="var(--mint)"
    blocks={[
      { t: 'Dữ liệu tháng', items: ['Up file 2.2, 5.1, 7.2, phân bổ', 'Lọc và gộp trên trình duyệt', 'Tính lại, sao lưu'] },
      { t: 'Chi phí và ngân sách', items: ['Theo thông báo, mã CT, miền', 'Vàng từ 80%, đỏ từ 100%'] },
      { t: 'Suất phân bổ', items: ['Còn suất, sắp đầy, vượt định biên', 'Ngoài phân bổ, chưa phân bổ'] },
      { t: 'Thưởng NPP', items: ['Đạt, chưa đạt và lý do', 'Bảng thưởng quý ở tháng 3, 6, 9, 12'] },
    ]} />;
}
