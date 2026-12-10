import PageShell from '../../components/PageShell';
export default function Page() {
  return <PageShell title="Up thông tin" desc="Danh sách NPP và giá sản phẩm theo tháng." color="var(--butter)"
    blocks={[
      { t: 'Danh sách NPP', items: ['Cập nhật và thêm mới, hoặc thay thế toàn bộ', 'Xuất Excel để sửa rồi up lại'] },
      { t: 'Sản phẩm và giá thùng', items: ['Mỗi tháng một file', 'Up lại cùng tháng thì hỏi rồi ghi đè'] },
    ]} />;
}
