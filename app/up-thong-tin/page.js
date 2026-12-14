'use client';
import { useEffect, useState } from 'react';
import './up.css';
import { api } from '../../lib/api';
import { readSheet, mapRows, exportXlsx, NPP_SPEC, SP_SPEC } from '../../lib/excel';

const fmt = n => Number(n || 0).toLocaleString('en-US');
const thisMonth = () => new Date().toISOString().slice(0, 7);
const monthLabel = m => m.split('-').reverse().join('/');

function UploadCard({ title, color, spec, count, extra, onSave, onExport }) {
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setMsg('');
    try { setRes(mapRows(await readSheet(f), spec)); }
    catch (err) { setRes(null); setMsg(err.message); }
  }
  async function save() {
    setBusy(true);
    try { setMsg(await onSave(res.valid)); setRes(null); }
    catch (err) { setMsg('Lỗi: ' + err.message); }
    setBusy(false);
  }
  async function exp() {
    setBusy(true);
    try { await onExport(); } catch (err) { setMsg('Lỗi: ' + err.message); }
    setBusy(false);
  }

  return (
    <section className="up-card">
      <div className="up-head" style={{ background: color }}><h2>{title}</h2><span>{count}</span></div>
      <div className="up-body">
        {extra}
        <label className="drop"><input type="file" accept=".xlsx,.xls,.csv" onChange={pick} />Chọn file Excel hoặc CSV</label>
        {res && <>
          <p className="up-sum">
            <span className="ok">{fmt(res.valid.length)} dòng hợp lệ</span>
            {res.errors.length > 0 && <span className="bad">{fmt(res.errors.length)} dòng lỗi</span>}
          </p>
          {res.errors.length > 0 && <ul className="errs">
            {res.errors.slice(0, 20).map(e => <li key={e.row}>Dòng {e.row}: {e.why}</li>)}
          </ul>}
          <div className="scroll"><table>
            <thead><tr>{spec.map(s => <th key={s.key}>{s.label}</th>)}</tr></thead>
            <tbody>{res.valid.slice(0, 5).map((r, i) =>
              <tr key={i}>{spec.map(s => <td key={s.key}>{s.num ? fmt(r[s.key]) : r[s.key]}</td>)}</tr>)}</tbody>
          </table></div>
        </>}
        {msg && <div className="msg">{msg}</div>}
        <div className="row">
          <button className="btn" disabled={!res || !res.valid.length || busy} onClick={save}>Lưu</button>
          <button className="btn ghost" disabled={busy} onClick={exp}>Xuất Excel</button>
        </div>
      </div>
    </section>
  );
}

export default function Page() {
  const [thang, setThang] = useState(thisMonth());
  const [replace, setReplace] = useState(false);
  const [sum, setSum] = useState(null);
  const [err, setErr] = useState('');

  const load = () => api('upload.summary', { thang }).then(setSum).catch(e => setErr(e.message));
  useEffect(() => { setSum(null); load(); }, [thang]);

  async function saveNpp(rows) {
    if (replace && !confirm('Thay thế TOÀN BỘ danh sách NPP của tháng ' + monthLabel(thang) + ' bằng file này?')) return 'Đã hủy, chưa lưu gì.';
    const r = await api('npp.save', { thang, rows, replace });
    load();
    return 'Đã lưu. Tháng ' + monthLabel(thang) + ' có ' + fmt(r.total) + ' NPP.';
  }
  async function saveSp(rows) {
    let r = await api('sanpham.save', { thang, rows });
    if (r.exists) {
      if (!confirm('Tháng ' + monthLabel(thang) + ' đã có dữ liệu. Ghi đè?')) return 'Đã hủy, chưa lưu gì.';
      r = await api('sanpham.save', { thang, rows, overwrite: true });
    }
    load();
    return 'Đã lưu ' + fmt(r.saved) + ' sản phẩm cho tháng ' + monthLabel(thang) + '.';
  }

  const nppCount = !sum ? '…'
    : 'Tháng ' + monthLabel(thang) + ' có ' + fmt(sum.npp) + ' NPP' +
      (sum.npp_from && sum.npp_from !== thang ? ' (lấy từ tháng ' + monthLabel(sum.npp_from) + ', chưa up riêng)' : '');

  return (
    <>
      <div className="hero" style={{ background: 'var(--butter)' }}>
        <h1>Up thông tin</h1>
        <p>Danh sách NPP và giá sản phẩm, lưu riêng theo từng tháng. Tên cột không phân biệt hoa thường hay dấu.</p>
      </div>
      {err && <div className="msg" style={{ marginBottom: 16 }}>Chưa kết nối được dữ liệu: {err}</div>}
      <div className="row" style={{ marginBottom: 16, alignItems: 'center' }}>
        <label className="field">Tháng áp dụng <input type="month" value={thang} onChange={e => e.target.value && setThang(e.target.value)} /></label>
        <span className="small">Chọn tháng trước khi up. Tháng chưa up danh sách NPP sẽ dùng danh sách của tháng gần nhất trước đó.</span>
      </div>
      <div className="up-wrap">
        <UploadCard title="Danh sách NPP" color="var(--sky)" spec={NPP_SPEC}
          count={nppCount}
          extra={<label className="field"><input type="checkbox" checked={replace} onChange={e => setReplace(e.target.checked)} />Thay thế toàn bộ danh sách của tháng này</label>}
          onSave={saveNpp}
          onExport={async () => exportXlsx('danh-sach-npp-' + thang + '.xlsx', NPP_SPEC, await api('npp.list', { thang }))} />
        <UploadCard title="Sản phẩm và giá thùng" color="var(--peach)" spec={SP_SPEC}
          count={sum ? 'Tháng ' + monthLabel(thang) + ' có ' + fmt(sum.sp) + ' sản phẩm' : '…'}
          onSave={saveSp}
          onExport={async () => exportXlsx('san-pham-' + thang + '.xlsx', SP_SPEC, await api('sanpham.list', { thang }))} />
      </div>
    </>
  );
}
