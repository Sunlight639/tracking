'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import './cd.css';
import { api } from '../../lib/api';
import BudgetGrid, { budgetCols, QG } from '../../components/BudgetGrid';

const LOAI = ['CTKM', 'Ontop', 'CT nền', 'CTTL', 'CTTB', 'CT khác'];
const OPS = ['>', '>=', '=', '<=', '<'];
const DV_MUA = [['thung', 'thùng'], ['le', 'lẻ (hộp/túi/cây)'], ['loc', 'lốc'], ['vnd', 'VNĐ']];
const DV_QUA = [['thung', 'thùng'], ['le', 'lẻ (hộp/túi/cây)'], ['loc', 'lốc']];
const DV_QUA_NEN = [['le', 'lẻ (gói/hộp/túi)'], ['thung', 'thùng'], ['loc', 'lốc']];
const DVN = { thung: 'thùng', le: 'lẻ', loc: 'lốc', vnd: 'VNĐ', pt: '%' };
const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const isTL = l => l === 'CTTL' || l === 'CTTB';
const dLabel = d => d ? d.split('-').reverse().join('/') : '';
const EMPTY = { ma_ct: '', ten_viet_tat: '', phan_loai: '', cach_tinh: '', quy_dinh: { tu_ngay: '', den_ngay: '' } };
const NT0 = { mode: 'co', tb_id: '', so_tb: '', ten: '', bud: 'vnd', cells: {}, gts: {}, scope: 'mien', sel: null, loaded: true };
// quy.dv: đơn vị tính các mức thưởng quý ('' = cùng đơn vị với điều kiện tháng)
const QUY0 = { bat: false, tb3: true, dv: '', muc: [{ nguong: '', kieu: 'tien', so: '' }] };

// So sánh tên vùng không phân biệt dấu, hoa thường, khoảng trắng thừa (giống phía Apps Script)
const nv = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();

// Bản sao các trường quy định riêng của một khối (ngưỡng, thưởng, thưởng quý)
const copyRule = r => ({
  ds_op: r.ds_op, ds_so: r.ds_so, ds_dv: r.ds_dv, thuong_kieu: r.thuong_kieu, thuong_so: r.thuong_so,
  quy: JSON.parse(JSON.stringify(r.quy || QUY0)),
});

function months(a, b) {
  if (!a || !b || a > b) return [];
  const out = []; let [y, m] = a.split('-').map(Number); const [y2, m2] = b.split('-').map(Number);
  while (y < y2 || (y === y2 && m <= m2)) { out.push(y + '-' + String(m).padStart(2, '0')); if (++m > 12) { m = 1; y++; } }
  return out;
}

function defaults(loai) {
  if (isTL(loai)) return { ds_op: '>=', ds_so: '', ds_dv: 'vnd', sp: [], thuong_kieu: 'tien', thuong_so: '',
    ...(loai === 'CTTB' ? { co_cttl: false, cttl: [] } : {}),
    phamvi: 'qg', kv: [],
    quy: JSON.parse(JSON.stringify(QUY0)) };
  const dv = loai === 'CT nền' ? 'le' : 'thung';
  // mua_kieu: 'hoac' = mua bất kỳ sản phẩm nào trong nhóm (cộng gộp), 'va' = phải mua đủ cả nhóm
  // qua_kieu: 'va' = tặng tất cả các dòng, 'hoac' = tặng một trong các sản phẩm
  return { mua_op: '>=', mua_so: '', mua_dv: dv, mua_kieu: 'hoac', sp: [], ten_loai: '',
    tang_loai: 'hang', qua_kieu: 'va', tang_so: '', tang_dv: dv, qua: [{ sp: '', so: '', dv }] };
}

// Nâng quy định cũ (chưa có dòng hàng tặng) lên cấu trúc mới
function upgrade(q, loai) {
  const o = { ...defaults(loai), ...(q || {}) };
  if (isTL(loai)) return o;
  if (loai === 'CT nền') o.tang_loai = 'hang';
  if (!o.tang_loai) o.tang_loai = (o.tang_dv === 'vnd' || o.tang_dv === 'pt') ? o.tang_dv : 'hang';
  if (o.tang_loai === 'hang' && !(o.qua && o.qua.length)) {
    const dv = ['thung', 'le', 'loc'].includes(o.tang_dv) ? o.tang_dv : (loai === 'CT nền' ? 'le' : 'thung');
    o.qua = [{ sp: (o.sp || []).length === 1 ? o.sp[0] : '', so: o.tang_so || '', dv }];
  }
  return o;
}

// Phạm vi khu vực: sắp xếp các khối (khối còn lại đứng cuối) và đồng bộ các trường gốc theo khối còn lại (hoặc khối đầu)
function packKv(q) {
  const kv = (q.kv || []).map(b => ({
    ...b, con_lai: !!b.con_lai,
    vung: b.con_lai ? [] : (b.vung || []).map(x => String(x).trim()).filter(Boolean),
  }));
  kv.sort((a, b) => Number(a.con_lai) - Number(b.con_lai));
  const first = kv.find(b => b.con_lai) || kv[0];
  return { ...q, ...(first ? copyRule(first) : {}), phamvi: 'kv', kv };
}

// Chuẩn bị quy định để lưu: bỏ dòng tặng trống, giữ tang_so/tang_dv theo dòng đầu (để các phần tính cũ vẫn chạy)
function packQuy(q, loai) {
  if (isTL(loai)) return q.phamvi === 'kv' ? packKv(q) : { ...q, phamvi: 'qg', kv: [] };
  const o = { ...q };
  const lt = loai === 'CT nền' ? 'hang' : (o.tang_loai || 'hang');
  o.tang_loai = lt;
  o.mua_kieu = (o.mua_kieu === 'va' && (o.sp || []).length > 1) ? 'va' : 'hoac';
  if (lt === 'hang') {
    const qua = (o.qua || []).filter(x => String(x.sp).trim() || x.so !== '')
      .map(x => ({ sp: String(x.sp).trim(), so: Number(x.so), dv: x.dv }));
    o.qua = qua;
    o.qua_kieu = (o.qua_kieu === 'hoac' && qua.length > 1) ? 'hoac' : 'va';
    o.tang_so = qua[0] ? qua[0].so : '';
    o.tang_dv = qua[0] ? qua[0].dv : (loai === 'CT nền' ? 'le' : 'thung');
  } else {
    o.qua = [];
    o.qua_kieu = 'va';
    o.tang_dv = lt;
  }
  return o;
}

