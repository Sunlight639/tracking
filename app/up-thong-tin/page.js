'use client';
import { useEffect, useState } from 'react';
import './up.css';
import { api } from '../../lib/api';
import { exportXlsx, NPP_SPEC, SP_SPEC } from '../../lib/excel';

const fmt = n => Number(n || 0).toLocaleString('de-DE');
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const vn = d => d ? d.split('-').reverse().join('/') : '';
const digits = v => String(v).replace(/\D/g, '');
const NPP0 = { ma_npp: '', ten_npp: '', vung: '', mien: '' };
const SP0 = { ma_sp: '', ten_sp: '', le_loc: '', le_thung: '', gia_thung: '' };
const NPP_F = [['ma_npp', 'Mã NPP'], ['ten_npp', 'Tên NPP'], ['vung', 'Vùng'], ['mien', 'Miền']];
const SP_F = [['ma_sp', 'Mã SP'], ['ten_sp', 'Tên SP'], ['le_loc', 'Lẻ/lốc'], ['le_thung', 'Lẻ/thùng'], ['gia_thung', 'Giá thùng']];

function Fields({ list, value, onChange, lock }) {
  return list.map(([k, label]) => (
    <label className="field" key={k}>{label}
      <input value={value[k]} list={'dl-' + k} disabled={lock === k}
        onChange={e => onChange({ ...value, [k]: /^(le_|gia_)/.test(k) ? digits(e.target.value) : e.target.value })} />
    </label>
  ));
}

