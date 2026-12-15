'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import '../cd.css';
import { api } from '../../../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const today = () => new Date().toISOString().slice(0, 10);
const mLabel = m => m.split('-').reverse().join('/');
const dLabel = d => d ? d.split('-').reverse().join('/') : '';
const LOAI_CP = [['tam', 'Tạm tính'], ['chot', 'Chốt'], ['bs', 'Bổ sung']];
function months(a, b) {
  if (!a || !b || a > b) return [];
  const out = []; let [y, m] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number);
  while (y < y2 || (y === y2 && m <= m2)) { out.push(y + '-' + String(m).padStart(2, '0')); if (++m > 12) { m = 1; y++; } }
  return out;
}
function status(t) {
  const d = today();
  if (t.tu_ngay > d) return ['Chưa chạy', 'var(--sky)'];
  if (t.den_ngay < d) return ['Đã kết thúc', 'var(--lav)'];
  return ['Đang chạy', 'var(--mint)'];
}
const pctOf = t => t.ngan_sach > 0 ? (t.chi_phi_tay + t.chi_phi_ht) / t.ngan_sach : null;
const barColor = p => p >= 1 ? '#F2A7B5' : p >= 0.8 ? '#F5D77A' : '#9ED9BF';
const EMPTY = { id: '', so_tb: '', ten: '', noi_dung: '', hinh_thuc: '', tu_ngay: '', den_ngay: '', goc_id: '', maStr: '', mode: 'vnd', chuan: '', cells: {}, gts: {} };

function Bar({ p }) {
  if (p == null) return null;
  return <><div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
    <div style={{ width: Math.min(p, 1) * 100 + '%', background: barColor(p), height: 8, borderRadius: 99 }} /></div>
    <span className="small">{Math.round(p * 100)}%</span></>;
}

