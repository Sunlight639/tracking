'use client';
// Đặt tại app/ngan-sach/page.js
import { useEffect, useState } from 'react';
import '../cai-dat/cd.css';
import { api } from '../../lib/api';
import { NhapNganSach } from '../../components/TienDoViews';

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
  const [data, setData] = useState(null);
  const [open, setOpen] = useState('');
  const [msg, setMsg] = useState('');
  const track = () => api('tiendo.loai', { thang }).then(setData).catch(e => setMsg(e.message));
  useEffect(() => { api('npp.vung').then(a => setMiens([...new Set(a.map(x => x.mien).filter(Boolean))])).catch(() => {}); }, []);
  useEffect(() => { setData(null); setMsg(''); track(); }, [thang]);

  return <>
    <div className="hero" style={{ background: 'var(--butter)' }}>
      <h1>Ngân sách theo loại chương trình</h1>
      <p>Đầu tháng nhập ngân sách, theo dõi chi phí tháng và lũy kế từ tháng 4.</p>
    </div>
    <label className="field">Tháng <input type="month" value={thang} onChange={e => e.target.value && setThang(e.target.value)} /></label>
    {msg && <div className="msg">{msg}</div>}
    <div style={{ marginTop: 14 }}><NhapNganSach thang={thang} onSaved={track} /></div>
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
