'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const mLabel = m => m.split('-').reverse().join('/');
const LOAI = ['CTKM', 'Ontop', 'CT nền', 'CTTL', 'CTTB', 'CT khác', 'Shop sỉ', 'Sampling'];
const tenLoai = l => l === 'CTTB' ? 'Shop sữa' : l;
const QG = 'Toàn quốc';

function useData(action, thang) {
  const [d, setD] = useState(null), [err, setErr] = useState('');
  useEffect(() => { setD(null); setErr(''); api(action, { thang }).then(setD).catch(e => setErr(e.message)); }, [action, thang]);
  return [d, err];
}
function Bar({ cp, ns }) {
  if (!(ns > 0)) return <span className="small">—</span>;
  const p = cp / ns, c = p >= 1 ? '#F2A7B5' : p >= 0.8 ? '#F5D77A' : '#9ED9BF';
  return <div style={{ minWidth: 110 }}><div style={{ background: 'var(--line)', borderRadius: 99, height: 8 }}>
    <div style={{ width: Math.min(p, 1) * 100 + '%', background: c, height: 8, borderRadius: 99 }} /></div>
    <span className="small">{Math.round(p * 100)}%</span></div>;
}
const Wait = ({ err }) => <p className="small">{err ? 'Lỗi: ' + err : 'Đang tải…'}</p>;
function Money({ value, onChange }) {
  return <input type="text" inputMode="numeric" style={{ width: 140, textAlign: 'right' }}
    value={value ? money(value) : ''} onChange={e => onChange(e.target.value.replace(/\D/g, ''))} />;
}

// Nhập ngân sách tháng theo loại CT, mỗi loại chọn phạm vi riêng
export function NhapNganSach({ thang, onSaved }) {
  const [val, setVal] = useState(null);
  const [pv, setPv] = useState({}); // loại -> danh sách miền; không có = Toàn quốc
  const [miens, setMiens] = useState([]);
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const key = (l, m) => l + '|' + m;
  const apply = rows => {
    setVal(Object.fromEntries(rows.map(r => [key(r.loai, r.mien), r.so_tien])));
    const o = {};
    rows.filter(r => r.mien !== QG).forEach(r => (o[r.loai] = o[r.loai] || []).push(r.mien));
    setPv(o);
  };
  useEffect(() => { api('npp.vung').then(a => setMiens([...new Set(a.map(x => x.mien).filter(Boolean))])).catch(e => setMsg(e.message)); }, []);
  useEffect(() => {
    let live = true;
    setVal(null); setMsg('');
    api('nsloai.get', { thang }).then(r => { if (live) { apply(r); setShow(!r.length); } }).catch(e => setMsg(e.message));
    return () => { live = false; };
  }, [thang]);

  async function copyPrev() {
    const [y, m] = thang.split('-').map(Number);
    const prev = m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0');
    try {
      const rows = await api('nsloai.get', { thang: prev });
      if (!rows.length) return setMsg('Tháng ' + mLabel(prev) + ' chưa có ngân sách.');
      apply(rows); setMsg('Đã chép, bấm Lưu để giữ lại.');
    } catch (e) { setMsg('Lỗi: ' + e.message); }
  }
  async function save() {
    const trong = LOAI.find(l => pv[l] && !pv[l].length);
    if (trong) return setMsg(tenLoai(trong) + ': chưa chọn miền nào.');
    setBusy(true);
    const rows = LOAI.flatMap(l => (pv[l] || [QG]).map(m => ({ loai: l, mien: m, so_tien: val[key(l, m)] })));
    try { await api('nsloai.save', { thang, rows }); setMsg('Đã lưu ngân sách tháng ' + mLabel(thang) + '.'); if (onSaved) onSaved(); }
    catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy(false);
  }
  const all = [...new Set(miens.concat(...Object.values(pv)))];
  const o = (l, m) => <Money value={val[key(l, m)]} onChange={v => setVal({ ...val, [key(l, m)]: v })} />;
  return <section className="panel" style={{ marginBottom: 16 }}>
    <div className="row" style={{ justifyContent: 'space-between' }}>
      <h2>Ngân sách tháng {mLabel(thang)}</h2>
      <button className="btn ghost" onClick={() => setShow(!show)}>{show ? 'Thu gọn' : 'Nhập / sửa ngân sách'}</button>
    </div>
    {msg && <div className="msg">{msg}</div>}
    {show && (!val ? <p className="small">Đang tải…</p> : <>
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Loại CT</th><th>Phạm vi</th><th>Ngân sách</th></tr></thead>
        <tbody>{LOAI.map(l => <tr key={l}>
          <td>{tenLoai(l)}</td>
          <td><select value={pv[l] ? 'mien' : 'qg'} onChange={e => setPv({ ...pv, [l]: e.target.value === 'mien' ? [] : undefined })}>
            <option value="qg">Toàn quốc</option><option value="mien">Theo miền</option></select></td>
          <td>{!pv[l] ? o(l, QG) : <>
            <div className="line">{all.map(m => <label key={m}><input type="checkbox" checked={pv[l].includes(m)}
              onChange={() => setPv({ ...pv, [l]: pv[l].includes(m) ? pv[l].filter(x => x !== m) : [...pv[l], m] })} /> {m}</label>)}</div>
            {pv[l].map(m => <div className="line" key={m}>{m} {o(l, m)}</div>)}
          </>}</td>
        </tr>)}</tbody>
      </table></div>
      <div className="row"><button className="btn" disabled={busy} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu ngân sách'}</button>
        <button className="btn ghost" disabled={busy} onClick={copyPrev}>Chép tháng trước</button></div>
    </>)}
  </section>;
}