function checkQua(q, loai, codes) {
  if (isTL(loai)) return '';
  const lt = loai === 'CT nền' ? 'hang' : (q.tang_loai || 'hang');
  if (lt !== 'hang') return Number(q.tang_so) > 0 ? '' : 'Chưa nhập số tiền hoặc % tặng.';
  const rows = (q.qua || []).filter(x => String(x.sp).trim() || x.so !== '');
  if (!rows.length) return 'Chưa có hàng tặng. Hãy thêm ít nhất một dòng sản phẩm tặng.';
  for (const x of rows) {
    if (!String(x.sp).trim() || !(Number(x.so) > 0)) return 'Mỗi dòng hàng tặng cần có mã sản phẩm và số lượng lớn hơn 0.';
    if (codes.size && !codes.has(String(x.sp).trim())) return 'Mã sản phẩm tặng "' + x.sp + '" không có trong danh mục sản phẩm đã up.';
  }
  return '';
}

// Kiểm tra phạm vi khu vực khi lưu
function checkKv(q) {
  if (q.phamvi !== 'kv') return '';
  const kv = q.kv || [];
  if (!kv.length) return 'Phạm vi theo khu vực cần ít nhất một khối. Hãy thêm cài đặt cho khu vực hoặc chọn Toàn quốc.';
  if (kv.filter(b => b.con_lai).length > 1) return 'Chỉ được có một khối "Tất cả vùng còn lại".';
  const seen = {};
  let n = 0;
  for (const b of kv) {
    if (!b.con_lai) n++;
    const ten = b.con_lai ? 'Khối "Tất cả vùng còn lại"' : 'Khu vực ' + n;
    if (!b.con_lai && !(b.vung || []).length) return ten + ': chưa chọn vùng nào.';
    for (const v of b.vung || []) {
      const k = nv(v);
      if (seen[k]) return 'Vùng "' + v + '" đang nằm trong hai khối. Mỗi vùng chỉ thuộc một khối.';
      seen[k] = true;
    }
    if (b.ds_so === '' || b.ds_so == null) return ten + ': chưa nhập ngưỡng doanh số.';
    if (b.thuong_so === '' || b.thuong_so == null) return ten + ': chưa nhập mức thưởng.';
  }
  return '';
}

const reward = (k, s) => k === 'pt' ? s + '% doanh số' : money(s) + ' VNĐ';

function giftText(q) {
  const lt = q.tang_loai || (q.tang_dv === 'vnd' || q.tang_dv === 'pt' ? q.tang_dv : 'hang');
  if (lt === 'vnd') return money(q.tang_so) + ' VNĐ';
  if (lt === 'pt') return money(q.tang_so) + '%';
  const rows = (q.qua || []).filter(x => x.sp);
  if (rows.length) {
    const hoac = q.qua_kieu === 'hoac' && rows.length > 1;
    const t = rows.map(x => money(x.so) + ' ' + DVN[x.dv] + ' ' + x.sp).join(hoac ? ' hoặc ' : ' + ');
    return hoac ? 'một trong: ' + t : t;
  }
  return money(q.tang_so) + ' ' + DVN[q.tang_dv];
}

