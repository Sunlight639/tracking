'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const low = v => String(v || '').toLowerCase();
const linkStyle = on => ({ fontWeight: 700, textDecoration: on ? 'underline' : 'none', fontSize: 14, textAlign: 'left' });

function Bar({ p }) {
  const c = p >= 100 ? '#F2A7B5' : p >= 80 ? '#F5D77A' : '#9ED9BF';
  return <div style={{ minWidth: 100 }}><div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
    <div style={{ width: Math.min(p, 100) + '%', background: c, height: 8, borderRadius: 99 }} /></div>
    <span className="small">{Math.round(p)}%</span></div>;
}

export default function CTNenView({ thang }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // { c, vung, npp, orders, err }

  useEffect(() => {
    setD(null); setErr(''); setModal(null);
    api('tiendo.ctnen', { thang }).then(setD).catch(e => setErr(e.message));
  }, [thang]);

  // Lùi một cấp: đơn -> NPP -> vùng -> CT (đang ở cấp CT thì đóng cửa sổ)
  const back = () => setModal(m => !m ? m
    : m.npp ? { ...m, npp: null, orders: null, err: '' }
    : m.vung ? { ...m, vung: null }
    : null);

  // Phím Esc = quay lại một bước
  useEffect(() => {
    if (!modal) return;
    const onKey = e => { if (e.key === 'Escape') back(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [!!modal]);

  const nameOf = c => c.ten || c.ma_ct;
  const list = useMemo(() => (d?.list || []).filter(c => !q || [c.ma_ct, c.ten].some(x => low(x).includes(low(q)))), [d, q]);
  const tot = list.reduce((t, c) => ({ don: t.don + c.don, sl: t.sl + c.sl, cp: t.cp + c.cp, ns: t.ns + c.ns }), { don: 0, sl: 0, cp: 0, ns: 0 });

  function openNpp(n) {
    const ma_ct = modal.c.ma_ct;
    setModal(m => ({ ...m, npp: n, orders: null, err: '' }));
    api('tiendo.ctnendon', { thang, ma_ct, ma_npp: n.ma_npp })
      .then(o => setModal(m => m && m.npp === n ? { ...m, orders: o } : m))
      .catch(e => setModal(m => m && m.npp === n ? { ...m, orders: [], err: e.message } : m));
  }

  if (!d) return <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;

  // ----- nội dung cửa sổ chi tiết -----
  let detail = null;
  if (modal) {
    const c = modal.c;
    const vungs = d.vungs.filter(v => v.ma_ct === c.ma_ct).sort((a, b) => String(a.mien).localeCompare(String(b.mien)) || String(a.vung).localeCompare(String(b.vung)));
    const nppRows = modal.vung ? d.npps.filter(n => n.ma_ct === c.ma_ct && n.mien === modal.vung.mien && n.vung === modal.vung.vung).sort((a, b) => b.sl - a.sl) : [];
    const sum = rows => rows.reduce((t, x) => ({ don: t.don + x.don, sl: t.sl + x.sl, cp: t.cp + x.cp }), { don: 0, sl: 0, cp: 0 });

    const crumb = <div className="row" style={{ alignItems: 'center', marginBottom: 10 }}>
      <button className="link" style={linkStyle(true)} onClick={() => setModal(m => ({ ...m, vung: null, npp: null, orders: null }))}>{nameOf(c)}</button>
      {modal.vung && <><span className="small">›</span>
        <button className="link" style={linkStyle(!!modal.npp)} onClick={() => setModal(m => ({ ...m, npp: null, orders: null }))}>{modal.vung.vung}</button></>}
      {modal.npp && <><span className="small">›</span><b>{modal.npp.ten_npp || modal.npp.ma_npp}</b></>}
    </div>;

    if (!modal.vung) {
      const t = sum(vungs);
      detail = <>
        {crumb}
        <p className="small">Bấm tên vùng để xem NPP.</p>
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Miền</th><th>Vùng</th><th>Đơn</th><th>Hàng KM</th><th>Chi phí</th></tr></thead>
          <tbody>
            {vungs.length === 0 && <tr><td colSpan={5} className="small">Chưa có dữ liệu vùng.</td></tr>}
            {vungs.map(v => <tr key={v.mien + v.vung}><td>{v.mien}</td>
              <td><button className="link" style={linkStyle(true)} onClick={() => setModal(m => ({ ...m, vung: v }))}>{v.vung}</button></td>
              <td>{qty(v.don)}</td><td>{qty(v.sl)}</td><td>{money(v.cp)}</td></tr>)}
            {vungs.length > 0 && <tr><td colSpan={2}><b>Tổng cộng</b></td><td><b>{qty(t.don)}</b></td><td><b>{qty(t.sl)}</b></td><td><b>{money(t.cp)}</b></td></tr>}
          </tbody></table></div></>;
    } else if (!modal.npp) {
      const t = sum(nppRows);
      detail = <>
        {crumb}
        <p className="small">Miền: {modal.vung.mien}. Bấm tên NPP để xem từng đơn.</p>
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Mã NPP</th><th>Tên NPP</th><th>Đơn</th><th>Hàng KM</th><th>Chi phí</th></tr></thead>
          <tbody>
            {nppRows.length === 0 && <tr><td colSpan={5} className="small">Không có NPP.</td></tr>}
            {nppRows.map(n => <tr key={n.ma_npp}><td>{n.ma_npp}</td>
              <td><button className="link" style={linkStyle(true)} onClick={() => openNpp(n)}>{n.ten_npp || '(Chưa có tên)'}</button></td>
              <td>{qty(n.don)}</td><td>{qty(n.sl)}</td><td>{money(n.cp)}</td></tr>)}
            {nppRows.length > 0 && <tr><td colSpan={2}><b>Tổng cộng</b></td><td><b>{qty(t.don)}</b></td><td><b>{qty(t.sl)}</b></td><td><b>{money(t.cp)}</b></td></tr>}
          </tbody></table></div></>;
    } else {
      const o = modal.orders;
      detail = <>
        {crumb}
        {modal.err && <div className="msg">{modal.err}</div>}
        {!o ? <p className="small">Đang tải…</p> : <>
          <p className="small">{o.length} đơn hàng có hàng KM. Số hộp mua lấy từ cột Sản Lượng Bán của các dòng "Hàng Bán" mang mã CT này.</p>
          {o.length > 0 && !o.some(x => x.co_sl) && <div className="msg">Dữ liệu đơn chưa có số hộp theo từng đơn. Hãy up lại file 5.1 của tháng này để thấy hộp và chi phí từng đơn.</div>}
          {o.length > 0 && o.some(x => x.co_sl) && !o.some(x => x.mua > 0) && <div className="msg">Chưa có số hộp mua. Hãy up lại file 5.1 của tháng này (bản đọc mới) để thấy cột này.</div>}
          <div style={{ overflowX: 'auto' }}><table>
            <thead><tr><th>Mã đơn hàng</th><th>Sản phẩm tặng</th><th>Số hộp mua</th><th>Hàng KM</th><th>Chi phí</th></tr></thead>
            <tbody>
              {o.length === 0 && <tr><td colSpan={5} className="small">Không có đơn nào.</td></tr>}
              {o.map(x => <tr key={x.ma_don}><td>{x.ma_don}</td><td>{x.sps}</td><td>{qty(x.mua)}</td><td>{qty(x.sl)}</td><td>{money(x.cp)}</td></tr>)}
            </tbody></table></div></>}
      </>;
    }
  }

  const backText = modal && modal.npp ? '← Về danh sách NPP' : modal && modal.vung ? '← Về danh sách vùng' : '';

  return <>
    {d.warn.length > 0 && <div className="msg">{d.warn.map(w => <div key={w}>{w}</div>)}</div>}
    {!d.list.length ? <p className="small">Chưa có mã CT nền. Hãy cài đặt mã CT phân loại "CT nền", rồi up file 5.1 ở tab Dữ liệu tháng.</p> : <>
      <section className="panel" style={{ marginBottom: 14 }}>
        <h2>CT nền</h2>
        <p className="small">Hàng KM là số hộp tặng (cột Số Lượng KM của dòng "Hàng KM" trong 5.1). Chi phí = số hộp × giá lẻ. Bấm tên chương trình để xem theo vùng, NPP và từng đơn.</p>
        <div className="row" style={{ alignItems: 'center' }}>
          <input type="text" placeholder="Tìm tên CT hoặc mã CT" value={q} onChange={e => setQ(e.target.value)} />
          <button className="btn ghost" onClick={() => setQ('')}>Xóa bộ lọc</button>
        </div>
      </section>

      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Chương trình</th><th>Đơn</th><th>Hàng KM</th><th>Chi phí</th><th>Ngân sách</th><th>% tiến độ sử dụng</th></tr></thead>
        <tbody>
          {list.length === 0 && <tr><td colSpan={6} className="small">Không có dữ liệu phù hợp.</td></tr>}
          {list.map(c => <tr key={c.ma_ct}>
            <td><button className="link" style={linkStyle(true)} onClick={() => setModal({ c, vung: null, npp: null, orders: null, err: '' })}>{nameOf(c)}</button>
              {c.ten !== c.ma_ct && <div className="small">Mã CT: {c.ma_ct}</div>}</td>
            <td>{qty(c.don)}</td><td>{qty(c.sl)}</td><td>{money(c.cp)}</td>
            <td>{c.ns > 0 ? money(c.ns) : <span className="small">Chưa có</span>}</td>
            <td>{c.ns > 0 ? <Bar p={c.pt} /> : <span className="small">—</span>}</td></tr>)}
          {list.length > 0 && <tr><td><b>Tổng cộng</b></td><td><b>{qty(tot.don)}</b></td><td><b>{qty(tot.sl)}</b></td><td><b>{money(tot.cp)}</b></td>
            <td><b>{money(tot.ns)}</b></td><td>{tot.ns > 0 ? <Bar p={tot.cp / tot.ns * 100} /> : ''}</td></tr>}
        </tbody></table></div>
    </>}

    {modal && <div style={{ position: 'fixed', inset: 0, background: '#2E2A4733', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '40px 16px', overflow: 'auto', zIndex: 20 }}
      onClick={() => setModal(null)}>
      <div className="panel" style={{ width: '100%', maxWidth: 900 }} onClick={e => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="row" style={{ alignItems: 'center' }}>
            {backText && <button className="btn" onClick={back}>{backText}</button>}
            <h2 style={{ margin: 0 }}>Chi tiết: {nameOf(modal.c)}</h2>
          </div>
          <button className="btn ghost" onClick={() => setModal(null)}>Đóng</button>
        </div>
        <p className="small" style={{ margin: '6px 0 10px' }}>Bấm Esc để quay lại một bước.</p>
        {detail}
      </div>
    </div>}
  </>;
}
