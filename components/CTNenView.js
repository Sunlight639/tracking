'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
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
  const [view, setView] = useState('ct');
  const [st, setSt] = useState('ALL');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null);

  useEffect(() => {
    setD(null); setErr(''); setSel('ALL'); setModal(null);
    api('tiendo.ctnen', { thang }).then(setD).catch(e => setErr(e.message));
  }, [thang]);

  // Tên CT là nhãn chính; nếu chưa có tên thì dùng mã
  const nameOf = c => c.ten || c.ma_ct;
  const hit = (c, v) => [c.ma_ct, c.ten, v].some(x => low(x).includes(low(q)));

  const list = useMemo(() => (d?.list || []).filter(c => {
    if (sel !== 'ALL' && c.ma_ct !== sel) return false;
    if (st !== 'ALL' && c.tt !== st) return false;
    if (!q) return true;
    return hit(c, '') || c.vungs.some(v => hit(c, v.vung));
  }), [d, sel, st, q]);

  const npps = useMemo(() => (d?.npps || []).filter(x => (sel === 'ALL' || x.ma_ct === sel) &&
    (!q || [x.ma_ct, x.ten, x.vung, x.npp].some(v => low(v).includes(low(q)))))
    .sort((a, b) => b.dung - a.dung), [d, sel, q]);

  const tot = list.reduce((t, c) => ({ dung: t.dung + c.dung, ds: t.ds + c.ds, cp: t.cp + c.cp, ns: t.ns + c.ns, cp_lk: t.cp_lk + c.cp_lk, ns_lk: t.ns_lk + c.ns_lk }),
    { dung: 0, ds: 0, cp: 0, ns: 0, cp_lk: 0, ns_lk: 0 });
  const pct = (a, b) => b > 0 ? a / b * 100 : 0;

  function openDon(c, vung) {
    const title = nameOf(c) + (vung ? ' · ' + vung : '');
    setModal({ title, list: null });
    api('tiendo.ctnendon', { thang, ma_ct: c.ma_ct, vung }).then(l => setModal({ title, list: l }))
      .catch(e => setModal({ title, list: [], err: e.message }));
  }
  const Num = ({ v, c, vung }) => <button className="link" disabled={!v} onClick={() => openDon(c, vung)}
    style={{ fontWeight: 700, textDecoration: v ? 'underline' : 'none', fontSize: 14 }}>{money(v)}</button>;
  const Status = ({ t }) => <span className="tag" style={{ background: COLOR[t] }}>{t}</span>;

  if (!d) return <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;

  return <>
    {d.warn.length > 0 && <div className="msg">{d.warn.map(w => <div key={w}>{w}</div>)}</div>}
    {!d.list.length ? <p className="small">Chưa có mã CT nền. Hãy cài đặt mã CT phân loại "CT nền", rồi up file 5.1 ở tab Dữ liệu tháng.</p> : <>
      <section className="panel" style={{ marginBottom: 14 }}>
        <h2>Danh mục CT nền</h2>
        <div className="row" style={{ marginBottom: 10 }}>
          <button className={btn(sel === 'ALL')} onClick={() => setSel('ALL')}>Tất cả</button>
          {d.list.map(c => <button key={c.ma_ct} className={btn(sel === c.ma_ct)} onClick={() => setSel(c.ma_ct)}>{nameOf(c)}</button>)}
        </div>
        <div className="row" style={{ alignItems: 'center' }}>
          <button className={btn(view === 'ct')} onClick={() => setView('ct')}>Xem theo CT và vùng</button>
          <button className={btn(view === 'npp')} onClick={() => setView('npp')}>Xem theo NPP</button>
          {view === 'ct' && ['ALL', 'Bình thường', 'Sắp vượt', 'Vượt ngân sách', 'Chưa có ngân sách'].map(x =>
            <button key={x} className={btn(st === x)} onClick={() => setSt(x)}>{x === 'ALL' ? 'Tất cả' : x}</button>)}
          <input type="text" placeholder="Tìm tên CT, mã CT, vùng, NPP" value={q} onChange={e => setQ(e.target.value)} />
          <button className="btn ghost" onClick={() => { setSel('ALL'); setSt('ALL'); setQ(''); }}>Xóa bộ lọc</button>
        </div>
      </section>

      {view === 'ct' ? <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Tên CT / Vùng</th><th>Số suất (đơn)</th><th>Doanh số</th><th>Chi phí tháng</th><th>Ngân sách tháng</th>
          <th>% tháng</th><th>Chi phí lũy kế</th><th>Ngân sách lũy kế</th><th>% lũy kế</th><th>Trạng thái</th></tr></thead>
        <tbody>
          {list.length === 0 && <tr><td colSpan={10} className="small">Không có dữ liệu phù hợp với bộ lọc.</td></tr>}
          {list.map(c => [
            <tr key={c.ma_ct} style={{ background: 'var(--lav)' }}>
              <td><b>{nameOf(c)}</b>{c.ten !== c.ma_ct && <div className="small">Mã CT: {c.ma_ct}</div>}</td>
              <td><Num v={c.dung} c={c} /></td><td>{money(c.ds)}</td>
              <td>{money(c.cp)}</td><td>{money(c.ns)}</td><td><Bar p={c.pt} /></td>
              <td>{money(c.cp_lk)}</td><td>{money(c.ns_lk)}</td><td><Bar p={c.pt_lk} /></td>
              <td><Status t={c.tt} /></td></tr>,
            ...c.vungs.filter(v => !q || hit(c, v.vung))
              .map(v => <tr key={c.ma_ct + v.vung}>
                <td>{v.vung}</td><td><Num v={v.dung} c={c} vung={v.vung} /></td><td>{money(v.ds)}</td>
                <td colSpan={7} className="small">Chi phí và ngân sách tính theo mã CT, chưa chia theo vùng.</td></tr>)])}
          {list.length > 0 && <tr><td><b>Tổng cộng</b></td><td><b>{money(tot.dung)}</b></td><td><b>{money(tot.ds)}</b></td>
            <td><b>{money(tot.cp)}</b></td><td><b>{money(tot.ns)}</b></td><td><Bar p={pct(tot.cp, tot.ns)} /></td>
            <td><b>{money(tot.cp_lk)}</b></td><td><b>{money(tot.ns_lk)}</b></td><td><Bar p={pct(tot.cp_lk, tot.ns_lk)} /></td><td></td></tr>}
        </tbody></table></div>
      : <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Tên CT</th><th>Vùng</th><th>NPP</th><th>Số suất (đơn)</th><th>Doanh số</th></tr></thead>
        <tbody>
          {npps.length === 0 && <tr><td colSpan={5} className="small">Không có dữ liệu NPP phù hợp.</td></tr>}
          {npps.map(x => <tr key={x.ma_ct + x.vung + x.npp}><td>{x.ten || x.ma_ct}</td><td>{x.vung}</td><td>{x.npp}</td>
            <td>{money(x.dung)}</td><td>{money(x.ds)}</td></tr>)}
        </tbody></table></div>}
    </>}

    {modal && <div style={{ position: 'fixed', inset: 0, background: '#2E2A4733', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '40px 16px', overflow: 'auto', zIndex: 20 }}
      onClick={() => setModal(null)}>
      <div className="panel" style={{ width: '100%', maxWidth: 900 }} onClick={e => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between' }}><h2>Chi tiết suất đã dùng: {modal.title}</h2>
          <button className="btn ghost" onClick={() => setModal(null)}>Đóng</button></div>
        {!modal.list ? <p className="small">Đang tải…</p> : <>
          {modal.err && <div className="msg">{modal.err}</div>}
          <p className="small">{modal.list.length} đơn hàng có hàng KM. Mỗi dòng là một đơn được tính 1 suất; cột "NPP nhận suất" là NPP đầu tiên có hàng KM trên đơn.</p>
          <div style={{ overflowX: 'auto' }}><table>
            <thead><tr><th>Vùng</th><th>Mã đơn hàng</th><th>NPP nhận suất</th><th>Các NPP trên đơn</th><th>Doanh số</th></tr></thead>
            <tbody>
              {modal.list.length === 0 && <tr><td colSpan={5} className="small">Không có đơn nào. Nếu 5.1 tháng này up trước khi cài CT nền, hãy up lại file 5.1.</td></tr>}
              {modal.list.map(x => <tr key={x.vung + x.ma_don}><td>{x.vung}</td><td>{x.ma_don}</td><td>{x.owner}</td>
                <td>{x.npps.join(', ')}</td><td>{money(x.ds)}</td></tr>)}
            </tbody></table></div></>}
      </div>
    </div>}
  </>;
}
