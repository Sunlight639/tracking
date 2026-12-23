'use client';
import { Fragment, useEffect, useState } from 'react';
import '../cd.css';
import { api } from '../../../lib/api';

const QG = 'Toàn quốc';
const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const mLabel = m => m.split('-').reverse().join('/');
const thisMonth = () => new Date().toISOString().slice(0, 7);
const LOAI_CP = [['tam', 'Tạm tính'], ['chot', 'Chốt'], ['bs', 'Bổ sung']];

function Bar({ cp, ns }) {
  if (!(ns > 0)) return <span className="small">{cp > 0 ? 'Chưa có ngân sách' : '-'}</span>;
  const p = cp / ns;
  return <div style={{ minWidth: 110 }}>
    <div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
      <div style={{ width: Math.min(p, 1) * 100 + '%', height: 8, borderRadius: 99, background: p >= 1 ? '#F2A7B5' : p >= 0.8 ? '#F5D77A' : '#9ED9BF' }} />
    </div>
    <span className="small">{Math.round(p * 100)}%{p >= 1 ? ' Vượt' : p >= 0.8 ? ' Sắp vượt' : ''}</span>
  </div>;
}

export default function Page() {
  const [thang, setThang] = useState(thisMonth());
  const [nhoms, setNhoms] = useState([]);
  const [miens, setMiens] = useState([]);
  const [cts, setCts] = useState([]);
  const [cells, setCells] = useState({});
  const [items, setItems] = useState([]);
  const [tong, setTong] = useState([]);
  const [open, setOpen] = useState('');
  const [ten, setTen] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  // Nạp dữ liệu của tháng đang chọn; chỉ cho lưu khi nạp đủ để không ghi đè nhầm bằng bảng trống
  async function load() {
    setReady(false);
    try {
      const [a, b, c, d, e, f] = await Promise.all([
        api('nhom.list'), api('npp.mien'), api('caidat.list'),
        api('nhom.ns', { thang }), api('nhom.cplist', { thang }), api('nhom.tong', { thang }),
      ]);
      const o = {};
      d.forEach(r => { o[r.nhom_id + '|' + r.mien] = r.so_tien; });
      setNhoms(a); setMiens(b); setCts(c); setCells(o); setItems(e); setTong(f); setReady(true);
    } catch (err) { setMsg('Lỗi tải dữ liệu: ' + err.message); }
  }
  useEffect(() => { setMsg(''); load(); }, [thang]);

  async function run(fn, ok) {
    setBusy(true); setMsg('');
    try { await fn(); setMsg(ok); await load(); }
    catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy(false);
  }

  const cols = [QG, ...miens];
  const off = busy || !ready;

  const saveNs = () => run(() => api('nhom.nssave', {
    thang,
    rows: Object.entries(cells).map(([k, v]) => { const [nhom_id, mien] = k.split('|'); return { nhom_id, mien, so_tien: v }; }),
  }), 'Đã lưu ngân sách tháng ' + mLabel(thang) + '.');

  const addNhom = () => {
    if (!ten.trim()) return setMsg('Hãy nhập tên nhóm.');
    run(async () => { await api('nhom.save', { ten: ten.trim() }); setTen(''); }, 'Đã tạo nhóm.');
  };
  const renameNhom = n => {
    const t = prompt('Tên mới của nhóm', n.ten);
    if (t && t.trim()) run(() => api('nhom.save', { id: n.id, ten: t.trim() }), 'Đã đổi tên nhóm.');
  };
  const delNhom = n => {
    if (confirm('Xóa nhóm ' + n.ten + ' và ngân sách của nhóm ở mọi tháng?'))
      run(() => api('nhom.delete', { id: n.id }), 'Đã xóa nhóm.');
  };

  const upd = (i, k, v) => setItems(items.map((c, j) => j === i ? { ...c, [k]: v } : c));
  const addCp = () => setItems([...items, { id: '', tb_id: '', ma_ct: '', loai: 'tam', mien: '', tu_ngay: '', den_ngay: '', thang, so_tien: '', ghi_chu: '' }]);
  const saveCp = () => {
    if (items.some(c => !c.ma_ct || c.so_tien === '')) return setMsg('Mỗi khoản cần có mã CT và số tiền.');
    run(() => api('nhom.cpsave', { thang, items }), 'Đã lưu chi phí tay.');
  };
  const codes = [...new Set([...cts.map(c => c.ma_ct), ...items.map(c => c.ma_ct).filter(Boolean)])];

  return <>
    <div className="hero" style={{ background: 'var(--peach)' }}>
      <h1>Ngân sách nhóm</h1>
      <p>Đầu tháng nhập ngân sách từng nhóm, theo dõi chi phí so với ngân sách.</p>
    </div>
    <div className="row" style={{ alignItems: 'center', marginBottom: 14 }}>
      <label>Tháng <input type="month" value={thang} onChange={e => e.target.value && setThang(e.target.value)} /></label>
      {!ready && <span className="small">Đang tải…</span>}
    </div>
    {msg && <div className="msg">{msg}</div>}

    <section className="panel" style={{ marginBottom: 14 }}>
      <h2>Ngân sách tháng {mLabel(thang)} (VNĐ)</h2>
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Nhóm</th>{cols.map(c => <th key={c}>{c}</th>)}<th>Tổng</th><th /></tr></thead>
        <tbody>
          {nhoms.length === 0 && <tr><td colSpan={cols.length + 3} className="small">Chưa có nhóm nào. Tạo nhóm ở bên dưới.</td></tr>}
          {nhoms.map(n => <tr key={n.id}>
            <td><b>{n.ten}</b></td>
            {cols.map(c => <td key={c}><input type="number" style={{ width: 130 }} disabled={off} value={cells[n.id + '|' + c] ?? ''}
              onChange={e => setCells({ ...cells, [n.id + '|' + c]: e.target.value })} /></td>)}
            <td><b>{money(cols.reduce((s, c) => s + (Number(cells[n.id + '|' + c]) || 0), 0))}</b></td>
            <td style={{ whiteSpace: 'nowrap' }}><button className="link" onClick={() => renameNhom(n)}>Đổi tên</button><button className="link" onClick={() => delNhom(n)}>Xóa</button></td>
          </tr>)}
        </tbody></table></div>
      <p className="small">Nhập cột Toàn quốc hoặc các cột miền. Nhập cả hai thì tổng sẽ cộng cả hai.</p>
      <div className="row">
        <button className="btn" disabled={off} onClick={saveNs}>Lưu ngân sách</button>
        <input type="text" placeholder="Tên nhóm mới" value={ten} onChange={e => setTen(e.target.value)} />
        <button className="btn ghost" disabled={off} onClick={addNhom}>Tạo nhóm</button>
      </div>
    </section>

    <section className="panel" style={{ marginBottom: 14 }}>
      <h2>Theo dõi theo nhóm</h2>
      <p className="small">Bấm tên nhóm để xem từng miền và từng mã CT. Chi phí hệ thống cập nhật sau khi bấm Tính lại ở Theo dõi tiến độ.</p>
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Nhóm / chi tiết</th><th>Ngân sách tháng</th><th>Chi phí tháng</th><th>% tháng</th><th>Ngân sách lũy kế</th><th>Chi phí lũy kế</th><th>% lũy kế</th></tr></thead>
        <tbody>{tong.map(n => <Fragment key={n.id || 'none'}>
          <tr>
            <td><button className="link" onClick={() => setOpen(open === (n.id || 'none') ? '' : (n.id || 'none'))}><b>{n.ten}</b></button></td>
            <td>{money(n.ns_thang)}</td><td>{money(n.cp_thang)}</td><td><Bar cp={n.cp_thang} ns={n.ns_thang} /></td>
            <td>{money(n.ns_lk)}</td><td>{money(n.cp_lk)}</td><td><Bar cp={n.cp_lk} ns={n.ns_lk} /></td>
          </tr>
          {open === (n.id || 'none') && <>
            {Object.entries(n.mien).map(([m, v]) => <tr key={'m' + m}>
              <td style={{ paddingLeft: 28 }}>Miền: {m}</td>
              <td>{money(v.ns_thang)}</td><td>{money(v.cp_thang)}</td><td><Bar cp={v.cp_thang} ns={v.ns_thang} /></td>
              <td>{money(v.ns_lk)}</td><td>{money(v.cp_lk)}</td><td><Bar cp={v.cp_lk} ns={v.ns_lk} /></td>
            </tr>)}
            {Object.entries(n.ma).map(([m, v]) => <tr key={'c' + m}>
              <td style={{ paddingLeft: 28 }}>Mã CT: {m}</td>
              <td /><td>{money(v.cp_thang)}</td><td /><td /><td>{money(v.cp_lk)}</td><td />
            </tr>)}
          </>}
        </Fragment>)}</tbody></table></div>
    </section>

    <section className="panel">
      <h2>Chi phí nhập tay tháng {mLabel(thang)}</h2>
      <p className="small">Khoản "Chốt" thay thế các khoản "Tạm tính" cùng mã CT và tháng. "Bổ sung" luôn được cộng thêm.</p>
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Mã CT</th><th>Loại</th><th>Miền</th><th>Số tiền</th><th>Ghi chú</th><th /></tr></thead>
        <tbody>
          {items.length === 0 && <tr><td colSpan={6} className="small">Chưa có khoản nào.</td></tr>}
          {items.map((c, i) => <tr key={c.id || i}>
            <td><select value={c.ma_ct} onChange={e => upd(i, 'ma_ct', e.target.value)}><option value="">Chọn mã CT</option>{codes.map(m => <option key={m}>{m}</option>)}</select></td>
            <td><select value={c.loai} onChange={e => upd(i, 'loai', e.target.value)}>{LOAI_CP.map(l => <option key={l[0]} value={l[0]}>{l[1]}</option>)}</select></td>
            <td><select value={c.mien} onChange={e => upd(i, 'mien', e.target.value)}><option value="">Không</option>{miens.map(m => <option key={m}>{m}</option>)}</select></td>
            <td><input type="number" style={{ width: 140 }} value={c.so_tien} onChange={e => upd(i, 'so_tien', e.target.value)} /></td>
            <td><input type="text" value={c.ghi_chu} onChange={e => upd(i, 'ghi_chu', e.target.value)} /></td>
            <td><button className="link" onClick={() => setItems(items.filter((_, j) => j !== i))}>Xóa</button></td>
          </tr>)}
        </tbody></table></div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn ghost" disabled={off} onClick={addCp}>Thêm khoản</button>
        <button className="btn" disabled={off} onClick={saveCp}>Lưu chi phí</button>
      </div>
    </section>
  </>;
}
