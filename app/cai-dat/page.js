import PageShell from '../../components/PageShell';
export default function Page() {
  return <PageShell title="Cài đặt chương trình" desc="Quy định tính chi phí và thưởng cho từng mã CT." color="var(--peach)"
    blocks={[
      { t: 'CT chưa cài đặt', items: ['Mã CT đã có ở thông báo nhưng chưa có quy định'] },
      { t: 'Quy định', items: ['CTKM, Ontop, CT khác: mua … tặng …', 'CTTL, CTTB: điều kiện doanh số, mức thưởng', 'Thưởng quý nhiều mức'] },
    ]} />;
}
