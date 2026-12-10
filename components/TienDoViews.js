'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const pct = (a, b) => b > 0 ? a / b : null;
const today = () => new Date().toISOString().slice(0, 10);
const TT_COLOR = { 'Còn suất': 'var(--mint)', 'Sắp đầy': 'var(--butter)', 'Vượt định biên': 'var(--rose)', 'Ngoài phân bổ': 'var(--peach)', 'Chưa phân bổ': 'var(--lav)' };

function useData(action, thang) {
  const [d, setD] = useState(null), [err, setErr] = useState('');
  useEffect(() => { setD(null); api(action, { thang }).then(setD).catch(e => setErr(e.message)); }, [action, thang]);
  return [d, err];
}
function Bar({ p }) {
  if (p == null) return <span className="small">—</span>;
  const c = p >= 1 ? '#F2A7B5' : p >= 0.8 ? '#F5D77A' : '#9ED9BF';
  return <div style={{ minWidth: 110 }}><div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
    <div style={{ width: Math.min(p, 1) * 100 + '%', background: c, height: 8, borderRadius: 99 }} /></div>
    <span className="small">{Math.round(p * 100)}%</span></div>;
}
const Wait = ({ err }) => <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;

export function ChiPhiView({ thang }) {
  const [d, err] = useData('tiendo.chiphi', thang);
  const [open, setOpen] = useState('');
  if (!d) return <Wait err={err} />;
  const over = d.filter(t => pct(t.cp, t.ns) >= 1), near = d.filter(t => pct(t.cp, t.ns) >= 0.8 && pct(t.cp, t.ns) < 1);
  const late = d.filter(t => t.den_ngay < today() && !t.da_chot && t.co_tay);
  return <>
    <div className="grid">
      <div className="alert" style={{ background: 'var(--rose)' }}><b>{over.length}</b>Vượt ngân sách</div>
      <div className="alert" style={{ background: 'var(--butter)' }}><b>{near.length}</b>Sắp vượt (từ 80%)</div>
      <div className="alert" style={{ background: 'var(--peach)' }}><b>{late.length}</b>Quá hạn chưa quyết toán</div>
    </div>
    <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Số TB</th><th>Chương trình</th><th>Ngân sách tháng</th><th>Chi phí tháng</th><th>Tháng</th><th>Ngân sách lũy kế</th><th>Chi phí lũy kế</th><th>Lũy kế</th></tr></thead>
      <tbody>{d.length === 0 && <tr><td colSpan={8} className="small">Chưa có thông báo nào.</td></tr>}
        {d.map(t => [
          <tr key={t.id} onClick={() => setOpen(open === t.id ? '' : t.id)} style={{ cursor: 'pointer' }}>
            <td>{open === t.id ? '▾' : '▸'} {t.so_tb}</td><td>{t.ten}</td>
            <td>{money(t.ns_thang)}</td><td>{money(t.cp_thang)}</td><td><Bar p={pct(t.cp_thang, t.ns_thang)} /></td>
            <td>{money(t.ns)}</td><td>{money(t.cp)}</td><td><Bar p={pct(t.cp, t.ns)} /></td></tr>,
          open === t.id && <tr key={t.id + 'x'}><td colSpan={8} style={{ background: '#FAF9FE' }}>
            <div className="cd-grid">
              <div><b>Theo mã CT</b><table><thead><tr><th>Mã CT</th><th>Hệ thống tháng</th><th>Hệ thống lũy kế</th><th>Nhập tay tháng</th><th>Nhập tay lũy kế</th></tr></thead>
                <tbody>{t.theoCT.length === 0 && <tr><td colSpan={5} className="small">Chưa có chi phí.</td></tr>}
                  {t.theoCT.map(r => <tr key={r.ma_ct}><td>{r.ma_ct}</td><td>{money(r.ht_thang)}</td><td>{money(r.ht_lk)}</td><td>{money(r.tay_thang)}</td><td>{money(r.tay_lk)}</td></tr>)}</tbody></table></div>
              <div><b>Theo miền (lũy kế)</b><table><thead><tr><th>Miền</th><th>Ngân sách</th><th>Chi phí</th><th>%</th></tr></thead>
                <tbody>{t.theoMien.map(r => <tr key={r.mien}><td>{r.mien}</td><td>{money(r.ns)}</td><td>{money(r.cp)}</td><td><Bar p={pct(r.cp, r.ns)} /></td></tr>)}</tbody></table></div>
            </div></td></tr>])}</tbody></table></div>
  </>;
}