function Modal({ title, onClose, children }) {
  return <div style={{ position: 'fixed', inset: 0, background: '#2E2A4733', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '40px 16px', overflow: 'auto', zIndex: 20 }}>
    <div className="panel" style={{ width: '100%', maxWidth: 1040 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><h2>{title}</h2><button className="btn ghost" onClick={onClose}>Đóng</button></div>
      {children}
    </div>
  </div>;
}

function TBForm({ init, goc, miens, onDone, onClose }) {
  const [f, setF] = useState(init);
  const [msg, setMsg] = useState('');
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const codes = (goc ? goc.ma_ct : f.maStr.split(/[,\s;]+/)).map(s => s.trim()).filter(Boolean);
  const ms = months(f.tu_ngay.slice(0, 7), f.den_ngay.slice(0, 7));
  const cols = miens.length ? miens : ['Chưa chia miền'];
  const val = (m, c) => f.cells[m + '|' + c] || '';
  const vnd = (m, c) => f.mode === 'vnd' ? Number(val(m, c)) || 0 : (Number(val(m, c)) || 0) * (f.gts[m] || 0);

  useEffect(() => {
    if (f.mode !== 'suat' || !f.chuan || !ms.length) return;
    api('ngansach.suat', { ma_ct: f.chuan, months: ms }).then(g => {
      set('gts', g);
      setMsg(Object.values(g).some(v => v == null) ? 'Mã CT này tặng hoặc thưởng theo %, không quy đổi được. Hãy nhập VNĐ.' : '');
    }).catch(e => setMsg(e.message));
  }, [f.mode, f.chuan, f.tu_ngay, f.den_ngay]);

  async function save() {
    const ngansach = [];
    ms.forEach(m => cols.forEach(c => {
      const v = val(m, c); if (v === '') return;
      ngansach.push(f.mode === 'vnd'
        ? { thang: m, mien: c, so_tien: Number(v), so_suat: '', gia_tri_suat: '', ma_ct_chuan: '' }
        : { thang: m, mien: c, so_tien: Math.round(Number(v) * (f.gts[m] || 0)), so_suat: Number(v), gia_tri_suat: f.gts[m] || 0, ma_ct_chuan: f.chuan });
    }));
    const tb = { id: f.id, so_tb: f.so_tb.trim(), ten: f.ten, noi_dung: f.noi_dung, hinh_thuc: f.hinh_thuc, tu_ngay: f.tu_ngay, den_ngay: f.den_ngay, goc_id: f.goc_id };
    try { await api('thongbao.save', { tb, ma_ct: goc ? [] : codes, ngansach }); onDone(); }
    catch (e) { setMsg('Lỗi: ' + e.message); }
  }

  return <>
    {msg && <div className="msg">{msg}</div>}
    {goc && <p className="small">Điều chỉnh cho thông báo {goc.so_tb}. Ngân sách nhập ở đây được cộng vào thông báo gốc, nhập số âm để giảm.</p>}
    <div className="f2">
      <label className="f"><span>Số thông báo</span><input type="text" value={f.so_tb} onChange={e => set('so_tb', e.target.value)} /></label>
      <label className="f"><span>Tên chương trình</span><input type="text" value={f.ten} onChange={e => set('ten', e.target.value)} /></label>
      <label className="f"><span>Hình thức khuyến mãi</span><input type="text" value={f.hinh_thuc} onChange={e => set('hinh_thuc', e.target.value)} /></label>
      {!goc && <label className="f"><span>Mã CT (cách nhau bằng dấu phẩy)</span><input type="text" value={f.maStr} onChange={e => set('maStr', e.target.value)} /></label>}
      <label className="f"><span>Từ ngày</span><input type="date" value={f.tu_ngay} onChange={e => set('tu_ngay', e.target.value)} /></label>
      <label className="f"><span>Đến ngày</span><input type="date" value={f.den_ngay} onChange={e => set('den_ngay', e.target.value)} /></label>
    </div>
    <label className="f"><span>Nội dung cơ bản</span><textarea rows={2} value={f.noi_dung} onChange={e => set('noi_dung', e.target.value)} style={{ font: 'inherit', padding: 8, border: '1px solid var(--line)', borderRadius: 10 }} /></label>

    <div className="rule">
      <h3>Ngân sách A&P theo tháng và miền</h3>
      <div className="line">
        <label><input type="radio" checked={f.mode === 'vnd'} onChange={() => set('mode', 'vnd')} /> Nhập VNĐ</label>
        <label><input type="radio" checked={f.mode === 'suat'} onChange={() => set('mode', 'suat')} /> Nhập số suất</label>
        {f.mode === 'suat' && <select value={f.chuan} onChange={e => set('chuan', e.target.value)}>
          <option value="">Chọn mã CT chuẩn quy đổi</option>{codes.map(c => <option key={c}>{c}</option>)}</select>}
      </div>
      {!ms.length ? <p className="small">Chọn thời gian chạy để hiện bảng ngân sách.</p> :
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Tháng</th>{f.mode === 'suat' && <th>1 suất</th>}{cols.map(c => <th key={c}>{c}</th>)}<th>Tổng VNĐ</th></tr></thead>
          <tbody>
            {ms.map(m => <tr key={m}><td>{mLabel(m)}</td>
              {f.mode === 'suat' && <td>{f.gts[m] == null ? '—' : money(f.gts[m])}</td>}
              {cols.map(c => <td key={c}><input type="number" style={{ width: 120 }} value={val(m, c)}
                onChange={e => set('cells', { ...f.cells, [m + '|' + c]: e.target.value })} /></td>)}
              <td><b>{money(cols.reduce((s, c) => s + vnd(m, c), 0))}</b></td></tr>)}
            <tr><td><b>Tổng</b></td>{f.mode === 'suat' && <td />}
              {cols.map(c => <td key={c}><b>{money(ms.reduce((s, m) => s + vnd(m, c), 0))}</b>
                {f.mode === 'suat' && <div className="small">{qty(ms.reduce((s, m) => s + (Number(val(m, c)) || 0), 0))} suất</div>}</td>)}
              <td><b>{money(ms.reduce((s, m) => s + cols.reduce((t, c) => t + vnd(m, c), 0), 0))}</b></td></tr>
          </tbody></table></div>}
    </div>
    <div className="row"><button className="btn" onClick={save}>Lưu thông báo</button><button className="btn ghost" onClick={onClose}>Hủy</button></div>
  </>;
}

function MonthSummary({ tb }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { api('chiphi.thang', { tb_id: tb.id }).then(setRows).catch(() => setRows([])); }, []);
  if (!rows) return <p className="small">Đang tải bảng tổng hợp…</p>;
  if (!rows.length) return null;
  const T = k => rows.reduce((s, r) => s + r[k], 0);
  return <div className="rule">
    <h3>Tổng hợp theo tháng (theo dữ liệu đã lưu)</h3>
    <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Tháng</th><th>Ngân sách</th><th>Chi phí hệ thống</th><th>Tạm tính</th><th>Chốt</th><th>Bổ sung</th><th>Tổng chi phí</th><th>%</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.thang}><td>{mLabel(r.thang)}</td><td>{money(r.ns)}</td><td>{money(r.ht)}</td><td>{money(r.tam)}</td>
        <td>{money(r.chot)}</td><td>{money(r.bs)}</td><td><b>{money(r.tong)}</b></td><td style={{ minWidth: 100 }}><Bar p={r.ns > 0 ? r.tong / r.ns : null} /></td></tr>)}
        <tr><td><b>Tổng</b></td><td><b>{money(T('ns'))}</b></td><td><b>{money(T('ht'))}</b></td><td><b>{money(T('tam'))}</b></td>
          <td><b>{money(T('chot'))}</b></td><td><b>{money(T('bs'))}</b></td><td><b>{money(T('tong'))}</b></td><td><Bar p={T('ns') > 0 ? T('tong') / T('ns') : null} /></td></tr>
      </tbody></table></div>
  </div>;
}

