'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const low = v => String(v || '').toLowerCase();
const nk = v => low(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
const btn = on => 'btn' + (on ? '' : ' ghost');
const pct = (a, b) => b > 0 ? Math.round(a / b * 100) + '%' : '—';
const LIMIT = 200;
const TT_COLOR = { 'Đã duyệt': 'var(--mint)', 'Chờ xét duyệt': 'var(--butter)', 'Từ chối': 'var(--rose)', 'Chưa đăng ký': 'var(--lav)' };

// Nhãn trạng thái theo định biên: Bình thường, Sắp đầy từ 80%, Đạt / vượt định biên từ 100%, cảnh báo ĐK > ĐB
function badges(r) {
  const out = [];
  if (!(r.dinh_bien > 0)) out.push(['Chưa có định biên', 'var(--lav)']);
  else {
    const p = r.da_duyet / r.dinh_bien * 100;
    out.push(p >= 100 ? ['Đạt / vượt định biên', 'var(--rose)'] : p >= 80 ? ['Sắp đầy', 'var(--butter)'] : ['Bình thường', 'var(--mint)']);
    if (r.dang_ky > r.dinh_bien) out.push(['ĐK > ĐB', 'var(--peach)']);
  }
  return out;
}

function Num({ v, onClick }) {
  return <button className="link" disabled={!v} onClick={onClick}
    style={{ fontWeight: 700, textDecoration: v ? 'underline' : 'none', fontSize: 14 }}>{qty(v)}</button>;
}

function ShopSuaQG({ thang }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [modal, setModal] = useState(null); // { ma_ct, ten, vung (khóa), vungName, kind: dk | duyet | dat | all }
  const [ket, setKet] = useState('ALL');
  const [q, setQ] = useState('');
  const [show, setShow] = useState(LIMIT);

  useEffect(() => {
    setD(null); setErr(''); setModal(null);
    api('tiendo.shopsua', { thang }).then(setD).catch(e => setErr(e.message));
  }, [thang]);

  // Phím Esc đóng cửa sổ danh sách khách
  useEffect(() => {
    if (!modal) return;
    const on = e => { if (e.key === 'Escape') setModal(null); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [!!modal]);

  function open(p, v, kind) {
    setModal({ ma_ct: p.ma_ct, ten: p.ten, vung: v ? nk(v.vung) : '', vungName: v ? v.vung : '', kind });
    setKet('ALL'); setQ(''); setShow(LIMIT);
  }

  const mrows = useMemo(() => !modal || !d ? [] : d.rows.filter(r => r.ma_ct === modal.ma_ct &&
    (!modal.vung || nk(r.vung) === modal.vung) &&
    (modal.kind === 'all' || (modal.kind === 'dk' && r.tt54 !== 'Chưa đăng ký') ||
      (modal.kind === 'duyet' && r.tt54 === 'Đã duyệt') || (modal.kind === 'dat' && r.dat))), [d, modal]);

  const lyDo = useMemo(() => {
    const o = {};
    mrows.forEach(r => { if (!r.dat) { const l = r.ly_do || 'Chưa đạt'; o[l] = (o[l] || 0) + 1; } });
    return o;
  }, [mrows]);

  const shown = useMemo(() => mrows.filter(r =>
    (ket === 'ALL' || (ket === 'DAT' ? r.dat : (!r.dat && (r.ly_do || 'Chưa đạt') === ket))) &&
    (!q || [r.ma_kh, r.ten_kh, r.ma_npp, r.vung, r.mien].some(v => low(v).includes(low(q)))))
    .sort((a, b) => b.thuong - a.thuong || b.ds - a.ds), [mrows, ket, q]);

  if (!d) return <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;
  if (!d.prog.length) return <p className="small">Chưa có CTTB nào. Hãy cài đặt mã CT phân loại CTTB, cách tính "Theo hệ thống", rồi up 7.2, 2.2 (và 5.4 nếu có tick CTTL) ở tab Dữ liệu tháng.</p>;

  return <>
    <section className="panel" style={{ marginBottom: 14 }}>
      <h2>Shop sữa toàn quốc</h2>
      <p className="small">Danh sách chính là khách ở file 7.2. Khách phải có ở 7.2 rồi mới xét 5.4 (nếu CTTB có tick CTTL), rồi mới xét trạng thái Đã duyệt hoặc Chờ xét duyệt. Chỉ khách đã duyệt được xét doanh số (2.2) và trưng bày. % sử dụng = Đã duyệt / Định biên; Tỷ lệ duyệt = Đã duyệt / Đăng ký. Bấm số để xem danh sách khách.</p>
      {d.tinh_luc && <p className="small">Tính lần cuối: {new Date(d.tinh_luc).toLocaleString('vi-VN')}. Vừa up file hoặc đổi cài đặt thì bấm Tính lại ở tab Dữ liệu tháng.</p>}
      {d.can_tinh_lai && <div className="msg">Dữ liệu tháng này tính trước khi có cột trạng thái và vùng. Hãy up lại 5.4 rồi bấm Tính lại.</div>}
      {d.cut && <div className="msg">Dữ liệu nhiều nên danh sách khách chỉ tải {qty(d.rows.length)} / {qty(d.tong)} khách. Số tổng ở bảng vẫn đầy đủ.</div>}
    </section>

    {d.prog.map(p => <section key={p.ma_ct} className="panel" style={{ marginBottom: 14 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>{p.ten}{p.ten !== p.ma_ct && <span className="small"> ({p.ma_ct})</span>}</h2>
        <button className="btn ghost" onClick={() => open(p, null, 'all')}>Xem tất cả khách 7.2 ({qty(p.so_khach)})</button>
      </div>
      <p className="small">{p.co_cttl ? 'Có tick CTTL: ' + (p.cttl || []).join(', ') + '.' : 'Không tick CTTL: Đăng ký và Đã duyệt đều bằng số khách ở 7.2.'}</p>
      {!p.pb_n && <div className="msg">Chưa tìm thấy định biên của chương trình này trong file Phân bổ tháng này (đã thử Tên CT của mã CTTB{p.cttl.length ? ' và mã CTTL liên kết' : ''}). Hãy kiểm tra file Phân bổ và file Tên CT.</div>}
      {p.pb_n > 0 && p.pb_nguon === 'CTTL' && <p className="small">Định biên lấy theo Tên CT của mã CTTL liên kết.</p>}
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Vùng</th><th>Định biên</th><th>Đăng ký</th><th>Đã duyệt</th><th>Đạt</th><th>% sử dụng</th><th>Tỷ lệ duyệt</th><th>Doanh số</th><th>Tiền chiết khấu</th><th>Trạng thái</th></tr></thead>
        <tbody>
          <tr style={{ background: 'var(--lav)' }}>
            <td><b>{p.ten}</b></td><td><b>{qty(p.tong.dinh_bien)}</b></td>
            <td><Num v={p.tong.dang_ky} onClick={() => open(p, null, 'dk')} /></td>
            <td><Num v={p.tong.da_duyet} onClick={() => open(p, null, 'duyet')} /></td>
            <td><Num v={p.tong.dat} onClick={() => open(p, null, 'dat')} /></td>
            <td><b>{pct(p.tong.da_duyet, p.tong.dinh_bien)}</b></td><td><b>{pct(p.tong.da_duyet, p.tong.dang_ky)}</b></td>
            <td><b>{money(p.tong.ds)}</b></td><td><b>{money(p.tong.ck)}</b></td>
            <td>{badges(p.tong).map(([t, c]) => <span key={t} className="tag" style={{ background: c, marginRight: 4 }}>{t}</span>)}</td></tr>
          {p.vungs.length === 0 && <tr><td colSpan={10} className="small">Chưa có dữ liệu vùng. Cần up 7.2, 2.2 (và 5.4) và bấm Tính lại.</td></tr>}
          {p.vungs.map(v => <tr key={v.vung + v.mien}>
            <td>{v.vung} <span className="small">{v.mien}</span><div className="small">Ngưỡng: {v.nguong}</div></td>
            <td>{qty(v.dinh_bien)}</td>
            <td><Num v={v.dang_ky} onClick={() => open(p, v, 'dk')} /></td>
            <td><Num v={v.da_duyet} onClick={() => open(p, v, 'duyet')} /></td>
            <td><Num v={v.dat} onClick={() => open(p, v, 'dat')} /></td>
            <td>{pct(v.da_duyet, v.dinh_bien)}</td><td>{pct(v.da_duyet, v.dang_ky)}</td>
            <td>{money(v.ds)}</td><td>{money(v.ck)}</td>
            <td>{badges(v).map(([t, c]) => <span key={t} className="tag" style={{ background: c, marginRight: 4 }}>{t}</span>)}</td></tr>)}
        </tbody></table></div>
    </section>)}

    {modal && <div style={{ position: 'fixed', inset: 0, background: '#2E2A4733', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '40px 16px', overflow: 'auto', zIndex: 20 }}
      onClick={() => setModal(null)}>
      <div className="panel" style={{ width: '100%', maxWidth: 1000 }} onClick={e => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>{modal.ten}{modal.vungName ? ' · ' + modal.vungName : ''}: {{ dk: 'khách đăng ký', duyet: 'khách đã duyệt', dat: 'khách đạt', all: 'tất cả khách 7.2' }[modal.kind]}</h2>
          <button className="btn ghost" onClick={() => setModal(null)}>Đóng</button>
        </div>
        <p className="small">Bấm Esc để đóng. {qty(mrows.length)} khách.</p>
        <div className="row" style={{ marginBottom: 10 }}>
          <button className={btn(ket === 'ALL')} onClick={() => { setKet('ALL'); setShow(LIMIT); }}>Tất cả ({qty(mrows.length)})</button>
          <button className={btn(ket === 'DAT')} onClick={() => { setKet('DAT'); setShow(LIMIT); }}>Đạt ({qty(mrows.filter(r => r.dat).length)})</button>
          {Object.keys(lyDo).map(l => <button key={l} className={btn(ket === l)} onClick={() => { setKet(l); setShow(LIMIT); }}>{l} ({qty(lyDo[l])})</button>)}
        </div>
        <div className="row" style={{ alignItems: 'center', marginBottom: 10 }}>
          <input type="text" placeholder="Tìm mã KH, tên KH, NPP, vùng" value={q} onChange={e => { setQ(e.target.value); setShow(LIMIT); }} />
        </div>
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Mã KH</th><th>Tên khách</th><th>Vùng</th><th>Mã NPP</th><th>Trạng thái 5.4</th><th>Doanh số</th><th>Kết quả</th><th>Thưởng</th></tr></thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={8} className="small">Không có khách phù hợp.</td></tr>}
            {shown.slice(0, show).map(r => <tr key={r.ma_kh}>
              <td>{r.ma_kh}</td><td>{r.ten_kh}</td><td>{r.vung}</td><td>{r.ma_npp}</td>
              <td><span className="tag" style={{ background: TT_COLOR[r.tt54] || 'var(--lav)' }}>{r.tt54 || '—'}</span></td>
              <td>{money(r.ds)}</td>
              <td>{r.dat ? <span className="tag" style={{ background: 'var(--mint)' }}>Đạt</span> : <span className="tag" style={{ background: 'var(--rose)' }}>{r.ly_do || 'Chưa đạt'}</span>}</td>
              <td>{money(r.thuong)}</td></tr>)}
          </tbody></table></div>
        {shown.length > show && <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => setShow(show + LIMIT)}>Hiện thêm {LIMIT} khách</button>}
      </div>
    </div>}
  </>;
}

export default function ShopSuaView({ thang }) {
  const [sub, setSub] = useState('qg');
  return <>
    <div className="row" style={{ marginBottom: 14 }}>
      <button className={btn(sub === 'qg')} onClick={() => setSub('qg')}>Shop sữa toàn quốc</button>
      <button className={btn(sub === 'pg')} onClick={() => setSub('pg')}>Shop sữa có PG</button>
    </div>
    {sub === 'qg' && <ShopSuaQG thang={thang} />}
    {sub === 'pg' && <section className="panel">
      <h2>Shop sữa có PG</h2>
      <p className="small">Chưa cài đặt quy tắc theo dõi cho Shop sữa có PG. Khi chốt quy tắc, mục này sẽ được bổ sung.</p>
    </section>}
  </>;
}
