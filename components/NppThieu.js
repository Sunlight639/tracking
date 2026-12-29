'use client';
import { Fragment, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { readTable, norm } from '../lib/excel';

const s = v => String(v ?? '').trim();
const khoa = t => 'mien51|' + t;
const doc51 = thang => { try { return JSON.parse(localStorage.getItem(khoa(thang)) || '{}'); } catch { return {}; } };

// Đọc mã NPP (cột tên "Mã NPP", không thấy thì cột D) và miền (cột I) của file 5.1
export async function docMien51(file, thang) {
  let cot = 3;
  const t = await readTable(file, header => {
    if (header.length < 9) throw new Error('File chỉ có ' + header.length + ' cột, không có cột I. Hãy chọn đúng file 5.1.');
    const i = header.findIndex(x => norm(x) === norm('Mã NPP'));
    if (i >= 0) cot = i;
    return [cot, 8];
  });
  const m = {};
  t.rows.forEach(r => { const ma = s(r[t.pos(cot)]), mien = s(r[t.pos(8)]); if (ma && mien) m[ma] = mien; });
  localStorage.setItem(khoa(thang), JSON.stringify(m));
  return m;
}
export async function luuMien51(file, thang) {
  try { await docMien51(file, thang); } catch { /* chỉ là gợi ý */ }
}

// Danh sách NPP dạng pivot: Miền -> Vùng -> NPP, gồm cả NPP đã ngưng
function ChonNpp({ list, value, onPick }) {
  const [find, setFind] = useState('');
  const [open, setOpen] = useState({});
  const daThay = Object.fromEntries(list.filter(r => r.thay_cho).map(r => [r.thay_cho, r.ma_npp]));
  const shown = list.filter(r => (r.ma_npp + ' ' + r.ten_npp + ' ' + r.vung + ' ' + r.mien).toLowerCase().includes(find.toLowerCase()));
  const tree = {};
  shown.forEach(r => {
    const m = r.mien || '(Chưa rõ miền)', v = r.vung || '(Chưa rõ vùng)';
    ((tree[m] = tree[m] || {})[v] = tree[m][v] || []).push(r);
  });
  const mo = k => find || open[k];
  const nut = (k, label, n, pad) => <tr onClick={() => setOpen({ ...open, [k]: !open[k] })} style={{ cursor: 'pointer' }}>
    <td style={{ paddingLeft: pad }}><b>{mo(k) ? '▾' : '▸'} {label}</b> <span className="small">({n})</span></td></tr>;
  return <div>
    <input type="text" placeholder="Tìm mã, tên, vùng" value={find} onChange={e => setFind(e.target.value)} style={{ marginBottom: 8 }} />
    <div style={{ maxHeight: 300, overflow: 'auto', border: '1px solid var(--line)', borderRadius: 10 }}><table><tbody>
      {Object.keys(tree).sort().map(m => <Fragment key={m}>
        {nut(m, m, Object.values(tree[m]).flat().length, 8)}
        {mo(m) && Object.keys(tree[m]).sort().map(v => <Fragment key={v}>
          {nut(m + '|' + v, v, tree[m][v].length, 24)}
          {mo(m + '|' + v) && tree[m][v].map(r => <tr key={r.ma_npp} style={r.ngay_ngung ? { background: 'var(--rose)' } : undefined}>
            <td style={{ paddingLeft: 44 }}><label>
              <input type="radio" checked={value === r.ma_npp} disabled={!!daThay[r.ma_npp]} onChange={() => onPick(r.ma_npp)} /> {r.ma_npp} · {r.ten_npp}
              {r.ngay_ngung && <span className="small"> (ngưng {String(r.ngay_ngung).slice(0, 10)})</span>}
              {daThay[r.ma_npp] && <span className="small"> (đã thay bằng {daThay[r.ma_npp]})</span>}
            </label></td></tr>)}
        </Fragment>)}
      </Fragment>)}
      {!shown.length && <tr><td className="small">Không tìm thấy NPP.</td></tr>}
    </tbody></table></div>
  </div>;
}

export default function NppThieu({ thang, refresh }) {
  const [rows, setRows] = useState([]);
  const [vungs, setVungs] = useState([]);
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => Promise.all([api('nppql.thieu', { thang }), api('nppql.list')])
    .then(([d, l]) => {
      const mien = doc51(thang);
      setRows(d.rows.map(r => ({ ...r, mien: r.mien || mien[r.ma_npp] || '', kieu: 'moi', cu: '', ngay: '' })));
      setVungs(d.vungs); setList(l);
    })
    .catch(e => setMsg('Lỗi kiểm tra NPP: ' + e.message));
  useEffect(() => { setMsg(''); load(); }, [thang, refresh]);

  const upd = (ma, patch) => setRows(rs => rs.map(r => r.ma_npp === ma ? { ...r, ...patch } : r));
  async function save(r) {
    const row = { ma_npp: r.ma_npp, ten_npp: s(r.ten_npp), vung: s(r.vung), mien: s(r.mien) };
    if (!row.ten_npp || !row.vung || !row.mien) return setMsg(r.ma_npp + ': cần đủ tên, vùng và miền.');
    if (r.kieu === 'thay' && (!r.cu || !r.ngay)) return setMsg(r.ma_npp + ': cần chọn NPP bị thay và ngày thay.');
    setBusy(r.ma_npp); setMsg('');
    try {
      if (r.kieu === 'thay') await api('nppql.replacesave', { cu: r.cu, moi: row, ngay: r.ngay });
      else await api('nppql.save', { row, thang });
      setRows(rs => rs.filter(x => x.ma_npp !== r.ma_npp));
      setList(await api('nppql.list'));
      setMsg('Đã lưu ' + r.ma_npp + (r.kieu === 'thay' ? ' (thay ' + r.cu + ')' : '') + '. Bổ sung xong hết thì bấm Tính lại.');
    } catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy('');
  }
  async function layMien(e) {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setMsg('Đang đọc file 5.1…');
    try {
      const m = await docMien51(file, thang);
      const thay = rows.filter(r => m[r.ma_npp]).length;
      setRows(rs => rs.map(r => ({ ...r, mien: m[r.ma_npp] || r.mien })));
      setMsg('Đã lấy miền cho ' + thay + '/' + rows.length + ' NPP.' + (thay < rows.length ? ' Các mã còn lại không có trong file này.' : ''));
    } catch (err) { setMsg('Lỗi đọc 5.1: ' + err.message); }
  }
  // Chọn NPP cũ thì lấy vùng, miền của NPP cũ nếu đang để trống
  const pickCu = (r, ma) => { const a = list.find(x => x.ma_npp === ma); upd(r.ma_npp, { cu: ma, vung: r.vung || a.vung, mien: r.mien || a.mien }); };

  if (!rows.length && !msg) return null;
  return <section className="panel" style={{ marginBottom: 14, borderLeft: '5px solid #F2A7B5' }}>
    <h2>NPP chưa có thông tin ({rows.length})</h2>
    {msg && <div className="msg">{msg}</div>}
    {rows.some(r => !r.mien) && <label className="line">Chưa có miền? Chọn file 5.1 để lấy từ cột I:
      <input type="file" accept=".xlsx,.xls,.csv" onChange={layMien} /></label>}
    <datalist id="dl-vung">{vungs.map(v => <option key={v.vung} value={v.vung} />)}</datalist>
    {rows.map(r => <div key={r.ma_npp} className="rule" style={{ marginBottom: 10 }}>
      <div className="line"><b>{r.ma_npp}</b><span className="small">có trong file {r.files.join(', ')}</span>
        <label><input type="radio" checked={r.kieu === 'moi'} onChange={() => upd(r.ma_npp, { kieu: 'moi' })} /> NPP mới</label>
        <label><input type="radio" checked={r.kieu === 'thay'} onChange={() => upd(r.ma_npp, { kieu: 'thay' })} /> NPP thay thế</label>
      </div>
      <textarea rows={2} placeholder="Tên NPP" value={r.ten_npp} onChange={e => upd(r.ma_npp, { ten_npp: e.target.value })}
        style={{ width: '100%', boxSizing: 'border-box', font: 'inherit', padding: 8, borderRadius: 10, border: '1px solid var(--line)', marginBottom: 8, resize: 'vertical' }} />
      <div className="line">
        <input type="text" list="dl-vung" placeholder="Vùng" value={r.vung} onChange={e => {
          const v = vungs.find(x => x.vung === e.target.value);
          upd(r.ma_npp, v ? { vung: v.vung, mien: v.mien } : { vung: e.target.value });
        }} />
        <input type="text" placeholder="Miền" style={{ width: 120 }} value={r.mien} onChange={e => upd(r.ma_npp, { mien: e.target.value })} />
        <button className="btn" disabled={!!busy} onClick={() => save(r)}>{busy === r.ma_npp ? 'Đang lưu…' : 'Lưu'}</button>
      </div>
      {r.kieu === 'thay' && <>
        <div className="line">Ngày thay <input type="date" value={r.ngay} onChange={e => upd(r.ma_npp, { ngay: e.target.value })} />
          <span className="small">{r.cu ? 'Thay cho ' + r.cu : 'Chọn NPP bị thay bên dưới'}</span></div>
        <ChonNpp list={list.filter(x => x.ma_npp !== r.ma_npp)} value={r.cu} onPick={ma => pickCu(r, ma)} />
      </>}
    </div>)}
  </section>;
}