function CostForm({ tb, miens, onDone }) {
  const [items, setItems] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('chiphi.list', { tb_id: tb.id }).then(setItems).catch(e => setMsg(e.message)); }, []);
  const upd = (i, k, v) => setItems(items.map((c, j) => j !== i ? c : { ...c, [k]: v, ...(k === 'den_ngay' && v ? { thang: v.slice(0, 7) } : {}) }));
  const add = () => setItems([...items, { id: '', ma_ct: '', loai: 'tam', mien: '', tu_ngay: '', den_ngay: '', thang: '', so_tien: '', ghi_chu: '' }]);
  async function save() {
    if (items.some(c => !c.thang || c.so_tien === '')) return setMsg('Mỗi khoản cần có tháng tính và số tiền (khoản chốt được nhập 0).');
    try { await api('chiphi.save', { tb_id: tb.id, items }); onDone(); } catch (e) { setMsg('Lỗi: ' + e.message); }
  }
  if (!items) return <p className="small">Đang tải…</p>;
  return <>
    {msg && <div className="msg">{msg}</div>}
    <MonthSummary tb={tb} />
    <p className="small">Khoản "Chốt" thay thế các khoản "Tạm tính" cùng mã CT và tháng. "Bổ sung" luôn được cộng thêm.</p>
    <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Mã CT</th><th>Loại</th><th>Miền</th><th>Từ ngày</th><th>Đến ngày</th><th>Tính vào tháng</th><th>Số tiền</th><th>Ghi chú</th><th /></tr></thead>
      <tbody>{items.length === 0 && <tr><td colSpan={9} className="small">Chưa có khoản nào. Bấm “Thêm khoản”.</td></tr>}
        {items.map((c, i) => <tr key={i}>
        <td><select value={c.ma_ct} onChange={e => upd(i, 'ma_ct', e.target.value)}><option value="">Không</option>{tb.ma_ct.map(m => <option key={m}>{m}</option>)}</select></td>
        <td><select value={c.loai} onChange={e => upd(i, 'loai', e.target.value)}>{LOAI_CP.map(l => <option key={l[0]} value={l[0]}>{l[1]}</option>)}</select></td>
        <td><select value={c.mien} onChange={e => upd(i, 'mien', e.target.value)}><option value="">Không</option>{miens.map(m => <option key={m}>{m}</option>)}</select></td>
        <td><input type="date" value={c.tu_ngay} onChange={e => upd(i, 'tu_ngay', e.target.value)} /></td>
        <td><input type="date" value={c.den_ngay} onChange={e => upd(i, 'den_ngay', e.target.value)} /></td>
        <td><input type="month" value={c.thang} onChange={e => upd(i, 'thang', e.target.value)} /></td>
        <td><input type="number" style={{ width: 130 }} value={c.so_tien} onChange={e => upd(i, 'so_tien', e.target.value)} /></td>
        <td><input type="text" value={c.ghi_chu} onChange={e => upd(i, 'ghi_chu', e.target.value)} /></td>
        <td><button className="link" onClick={() => setItems(items.filter((_, j) => j !== i))}>Xóa</button></td>
      </tr>)}</tbody></table></div>
    <div className="row" style={{ marginTop: 12 }}><button className="btn ghost" onClick={add}>Thêm khoản</button><button className="btn" onClick={save}>Lưu chi phí</button></div>
  </>;
}

