'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const COLOR = { 'Bình thường': 'var(--mint)', 'Sắp vượt': 'var(--butter)', 'Vượt ngân sách': 'var(--rose)', 'Chưa có ngân sách': 'var(--lav)' };
const low = v => String(v || '').toLowerCase();
const btn = on => 'btn' + (on ? '' : ' ghost');

function Bar({ p }) {
  const c = p >= 100 ? '#F2A7B5' : p >= 80 ? '#F5D77A' : '#9ED9BF';
  return <div style={{ minWidth: 100 }}><div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
    <div style={{ width: Math.min(p, 100) + '%', background: c, height: 8, borderRadius: 99 }} /></div>
    <span className="small">{Math.round(p)}%</span></div>;
}

export default function CTNenView({ thang }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState('ALL');
  const [view, setView] = useState('vung');
  const [st, setSt] = useState('ALL');
  const [q, setQ] = useState('');

  useEffect(() => {
    setD(null); setErr(''); setSel('ALL');
    api('tiendo.ctnen', { thang }).then(setD).catch(e => setErr(e.message));
  }, [thang]);

  const nameOf = c => c.ten || c.ma_ct;
  const hitCT = c => [c.ma_ct, c.ten].some(x => low(x).includes(low(q)));
  const hitV = v => [v.mien, v.vung].some(x => low(x).includes(low(q)));

  const list = useMemo(() => (d?.list || []).filter(c => {
    if (sel !== 'ALL' && c.ma_ct !== sel) return false;
    if (st !== 'ALL' && c.tt !== st) return false;
    return !q || hitCT(c) || c.vungs.some(hitV);
  }), [d, sel, st, q]);

  const npps = useMemo(() => (d?.npps || []).filter(x => (sel === 'ALL' || x.ma_ct === sel) &&
    (!q || [x.ma_ct, x.ten, x.mien, x.vung, x.ma_npp, x.ten_npp].some(v => low(v).includes(low(q)))))
    .sort((a, b) => b.sl - a.sl), [d, sel, q]);

  const sps = useMemo(() => (d?.sps || []).filter(x => (sel === 'ALL' || x.ma_ct === sel) &&
    (!q || [x.ma_ct, x.ten, x.ma_sp, x.ten_sp].some(v => low(v).includes(low(q)))))
    .sort((a, b) => b.sl - a.sl), [d, sel, q]);

  const tot = list.reduce((t, c) => ({ sl: t.sl + c.sl, cp: t.cp + c.cp, ns: t.ns + c.ns, cp_lk: t.cp_lk + c.cp_lk, ns_lk: t.ns_lk + c.ns_lk }),
    { sl: 0, cp: 0, ns: 0, cp_lk: 0, ns_lk: 0 });
  const pct = (a, b) => b > 0 ? a / b * 100 : 0;
  const Status = ({ t }) => <span className="tag" style={{ background: COLOR[t] }}>{t}</span>;

  if (!d) return <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;

  return <>
    {d.warn.length > 0 && <div className="msg">{d.warn.map(w => <div key={w}>{w}</div>)}</div>}
    {!d.list.length ? <p className="small">Chưa có mã CT nền. Hãy cài đặt mã CT phân loại "CT nền", rồi up file 5.1 ở tab Dữ liệu tháng.</p> : <>
      <section className="panel" style={{ marginBottom: 14 }}>
        <h2>Danh mục CT nền</h2>
        <p className="small">Đếm số hộp tặng (cột Số Lượng KM của dòng "Hàng KM" trong 5.1) theo NPP, vùng, miền. Chi phí = số hộp × giá lẻ của sản phẩm tặng.</p>
        <div className="row" style={{ marginBottom: 10 }}>
          <button className={btn(sel === 'ALL')} onClick={() => setSel('ALL')}>Tất cả</button>
          {d.list.map(c => <button key={c.ma_ct} className={btn(sel === c.ma_ct)} onClick={() => setSel(c.ma_ct)}>{nameOf(c)}</button>)}
        </div>
        <div className="row" style={{ alignItems: 'center' }}>
          <button className={btn(view === 'vung')} onClick={() => setView('vung')}>Xem theo miền, vùng</button>
          <button className={btn(view === 'npp')} onClick={() => setView('npp')}>Xem theo NPP</button>
          <button className={btn(view === 'sp')} onClick={() => setView('sp')}>Xem theo sản phẩm</button>
          {view === 'vung' && ['ALL', 'Bình thường', 'Sắp vượt', 'Vượt ngân sách', 'Chưa có ngân sách'].map(x =>
            <button key={x} className={btn(st === x)} onClick={() => setSt(x)}>{x === 'ALL' ? 'Tất cả' : x}</button>)}
          <input type="text" placeholder="Tìm tên CT, mã CT, miền, vùng, NPP, sản phẩm" value={q} onChange={e => setQ(e.target.value)} />
          <button className="btn ghost" onClick={() => { setSel('ALL'); setSt('ALL'); setQ(''); }}>Xóa bộ lọc</button>
        </div>
      </section>

      {view === 'vung' && <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Tên CT / Miền, Vùng</th><th>Số hộp tặng</th><th>Chi phí tháng</th><th>Ngân sách tháng</th>
          <th>% tháng</th><th>Chi phí lũy kế</th><th>Ngân sách lũy kế</th><th>% lũy kế</th><th>Trạng thái</th></tr></thead>
        <tbody>
          {list.length === 0 && <tr><td colSpan={9} className="small">Không có dữ liệu phù hợp với bộ lọc.</td></tr>}
          {list.map(c => [
            <tr key={c.ma_ct} style={{ background: 'var(--lav)' }}>
              <td><b>{nameOf(c)}</b>{c.ten !== c.ma_ct && <div className="small">Mã CT: {c.ma_ct}</div>}</td>
              <td><b>{qty(c.sl)}</b></td><td>{money(c.cp)}</td><td>{money(c.ns)}</td><td><Bar p={c.pt} /></td>
              <td>{money(c.cp_lk)}</td><td>{money(c.ns_lk)}</td><td><Bar p={c.pt_lk} /></td>
              <td><Status t={c.tt} /></td></tr>,
            ...c.vungs.filter(v => !q || hitCT(c) || hitV(v)).map(v => <tr key={c.ma_ct + v.mien + v.vung}>
              <td>{v.vung} <span className="small">{v.mien}</span></td>
              <td>{qty(v.sl)}</td><td>{money(v.cp)}</td>
              <td colSpan={6} className="small">Ngân sách tính theo mã CT, chưa chia theo vùng.</td></tr>)])}
          {list.length > 0 && <tr><td><b>Tổng cộng</b></td><td><b>{qty(tot.sl)}</b></td><td><b>{money(tot.cp)}</b></td>
            <td><b>{money(tot.ns)}</b></td><td><Bar p={pct(tot.cp, tot.ns)} /></td>
            <td><b>{money(tot.cp_lk)}</b></td><td><b>{money(tot.ns_lk)}</b></td><td><Bar p={pct(tot.cp_lk, tot.ns_lk)} /></td><td></td></tr>}
        </tbody></table></div>}

      {view === 'npp' && <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Tên CT</th><th>Miền</th><th>Vùng</th><th>Mã NPP</th><th>Tên NPP</th><th>Số hộp tặng</th><th>Chi phí tháng</th></tr></thead>
        <tbody>
          {npps.length === 0 && <tr><td colSpan={7} className="small">Không có dữ liệu NPP phù hợp.</td></tr>}
          {npps.map(x => <tr key={x.ma_ct + x.ma_npp}><td>{x.ten || x.ma_ct}</td><td>{x.mien}</td><td>{x.vung}</td>
            <td>{x.ma_npp}</td><td>{x.ten_npp}</td><td>{qty(x.sl)}</td><td>{money(x.cp)}</td></tr>)}
        </tbody></table></div>}

      {view === 'sp' && <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Tên CT</th><th>Mã SP</th><th>Tên SP</th><th>Số hộp tặng</th><th>Giá lẻ</th><th>Chi phí tháng</th></tr></thead>
        <tbody>
          {sps.length === 0 && <tr><td colSpan={6} className="small">Không có dữ liệu sản phẩm phù hợp.</td></tr>}
          {sps.map(x => <tr key={x.ma_ct + x.ma_sp}><td>{x.ten || x.ma_ct}</td><td>{x.ma_sp || '(Thiếu mã SP)'}</td><td>{x.ten_sp}</td>
            <td>{qty(x.sl)}</td><td>{x.gia > 0 ? money(x.gia) : <span className="small">Thiếu giá</span>}</td><td>{money(x.cp)}</td></tr>)}
        </tbody></table></div>}
    </>}
  </>;
}
