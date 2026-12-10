import PageShell from '../components/PageShell';
export default function Home() {
  return (
    <PageShell title="Danh sách chương trình" desc="Thông báo, ngân sách A&P, chi phí và cảnh báo." color="var(--sky)"
      blocks={[
        { t: 'Thông báo', items: ['Thêm, sửa, ẩn và khôi phục', 'Thông báo điều chỉnh thụt vào dưới bản gốc', 'Mã CT chưa cài đặt tô vàng'] },
        { t: 'Ngân sách', items: ['Bảng tháng x miền', 'Nhập VNĐ hoặc số suất', 'Cộng thông báo điều chỉnh'] },
        { t: 'Chi phí và PDF', items: ['Khoản tạm tính, chốt, bổ sung', 'Nhiều PDF, xem nhanh trong cửa sổ'] },
      ]}>
      <div className="grid">
        <div className="alert" style={{ background: 'var(--rose)' }}><b>0</b>Vượt ngân sách</div>
        <div className="alert" style={{ background: 'var(--butter)' }}><b>0</b>Sắp vượt (từ 80%)</div>
        <div className="alert" style={{ background: 'var(--peach)' }}><b>0</b>Quá hạn chưa quyết toán</div>
      </div>
      <table style={{ marginBottom: 22 }}>
        <thead><tr><th>Số TB</th><th>Chương trình</th><th>Thời gian</th><th>Mã CT</th><th>Ngân sách</th><th>Chi phí</th></tr></thead>
        <tbody><tr><td colSpan={6} style={{ color: 'var(--muted)' }}>Chưa có thông báo nào. Bấm “Thêm thông báo” để bắt đầu.</td></tr></tbody>
      </table>
    </PageShell>
  );
}
