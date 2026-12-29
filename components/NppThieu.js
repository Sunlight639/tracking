'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function NppThieu({ thang, refresh }) {
  const [rows, setRows] = useState([]);
  const [vungs, setVungs] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => api('nppql.thieu', { thang })
    .then(d => { setRows(d.rows); setVungs(d.vungs); })
    .catch(e => setMsg('Lỗi kiểm tra NPP: ' + e.message));
  useEffect(() => { setMsg(''); load(); }, [thang, refresh]);

  const upd = (ma, patch) => setRows(rs => rs.map(r => r.ma_npp === ma ? { ...r, ...patch } : r));
  async function save(r) {
    const row = { ma_npp: r.ma_npp, ten_npp: r.ten_npp.trim(), vung: r.vung.trim(), mien: r.mien.trim() };
    if (!row.ten_npp || !row.vung || !row.mien) return setMsg(r.ma_npp + ': cần đủ tên, vùng và miền.');
    setBusy(r.ma_npp); setMsg('');
    try {
      await api('nppql.save', { row, thang });
      setRows(rs => rs.filter(x => x.ma_npp !== r.ma_npp));
      setMsg('Đã thêm ' + r.ma_npp + '. Bổ sung xong hết thì bấm Tính lại.');
    } catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy('');
  }
  if (!rows.length && !msg) return null;

  return <section className="panel" style={{ marginBottom: 14, borderLeft: '5px solid #F2A7B5' }}>
    <h2>NPP chưa có thông tin ({rows.length})</h2>
    <p className="small">Các mã này có trong file của tháng nhưng thiếu tên, vùng hoặc miền. Điền rồi bấm Lưu.</p>
    {msg && <div className="msg">{msg}</div>}
    <datalist id="dl-vung">{vungs.map(v => <option key={v.vung} value={v.vung} />)}</datalist>
    {rows.length > 0 && <div style={{ overflowX: 'auto', maxHeight: 360 }}><table>
      <thead><tr><th>Mã NPP</th><th>Có trong file</th><th>Tên NPP</th><th>Vùng</th><th>Miền</th><th /></tr></thead>
      <tbody>{rows.map(r => <tr key={r.ma_npp}>
        <td>{r.ma_npp}</td><td>{r.files.join(', ')}</td>
        <td><input type="text" value={r.ten_npp} onChange={e => upd(r.ma_npp, { ten_npp: e.target.value })} /></td>
        <td><input type="text" list="dl-vung" value={r.vung} onChange={e => {
          const v = vungs.find(x => x.vung === e.target.value);
          upd(r.ma_npp, v ? { vung: v.vung, mien: v.mien } : { vung: e.target.value });
        }} /></td>
        <td><input type="text" style={{ width: 110 }} value={r.mien} onChange={e => upd(r.ma_npp, { mien: e.target.value })} /></td>
        <td><button className="btn" disabled={!!busy} onClick={() => save(r)}>{busy === r.ma_npp ? 'Đang lưu…' : 'Lưu'}</button></td>
      </tr>)}</tbody></table></div>}
  </section>;
}