function summary(c) {
  const q = c.quy_dinh || {};
  const sp = (q.sp || []).length;
  const tg = q.tu_ngay || q.den_ngay ? '. Áp dụng ' + (dLabel(q.tu_ngay) || '…') + ' - ' + (dLabel(q.den_ngay) || '…') : '';
  if (isTL(c.phan_loai)) {
    if (q.phamvi === 'kv' && (q.kv || []).length) {
      const rt = b => 'doanh số ' + b.ds_op + ' ' + money(b.ds_so) + ' ' + DVN[b.ds_dv] + ', thưởng ' + reward(b.thuong_kieu, b.thuong_so);
      const bt = b => (b.con_lai ? 'các vùng còn lại' : (b.vung || []).length + ' vùng (' + (b.vung || []).slice(0, 3).join(', ') + ((b.vung || []).length > 3 ? '…' : '') + ')') + ': ' + rt(b);
      let s = 'Theo khu vực, ' + sp + ' SP. ' + q.kv.map(bt).join('; ');
      if (!q.kv.some(b => b.con_lai)) s += '; vùng khác không áp dụng';
      if (q.kv.some(b => b.quy && b.quy.bat)) s += '. Có thưởng quý';
      return s + tg;
    }
    let s = 'Doanh số ' + q.ds_op + ' ' + money(q.ds_so) + ' ' + DVN[q.ds_dv] + ', thưởng ' + reward(q.thuong_kieu, q.thuong_so) + ', ' + sp + ' SP';
    if (c.phan_loai === 'CTTB') {
      const dau = q.co_cttl ? 'Khách trong 5.4 của CTTL ' + ((q.cttl || []).join(', ') || '…') + ' (phải có ở 7.2), đạt trưng bày và ' : 'Khách ở 7.2 đạt trưng bày và ';
      s = dau + s.charAt(0).toLowerCase() + s.slice(1);
    }
    if (q.quy && q.quy.bat) s += '. Có thưởng quý ' + q.quy.muc.length + ' mức' + (q.quy.dv ? ' (tính theo ' + DVN[q.quy.dv] + ')' : '');
    return s + tg;
  }
  const nhom = sp ? (sp <= 3 ? q.sp.join(', ') : sp + ' SP') : '';
  const kieuMua = sp > 1 ? (q.mua_kieu === 'va' ? ', mua đủ cả nhóm' : ', tính gộp cả nhóm') : '';
  const mua = sp ? ' (' + nhom + kieuMua + ')' : '';
  const s = 'Mua ' + q.mua_op + ' ' + money(q.mua_so) + ' ' + DVN[q.mua_dv] + mua + ' tặng ' + giftText(q);
  return (c.phan_loai === 'CT nền' ? s + '. Tính theo dòng "Hàng KM" của file 5.1' : s) + tg;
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

// Bảng chọn các CTTL đã cài đặt (dùng cho CTTB có tham gia CTTL)
function CttlPicker({ all, value, onChange }) {
  if (!all.length) return <p className="small">Chưa có CTTL nào được cài đặt. Hãy cài đặt CTTL trước (mã CT của CTTL phải trùng "Mã CTTL" trong file 5.4).</p>;
  const set = new Set(value);
  const toggle = m => onChange(set.has(m) ? value.filter(x => x !== m) : [...value, m]);
  return <div style={{ overflowX: 'auto', marginBottom: 10 }}>
    <table>
      <thead><tr><th></th><th>Mã CTTL</th><th>Tên viết tắt</th><th>Quy định</th></tr></thead>
      <tbody>{all.map(c => <tr key={c.ma_ct}>
        <td><input type="checkbox" checked={set.has(c.ma_ct)} onChange={() => toggle(c.ma_ct)} /></td>
        <td>{c.ma_ct}</td><td>{c.ten_viet_tat}</td><td className="small">{summary(c)}</td></tr>)}</tbody>
    </table>
    <span className="small">Đã chọn {value.length} CTTL. Khách phải có trong file 5.4 của các CTTL này (và có ở file 7.2) mới được xét.</span>
  </div>;
}

// Các trường quy định riêng: ngưỡng doanh số, mức thưởng, thưởng quý. Dùng cho quy định toàn quốc và cho từng khối khu vực.
function RuleFields({ r, set, loai }) {
  const quy = r.quy || QUY0;
  const mucs = quy.muc || [];
  const qdv = quy.dv || r.ds_dv; // đơn vị của các mức thưởng quý
  const setQuy = (k, v) => set({ quy: { ...quy, [k]: v } });
  const setMuc = (i, k, v) => setQuy('muc', mucs.map((m, j) => j === i ? { ...m, [k]: v } : m));
  return <>
    <div className="line">Doanh số <Sel value={r.ds_op} onChange={v => set({ ds_op: v })} opts={OPS} />
      <input type="number" value={r.ds_so} onChange={e => set({ ds_so: e.target.value })} /><Sel value={r.ds_dv} onChange={v => set({ ds_dv: v })} opts={DV_MUA} /></div>
    <div className="line">Thưởng <Sel value={r.thuong_kieu} onChange={v => set({ thuong_kieu: v })} opts={[['tien', 'Số tiền'], ['pt', '% doanh số']]} />
      <input type="number" value={r.thuong_so} onChange={e => set({ thuong_so: e.target.value })} />{r.thuong_kieu === 'pt' ? '%' : 'VNĐ'}</div>
    <label className="line"><input type="checkbox" checked={!!quy.bat} onChange={e => setQuy('bat', e.target.checked)} />Có thưởng quý</label>
    {quy.bat && <>
      <div className="line">Mức thưởng quý tính theo
        <Sel value={quy.dv || ''} onChange={v => setQuy('dv', v)}
          opts={[['', 'Cùng đơn vị với điều kiện tháng (' + DVN[r.ds_dv] + ')'], ...DV_MUA]} /></div>
      <p className="small">Tổng doanh số 3 tháng của quý, tính theo đơn vị {DVN[qdv]}. NPP nhận mức cao nhất đạt được.</p>
      {mucs.map((m, i) => <div className="line" key={i}>Mức {i + 1}: từ
        <input type="number" value={m.nguong} onChange={e => setMuc(i, 'nguong', e.target.value)} />{DVN[qdv]}
        {qdv === 'vnd' && m.nguong !== '' && m.nguong != null ? ' (= ' + money(m.nguong) + ' VNĐ)' : ''} thưởng
        <Sel value={m.kieu} onChange={v => setMuc(i, 'kieu', v)} opts={[['tien', 'Số tiền'], ['pt', '%']]} />
        <input type="number" value={m.so} onChange={e => setMuc(i, 'so', e.target.value)} />
        <button type="button" className="link" onClick={() => setQuy('muc', mucs.filter((_, j) => j !== i))}>Xóa</button></div>)}
      <button type="button" className="btn ghost" onClick={() => setQuy('muc', [...mucs, { nguong: '', kieu: 'tien', so: '' }])}>Thêm mức</button>
      {loai === 'CTTB' && <label className="line" style={{ marginTop: 10 }}><input type="checkbox" checked={!!quy.tb3} onChange={e => setQuy('tb3', e.target.checked)} />Chỉ xét khi NPP đạt trưng bày đủ cả 3 tháng của quý</label>}
    </>}
  </>;
}

// Chọn vùng theo miền; vùng đã thuộc khối khác thì bị khóa
function VungPicker({ all, value, onChange, takenBy, me }) {
  if (!all.length) return <p className="small">Chưa có danh sách vùng. Hãy up thông tin NPP (Tên vùng, Tên miền) ở trang Up thông tin trước.</p>;
  const byMien = {};
  all.forEach(x => { const m = x.mien || '(Chưa rõ miền)'; (byMien[m] = byMien[m] || []).push(x.vung); });
  const on = new Set(value.map(nv));
  const free = v => takenBy[nv(v)] === undefined || takenBy[nv(v)] === me;
  const toggle = v => onChange(on.has(nv(v)) ? value.filter(x => nv(x) !== nv(v)) : [...value, v]);
  const toggleMien = m => {
    const vs = byMien[m].filter(free), allOn = vs.length > 0 && vs.every(v => on.has(nv(v)));
    onChange(allOn ? value.filter(x => !vs.some(v => nv(v) === nv(x))) : [...value, ...vs.filter(v => !on.has(nv(v)))]);
  };
  const known = new Set(all.map(x => nv(x.vung)));
  const lost = value.filter(v => !known.has(nv(v)));
  return <div className="picker" style={{ marginBottom: 10 }}>
    {Object.keys(byMien).map(m => {
      const vs = byMien[m].filter(free), allOn = vs.length > 0 && vs.every(v => on.has(nv(v)));
      return <div key={m} style={{ marginBottom: 8 }}>
        <div className="row" style={{ alignItems: 'center' }}><b>{m}</b>
          <button type="button" className="link" onClick={() => toggleMien(m)}>{allOn ? 'Bỏ cả miền' : 'Chọn cả miền'}</button></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px' }}>
          {byMien[m].map(v => <label key={v} style={{ opacity: free(v) ? 1 : 0.5 }}>
            <input type="checkbox" checked={on.has(nv(v))} disabled={!free(v)} onChange={() => toggle(v)} />{v}{free(v) ? '' : ' (đã chọn ở khối khác)'}</label>)}
        </div>
      </div>;
    })}
    {lost.length > 0 && <p className="small">Vùng không còn trong danh sách NPP: {lost.join(', ')}.{' '}
      <button type="button" className="link" onClick={() => onChange(value.filter(x => known.has(nv(x))))}>Bỏ các vùng này</button></p>}
    <span className="small">Đã chọn {value.length} vùng</span>
  </div>;
}

// Phạm vi theo khu vực: các khối, mỗi khối là một nhóm vùng dùng chung ngưỡng và thưởng
function KhuVucEditor({ q, setQs, vungs, loai }) {
  const kv = q.kv || [];
  const tpl = kv.find(b => b.con_lai) || q;
  const setKv = list => setQs({ kv: list });
  const upd = (i, patch) => setKv(kv.map((b, j) => j === i ? { ...b, ...patch } : b));
  const takenBy = {};
  kv.forEach((b, j) => (b.vung || []).forEach(v => { takenBy[nv(v)] = j; }));
  const hasRest = kv.some(b => b.con_lai);
  function addBlock() {
    const nb = { vung: [], con_lai: false, ...copyRule(tpl) };
    const at = kv.findIndex(b => b.con_lai);
    setKv(at < 0 ? [...kv, nb] : [...kv.slice(0, at), nb, ...kv.slice(at)]);
  }
  function addRest() { setKv([...kv, { vung: [], con_lai: true, ...copyRule(tpl) }]); }
  let n = 0;
  return <div>
    <p className="small">Mỗi khối là một nhóm vùng dùng chung một ngưỡng doanh số và mức thưởng. Mỗi vùng chỉ thuộc một khối. Vùng không thuộc khối nào sẽ KHÔNG áp dụng chương trình, trừ khi có khối "Tất cả vùng còn lại". Vùng của NPP lấy theo danh sách NPP.</p>
    {kv.map((b, i) => {
      if (!b.con_lai) n++;
      return <div key={i} className="rule" style={{ marginBottom: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <b>{b.con_lai ? 'Tất cả vùng còn lại' : 'Khu vực ' + n}</b>
          <button type="button" className="link" onClick={() => setKv(kv.filter((_, j) => j !== i))}>Xóa khối</button>
        </div>
        {b.con_lai
          ? <p className="small">Áp dụng cho mọi vùng không nằm trong các khối khu vực khác.</p>
          : <VungPicker all={vungs} value={b.vung || []} onChange={v => upd(i, { vung: v })} takenBy={takenBy} me={i} />}
        <RuleFields r={b} set={patch => upd(i, patch)} loai={loai} />
      </div>;
    })}
    <div className="row">
      <button type="button" className="btn ghost" onClick={addBlock}>Thêm cài đặt cho khu vực khác</button>
      {!hasRest && <button type="button" className="btn ghost" onClick={addRest}>Thêm khối "Tất cả vùng còn lại"</button>}
    </div>
  </div>;
}

// Quy định hàng tặng: tặng hàng (nhiều sản phẩm, "và" hoặc "hoặc"), tặng tiền hoặc giảm %
function GiftEditor({ q, setMany, setQ, cat, nen }) {
  const lt = nen ? 'hang' : (q.tang_loai || 'hang');
  const dvs = nen ? DV_QUA_NEN : DV_QUA;
  const dvDefault = nen ? 'le' : 'thung';
  const names = {};
  cat.forEach(p => { names[String(p.ma_sp)] = p.ten_sp; });
  const lines = q.qua && q.qua.length ? q.qua : [];
  const buy = q.sp || [];
  const orMode = q.qua_kieu === 'hoac';
  const upd = (i, k, v) => setQ('qua', lines.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const pickKind = k => setMany({
    tang_loai: k,
    tang_dv: k === 'hang' ? (lines[0] ? lines[0].dv : dvDefault) : k,
    ...(k === 'hang' && !lines.length ? { qua: [{ sp: '', so: '', dv: dvDefault }] } : {}),
  });
  // Tặng cùng loại: mỗi sản phẩm mua thành một dòng tặng, các dòng là lựa chọn thay thế nhau
  function fillFromBuy() {
    if (!buy.length) return;
    if (buy.length > 20 && !confirm('Sẽ tạo ' + buy.length + ' dòng tặng (mỗi sản phẩm mua một dòng). Tiếp tục?')) return;
    const so = lines[0] && Number(lines[0].so) > 0 ? lines[0].so : 1;
    const dv = lines[0] ? lines[0].dv : dvDefault;
    setMany({ qua: buy.map(sp => ({ sp, so, dv })), qua_kieu: buy.length > 1 ? 'hoac' : 'va' });
  }
  return <div style={{ marginBottom: 12 }}>
    {!nen && <div className="line">Hình thức tặng:
      {[['hang', 'Tặng hàng'], ['vnd', 'Tặng tiền (VNĐ)'], ['pt', 'Giảm theo %']].map(([k, l]) =>
        <label key={k}><input type="radio" checked={lt === k} onChange={() => pickKind(k)} /> {l}</label>)}
    </div>}

    {lt === 'hang' ? <>
      <datalist id="dl-sp">{cat.slice(0, 3000).map(p => <option key={p.ma_sp} value={p.ma_sp} label={p.ten_sp} />)}</datalist>
      <p className="small" style={{ margin: '0 0 8px' }}>Hàng tặng: mỗi dòng là một sản phẩm tặng kèm. Ví dụ "mua 40 thùng C tặng 1 thùng D và 1 thùng E" thì thêm 2 dòng (D, 1, thùng) và (E, 1, thùng), chọn "Và". Ví dụ "mua 4 gói trong nhóm A, B, C tặng 1 gói cùng loại" thì chọn "Hoặc".</p>
      {lines.map((x, i) => {
        const nm = names[String(x.sp).trim()];
        return <div key={i} style={{ marginBottom: 8 }}>
          <div className="line" style={{ marginBottom: 2 }}>Tặng
            <input type="text" list="dl-sp" placeholder="Mã sản phẩm" value={x.sp} onChange={e => upd(i, 'sp', e.target.value)} style={{ width: 160 }} />
            <input type="number" placeholder="Số lượng" value={x.so} onChange={e => upd(i, 'so', e.target.value)} />
            <Sel value={x.dv} onChange={v => upd(i, 'dv', v)} opts={dvs} />
            {lines.length > 1 && <button type="button" className="link" onClick={() => setQ('qua', lines.filter((_, j) => j !== i))}>Xóa</button>}
          </div>
          {x.sp && <div className="small">{nm ? nm : (cat.length ? 'Mã này không có trong danh mục sản phẩm đã up' : '')}</div>}
        </div>;
      })}
      <div className="row" style={{ marginBottom: 8 }}>
        <button type="button" className="btn ghost" onClick={() => setQ('qua', [...lines, { sp: '', so: '', dv: dvDefault }])}>Thêm sản phẩm tặng</button>
        <button type="button" className="btn ghost" disabled={!buy.length} onClick={fillFromBuy}>Tặng cùng loại: điền từ sản phẩm mua</button>
      </div>
      {lines.length > 1 && <div className="line">Cách áp dụng các sản phẩm tặng:
        <label><input type="radio" checked={!orMode} onChange={() => setQ('qua_kieu', 'va')} /> Và (tặng tất cả các dòng)</label>
        <label><input type="radio" checked={orMode} onChange={() => setQ('qua_kieu', 'hoac')} /> Hoặc (tặng một trong các sản phẩm, không cần áp dụng hết)</label>
      </div>}
      {lines.length > 1 && orMode && <p className="small">Giá trị 1 suất khi nhập ngân sách theo số suất sẽ là giá bình quân của các sản phẩm trong nhóm.</p>}
    </> : <div className="line">Tặng
      <input type="number" value={q.tang_so} onChange={e => setQ('tang_so', e.target.value)} /> {lt === 'vnd' ? 'VNĐ' : '% (trên giá trị mua)'}</div>}
  </div>;
}

export default function Page() {
  const [list, setList] = useState([]);
  const [pending, setPending] = useState([]);
  const [cat, setCat] = useState([]);
  const [tbs, setTbs] = useState([]);
  const [miens, setMiens] = useState([]);
  const [vungs, setVungs] = useState([]);
  const [tong, setTong] = useState({});
  const [f, setF] = useState(EMPTY);
  const [nt, setNtState] = useState(NT0);
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => Promise.all([
    api('caidat.list'), api('caidat.pending'), api('sanpham.catalog'), api('thongbao.list'), api('npp.mien'),
    api('ngansach.tongct').catch(() => ({})),
    api('npp.vung').catch(() => []),
  ]).then(([a, b, c, d, e, g, h]) => { setList(a); setPending(b); setCat(c); setTbs(d); setMiens(e); setTong(g || {}); setVungs(Array.isArray(h) ? h : []); })
    .catch(e => setMsg(e.message));
  useEffect(() => { load(); }, []);

  const ownerId = {}, ownerNo = {};
  tbs.forEach(t => t.ma_ct.forEach(m => { ownerId[m] = t.id; ownerNo[m] = t.so_tb; }));
  const gocTb = tbs.filter(t => !t.goc_id && !t.an).sort((a, b) => a.tao_luc < b.tao_luc ? 1 : -1);
  const chosenTb = tbs.find(t => t.id === nt.tb_id);
  const catCodes = new Set(cat.map(p => String(p.ma_sp)));

  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const setQ = (k, v) => setF(p => ({ ...p, quy_dinh: { ...p.quy_dinh, [k]: v } }));
  const setQs = obj => setF(p => ({ ...p, quy_dinh: { ...p.quy_dinh, ...obj } }));
  const setNt = (k, v) => setNtState(p => ({ ...p, [k]: v }));
  // Đổi phân loại: giữ nguyên mốc thời gian đã chọn
  const pickLoai = l => setF(p => ({ ...p, phan_loai: l, quy_dinh: { ...defaults(l), tu_ngay: p.quy_dinh.tu_ngay || '', den_ngay: p.quy_dinh.den_ngay || '' } }));
  const startNew = (ma = '') => { setF({ ...EMPTY, ma_ct: ma }); setNtState({ ...NT0, tb_id: ownerId[ma] || '' }); setEditing(false); setMsg(''); setNote(''); };

  // Đổi phạm vi áp dụng (CTTL): quy định đang nhập thành khối "Tất cả vùng còn lại"
  function pickPhamVi(k) {
    const cur = f.quy_dinh;
    if (k === 'kv') {
      if (cur.phamvi === 'kv') return;
      setQs({ phamvi: 'kv', kv: [{ vung: [], con_lai: true, ...copyRule(cur) }] });
    } else {
      if (cur.phamvi !== 'kv') return;
      if ((cur.kv || []).length > 1 && !confirm('Chuyển về Toàn quốc sẽ bỏ các khối khu vực đã nhập. Tiếp tục?')) return;
      const first = (cur.kv || []).find(b => b.con_lai) || (cur.kv || [])[0];
      setQs({ phamvi: 'qg', kv: [], ...(first ? copyRule(first) : {}) });
    }
  }

  // Sửa mã CT: nạp luôn ngân sách đã nhập của mã CT này
  async function edit(c) {
    setF({ ...c, quy_dinh: { tu_ngay: '', den_ngay: '', ...upgrade(c.quy_dinh, c.phan_loai) } });
    setEditing(true); setMsg(''); setNote(''); window.scrollTo(0, 0);
    const tbId = ownerId[c.ma_ct] || '';
    const base = { ...NT0, mode: tbId ? 'co' : 'khong', tb_id: tbId, loaded: !tbId };
    setNtState(base);
    if (!tbId) return;
    try {
      const r = await api('ngansach.ct', { ma_ct: c.ma_ct });
      const cells = {}; let bud = 'vnd';
      r.rows.forEach(x => { if (x.so_suat !== '') bud = 'suat'; cells[x.thang + '|' + x.mien] = x.so_suat !== '' ? x.so_suat : x.so_tien; });
      const scope = r.rows.some(x => x.mien === QG) ? 'qg' : 'mien';
      const used = [...new Set(r.rows.map(x => x.mien))].filter(x => x !== QG);
      setNtState({ ...base, bud, cells, scope, sel: scope === 'mien' && used.length ? used : null, loaded: true });
    } catch (e) { setNote('Chưa nạp được ngân sách cũ của mã CT này (' + e.message + '). Lưu lúc này sẽ KHÔNG đổi ngân sách.'); }
  }

  const q = f.quy_dinh;
  const tu = q.tu_ngay || '', den = q.den_ngay || '';
  const badRange = tu && den && den < tu;

  // Khoảng tháng của bảng ngân sách: mốc của mã CT; chưa có thì dùng thời gian của thông báo đã chọn
  const useTb = nt.mode === 'co' && chosenTb;
  const bTu = tu && den ? tu : (useTb ? chosenTb.tu_ngay : '');
  const bDen = tu && den ? den : (useTb ? chosenTb.den_ngay : '');
  const ms = nt.mode === 'khong' ? [] : months(bTu.slice(0, 7), bDen.slice(0, 7));
  const cols = budgetCols(nt.scope, nt.sel, miens);
  const cell = (m, c) => nt.cells[m + '|' + c] || '';

  // Quy đổi giá trị 1 suất theo quy định đang nhập; API trả về lý do cụ thể nếu không quy đổi được
  useEffect(() => {
    if (nt.mode === 'khong' || nt.bud !== 'suat' || !f.phan_loai || !ms.length) return;
    api('ngansach.suatquy', { phan_loai: f.phan_loai, quy_dinh: f.quy_dinh, months: ms })
      .then(r => { setNt('gts', r.gia); setNote(r.ly_do || ''); })
      .catch(e => { setNt('gts', {}); setNote(e.message); });
  }, [nt.mode, nt.bud, f.phan_loai, JSON.stringify(f.quy_dinh), ms.join(',')]);

  async function save() {
    if (!f.ma_ct.trim() || !f.phan_loai || !f.cach_tinh) return setMsg('Cần nhập mã CT, chọn phân loại và cách tính.');
    if (badRange) return setMsg('Thời gian áp dụng không hợp lệ: "đến ngày" phải sau hoặc bằng "từ ngày".');
    const errQua = f.cach_tinh === 'tay' ? '' : checkQua(f.quy_dinh, f.phan_loai, catCodes);
    if (errQua) return setMsg(errQua);
    const errKv = f.cach_tinh === 'tay' ? '' : checkKv(f.quy_dinh);
    if (errKv) return setMsg(errKv);
    if (f.phan_loai === 'CTTB' && f.cach_tinh !== 'tay' && f.quy_dinh.co_cttl && !(f.quy_dinh.cttl || []).length)
      return setMsg('Đã tick "Có tham gia CTTL" nhưng chưa chọn CTTL nào. Hãy chọn ít nhất một CTTL trong bảng.');
    if (nt.mode === 'co' && !nt.tb_id) return setMsg('Hãy chọn thông báo, hoặc chọn "Tạo thông báo mới" / "Chưa gán".');
    if (nt.mode === 'moi' && (!nt.so_tb.trim() || !nt.ten.trim())) return setMsg('Thông báo mới cần có số TB và tên.');
    if (nt.mode === 'moi' && (!tu || !den)) return setMsg('Tạo thông báo mới cần điền Thời gian áp dụng (từ ngày, đến ngày) ở phía trên.');
    const ma = f.ma_ct.trim();
    const ngansach = [];
    if (nt.mode !== 'khong') {
      ms.forEach(m => cols.forEach(c => {
        const v = cell(m, c); if (v === '') return;
        ngansach.push(nt.bud === 'vnd'
          ? { thang: m, mien: c, so_tien: Number(v), so_suat: '', gia_tri_suat: '', ma_ct_chuan: '' }
          : { thang: m, mien: c, so_tien: Math.round(Number(v) * (nt.gts[m] || 0)), so_suat: Number(v), gia_tri_suat: nt.gts[m] || 0, ma_ct_chuan: ma });
      }));
      if (nt.bud === 'suat' && ms.some(m => cols.some(c => cell(m, c) !== '') && nt.gts[m] == null))
        return setMsg('Chưa quy đổi được số suất sang VNĐ: ' + (note || 'hãy nhập VNĐ.'));
    }
    setBusy(true); setMsg('');
    let saved = false;
    try {
      await api('caidat.save', { ...f, quy_dinh: packQuy(f.quy_dinh, f.phan_loai), ma_ct: ma, isNew: !editing });
      saved = true;
      let tbId = nt.tb_id;
      if (nt.mode === 'moi') {
        tbId = await api('thongbao.save', { tb: { id: '', so_tb: nt.so_tb.trim(), ten: nt.ten.trim(), noi_dung: '', hinh_thuc: '', tu_ngay: tu, den_ngay: den, goc_id: '' }, ma_ct: [] });
      }
      if (nt.mode !== 'khong' && tbId) {
        await api('thongbao.assign', { ma_ct: ma, tb_id: tbId });
        if (nt.loaded) await api('ngansach.setct', { tb_id: tbId, ma_ct: ma, rows: ngansach });
      }
      setMsg('Đã lưu ' + ma + (nt.mode === 'moi' ? ', đã tạo thông báo ' + nt.so_tb + ' và gán mã CT' : nt.mode === 'co' ? ' và gán vào thông báo ' + (chosenTb ? chosenTb.so_tb : '') : '') +
        (nt.mode !== 'khong' && nt.loaded ? (ngansach.length ? ', kèm ngân sách riêng của mã CT.' : '. Mã CT này chưa có ngân sách.') : '.') +
        (f.phan_loai === 'CT nền' ? ' Nếu file 5.1 đã up trước đó, hãy up lại để tính theo dòng "Hàng KM".' : '') +
        (f.phan_loai === 'CTTB' ? ' Hãy up lại 7.2, 2.2 (và 5.4 nếu có tick CTTL) của tháng rồi bấm Tính lại.' : '') +
        (f.phan_loai === 'CTTL' ? ' Hãy bấm Tính lại tháng ở tab Dữ liệu tháng (và up lại 2.2 nếu đổi sản phẩm).' : ''));
      setF(EMPTY); setNtState(NT0); setEditing(false); setNote('');
      load();
    } catch (e) {
      if (saved) { setEditing(true); setMsg('Đã lưu quy định mã CT, nhưng chưa xong phần thông báo hoặc ngân sách: ' + e.message + '. Sửa lại rồi bấm Lưu để thử tiếp.'); load(); }
      else setMsg('Lỗi: ' + e.message);
    }
    setBusy(false);
  }
  async function del(c) {
    if (!confirm('Xóa cài đặt ' + c.ma_ct + '?')) return;
    await api('caidat.delete', { ma_ct: c.ma_ct }); load();
  }

  const nen = f.phan_loai === 'CT nền';
  const shown = list.filter(c => (c.ma_ct + ' ' + c.ten_viet_tat + ' ' + c.phan_loai).toLowerCase().includes(search.toLowerCase()));
  const ready = f.phan_loai && f.cach_tinh;
  const showBud = ready && (nt.mode === 'moi' || (nt.mode === 'co' && chosenTb));
  const kvMode = f.phan_loai === 'CTTL' && q.phamvi === 'kv';

  return (
    <>
      <div className="hero" style={{ background: 'var(--peach)' }}>
        <h1>Cài đặt chương trình</h1>
        <p>Cài mã CT, quy định mua và tặng, thời gian áp dụng, thông báo và ngân sách riêng của mã CT trong một lần.</p>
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

          <div className="rule">
            <h3>Thời gian áp dụng</h3>
            <div className="f2">
              <label className="f"><span>Từ ngày</span><input type="date" value={tu} onChange={e => setQ('tu_ngay', e.target.value)} /></label>
              <label className="f"><span>Đến ngày</span><input type="date" value={den} onChange={e => setQ('den_ngay', e.target.value)} /></label>
            </div>
            {badRange && <p className="small" style={{ color: '#9b3b4f' }}>"Đến ngày" đang trước "Từ ngày".</p>}
            <p className="small">Không bắt buộc. Nếu chọn "Tạo thông báo mới" bên dưới thì thông báo dùng đúng thời gian này, và bảng ngân sách theo tháng cũng dựa vào đây.</p>
          </div>

          {ready && !isTL(f.phan_loai) && <div className="rule">
            <h3>{nen ? 'Quy định chương trình nền' : 'Quy định khuyến mãi'}</h3>
            {nen && <p className="small">File 5.1: chỉ lấy dòng có cột AE là "Hàng KM"; số lượng tặng lấy cột AI (đơn vị nhỏ nhất); mã CT lấy cột N. Chi phí = số lượng x giá lẻ. Mỗi đơn gốc có hàng KM tính 1 suất.</p>}
            {f.phan_loai === 'CT khác' && <label className="f"><span>Tên loại</span><input type="text" value={q.ten_loai} onChange={e => setQ('ten_loai', e.target.value)} /></label>}
            <div className="line">Mua <Sel value={q.mua_op} onChange={v => setQ('mua_op', v)} opts={OPS} />
              <input type="number" value={q.mua_so} onChange={e => setQ('mua_so', e.target.value)} /><Sel value={q.mua_dv} onChange={v => setQ('mua_dv', v)} opts={DV_MUA} /></div>
            <p className="small" style={{ margin: '0 0 8px' }}>Sản phẩm mua (danh mục áp dụng):</p>
            <SpPicker all={cat} value={q.sp || []} onChange={v => setQ('sp', v)} />
            {(q.sp || []).length > 1 && <>
              <div className="line" style={{ marginTop: 8 }}>Cách áp dụng hàng mua:
                <label><input type="radio" checked={q.mua_kieu !== 'va'} onChange={() => setQ('mua_kieu', 'hoac')} /> Hoặc (mua bất kỳ sản phẩm nào trong nhóm, số lượng cộng gộp)</label>
                <label><input type="radio" checked={q.mua_kieu === 'va'} onChange={() => setQ('mua_kieu', 'va')} /> Và (phải mua đủ tất cả sản phẩm trong nhóm)</label>
              </div>
              <p className="small">Lựa chọn hàng mua hiện chỉ được ghi nhận. Chi phí vẫn tính từ các dòng hàng tặng thật trong 5.1.</p>
            </>}
            <div style={{ height: 12 }} />
            <GiftEditor q={q} setMany={setQs} setQ={setQ} cat={cat} nen={nen} />
          </div>}

          {ready && isTL(f.phan_loai) && <div className="rule">
            <h3>{f.phan_loai === 'CTTB' ? 'Trưng bày và doanh số' : 'Tích lũy doanh số'}</h3>
            {f.phan_loai === 'CTTB' && <>
              <p className="small">CTTB tính theo KHÁCH: khách ở file 7.2 (mã CTTB trùng mã CT) phải đạt doanh số (file 2.2, cộng theo Mã KH) rồi đạt trưng bày (cột Trade chấm = Dat) mới được thưởng.</p>
              <label className="line"><input type="checkbox" checked={!!q.co_cttl}
                onChange={e => setQs({ co_cttl: e.target.checked, cttl: e.target.checked ? (q.cttl || []) : [] })} />Có tham gia CTTL</label>
              {q.co_cttl
                ? <>
                  <p className="small">Có tick: lấy khách trong file 5.4 của các CTTL được chọn, khách phải có ở cả 5.4 và 7.2 rồi mới xét doanh số và trưng bày. Chọn CTTL đã cài đặt:</p>
                  <CttlPicker all={list.filter(c => c.phan_loai === 'CTTL')} value={q.cttl || []} onChange={v => setQ('cttl', v)} />
                </>
                : <p className="small">Không tick: chỉ cần khách ở 7.2 đạt doanh số (file 2.2) và đạt trưng bày.</p>}
            </>}
            {f.phan_loai !== 'CTTB' && <p className="small">NPP đạt ngưỡng doanh số của danh mục sản phẩm thì được thưởng.</p>}

            <p className="small" style={{ margin: '0 0 8px' }}>Sản phẩm tính doanh số (dùng chung cho mọi khu vực):</p>
            <SpPicker all={cat} value={q.sp || []} onChange={v => setQ('sp', v)} />

            {f.phan_loai === 'CTTL' && <div className="line" style={{ marginTop: 12 }}>Phạm vi áp dụng:
              <label><input type="radio" checked={q.phamvi !== 'kv'} onChange={() => pickPhamVi('qg')} /> Toàn quốc</label>
              <label><input type="radio" checked={q.phamvi === 'kv'} onChange={() => pickPhamVi('kv')} /> Theo khu vực (chọn vùng)</label>
            </div>}

            <div style={{ marginTop: 10 }}>
              {kvMode
                ? <KhuVucEditor q={q} setQs={setQs} vungs={vungs} loai={f.phan_loai} />
                : <RuleFields r={q} set={setQs} loai={f.phan_loai} />}
            </div>
          </div>}

          {ready && <div className="rule">
            <h3>Thông báo áp dụng và ngân sách riêng của mã CT</h3>
            <div className="line">
              <label><input type="radio" checked={nt.mode === 'co'} onChange={() => setNt('mode', 'co')} /> Chọn thông báo có sẵn</label>
              <label><input type="radio" checked={nt.mode === 'moi'} onChange={() => setNt('mode', 'moi')} /> Tạo thông báo mới</label>
              <label><input type="radio" checked={nt.mode === 'khong'} onChange={() => setNt('mode', 'khong')} /> Chưa gán</label>
            </div>

            {nt.mode === 'co' && <>
              <select value={nt.tb_id} onChange={e => setNt('tb_id', e.target.value)} style={{ width: '100%' }}>
                <option value="">Chọn thông báo</option>
                {gocTb.map(t => <option key={t.id} value={t.id}>{t.so_tb} {t.ten} ({dLabel(t.tu_ngay)} - {dLabel(t.den_ngay)})</option>)}
              </select>
              {chosenTb && <>
                <p className="small">Thời gian của thông báo: <b>{dLabel(chosenTb.tu_ngay)} - {dLabel(chosenTb.den_ngay)}</b>. Tổng ngân sách của thông báo hiện tại (gồm cả các mã CT khác): <b>{money(chosenTb.ngan_sach)}</b> VNĐ. Mỗi mã CT chỉ thuộc một thông báo.</p>
                <button type="button" className="btn ghost" onClick={() => setF(p => ({ ...p, quy_dinh: { ...p.quy_dinh, tu_ngay: chosenTb.tu_ngay, den_ngay: chosenTb.den_ngay } }))}>Dùng thời gian của thông báo</button>
              </>}
              {gocTb.length === 0 && <p className="small">Chưa có thông báo nào, hãy chọn "Tạo thông báo mới".</p>}
            </>}

            {nt.mode === 'moi' && <>
              <div className="f2">
                <label className="f"><span>Số thông báo</span><input type="text" value={nt.so_tb} onChange={e => setNt('so_tb', e.target.value)} /></label>
                <label className="f"><span>Tên chương trình</span><input type="text" value={nt.ten} onChange={e => setNt('ten', e.target.value)} /></label>
              </div>
              <p className="small">Thời gian chạy của thông báo: {tu && den ? <b>{dLabel(tu)} - {dLabel(den)}</b> : 'chưa điền, hãy điền ở mục "Thời gian áp dụng" phía trên'}.</p>
            </>}

            {showBud && <>
              <div className="line" style={{ marginTop: 10 }}>Ngân sách A&P của mã CT <b>{f.ma_ct || 'này'}</b>:
                <label><input type="radio" checked={nt.bud === 'vnd'} onChange={() => setNt('bud', 'vnd')} /> Nhập VNĐ</label>
                <label><input type="radio" checked={nt.bud === 'suat'} onChange={() => setNt('bud', 'suat')} /> Nhập số suất (quy đổi theo quy định của mã CT này)</label>
              </div>
              {note && <div className="msg">{note}</div>}
              <BudgetGrid ms={ms} miens={miens} scope={nt.scope} setScope={v => setNt('scope', v)} sel={nt.sel} setSel={v => setNt('sel', v)}
                mode={nt.bud} cells={nt.cells} setCells={v => setNt('cells', v)} gts={nt.gts} />
              <p className="small">Đây là ngân sách riêng của mã CT. Ngân sách của thông báo bằng tổng ngân sách các mã CT nằm trong nó. Có thể để trống rồi nhập sau bằng cách sửa mã CT.</p>
            </>}
          </div>}

          <div className="row">
            <button className="btn" disabled={busy} onClick={save}>{busy ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Lưu cài đặt'}</button>
            {(editing || f.ma_ct) && <button className="btn ghost" disabled={busy} onClick={() => startNew()}>Hủy</button>}
          </div>
        </section>

        <section className="panel">
          <h2>Đã cài đặt ({list.length})</h2>
          <input type="text" placeholder="Tìm mã CT, tên, phân loại" value={search} onChange={e => setSearch(e.target.value)} style={{ width: '100%', marginBottom: 12 }} />
          {shown.length === 0 && <p className="small">Chưa có cài đặt nào. Điền khung bên trái để thêm.</p>}
          {shown.map(c => <div key={c.ma_ct} className="rule">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <b>{c.ma_ct}{c.ten_viet_tat ? ' ' + c.ten_viet_tat : ''}</b>
              <span><span className="tag">{c.phan_loai === 'CT khác' && c.quy_dinh.ten_loai ? c.quy_dinh.ten_loai : c.phan_loai}</span> <span className="tag">{c.cach_tinh === 'tay' ? 'Nhập tay' : 'Hệ thống'}</span>
                {ownerNo[c.ma_ct] ? <span className="tag" style={{ background: 'var(--mint)' }}>TB {ownerNo[c.ma_ct]}</span> : <span className="tag" style={{ background: 'var(--butter)' }}>Chưa gán TB</span>}
                {tong[c.ma_ct] ? <span className="tag" style={{ background: 'var(--sky)' }}>NS {money(tong[c.ma_ct])}</span> : null}</span>
            </div>
            <p className="small" style={{ margin: '8px 0' }}>{summary(c)}</p>
            <button className="link" onClick={() => edit(c)}>Sửa</button><button className="link" onClick={() => del(c)}>Xóa</button>
          </div>)}
          <p className="small">Xem và sửa chi phí tay, PDF ở tab <Link href="/cai-dat/thong-bao" style={{ color: 'var(--violet)' }}>Thông báo, ngân sách, vùng miền</Link>.</p>
        </section>
      </div>
    </>
  );
}
