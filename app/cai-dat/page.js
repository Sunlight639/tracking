'use client';
import { useEffect, useState } from 'react';
import './cd.css';
import { api } from '../../lib/api';

const LOAI = ['CTKM', 'Ontop', 'CT nền', 'CTTL', 'CTTB', 'CT khác'];
const OPS = ['>', '>=', '=', '<=', '<'];
const DV_MUA = [['thung', 'thùng'], ['le', 'lẻ (hộp/túi/cây)'], ['loc', 'lốc'], ['vnd', 'VNĐ']];
const DV_TANG = [['thung', 'thùng'], ['le', 'lẻ'], ['loc', 'lốc'], ['vnd', 'VNĐ'], ['pt', '%']];
const DV_TANG_NEN = [['le', 'lẻ (gói/hộp/túi)'], ['thung', 'thùng'], ['loc', 'lốc']];
const DVN = { thung: 'thùng', le: 'lẻ', loc: 'lốc', vnd: 'VNĐ', pt: '%' };
const money = n => Number(n || 0).toLocaleString('de-DE');
const isTL = l => l === 'CTTL' || l === 'CTTB';
const EMPTY = { ma_ct: '', ten_viet_tat: '', phan_loai: '', cach_tinh: '', quy_dinh: {} };

function defaults(loai) {
  if (isTL(loai)) return { ds_op: '>=', ds_so: '', ds_dv: 'vnd', sp: [], thuong_kieu: 'tien', thuong_so: '',
    quy: { bat: false, tb3: true, muc: [{ nguong: '', kieu: 'tien', so: '' }] } };
  return { mua_op: '>=', mua_so: '', mua_dv: 'thung', tang_so: '', tang_dv: loai === 'CT nền' ? 'le' : 'thung', sp: [], ten_loai: '' };
}
const reward = (k, s) => k === 'pt' ? s + '% doanh số' : money(s) + ' VNĐ';

function summary(c) {
  const q = c.quy_dinh || {};
  const sp = (q.sp || []).length + ' SP';
  if (isTL(c.phan_loai)) {
    let s = 'Doanh số ' + q.ds_op + ' ' + money(q.ds_so) + ' ' + DVN[q.ds_dv] + ', thưởng ' + reward(q.thuong_kieu, q.thuong_so) + ', ' + sp;
    if (c.phan_loai === 'CTTB') s = 'Đạt trưng bày và ' + s.toLowerCase();
    if (q.quy && q.quy.bat) s += '. Có thưởng quý ' + q.quy.muc.length + ' mức';
    return s;
  }
  const s = 'Mua ' + q.mua_op + ' ' + money(q.mua_so) + ' ' + DVN[q.mua_dv] + ' tặng ' + money(q.tang_so) + ' ' + DVN[q.tang_dv] + ', ' + sp;
  return c.phan_loai === 'CT nền' ? s + '. Tính theo dòng "Hàng KM" của file 5.1' : s;
}

function Sel({ value, onChange, opts }) {
  return <select value={value} onChange={e => onChange(e.target.value)}>
    {opts.map(o => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>)}
  </select>;
}

function SpPicker({ all, value, onChange }) {
  const [q, setQ] = useState('');
  if (!all.length) return <p className="small">Chưa có sản phẩm. Hãy up ở trang Up thông tin trước.</p>;
  const list = all.filter(p => (p.ma_sp + ' ' + p.ten_sp).toLowerCase().includes(q.toLowerCase())).slice(0, 300);
  const set = new Set(value);
  const toggle = m => onChange(set.has(m) ? value.filter(x => x !== m) : [...value, m]);
  return (
    <div className="picker">
      <div className="row">
        <input placeholder="Tìm mã hoặc tên sản phẩm" value={q} onChange={e => setQ(e.target.value)} />
        <button type="button" className="btn ghost" onClick={() => onChange([...new Set([...value, ...list.map(p => p.ma_sp)])])}>Chọn hết danh sách đang lọc</button>
        <button type="button" className="btn ghost" onClick={() => onChange([])}>Bỏ chọn</button>
      </div>
      <div className="plist">{list.map(p =>
        <label key={p.ma_sp}><input type="checkbox" checked={set.has(p.ma_sp)} onChange={() => toggle(p.ma_sp)} />{p.ma_sp} {p.ten_sp}</label>)}</div>
      <span className="small">Đã chọn {value.length} sản phẩm</span>
    </div>
  );
}

