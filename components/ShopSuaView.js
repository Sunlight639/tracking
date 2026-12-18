'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const low = v => String(v || '').toLowerCase();
const btn = on => 'btn' + (on ? '' : ' ghost');
const LIMIT = 300;

export default function ShopSuaView({ thang }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState('');
  const [ket, setKet] = useState('ALL');
  const [q, setQ] = useState('');
  const [show, setShow] = useState(LIMIT);

  useEffect(() => {
    setD(null); setErr(''); setSel(''); setKet('ALL'); setQ(''); setShow(LIMIT);
    api('tiendo.shopsua', { thang }).then(setD).catch(e => setErr(e.message));
  }, [thang]);

  const rows = useMemo(() => (d?.rows || []).filter(r => r.ma_ct === sel &&
    (ket === 'ALL' || (ket === 'DAT' ? r.dat : (!r.dat && (r.ly_do || 'Chưa đạt') === ket))) &&
    (!q || [r.ma_kh, r.ten_kh, r.ma_npp, r.mien].some(v => low(v).includes(low(q)))))
    .sort((a, b) => b.thuong - a.thuong || b.chi_so - a.chi_so), [d, sel, ket, q]);

  if (!d) return <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;
  if (!d.prog.length) return <p className="small">Chưa có CTTB nào. Hãy cài đặt mã CT phân loại CTTB, cách tính "Theo hệ thống", rồi up 7.2 và 2.2 (và 5.4 nếu có tick CTTL) ở tab Dữ liệu tháng.</p>;

  const st = d.thongke[sel];
  const prog = d.prog.find(p => p.ma_ct === sel);
  const lyDo = st ? Object.keys(st.ly) : [];

  return <>
    <section className="panel" style={{ marginBottom: 14 }}>
      <h2>Shop sữa (CTTB theo khách)</h2>
      <p className="small">Thứ tự xét khách: có trong 5.4 (nếu CTTB có tick CTTL), có trong 7.2, đủ doanh số ở 2.2, rồi Trade chấm = Dat. Bấm vào một chương trình để xem từng khách.</p>
      {d.tinh_luc && <p className="small">Tính lần cuối: {new Date(d.tinh_luc).toLocaleString('vi-VN')}. Nếu vừa up file thì bấm Tính lại ở tab Dữ liệu tháng.</p>}
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Chương trình</th><th>Cách xét</th><th>Số khách xét</th><th>Đạt</th><th>Chưa đạt</th><th>Tổng thưởng</th></tr></thead>
        <tbody>
          {d.prog.map(p => {
            const s = d.thongke[p.ma_ct] || { n: 0, dat: 0, thuong: 0 };
            return <tr key={p.ma_ct} style={{ cursor: 'pointer', background: sel === p.ma_ct ? 'var(--lav)' : undefined }}
              onClick={() => { setSel(p.ma_ct); setKet('ALL'); setQ(''); setShow(LIMIT); }}>
              <td><b>{p.ma_ct}</b>{p.ten && <div className="small">{p.ten}</div>}</td>
              <td className="small">{p.co_cttl ? 'Có tick CTTL: ' + (p.cttl || []).join(', ') : 'Khách ở 7.2'}</td>
              <td>{qty(s.n)}</td><td>{qty(s.dat)}</td><td>{qty(s.n - s.dat)}</td><td>{money(s.thuong)}</td></tr>;
          })}
        </tbody></table></div>
      {Object.keys(d.thongke).length === 0 && <p className="small">Chưa có kết quả tháng này. Cần up 7.2 và 2.2 (và 5.4 nếu tick CTTL) rồi bấm Tính lại.</p>}
    </section>

    {sel && st && <section className="panel">
      <h2>{sel}{prog?.ten ? ' ' + prog.ten : ''}</h2>
      <div className="row" style={{ marginBottom: 10 }}>
        <button className={btn(ket === 'ALL')} onClick={() => { setKet('ALL'); setShow(LIMIT); }}>Tất cả ({qty(st.n)})</button>
        <button className={btn(ket === 'DAT')} onClick={() => { setKet('DAT'); setShow(LIMIT); }}>Đạt ({qty(st.dat)})</button>
        {lyDo.map(l => <button key={l} className={btn(ket === l)} onClick={() => { setKet(l); setShow(LIMIT); }}>{l} ({qty(st.ly[l])})</button>)}
      </div>
      <div className="row" style={{ alignItems: 'center', marginBottom: 10 }}>
        <input type="text" placeholder="Tìm mã KH, tên KH, NPP, miền" value={q} onChange={e => { setQ(e.target.value); setShow(LIMIT); }} />
      </div>
      {d.cut && <div className="msg">Dữ liệu nhiều nên chỉ tải {qty(d.rows.length)} / {qty(d.tong)} khách. Số liệu tổng ở bảng trên vẫn đầy đủ.</div>}
      <p className="small">{qty(rows.length)} khách phù hợp.</p>
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Mã KH</th><th>Tên khách</th><th>Miền</th><th>Mã NPP</th><th>Chỉ số doanh số</th><th>Kết quả</th><th>Thưởng</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={7} className="small">Không có khách phù hợp.</td></tr>}
          {rows.slice(0, show).map(r => <tr key={r.ma_kh}>
            <td>{r.ma_kh}</td><td>{r.ten_kh}</td><td>{r.mien}</td><td>{r.ma_npp}</td><td>{qty(r.chi_so)}</td>
            <td>{r.dat ? <span className="tag" style={{ background: 'var(--mint)' }}>Đạt</span> : <span className="tag" style={{ background: 'var(--rose)' }}>{r.ly_do || 'Chưa đạt'}</span>}</td>
            <td>{money(r.thuong)}</td></tr>)}
        </tbody></table></div>
      {rows.length > show && <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => setShow(show + LIMIT)}>Hiện thêm {LIMIT} khách</button>}
    </section>}
  </>;
}