export default function Page() {
  const [tab, setTab] = useState('npp');
  const [thang, setThang] = useState(today().slice(0, 7));
  const [npps, setNpps] = useState([]);
  const [sps, setSps] = useState([]);
  const [npp, setNpp] = useState(NPP0);
  const [sp, setSp] = useState(SP0);
  const [edit, setEdit] = useState('');
  const [act, setAct] = useState(null);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setNpps(await api('nppql.list', {}));
      setSps(await api('spql.list', { thang }));
    } catch (e) { setMsg('Lỗi: ' + e.message); }
  }
  useEffect(() => { load(); }, [thang]);

  async function run(action, data, ok, done) {
    setBusy(true); setMsg('Đang lưu…');
    try { await api(action, data); await load(); done && done(); setMsg(ok); }
    catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy(false);
  }
  const reset = () => { setEdit(''); setNpp(NPP0); setSp(SP0); setAct(null); };
  const isNpp = tab === 'npp';
  const s = q.trim().toLowerCase();
  const rows = (isNpp ? npps : sps).filter(r => Object.values(r).join(' ').toLowerCase().includes(s));
  const uniq = k => [...new Set(npps.map(r => r[k]).filter(Boolean))];

  return (
    <>
      <div className="hero" style={{ background: 'var(--butter)' }}>
        <h1>Cài đặt NPP và sản phẩm</h1>
        <p>Thêm, sửa trực tiếp trên web, không cần up file.</p>
      </div>
      {['vung', 'mien'].map(k => <datalist id={'dl-' + k} key={k}>{uniq(k).map(v => <option key={v} value={v} />)}</datalist>)}
      <div className="row" style={{ marginBottom: 16, alignItems: 'center' }}>
        <button className={isNpp ? 'btn' : 'btn ghost'} onClick={() => { setTab('npp'); reset(); }}>NPP</button>
        <button className={!isNpp ? 'btn' : 'btn ghost'} onClick={() => { setTab('sp'); reset(); }}>Sản phẩm</button>
        <label className="field">Áp dụng từ tháng <input type="month" value={thang} onChange={e => e.target.value && setThang(e.target.value)} /></label>
      </div>
      {msg && <div className="msg" style={{ marginBottom: 16 }}>{msg}</div>}

      <section className="up-card">
        <div className="up-head" style={{ background: 'var(--sky)' }}><h2>{edit ? 'Sửa ' + edit : isNpp ? 'Thêm NPP' : 'Thêm sản phẩm'}</h2></div>
        <div className="up-body">
          <div className="row">
            {isNpp ? <Fields list={NPP_F} value={npp} onChange={setNpp} lock={edit ? 'ma_npp' : ''} />
              : <Fields list={SP_F} value={sp} onChange={setSp} lock={edit ? 'ma_sp' : ''} />}
          </div>
          <div className="row">
            <button className="btn" disabled={busy} onClick={() => {
              const row = isNpp ? npp : sp;
              const key = isNpp ? 'ma_npp' : 'ma_sp';
              const code = row[key].trim();
              if (!edit && (isNpp ? npps : sps).some(r => r[key] === code)) return setMsg('Mã ' + code + ' đã có, bấm Sửa ở danh sách.');
              run(isNpp ? 'nppql.save' : 'spql.save', { thang, row: { ...row, [key]: code } }, 'Đã lưu ' + code, reset);
            }}>Lưu</button>
            {edit && <button className="btn ghost" onClick={reset}>Hủy</button>}
          </div>
        </div>
      </section>

      {act && <section className="up-card" style={{ marginTop: 16 }}>
        <div className="up-head" style={{ background: 'var(--peach)' }}>
          <h2>{act.type === 'stop' ? 'Ngưng hoạt động: ' : 'Thay NPP mới cho: '}{act.old.ma_npp} {act.old.ten_npp}</h2>
        </div>
        <div className="up-body">
          <div className="row">
            {act.type === 'replace' && <Fields list={NPP_F} value={act.moi} onChange={moi => setAct({ ...act, moi })} />}
            <label className="field">Ngày <input type="date" value={act.ngay} onChange={e => setAct({ ...act, ngay: e.target.value })} /></label>
          </div>
          <div className="row">
            <button className="btn" disabled={busy || !act.ngay} onClick={() => act.type === 'stop'
              ? run('nppql.stopsave', { ma_npp: act.old.ma_npp, ngay: act.ngay }, 'Đã ngưng ' + act.old.ma_npp, reset)
              : run('nppql.replacesave', { cu: act.old.ma_npp, moi: { ...act.moi, ma_npp: act.moi.ma_npp.trim() }, ngay: act.ngay }, 'Đã lưu NPP thay', reset)
            }>Xác nhận</button>
            <button className="btn ghost" onClick={reset}>Hủy</button>
          </div>
        </div>
      </section>}

      <section className="up-card" style={{ marginTop: 16 }}>
        <div className="up-head" style={{ background: 'var(--mint)' }}>
          <h2>{isNpp ? 'Danh sách NPP' : 'Sản phẩm và giá tháng ' + vn(thang)}</h2><span>{rows.length} dòng</span>
        </div>
        <div className="up-body">
          <div className="row">
            <input placeholder="Tìm mã, tên, vùng…" value={q} onChange={e => setQ(e.target.value)} />
            <button className="btn ghost" onClick={() => exportXlsx((isNpp ? 'npp-' : 'san-pham-') + thang + '.xlsx', isNpp ? NPP_SPEC : SP_SPEC, rows)}>Xuất Excel</button>
          </div>
          <div className="scroll"><table>
            <thead><tr>{(isNpp ? NPP_F : SP_F).map(([k, l]) => <th key={k}>{l}</th>)}{isNpp && <th>Trạng thái</th>}<th>Thao tác</th></tr></thead>
            <tbody>{rows.slice(0, 300).map(r => <tr key={r.ma_npp || r.ma_sp}>
              {(isNpp ? NPP_F : SP_F).map(([k]) => <td key={k}>{k === 'gia_thung' ? fmt(r[k]) : r[k]}</td>)}
              {isNpp && <td>
                {r.ngay_ngung ? 'Ngưng từ ' + vn(r.ngay_ngung) : 'Đang hoạt động'}
                {r.thay_cho && <div className="small">Thay {r.thay_cho} từ {vn(r.ngay_thay)}</div>}
              </td>}
              <td>
                <button className="btn ghost" onClick={() => {
                  setAct(null);
                  if (isNpp) { setEdit(r.ma_npp); setNpp({ ...NPP0, ...r }); } else { setEdit(r.ma_sp); setSp({ ...SP0, ...r }); }
                  window.scrollTo(0, 0);
                }}>Sửa</button>
                {isNpp && <>
                  {r.ngay_ngung
                    ? <button className="btn ghost" disabled={busy} onClick={() => confirm('Cho ' + r.ma_npp + ' hoạt động lại?') && run('nppql.stopsave', { ma_npp: r.ma_npp, ngay: '' }, 'Đã mở lại ' + r.ma_npp)}>Hoạt động lại</button>
                    : <button className="btn ghost" onClick={() => { setAct({ type: 'stop', old: r, ngay: today() }); window.scrollTo(0, 0); }}>Ngưng hoạt động</button>}
                  {!npps.some(x => x.thay_cho === r.ma_npp) &&
                    <button className="btn ghost" onClick={() => { setAct({ type: 'replace', old: r, ngay: today(), moi: { ...NPP0, vung: r.vung, mien: r.mien } }); window.scrollTo(0, 0); }}>Thay NPP mới</button>}
                  {r.thay_cho && <button className="btn ghost" disabled={busy} onClick={() => confirm('Bỏ liên kết thay?') && run('nppql.unlinksave', { ma_npp: r.ma_npp }, 'Đã bỏ liên kết')}>Bỏ thay</button>}
                </>}
                <button className="btn ghost" disabled={busy} onClick={() => {
                  const code = r.ma_npp || r.ma_sp;
                  const ask = isNpp ? 'Chỉ xóa khi nhập sai. Xóa ' + code + ' khỏi mọi tháng?' : 'Bỏ ' + code + ' từ tháng ' + vn(thang) + ' trở đi?';
                  if (confirm(ask)) run(isNpp ? 'nppql.delete' : 'spql.delete', isNpp ? { ma_npp: code } : { ma_sp: code, thang }, 'Đã xóa ' + code, reset);
                }}>Xóa</button>
              </td>
            </tr>)}</tbody>
          </table></div>
          {rows.length > 300 && <p className="small">Đang hiện 300 dòng đầu, gõ ô tìm để lọc.</p>}
        </div>
      </section>
    </>
  );
}