export default function Page() {
  const [list, setList] = useState([]);
  const [pending, setPending] = useState([]);
  const [cat, setCat] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => Promise.all([api('caidat.list'), api('caidat.pending'), api('sanpham.catalog')])
    .then(([a, b, c]) => { setList(a); setPending(b); setCat(c); }).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);

  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const setQ = (k, v) => setF(p => ({ ...p, quy_dinh: { ...p.quy_dinh, [k]: v } }));
  const setQuy = (k, v) => setQ('quy', { ...f.quy_dinh.quy, [k]: v });
  const setMuc = (i, k, v) => setQuy('muc', f.quy_dinh.quy.muc.map((m, j) => j === i ? { ...m, [k]: v } : m));
  const pickLoai = l => setF(p => ({ ...p, phan_loai: l, quy_dinh: defaults(l) }));
  const startNew = (ma = '') => { setF({ ...EMPTY, ma_ct: ma }); setEditing(false); setMsg(''); };
  const edit = c => { setF({ ...c, quy_dinh: { ...defaults(c.phan_loai), ...c.quy_dinh } }); setEditing(true); setMsg(''); window.scrollTo(0, 0); };

  async function save() {
    if (!f.ma_ct.trim() || !f.phan_loai || !f.cach_tinh) return setMsg('Cần nhập mã CT, chọn phân loại và cách tính.');
    try {
      await api('caidat.save', { ...f, ma_ct: f.ma_ct.trim(), isNew: !editing });
      setMsg('Đã lưu cài đặt ' + f.ma_ct + '.' + (f.phan_loai === 'CT nền' ? ' Nếu file 5.1 đã up trước đó, hãy up lại để tính theo dòng "Hàng KM".' : ''));
      startNew(); load();
    } catch (e) { setMsg('Lỗi: ' + e.message); }
  }
  async function del(c) {
    if (!confirm('Xóa cài đặt ' + c.ma_ct + '?')) return;
    await api('caidat.delete', { ma_ct: c.ma_ct }); load();
  }

  const q = f.quy_dinh;
  const nen = f.phan_loai === 'CT nền';
  const shown = list.filter(c => (c.ma_ct + ' ' + c.ten_viet_tat + ' ' + c.phan_loai).toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="hero" style={{ background: 'var(--peach)' }}>
        <h1>Cài đặt chương trình</h1>
        <p>Quy định cách tính chi phí và thưởng cho từng mã CT.</p>
      </div>

      {pending.length > 0 && <>
        <p className="small">CT chưa cài đặt, bấm để cài nhanh:</p>
        <div className="pending">{pending.map(p =>
          <button key={p.ma_ct} className="chip" onClick={() => startNew(p.ma_ct)}>{p.ma_ct}{p.ten ? ' (' + p.ten + ')' : ''}</button>)}</div>
      </>}

      <div className="cd-grid">
        <section className="panel">
          <h2>{editing ? 'Sửa ' + f.ma_ct : 'Thêm cài đặt'}</h2>
          {msg && <div className="msg">{msg}</div>}
          <div className="f2">
            <label className="f"><span>Mã CT</span><input type="text" value={f.ma_ct} disabled={editing} onChange={e => set('ma_ct', e.target.value)} /></label>
            <label className="f"><span>Tên viết tắt (không bắt buộc)</span><input type="text" value={f.ten_viet_tat} onChange={e => set('ten_viet_tat', e.target.value)} /></label>
            <label className="f"><span>Phân loại</span><Sel value={f.phan_loai} onChange={pickLoai} opts={[['', 'Chọn phân loại'], ...LOAI.map(l => [l, l])]} /></label>
            <label className="f"><span>Cách tính chi phí</span><Sel value={f.cach_tinh} onChange={v => set('cach_tinh', v)} opts={[['', 'Chọn cách tính'], ['he_thong', 'Theo hệ thống'], ['tay', 'Tự nhập tay']]} /></label>
          </div>

          {f.phan_loai && f.cach_tinh && !isTL(f.phan_loai) && <div className="rule">
            <h3>{nen ? 'Quy định chương trình nền' : 'Quy định khuyến mãi'}</h3>
            {nen && <p className="small">File 5.1: chỉ lấy dòng có cột AE là "Hàng KM"; số lượng tặng lấy cột AI (đơn vị nhỏ nhất); mã CT lấy cột N. Chi phí = số lượng x giá lẻ. Mỗi đơn gốc có hàng KM tính 1 suất.</p>}
            {f.phan_loai === 'CT khác' && <label className="f"><span>Tên loại</span><input type="text" value={q.ten_loai} onChange={e => setQ('ten_loai', e.target.value)} /></label>}
            <div className="line">Mua <Sel value={q.mua_op} onChange={v => setQ('mua_op', v)} opts={OPS} />
              <input type="number" value={q.mua_so} onChange={e => setQ('mua_so', e.target.value)} /><Sel value={q.mua_dv} onChange={v => setQ('mua_dv', v)} opts={DV_MUA} /></div>
            <div className="line">Tặng <input type="number" value={q.tang_so} onChange={e => setQ('tang_so', e.target.value)} />
              <Sel value={q.tang_dv} onChange={v => setQ('tang_dv', v)} opts={nen ? DV_TANG_NEN : DV_TANG} /></div>
            <p className="small" style={{ margin: '0 0 8px' }}>Sản phẩm áp dụng{nen ? ' (sản phẩm được tặng / tính giá)' : ''}:</p>
            <SpPicker all={cat} value={q.sp || []} onChange={v => setQ('sp', v)} />
          </div>}

          {f.phan_loai && f.cach_tinh && isTL(f.phan_loai) && <div className="rule">
            <h3>{f.phan_loai === 'CTTB' ? 'Trưng bày và doanh số' : 'Tích lũy doanh số'}</h3>
            {f.phan_loai === 'CTTB' && <p className="small">NPP phải đạt trưng bày (file 7.2, mã CTTB trùng mã CT) và đạt doanh số mới được thưởng.</p>}
            <div className="line">Doanh số <Sel value={q.ds_op} onChange={v => setQ('ds_op', v)} opts={OPS} />
              <input type="number" value={q.ds_so} onChange={e => setQ('ds_so', e.target.value)} /><Sel value={q.ds_dv} onChange={v => setQ('ds_dv', v)} opts={DV_MUA} /></div>
            <div className="line">Thưởng <Sel value={q.thuong_kieu} onChange={v => setQ('thuong_kieu', v)} opts={[['tien', 'Số tiền'], ['pt', '% doanh số']]} />
              <input type="number" value={q.thuong_so} onChange={e => setQ('thuong_so', e.target.value)} />{q.thuong_kieu === 'pt' ? '%' : 'VNĐ'}</div>
            <SpPicker all={cat} value={q.sp || []} onChange={v => setQ('sp', v)} />
            <label className="line"><input type="checkbox" checked={!!q.quy?.bat} onChange={e => setQuy('bat', e.target.checked)} />Có thưởng quý</label>
            {q.quy?.bat && <>
              <p className="small">Tổng doanh số 3 tháng của quý, tính theo đơn vị {DVN[q.ds_dv]}. NPP nhận mức cao nhất đạt được.</p>
              {q.quy.muc.map((m, i) => <div className="line" key={i}>Mức {i + 1}: từ
                <input type="number" value={m.nguong} onChange={e => setMuc(i, 'nguong', e.target.value)} />{DVN[q.ds_dv]} thưởng
                <Sel value={m.kieu} onChange={v => setMuc(i, 'kieu', v)} opts={[['tien', 'Số tiền'], ['pt', '%']]} />
                <input type="number" value={m.so} onChange={e => setMuc(i, 'so', e.target.value)} />
                <button className="link" onClick={() => setQuy('muc', q.quy.muc.filter((_, j) => j !== i))}>Xóa</button></div>)}
              <button className="btn ghost" onClick={() => setQuy('muc', [...q.quy.muc, { nguong: '', kieu: 'tien', so: '' }])}>Thêm mức</button>
              {f.phan_loai === 'CTTB' && <label className="line" style={{ marginTop: 10 }}><input type="checkbox" checked={q.quy.tb3} onChange={e => setQuy('tb3', e.target.checked)} />Chỉ xét khi NPP đạt trưng bày đủ cả 3 tháng của quý</label>}
            </>}
          </div>}

          <div className="row">
            <button className="btn" onClick={save}>{editing ? 'Lưu thay đổi' : 'Lưu cài đặt'}</button>
            {(editing || f.ma_ct) && <button className="btn ghost" onClick={() => startNew()}>Hủy</button>}
          </div>
        </section>

        <section className="panel">
          <h2>Đã cài đặt ({list.length})</h2>
          <input type="text" placeholder="Tìm mã CT, tên, phân loại" value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%', marginBottom: 12 }} />
          {shown.length === 0 && <p className="small">Chưa có cài đặt nào. Điền khung bên trái để thêm.</p>}
          {shown.map(c => <div key={c.ma_ct} className="rule">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>{c.ma_ct}{c.ten_viet_tat ? ' ' + c.ten_viet_tat : ''}</b>
              <span><span className="tag">{c.phan_loai === 'CT khác' && c.quy_dinh.ten_loai ? c.quy_dinh.ten_loai : c.phan_loai}</span> <span className="tag">{c.cach_tinh === 'tay' ? 'Nhập tay' : 'Hệ thống'}</span></span>
            </div>
            <p className="small" style={{ margin: '8px 0' }}>{summary(c)}</p>
            <button className="link" onClick={() => edit(c)}>Sửa</button><button className="link" onClick={() => del(c)}>Xóa</button>
          </div>)}
        </section>
      </div>
    </>
  );
}