// Chi phí nhập tay (tạm tính, chốt, bổ sung) theo mã CT
function ChiPhiTay({ thang, onSaved }) {
  const [items, setItems] = useState(null);
  const [cts, setCts] = useState([]);
  const [miens, setMiens] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    setItems(null); setMsg('');
    Promise.all([api('nhom.cplist', { thang }), api('caidat.list'), api('npp.mien')])
      .then(([a, b, c]) => { if (live) { setItems(a); setCts(b); setMiens(c); } })
      .catch(e => live && setMsg('Lỗi tải chi phí tay: ' + e.message));
    return () => { live = false; };
  }, [thang]);

  const ten = Object.fromEntries(cts.map(c => [c.ma_ct, c.ten_viet_tat || '']));
  const codes = [...new Set([...cts.map(c => c.ma_ct), ...(items || []).map(c => c.ma_ct).filter(Boolean)])];
  const upd = (i, k, v) => setItems(items.map((c, j) => j === i ? { ...c, [k]: v } : c));
  const add = () => setItems([...items, { id: '', tb_id: '', ma_ct: '', loai: 'tam', mien: '', tu_ngay: '', den_ngay: '', thang, so_tien: '', ghi_chu: '' }]);
  async function save() {
    if (items.some(c => !c.ma_ct || c.so_tien === '')) return setMsg('Mỗi khoản cần có mã CT và số tiền.');
    setBusy(true); setMsg('');
    try {
      await api('nhom.cpsave', { thang, items });
      setItems(await api('nhom.cplist', { thang }));
      setMsg('Đã lưu chi phí tay.'); onSaved();
    } catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy(false);
  }
  return <section className="panel" style={{ marginTop: 16 }}>
    <h2>Chi phí nhập tay tháng {mLabel(thang)}</h2>
    <p className="small">"Chốt" thay thế các khoản "Tạm tính" cùng mã CT và tháng. "Bổ sung" luôn được cộng thêm. Số âm được dùng để giảm trừ.</p>
    {msg && <div className="msg">{msg}</div>}
    {!items ? <p className="small">{msg ? '' : 'Đang tải…'}</p> : <>
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Chương trình</th><th>Loại</th><th>Miền</th><th>Số tiền</th><th>Ghi chú</th><th /></tr></thead>
        <tbody>
          {items.length === 0 && <tr><td colSpan={6} className="small">Chưa có khoản nào.</td></tr>}
          {items.map((c, i) => <tr key={c.id || i}>
            <td><select value={c.ma_ct} onChange={e => upd(i, 'ma_ct', e.target.value)}><option value="">Chọn mã CT</option>
              {codes.map(m => <option key={m} value={m}>{ten[m] ? ten[m] + ' (' + m + ')' : m}</option>)}</select></td>
            <td><select value={c.loai} onChange={e => upd(i, 'loai', e.target.value)}>
              <option value="tam">Tạm tính</option><option value="chot">Chốt</option><option value="bs">Bổ sung</option></select></td>
            <td><select value={c.mien} onChange={e => upd(i, 'mien', e.target.value)}><option value="">Không</option>{miens.map(m => <option key={m}>{m}</option>)}</select></td>
            <td><input type="number" style={{ width: 140 }} value={c.so_tien} onChange={e => upd(i, 'so_tien', e.target.value)} />
              <div className="small">{c.so_tien !== '' ? money(c.so_tien) : ''}</div></td>
            <td><input type="text" value={c.ghi_chu} onChange={e => upd(i, 'ghi_chu', e.target.value)} /></td>
            <td><button className="link" onClick={() => setItems(items.filter((_, j) => j !== i))}>Xóa</button></td>
          </tr>)}
        </tbody></table></div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn ghost" disabled={busy} onClick={add}>Thêm khoản</button>
        <button className="btn" disabled={busy} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu chi phí'}</button>
      </div>
    </>}
  </section>;
}

