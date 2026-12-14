'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const pctOf = (pb, d) => pb > 0 ? d / pb * 100 : d > 0 ? 100 : 0;
const ttOf = p => p >= 100 ? 'Vượt định biên' : p >= 80 ? 'Sắp đầy' : 'Bình thường';
const COLOR = { 'Bình thường': 'var(--mint)', 'Sắp đầy': 'var(--butter)', 'Vượt định biên': 'var(--rose)' };
const low = v => String(v || '').toLowerCase();
const btn = on => 'btn' + (on ? '' : ' ghost');

function Bar({ p }) {
  const c = p >= 100 ? '#F2A7B5' : p >= 80 ? '#F5D77A' : '#9ED9BF';
  return <div style={{ minWidth: 100 }}><div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
    <div style={{ width: Math.min(p, 100) + '%', background: c, height: 8, borderRadius: 99 }} /></div>
    <span className="small">{Math.round(p)}%</span></div>;
}

export default function SuatCTView({ thang }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [ten, setTen] = useState('ALL');
  const [view, setView] = useState('vung');
  const [st, setSt] = useState('ALL');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null);

  useEffect(() => {
    setD(null); setErr(''); setTen('ALL'); setModal(null);
    api('tiendo.suatct', { thang }).then(setD).catch(e => setErr(e.message));
  }, [thang]);

  const programs = useMemo(() => [...new Set((d?.rows || []).map(r => r.ten))], [d]);
  const hasDs = (d?.rows || []).some(r => r.ds);
  const match = r => !q || [r.mien, r.vung, r.ten, r.npp].some(v => low(v).includes(low(q)));

  const rows = useMemo(() => {
    const hit = new Set((d?.npps || []).filter(x => q && low(x.npp).includes(low(q))).map(x => x.ten + '|' + x.vung));
    return (d?.rows || []).filter(r => (ten === 'ALL' || r.ten === ten) && (st === 'ALL' || r.tt === st) &&
      (match(r) || hit.has(r.ten + '|' + r.vung)));
  }, [d, ten, st, q]);

  const groups = useMemo(() => {
    const m = {};
    rows.forEach(r => {
      const g = m[r.ten] = m[r.ten] || { ten: r.ten, rows: [], pb: 0, dung: 0, ck: 0, ds: 0 };
      g.rows.push(r); g.pb += r.pb; g.dung += r.dung; g.ck += r.ck; g.ds += r.ds;
    });
    return Object.values(m);
  }, [rows]);

  const npps = useMemo(() => (d?.npps || []).filter(x => (ten === 'ALL' || x.ten === ten) && match(x))
    .sort((a, b) => b.ck - a.ck), [d, ten, q]);

  const tot = groups.reduce((t, g) => ({ pb: t.pb + g.pb, dung: t.dung + g.dung, ck: t.ck + g.ck, ds: t.ds + g.ds }), { pb: 0, dung: 0, ck: 0, ds: 0 });

  function openDon(tenCT, vung) {
    const title = tenCT + (vung ? ' · ' + vung : '');
    setModal({ title, list: null });
    api('tiendo.suatdon', { thang, ten: tenCT, vung }).then(list => setModal({ title, list }))
      .catch(e => setModal({ title, list: [], err: e.message }));
  }
  const Num = ({ v, ten: t, vung }) => <button className="link" disabled={!v} onClick={() => openDon(t, vung)}
    style={{ fontWeight: 700, textDecoration: v ? 'underline' : 'none', fontSize: 14 }}>{money(v)}</button>;
  const Status = ({ p }) => <span className="tag" style={{ background: COLOR[ttOf(p)] }}>{ttOf(p)}</span>;

  if (!d) return <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;
  if (!d.rows.length) return <p className="small">Chưa có dữ liệu suất tháng này. Hãy up file Phân bổ và file 5.1 (và file Tên CT nếu dùng) ở tab Dữ liệu tháng.</p>;

  return <>
    {d.warn.length > 0 && <div className="msg">{d.warn.map(w => <div key={w}>{w}</div>)}</div>}
    <section className="panel" style={{ marginBottom: 14 }}>
      <h2>Danh mục chương trình</h2>
      <div className="row" style={{ marginBottom: 10 }}>
        <button className={btn(ten === 'ALL')} onClick={() => setTen('ALL')}>Tất cả</button>
        {programs.map(p => <button key={p} className={btn(ten === p)} onClick={() => setTen(p)}>{p}</button>)}
      </div>
      <div className="row" style={{ alignItems: 'center' }}>
        <button className={btn(view === 'vung')} onClick={() => setView('vung')}>Xem theo vùng</button>
        <button className={btn(view === 'npp')} onClick={() => setView('npp')}>Xem theo NPP</button>
        {view === 'vung' && ['ALL', 'Bình thường', 'Sắp đầy', 'Vượt định biên'].map(x =>
          <button key={x} className={btn(st === x)} onClick={() => setSt(x)}>{x === 'ALL' ? 'Tất cả' : x}</button>)}
        <input type="text" placeholder="Tìm miền, vùng, NPP, Tên CT" value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn ghost" onClick={() => { setTen('ALL'); setSt('ALL'); setQ(''); }}>Xóa bộ lọc</button>
      </div>
    </section>

    {view === 'vung' ? <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Vùng</th><th>Định biên</th><th>Số đơn</th><th>Chênh lệch</th><th>% sử dụng</th>
        {hasDs && <th>Doanh số</th>}<th>Tiền chiết khấu</th><th>Trạng thái</th></tr></thead>
      <tbody>
        {groups.length === 0 && <tr><td colSpan={8} className="small">Không có dữ liệu phù hợp với bộ lọc.</td></tr>}
        {groups.map(g => [
          <tr key={g.ten} style={{ background: 'var(--lav)' }}>
            <td><b>{g.ten}</b></td><td><b>{money(g.pb)}</b></td><td><Num v={g.dung} ten={g.ten} /></td>
            <td>{money(g.dung - g.pb)}</td><td><Bar p={pctOf(g.pb, g.dung)} /></td>
            {hasDs && <td>{money(g.ds)}</td>}<td>{money(g.ck)}</td><td><Status p={pctOf(g.pb, g.dung)} /></td></tr>,
          ...g.rows.map(r => <tr key={g.ten + r.vung}>
            <td>{r.vung} <span className="small">{r.mien}{r.cocau ? ' · ' + r.cocau : ''}</span></td>
            <td>{money(r.pb)}</td><td><Num v={r.dung} ten={r.ten} vung={r.vung} /></td>
            <td>{money(r.dung - r.pb)}</td><td><Bar p={r.pt} /></td>
            {hasDs && <td>{money(r.ds)}</td>}<td>{money(r.ck)}</td><td><Status p={r.pt} /></td></tr>)])}
        {groups.length > 0 && <tr><td><b>Tổng cộng</b></td><td><b>{money(tot.pb)}</b></td><td><b>{money(tot.dung)}</b></td>
          <td><b>{money(tot.dung - tot.pb)}</b></td><td><Bar p={pctOf(tot.pb, tot.dung)} /></td>
          {hasDs && <td><b>{money(tot.ds)}</b></td>}<td><b>{money(tot.ck)}</b></td><td><Status p={pctOf(tot.pb, tot.dung)} /></td></tr>}
      </tbody></table></div>
    : <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Tên CT</th><th>Vùng</th><th>NPP</th><th>Số đơn (suất)</th>{hasDs && <th>Doanh số</th>}<th>Tiền chiết khấu</th></tr></thead>
      <tbody>
        {npps.length === 0 && <tr><td colSpan={6} className="small">Không có dữ liệu NPP phù hợp.</td></tr>}
        {npps.map(x => <tr key={x.ten + x.vung + x.npp}><td>{x.ten}</td><td>{x.vung} <span className="small">{x.mien}</span></td>
          <td>{x.npp}</td><td>{money(x.dung)}</td>{hasDs && <td>{money(x.ds)}</td>}<td>{money(x.ck)}</td></tr>)}
      </tbody></table></div>}

    {modal && <div style={{ position: 'fixed', inset: 0, background: '#2E2A4733', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '40px 16px', overflow: 'auto', zIndex: 20 }}
      onClick={() => setModal(null)}>
      <div className="panel" style={{ width: '100%', maxWidth: 980 }} onClick={e => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between' }}><h2>Chi tiết suất đã dùng: {modal.title}</h2>
          <button className="btn ghost" onClick={() => setModal(null)}>Đóng</button></div>
        {!modal.list ? <p className="small">Đang tải…</p> : <>
          {modal.err && <div className="msg">{modal.err}</div>}
          <p className="small">{modal.list.length} đơn hàng, tổng chiết khấu {money(modal.list.reduce((t, x) => t + x.ck, 0))}. Mỗi dòng là một đơn được tính 1 suất; khi đơn có nhiều NPP, cột "NPP nhận suất" là NPP được gán suất.</p>
          <div style={{ overflowX: 'auto' }}><table>
            <thead><tr><th>Miền</th><th>Vùng</th><th>Mã đơn hàng</th><th>NPP nhận suất</th><th>Các NPP trên đơn</th>{hasDs && <th>Doanh số</th>}<th>Tổng chiết khấu</th></tr></thead>
            <tbody>
              {modal.list.length === 0 && <tr><td colSpan={7} className="small">Không có đơn nào. Nếu tháng này up 5.1 trước khi có tính năng này, hãy up lại file 5.1.</td></tr>}
              {modal.list.map(x => <tr key={x.vung + x.ma_don}><td>{x.mien}</td><td>{x.vung}</td><td>{x.ma_don}</td><td>{x.owner}</td>
                <td>{x.npps.join(', ')}</td>{hasDs && <td>{money(x.ds)}</td>}<td>{money(x.ck)}</td></tr>)}
            </tbody></table></div></>}
      </div>
    </div>}
  </>;
}