export default function ThongBaoPage() {
  const [list, setList] = useState([]);
  const [miens, setMiens] = useState([]);
  const [pdfs, setPdfs] = useState({});
  const [cts, setCts] = useState([]);
  const [asg, setAsg] = useState({ ma_ct: '', tb_id: '' });
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [q, setQ] = useState('');
  const [st, setSt] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [modal, setModal] = useState(null);

  const load = () => Promise.all([api('thongbao.list'), api('npp.mien'), api('pdf.counts'), api('caidat.list')])
    .then(([a, b, c, e]) => { setList(a); setMiens(b); setPdfs(c); setCts(e); }).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  const done = () => { setModal(null); load(); };

  async function openEdit(t, goc) {
    if (!t) return setModal({ kind: 'tb', init: goc ? { ...EMPTY, goc_id: goc.id, tu_ngay: goc.tu_ngay, den_ngay: goc.den_ngay } : EMPTY, goc });
    const d = await api('thongbao.get', { id: t.id });
    const cells = {}; let mode = 'vnd', chuan = '';
    d.ngansach.forEach(n => { if (n.so_suat !== '') { mode = 'suat'; chuan = n.ma_ct_chuan; } cells[n.thang + '|' + n.mien] = n.so_suat !== '' ? n.so_suat : n.so_tien; });
    setModal({ kind: 'tb', goc, init: { ...EMPTY, ...d.tb, maStr: d.ma_ct.join(', '), mode, chuan, cells } });
  }
  async function hide(t) { await api('thongbao.hide', { id: t.id, an: !t.an }); load(); }
  async function assign() {
    if (!asg.ma_ct || !asg.tb_id) return setNote('Hãy chọn mã CT và thông báo.');
    try { await api('thongbao.assign', asg); setNote('Đã gán ' + asg.ma_ct + ' vào thông báo.'); setAsg({ ma_ct: '', tb_id: '' }); load(); }
    catch (e) { setNote('Lỗi: ' + e.message); }
  }

  const owner = {};
  list.forEach(t => t.ma_ct.forEach(m => owner[m] = t.so_tb));
  const goc = list.filter(t => !t.goc_id && (showHidden || !t.an)).sort((a, b) => a.tao_luc < b.tao_luc ? 1 : -1);
  const shown = goc.filter(t => (!st || status(t)[0] === st) &&
    (t.so_tb + ' ' + t.ten + ' ' + t.ma_ct.join(' ')).toLowerCase().includes(q.toLowerCase()));
  const active = list.filter(t => !t.goc_id && !t.an);
  const over = active.filter(t => pctOf(t) >= 1);
  const near = active.filter(t => pctOf(t) >= 0.8 && pctOf(t) < 1);
  const late = active.filter(t => t.den_ngay < today() && !t.da_chot && t.co_tay);

  const Row = ({ t, child, g }) => {
    const [sName, sColor] = status(t), cost = t.chi_phi_tay + t.chi_phi_ht;
    return <tr style={{ opacity: t.an ? 0.5 : 1 }}>
      <td style={{ paddingLeft: child ? 34 : 12 }}>{child ? '↳ ' : ''}{t.so_tb}</td>
      <td><b>{t.ten}</b><div className="small">{(t.noi_dung || '').slice(0, 70)}</div></td>
      <td>{t.hinh_thuc}</td>
      <td>{dLabel(t.tu_ngay)} - {dLabel(t.den_ngay)}<div><span className="tag" style={{ background: sColor }}>{sName}</span></div></td>
      <td>{t.ma_ct.map(m => <span key={m} className="tag" style={{ background: t.chua_cai.includes(m) ? 'var(--butter)' : 'var(--lav)', marginRight: 4 }}>{m}</span>)}</td>
      <td>{child ? (t.ns_rieng >= 0 ? '+' : '') + money(t.ns_rieng) : money(t.ngan_sach)}</td>
      <td>{child ? '' : money(cost)}</td>
      <td style={{ minWidth: 110 }}>{!child && <Bar p={pctOf(t)} />}</td>
      <td><Link href={'/tai-lieu#' + t.id} className="tag" style={{ textDecoration: 'none', color: 'var(--ink)', background: pdfs[t.id] ? 'var(--rose)' : 'var(--lav)' }}>{pdfs[t.id] || 0}</Link></td>
      <td style={{ whiteSpace: 'nowrap' }}>
        <button className="link" onClick={() => openEdit(t, g)}>Sửa</button>
        <Link className="link" href={'/tai-lieu#' + t.id}>PDF</Link>
        {!child && <><button className="link" onClick={() => openEdit(null, t)}>Điều chỉnh</button>
          <button className="link" onClick={() => setModal({ kind: 'cp', tb: t })}>Chi phí</button>
          <button className="link" onClick={() => hide(t)}>{t.an ? 'Khôi phục' : 'Ẩn'}</button></>}
      </td></tr>;
  };

  return <>
    <div className="hero" style={{ background: 'var(--peach)' }}>
      <h1>Thông báo, ngân sách, vùng miền</h1>
      <p>Tạo thông báo, nhập ngân sách theo tháng và miền, gán mã CT, nhập chi phí tay và quản lý PDF.</p>
    </div>
    {err && <div className="msg">Chưa kết nối được dữ liệu: {err}</div>}
    <div className="grid">
      <div className="alert" style={{ background: 'var(--rose)' }}><b>{over.length}</b>Vượt ngân sách{over.length > 0 && <div className="small">{over.map(t => t.so_tb).join(', ')}</div>}</div>
      <div className="alert" style={{ background: 'var(--butter)' }}><b>{near.length}</b>Sắp vượt (từ 80%){near.length > 0 && <div className="small">{near.map(t => t.so_tb).join(', ')}</div>}</div>
      <div className="alert" style={{ background: 'var(--peach)' }}><b>{late.length}</b>Quá hạn chưa quyết toán{late.length > 0 && <div className="small">{late.map(t => t.so_tb).join(', ')}</div>}</div>
    </div>

    <section className="panel" style={{ marginBottom: 14 }}>
      <h2>Gán mã CT vào thông báo</h2>
      {note && <div className="msg">{note}</div>}
      <div className="row" style={{ alignItems: 'center' }}>
        <select value={asg.ma_ct} onChange={e => setAsg({ ...asg, ma_ct: e.target.value })}>
          <option value="">Chọn mã CT đã cài đặt</option>
          {cts.map(c => <option key={c.ma_ct} value={c.ma_ct}>{c.ma_ct}{c.ten_viet_tat ? ' ' + c.ten_viet_tat : ''} ({c.phan_loai}){owner[c.ma_ct] ? ' · đang ở TB ' + owner[c.ma_ct] : ''}</option>)}
        </select>
        <select value={asg.tb_id} onChange={e => setAsg({ ...asg, tb_id: e.target.value })}>
          <option value="">Chọn thông báo</option>
          {goc.map(t => <option key={t.id} value={t.id}>{t.so_tb} {t.ten}</option>)}
        </select>
        <button className="btn" onClick={assign}>Gán</button>
      </div>
      <p className="small">Mỗi mã CT chỉ thuộc một thông báo. Gán lại sẽ chuyển mã CT sang thông báo mới. Muốn thêm mã CT chưa cài đặt thì nhập ở ô Mã CT khi sửa thông báo.</p>
    </section>

    <div className="row" style={{ marginBottom: 14, alignItems: 'center' }}>
      <button className="btn" onClick={() => openEdit(null)}>Thêm thông báo</button>
      <input type="text" placeholder="Tìm số TB, tên, mã CT" value={q} onChange={e => setQ(e.target.value)} />
      <select value={st} onChange={e => setSt(e.target.value)}><option value="">Mọi trạng thái</option><option>Chưa chạy</option><option>Đang chạy</option><option>Đã kết thúc</option></select>
      <label className="small"><input type="checkbox" checked={showHidden} onChange={e => setShowHidden(e.target.checked)} /> Hiện chương trình đã ẩn</label>
    </div>
    <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>Số TB</th><th>Chương trình</th><th>Hình thức</th><th>Thời gian</th><th>Mã CT</th><th>Ngân sách</th><th>Chi phí</th><th>Tiến độ</th><th>PDF</th><th /></tr></thead>
      <tbody>
        {shown.length === 0 && <tr><td colSpan={10} className="small">Chưa có thông báo nào. Bấm “Thêm thông báo” để bắt đầu.</td></tr>}
        {shown.map(t => [<Row key={t.id} t={t} />,
          ...list.filter(c => c.goc_id === t.id).map(c => <Row key={c.id} t={c} child g={t} />)])}
      </tbody></table></div>

    {modal?.kind === 'tb' && <Modal title={modal.init.id ? 'Sửa thông báo' : modal.goc ? 'Thông báo điều chỉnh' : 'Thêm thông báo'} onClose={() => setModal(null)}>
      <TBForm init={modal.init} goc={modal.goc} miens={miens} onDone={done} onClose={() => setModal(null)} /></Modal>}
    {modal?.kind === 'cp' && <Modal title={'Chi phí: ' + modal.tb.so_tb + ' ' + modal.tb.ten} onClose={() => setModal(null)}>
      <CostForm tb={modal.tb} miens={miens} onDone={done} /></Modal>}
  </>;
}