// Chi phí và ngân sách theo loại CT (không theo thông báo)
export function ChiPhiView({ thang }) {
  const [d, setD] = useState(null), [err, setErr] = useState('');
  const [open, setOpen] = useState('');
  const [lan, setLan] = useState(0);
  useEffect(() => {
    let live = true;
    setD(null); setErr('');
    api('tiendo.loai', { thang }).then(r => live && setD(r)).catch(e => live && setErr(e.message));
    return () => { live = false; };
  }, [thang, lan]);

  const list = d?.loais || [];
  const over = list.filter(t => t.ns_lk > 0 && t.cp_lk >= t.ns_lk);
  const near = list.filter(t => t.ns_lk > 0 && t.cp_lk >= t.ns_lk * 0.8 && t.cp_lk < t.ns_lk);
  const sum = k => list.reduce((s, t) => s + (t[k] || 0), 0);
  return <>
    <NhapNganSach thang={thang} onSaved={() => setLan(n => n + 1)} />
    {!d ? <Wait err={err} /> : <>
      <div className="grid">
        <div className="alert" style={{ background: 'var(--rose)' }}><b>{over.length}</b>Loại CT vượt ngân sách lũy kế</div>
        <div className="alert" style={{ background: 'var(--butter)' }}><b>{near.length}</b>Loại CT sắp vượt (từ 80%)</div>
      </div>
      <p className="small">Lũy kế tính từ tháng {mLabel(d.tu)} đến tháng {mLabel(thang)}. Bấm vào một dòng để xem theo mã CT và theo miền.</p>
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Loại CT</th><th>Ngân sách tháng</th><th>Chi phí tháng</th><th>% tháng</th><th>Ngân sách lũy kế</th><th>Chi phí lũy kế</th><th>% lũy kế</th></tr></thead>
        <tbody>{list.length === 0 && <tr><td colSpan={7} className="small">Chưa có ngân sách hoặc chi phí.</td></tr>}
          {list.map(t => [
            <tr key={t.loai} style={{ cursor: 'pointer' }} onClick={() => setOpen(open === t.loai ? '' : t.loai)}>
              <td>{open === t.loai ? '▾' : '▸'} {tenLoai(t.loai)}</td><td>{money(t.ns_thang)}</td><td>{money(t.cp_thang)}</td>
              <td><Bar cp={t.cp_thang} ns={t.ns_thang} /></td><td>{money(t.ns_lk)}</td><td>{money(t.cp_lk)}</td><td><Bar cp={t.cp_lk} ns={t.ns_lk} /></td></tr>,
            open === t.loai && <tr key={t.loai + 'x'}><td colSpan={7} style={{ background: '#FAF9FE' }}>
              <b>Theo mã CT</b>
              <table><thead><tr><th>Mã CT</th><th>Chi phí tháng</th><th>Chi phí lũy kế</th></tr></thead>
                <tbody>{t.ct.map(c => <tr key={c.ma_ct}><td>{c.ma_ct}</td><td>{money(c.thang)}</td><td>{money(c.lk)}</td></tr>)}</tbody></table>
              <b>Theo miền (lũy kế)</b>
              <table><thead><tr><th>Miền</th><th>Ngân sách</th><th>Chi phí</th><th>%</th></tr></thead>
                <tbody>{t.mien.map(r => <tr key={r.mien}><td>{r.mien}</td><td>{money(r.ns)}</td><td>{money(r.cp)}</td><td><Bar cp={r.cp} ns={r.ns} /></td></tr>)}</tbody></table>
            </td></tr>,
          ])}
          {list.length > 0 && <tr><td><b>Tổng</b></td><td><b>{money(sum('ns_thang'))}</b></td><td><b>{money(sum('cp_thang'))}</b></td><td><Bar cp={sum('cp_thang')} ns={sum('ns_thang')} /></td>
            <td><b>{money(sum('ns_lk'))}</b></td><td><b>{money(sum('cp_lk'))}</b></td><td><Bar cp={sum('cp_lk')} ns={sum('ns_lk')} /></td></tr>}
        </tbody></table></div>
    </>}
    <ChiPhiTay thang={thang} onSaved={() => setLan(n => n + 1)} />
  </>;
}

// Tab "Suất theo mã CT" đã bỏ. Giữ lại hàm rỗng để các file cũ lỡ còn import thì không bị lỗi build.
export function SuatView() { return null; }

export function ThuongView({ thang }) {
  const [d, err] = useData('tiendo.thuong', thang);
  if (!d) return <Wait err={err} />;
  const byCT = {}; (d.thang || []).forEach(r => (byCT[r.ma_ct] = byCT[r.ma_ct] || []).push(r));
  return <>
    {Object.keys(byCT).length === 0 && <p className="small">Chưa có kết quả thưởng tháng này. Cần cài đặt CTTL "Theo hệ thống" và up file 2.2.</p>}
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
