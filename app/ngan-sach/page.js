'use client';
// Đặt tại app/ngan-sach/page.js
import { useEffect, useState } from 'react';
import '../cai-dat/cd.css';
import { api } from '../../lib/api';

const LOAI = ['CTKM', 'Ontop', 'CT nền', 'CTTL', 'CTTB', 'CT khác', 'Shop sỉ', 'Sampling'];
const ten = l => l === 'CTTB' ? 'Shop sữa' : l;
const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const digits = s => s.replace(/\D/g, '');
const mLabel = m => m.split('-').reverse().join('/');
const QG = 'Toàn quốc';

function Money({ value, onChange }) {
  return <input type="text" inputMode="numeric" style={{ width: 130, textAlign: 'right' }}
    value={value ? money(value) : ''} onChange={e => onChange(digits(e.target.value))} />;
}
function Bar({ cp, ns }) {
  if (!(ns > 0)) return <span className="small">Chưa có ngân sách</span>;
  const p = cp / ns, c = p >= 1 ? '#F2A7B5' : p >= 0.8 ? '#F5D77A' : '#9ED9BF';
  return <div style={{ minWidth: 110 }}><div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
    <div style={{ width: Math.min(p, 1) * 100 + '%', background: c, height: 8, borderRadius: 99 }} /></div>
    <span className="small">{Math.round(p * 100)}%</span></div>;
}

// Đổi mức đạt Shop sữa từ một tháng, cho một số miền
function MucMoi({ miens, say }) {
  const [list, setList] = useState([]);
  const [ma, setMa] = useState('');
  const [f, setF] = useState({ tu: '', mien: [], ds_so: '', thuong_so: '' });
  const load = () => api('caidat.list').then(a => setList(a.filter(c => c.phan_loai === 'CTTB'))).catch(e => say(e.message));
  useEffect(() => { load(); }, []);
  const c = list.find(x => x.ma_ct === ma);
  const dot = c?.quy_dinh.dot || [];
  async function save(next, note) {
    try {
      await api('caidat.save', { ...c, quy_dinh: { ...c.quy_dinh, dot: next }, isNew: false });
      say(note + ' Hãy bấm Tính lại các tháng từ tháng áp dụng.'); load();
    } catch (e) { say('Lỗi: ' + e.message); }
  }
  function add() {
    if (!f.tu || !f.mien.length || !f.ds_so || !f.thuong_so) return say('Cần chọn tháng, miền, mức đạt và thưởng.');
    save([...dot, f], 'Đã lưu mức mới.');
  }
  return <section className="panel" style={{ marginTop: 18 }}>
    <h2>Đổi mức đạt Shop sữa theo tháng</h2>
    <p className="small">Mức gốc vẫn nhập ở Cài đặt chương trình. Mức mới ở đây chỉ áp dụng từ tháng đã chọn, cho miền đã chọn.</p>
    <div className="line">Mã CT <select value={ma} onChange={e => setMa(e.target.value)}>
      <option value="">Chọn mã Shop sữa</option>{list.map(x => <option key={x.ma_ct}>{x.ma_ct}</option>)}</select></div>
    {c && <>
      {dot.map((d, i) => <div className="line" key={i}>Từ {mLabel(d.tu)}, {d.mien.join(', ')}: mức {money(d.ds_so)}, thưởng {money(d.thuong_so)}
        <button className="link" onClick={() => save(dot.filter((_, j) => j !== i), 'Đã xóa mức.')}>Xóa</button></div>)}
      <div className="line">Từ tháng <input type="month" value={f.tu} onChange={e => setF({ ...f, tu: e.target.value })} />
        {miens.map(m => <label key={m}><input type="checkbox" checked={f.mien.includes(m)}
          onChange={() => setF({ ...f, mien: f.mien.includes(m) ? f.mien.filter(x => x !== m) : [...f.mien, m] })} /> {m}</label>)}</div>
      <div className="line">Mức đạt mới (cùng đơn vị mức gốc) <Money value={f.ds_so} onChange={v => setF({ ...f, ds_so: v })} />
        Thưởng (VNĐ hoặc %, như mức gốc) <Money value={f.thuong_so} onChange={v => setF({ ...f, thuong_so: v })} />
        <button className="btn" onClick={add}>Thêm mức</button></div>
    </>}
  </section>;
}