export function SuatView({ thang }) {
  const [d, err] = useData('tiendo.suat', thang);
  const [q, setQ] = useState(''), [onlyWarn, setOnlyWarn] = useState(false);
  if (!d) return <Wait err={err} />;
  const shown = d.filter(r => (r.ma_ct + ' ' + r.vung + ' ' + r.mien).toLowerCase().includes(q.toLowerCase()) &&
    (!onlyWarn || ['Sắp đầy', 'Vượt định biên', 'Ngoài phân bổ'].includes(r.tt)));
  return <>
    <div className="row" style={{ marginBottom: 12, alignItems: 'center' }}>
      <input type="text" placeholder="Tìm mã CT, vùng, miền" value={q} onChange={e => setQ(e.target.value)} />
      <label className="small"><input type="checkbox" checked={onlyWarn} onChange={e => setOnlyWarn(e.target.checked)} /> Chỉ hiện vùng cần chú ý</label>
    </div>
    <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Mã CT</th><th>Miền</th><th>Vùng</th><th>Phân bổ</th><th>Đã dùng</th><th>Còn lại</th><th>%</th><th>Trạng thái</th></tr></thead>
      <tbody>{shown.length === 0 && <tr><td colSpan={8} className="small">Chưa có dữ liệu suất tháng này. Hãy up file 5.1 và file phân bổ.</td></tr>}
        {shown.map(r => <tr key={r.ma_ct + r.vung}><td>{r.ma_ct}</td><td>{r.mien}</td><td>{r.vung}</td><td>{qty(r.pb)}</td><td>{qty(r.dung)}</td>
          <td>{qty(r.con)}</td><td><Bar p={r.pt} /></td><td><span className="tag" style={{ background: TT_COLOR[r.tt] }}>{r.tt}</span></td></tr>)}</tbody></table></div>
  </>;
}

export function ThuongView({ thang }) {
  const [d, err] = useData('tiendo.thuong', thang);
  if (!d) return <Wait err={err} />;
  const byCT = {}; d.thang.forEach(r => (byCT[r.ma_ct] = byCT[r.ma_ct] || []).push(r));
  return <>
    {Object.keys(byCT).length === 0 && <p className="small">Chưa có kết quả thưởng tháng này. Cần cài đặt CTTL/CTTB "Theo hệ thống" và up file 2.2.</p>}
    {Object.entries(byCT).map(([ct, rows]) => {
      const dat = rows.filter(r => r.dat);
      return <section key={ct} className="panel" style={{ marginBottom: 14 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}><h2>{ct}</h2>
          <span><span className="tag" style={{ background: 'var(--mint)' }}>{dat.length} đạt</span> <span className="tag" style={{ background: 'var(--rose)' }}>{rows.length - dat.length} chưa đạt</span> <b>{money(rows.reduce((s, r) => s + Number(r.thuong), 0))} VNĐ</b></span></div>
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Mã NPP</th><th>Tên NPP</th><th>Chỉ số doanh số</th><th>Kết quả</th><th>Thưởng</th></tr></thead>
          <tbody>{rows.sort((a, b) => b.thuong - a.thuong).map(r => <tr key={r.ma_npp}><td>{r.ma_npp}</td><td>{r.ten_npp}</td><td>{qty(Number(r.chi_so))}</td>
            <td>{r.dat ? <span className="tag" style={{ background: 'var(--mint)' }}>Đạt</span> : <span className="tag" style={{ background: 'var(--rose)' }}>{r.ly_do}</span>}</td>
            <td>{money(r.thuong)}</td></tr>)}</tbody></table></div>
      </section>;
    })}
    {d.quy && <section className="panel">
      <h2>Thưởng quý {d.ten_quy}</h2>
      {d.quy.length === 0 ? <p className="small">Chưa có kết quả thưởng quý.</p> :
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Mã CT</th><th>Mã NPP</th><th>Tên NPP</th><th>Tổng 3 tháng</th><th>Mức đạt</th><th>Số tháng đạt trưng bày</th><th>Thưởng</th></tr></thead>
          <tbody>{d.quy.map(r => <tr key={r.ma_ct + r.ma_npp}><td>{r.ma_ct}</td><td>{r.ma_npp}</td><td>{r.ten_npp}</td><td>{qty(Number(r.chi_so))}</td>
            <td>{r.muc === '' ? 'Chưa đạt' : 'Từ ' + qty(Number(r.muc))}</td><td>{r.thang_dat_tb}/3</td><td>{money(r.thuong)}</td></tr>)}</tbody></table></div>}
    </section>}
  </>;
}

export function SaoLuuView() {
  const [list, setList] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const load = () => api('backup.list').then(setList).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);
  async function now() { setBusy(true); try { await api('backup.now'); setMsg('Đã sao lưu.'); load(); } catch (e) { setMsg('Lỗi: ' + e.message); } setBusy(false); }
  return <section className="panel">
    <div className="row" style={{ justifyContent: 'space-between' }}><h2>Sao lưu</h2><button className="btn" disabled={busy} onClick={now}>{busy ? 'Đang sao lưu…' : 'Sao lưu ngay'}</button></div>
    <p className="small">Tự động lúc 17h thứ 4 và thứ 7, giữ 20 bản mới nhất trong thư mục Drive "Sao lưu CTKM".</p>
    {msg && <div className="msg">{msg}</div>}
    {!list ? <p className="small">Đang tải…</p> : list.slice(0, 5).map(b =>
      <div key={b.url} className="small" style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
        <a href={b.url} target="_blank" rel="noreferrer">{b.ten}</a></div>)}
  </section>;
}
