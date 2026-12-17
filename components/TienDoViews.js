'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const pct = (a, b) => b > 0 ? a / b : null;
const today = () => new Date().toISOString().slice(0, 10);
const mLabel = m => m.split('-').reverse().join('/');

function useData(action, thang) {
  const [d, setD] = useState(null), [err, setErr] = useState('');
  useEffect(() => { setD(null); setErr(''); api(action, { thang }).then(setD).catch(e => setErr(e.message)); }, [action, thang]);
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
  const list = Array.isArray(d) ? d : [];
  const over = list.filter(t => pct(t.cp, t.ns) >= 1), near = list.filter(t => pct(t.cp, t.ns) >= 0.8 && pct(t.cp, t.ns) < 1);
  const late = list.filter(t => t.den_ngay < today() && !t.da_chot && t.co_tay);
  // Mã CT vượt ngân sách riêng của chính nó (lũy kế)
  const ctOver = [];
  list.forEach(t => (t.theoCT || []).forEach(r => {
    if (pct((r.ht_lk || 0) + (r.tay_lk || 0), r.ns_lk || 0) >= 1) ctOver.push(r.ma_ct);
  }));
  return <>
    <div className="grid">
      <div className="alert" style={{ background: 'var(--rose)' }}><b>{over.length}</b>Thông báo vượt ngân sách</div>
      <div className="alert" style={{ background: 'var(--butter)' }}><b>{near.length}</b>Thông báo sắp vượt (từ 80%)</div>
      <div className="alert" style={{ background: 'var(--rose)' }}><b>{ctOver.length}</b>Mã CT vượt ngân sách riêng{ctOver.length > 0 && <div className="small">{ctOver.slice(0, 4).join(', ')}{ctOver.length > 4 ? '…' : ''}</div>}</div>
      <div className="alert" style={{ background: 'var(--peach)' }}><b>{late.length}</b>Quá hạn chưa quyết toán</div>
    </div>
    <p className="small">Đang xem tháng <b>{mLabel(thang)}</b>. Các cột "tháng" chỉ tính trong tháng này; các cột "lũy kế" cộng từ đầu chương trình đến hết tháng này. Ngân sách của thông báo là tổng ngân sách các mã CT trong thông báo. Bấm vào một dòng để xem từng mã CT và theo miền.</p>
    <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Số TB</th><th>Chương trình</th><th>Ngân sách tháng</th><th>Chi phí tháng</th><th>% thực hiện tháng</th><th>Ngân sách lũy kế</th><th>Chi phí lũy kế</th><th>% thực hiện lũy kế</th></tr></thead>
      <tbody>{list.length === 0 && <tr><td colSpan={8} className="small">Chưa có thông báo nào.</td></tr>}
        {list.map(t => {
          const theoCT = t.theoCT || [], theoMien = t.theoMien || [];
          const tong = t.tong || { ns: t.ns, cp: t.cp };
          return [
            <tr key={t.id} onClick={() => setOpen(open === t.id ? '' : t.id)} style={{ cursor: 'pointer' }}>
              <td>{open === t.id ? '▾' : '▸'} {t.so_tb}</td><td>{t.ten}</td>
              <td>{money(t.ns_thang)}</td><td>{money(t.cp_thang)}</td><td><Bar p={pct(t.cp_thang, t.ns_thang)} /></td>
              <td>{money(t.ns)}</td><td>{money(t.cp)}</td><td><Bar p={pct(t.cp, t.ns)} /></td></tr>,
            open === t.id && <tr key={t.id + 'x'}><td colSpan={8} style={{ background: '#FAF9FE' }}>
              <b>Theo mã CT (ngân sách riêng của từng mã CT)</b>
              <div style={{ overflowX: 'auto', marginBottom: 14 }}><table>
                <thead><tr><th>Mã CT</th><th>Ngân sách tháng</th><th>Chi phí tháng</th><th>% tháng</th><th>Ngân sách lũy kế</th><th>Chi phí lũy kế</th><th>% lũy kế</th></tr></thead>
                <tbody>{theoCT.length === 0 && <tr><td colSpan={7} className="small">Thông báo này chưa có mã CT nào.</td></tr>}
                  {theoCT.map(r => {
                    const ct = (r.ht_thang || 0) + (r.tay_thang || 0), cl = (r.ht_lk || 0) + (r.tay_lk || 0);
                    return <tr key={r.ma_ct}>
                      <td>{r.ma_ct}{r.ma_ct === '(chung)' && <div className="small">Ngân sách nhập cũ ở cấp thông báo, chưa chia cho mã CT</div>}</td>
                      <td>{money(r.ns_thang)}</td>
                      <td>{money(ct)}<div className="small">Hệ thống {money(r.ht_thang)} · Nhập tay {money(r.tay_thang)}</div></td>
                      <td><Bar p={pct(ct, r.ns_thang || 0)} /></td>
                      <td>{money(r.ns_lk)}</td>
                      <td>{money(cl)}<div className="small">Hệ thống {money(r.ht_lk)} · Nhập tay {money(r.tay_lk)}</div></td>
                      <td><Bar p={pct(cl, r.ns_lk || 0)} /></td></tr>;
                  })}</tbody></table></div>
              <b>Theo miền (lũy kế đến hết tháng {mLabel(thang)})</b>
              <table><thead><tr><th>Miền</th><th>Ngân sách</th><th>Chi phí</th><th>% thực hiện</th></tr></thead>
                <tbody>{theoMien.length === 0 && <tr><td colSpan={4} className="small">Chưa có ngân sách hoặc chi phí.</td></tr>}
                  {theoMien.map(r => <tr key={r.mien} style={r.kieu === 'gop' ? { opacity: 0.65 } : undefined}>
                    <td>{r.kieu === 'gop' ? '↳ ' : ''}{r.mien}{r.kieu === 'qg' && <div className="small">Gồm chi phí của các miền chưa có ngân sách riêng</div>}</td>
                    <td>{r.kieu === 'gop' ? '—' : money(r.ns)}</td>
                    <td>{money(r.cp)}</td>
                    <td>{r.kieu === 'gop' ? <span className="small">tính vào Toàn quốc</span> : <Bar p={pct(r.cp, r.ns)} />}</td></tr>)}
                  {theoMien.length > 0 && <tr><td><b>Tổng</b></td><td><b>{money(tong.ns)}</b></td><td><b>{money(tong.cp)}</b></td><td><Bar p={pct(tong.cp, tong.ns)} /></td></tr>}
                </tbody></table>
            </td></tr>,
          ];
        })}</tbody></table></div>
  </>;
}

// Tab "Suất theo mã CT" đã bỏ. Giữ lại hàm rỗng để các file cũ lỡ còn import thì không bị lỗi build.
export function SuatView() { return null; }

export function ThuongView({ thang }) {
  const [d, err] = useData('tiendo.thuong', thang);
  if (!d) return <Wait err={err} />;
  const byCT = {}; (d.thang || []).forEach(r => (byCT[r.ma_ct] = byCT[r.ma_ct] || []).push(r));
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
  const load = () => api('backup.list').then(setList).catch(e => { setList([]); setMsg(e.message); });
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