export default function Page() {
  const [thang, setThang] = useState(new Date().toISOString().slice(0, 7));
  const [miens, setMiens] = useState([]);
  const [split, setSplit] = useState(false);
  const [val, setVal] = useState(null);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const key = (l, m) => l + '|' + m;
  const toVal = rows => Object.fromEntries(rows.map(r => [key(r.loai, r.mien), r.so_tien]));

  const track = () => api('tiendo.loai', { thang }).then(setData).catch(e => setMsg(e.message));
  useEffect(() => { api('npp.vung').then(a => setMiens([...new Set(a.map(x => x.mien).filter(Boolean))])).catch(() => {}); }, []);
  useEffect(() => {
    let live = true;
    setVal(null); setData(null); setMsg('');
    api('nsloai.get', { thang }).then(rows => {
      if (!live) return;
      setVal(toVal(rows)); setSplit(rows.some(r => r.mien !== QG)); track();
    }).catch(e => setMsg(e.message));
    return () => { live = false; };
  }, [thang]);

  const cols = split ? miens : [QG];
  async function copyPrev() {
    const [y, m] = thang.split('-').map(Number);
    const prev = m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0');
    try {
      const rows = await api('nsloai.get', { thang: prev });
      if (!rows.length) return setMsg('Tháng ' + mLabel(prev) + ' chưa có ngân sách.');
      setVal(toVal(rows)); setSplit(rows.some(r => r.mien !== QG)); setMsg('Đã chép, bấm Lưu để giữ lại.');
    } catch (e) { setMsg('Lỗi: ' + e.message); }
  }
  async function save() {
    setBusy(true);
    const rows = LOAI.flatMap(l => cols.map(m => ({ loai: l, mien: m, so_tien: val[key(l, m)] })));
    try { await api('nsloai.save', { thang, rows }); setMsg('Đã lưu ngân sách tháng ' + mLabel(thang) + '.'); await track(); }
    catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy(false);
  }

  return <>
    <div className="hero" style={{ background: 'var(--butter)' }}>
      <h1>Ngân sách theo loại chương trình</h1>
      <p>Đầu tháng nhập ngân sách, theo dõi chi phí tháng và lũy kế từ tháng 4.</p>
    </div>
    <label className="field">Tháng <input type="month" value={thang} onChange={e => e.target.value && setThang(e.target.value)} /></label>
    {msg && <div className="msg">{msg}</div>}
    <section className="panel" style={{ marginTop: 14 }}>
      <h2>Ngân sách tháng {mLabel(thang)}</h2>
      <label className="line"><input type="checkbox" checked={split} onChange={e => setSplit(e.target.checked)} />Chia theo miền</label>
      {!val ? <p className="small">Đang tải…</p> : <>
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Loại CT</th>{cols.map(m => <th key={m}>{m}</th>)}</tr></thead>
          <tbody>{LOAI.map(l => <tr key={l}><td>{ten(l)}</td>{cols.map(m =>
            <td key={m}><Money value={val[key(l, m)]} onChange={v => setVal({ ...val, [key(l, m)]: v })} /></td>)}</tr>)}</tbody>
        </table></div>
        <div className="row"><button className="btn" disabled={busy} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu ngân sách'}</button>
          <button className="btn ghost" disabled={busy} onClick={copyPrev}>Chép tháng trước</button></div>
      </>}
    </section>
    <section className="panel" style={{ marginTop: 18 }}>
      <h2>Tiến độ sử dụng</h2>
      {!data ? <p className="small">Đang tải…</p> : <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Loại CT</th><th>Ngân sách tháng</th><th>Chi phí tháng</th><th>% tháng</th><th>Ngân sách lũy kế</th><th>Chi phí lũy kế</th><th>% lũy kế</th></tr></thead>
        <tbody>{data.loais.length === 0 && <tr><td colSpan={7} className="small">Chưa có ngân sách hoặc chi phí.</td></tr>}
          {data.loais.map(t => [
            <tr key={t.loai} style={{ cursor: 'pointer' }} onClick={() => setOpen(open === t.loai ? '' : t.loai)}>
              <td>{open === t.loai ? '▾' : '▸'} {ten(t.loai)}</td><td>{money(t.ns_thang)}</td><td>{money(t.cp_thang)}</td>
              <td><Bar cp={t.cp_thang} ns={t.ns_thang} /></td><td>{money(t.ns_lk)}</td><td>{money(t.cp_lk)}</td><td><Bar cp={t.cp_lk} ns={t.ns_lk} /></td></tr>,
            open === t.loai && <tr key={t.loai + 'x'}><td colSpan={7} style={{ background: '#FAF9FE' }}>
              <table><thead><tr><th>Mã CT</th><th>Chi phí tháng</th><th>Chi phí lũy kế</th></tr></thead>
                <tbody>{t.ct.map(c => <tr key={c.ma_ct}><td>{c.ma_ct}</td><td>{money(c.thang)}</td><td>{money(c.lk)}</td></tr>)}</tbody></table>
              <table><thead><tr><th>Miền</th><th>Ngân sách lũy kế</th><th>Chi phí lũy kế</th><th>% lũy kế</th></tr></thead>
                <tbody>{t.mien.map(r => <tr key={r.mien}><td>{r.mien}</td><td>{money(r.ns)}</td><td>{money(r.cp)}</td><td><Bar cp={r.cp} ns={r.ns} /></td></tr>)}</tbody></table>
            </td></tr>,
          ])}</tbody></table></div>}
    </section>
    <MucMoi miens={miens} say={setMsg} />
  </>;
}
