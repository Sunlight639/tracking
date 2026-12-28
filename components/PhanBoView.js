'use client';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const sum = (a, k) => a.reduce((s, x) => s + (x[k] || 0), 0);

function Status({ dung, pb }) {
  if (!(pb > 0)) return <span className="small">{dung > 0 ? 'Chưa phân bổ suất' : '—'}</span>;
  const p = dung / pb;
  return <span className="tag" style={{ background: p >= 1 ? 'var(--rose)' : p >= 0.8 ? 'var(--butter)' : 'var(--mint)' }}>
    {Math.round(p * 100)}% {p >= 1 ? 'Vượt định biên' : p >= 0.8 ? 'Sắp đầy' : 'Bình thường'}</span>;
}

export default function PhanBoView({ thang, loai }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [path, setPath] = useState({}); // { p, mien, vung, npp }
  const [don, setDon] = useState(null);
  const nen = loai === 'CT nền';

  useEffect(() => {
    let live = true;
    setD(null); setErr(''); setPath({});
    api('tiendo.pb', { thang, loai }).then(r => live && setD(r)).catch(e => live && setErr(e.message));
    return () => { live = false; };
  }, [thang, loai]);
  useEffect(() => {
    let live = true;
    setDon(null);
    if (path.npp) api('tiendo.pbdon', { thang, loai, p: path.p, vung: path.vung, npp: path.npp })
      .then(r => live && setDon(r)).catch(e => live && setErr(e.message));
    return () => { live = false; };
  }, [path]);

  if (err) return <p className="small">Lỗi: {err}</p>;
  if (!d) return <p className="small">Đang tải…</p>;

  const prog = d.progs.find(x => x.p === path.p);
  const perCode = (rows, codes) => codes.length > 1 &&
    <div className="small">{codes.map(m => m + ': ' + qty(sum(rows.filter(r => r.ma_ct === m), 'suat'))).join(' · ')}</div>;

  // Bảng dùng chung cho các cấp: chương trình, miền, vùng, NPP
  function Table({ title, items, coPb }) {
    return <div style={{ overflowX: 'auto' }}><table>
      <thead><tr><th>{title}</th>{coPb && <th>Suất phân bổ</th>}<th>Suất đã dùng</th>{coPb && <th>Trạng thái</th>}
        {nen ? <th>Hộp tặng</th> : <th>Doanh số</th>}<th>{nen ? 'Chi phí' : 'Chi phí / chiết khấu'}</th></tr></thead>
      <tbody>
        {items.length === 0 && <tr><td colSpan={6} className="small">Chưa có dữ liệu.</td></tr>}
        {items.map(i => <tr key={i.key} onClick={i.open} style={{ cursor: 'pointer' }}>
          <td>▸ {i.name}</td>
          {coPb && <td>{i.pb == null ? '—' : qty(i.pb)}</td>}
          <td>{qty(sum(i.rows, 'suat'))}{perCode(i.rows, i.codes)}</td>
          {coPb && <td>{i.pb == null ? '—' : <Status dung={sum(i.rows, 'suat')} pb={i.pb} />}</td>}
          <td>{nen ? qty(sum(i.rows, 'hop')) : money(sum(i.rows, 'ds'))}</td>
          <td>{money(sum(i.rows, 'cp'))}</td>
        </tr>)}
      </tbody></table></div>;
  }

  const progItem = x => ({ key: x.p, name: x.ten, rows: d.rows.filter(r => r.p === x.p), codes: x.codes,
    pb: x.co_pb ? sum(x.pb, 'suat') : null, open: () => setPath({ p: x.p }) });

  if (!prog) return <>
    {d.warn.map(w => <div className="msg" key={w}>{w}</div>)}
    {[true, false].map(co => <section className="panel" key={String(co)} style={{ marginBottom: 14 }}>
      <h2>{co ? 'Có phân bổ' : 'Không phân bổ'}</h2>
      <Table title="Chương trình" coPb={co} items={d.progs.filter(x => x.co_pb === co).map(progItem)} />
    </section>)}
  </>;

  const all = d.rows.filter(r => r.p === prog.p);
  const inPath = x => (!path.mien || x.mien === path.mien) && (!path.vung || x.vung.toLowerCase() === path.vung.toLowerCase());
  const rows = all.filter(inPath);
  const level = !path.mien ? 'mien' : !path.vung ? 'vung' : 'npp';
  const keyOf = x => level === 'npp' ? x.npp : String(x[level]).toLowerCase();
  const pbRows = level === 'npp' ? [] : prog.pb.filter(inPath);
  const keys = [...new Set(rows.map(keyOf).concat(pbRows.map(keyOf)))];
  const items = keys.map(k => {
    const rs = rows.filter(r => keyOf(r) === k), pr = pbRows.filter(r => keyOf(r) === k);
    const first = rs[0] || pr[0];
    return { key: k, rows: rs, codes: prog.codes, pb: level === 'npp' || !prog.co_pb ? null : sum(pr, 'suat'),
      name: level === 'npp' ? (first.ten_npp || k) : first[level],
      open: () => setPath({ ...path, [level]: level === 'npp' ? k : first[level] }) };
  });
  const crumb = [['Tất cả chương trình', {}], [prog.ten, { p: prog.p }],
    path.mien && [path.mien, { p: prog.p, mien: path.mien }],
    path.vung && [path.vung, { p: prog.p, mien: path.mien, vung: path.vung }]].filter(Boolean);

  return <section className="panel">
    <div className="row">{crumb.map(([l, to]) => <button key={l} className="link" onClick={() => setPath(to)}>{l} ›</button>)}</div>
    <h2>{prog.ten}</h2>
    <p className="small">{prog.codes.map(m => {
      const rs = rows.filter(r => r.ma_ct === m);
      return <span key={m} style={{ marginRight: 18 }}><b>{m}</b>: {qty(sum(rs, 'suat'))} suất, chi phí {money(sum(rs, 'cp'))}</span>;
    })}</p>
    {!path.npp ? <Table title={{ mien: 'Miền', vung: 'Vùng', npp: 'NPP' }[level]} items={items} coPb={prog.co_pb && level !== 'npp'} />
      : !don ? <p className="small">Đang tải đơn hàng…</p> :
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Mã đơn</th><th>Mã CT</th><th>Tính suất</th><th>{nen ? 'Hộp tặng' : 'Doanh số'}</th><th>Chi phí</th></tr></thead>
          <tbody>{don.map(o => <tr key={o.ma_don}><td>{o.ma_don}</td><td>{o.ma_ct}</td><td>{o.suat ? '1' : '—'}</td>
            <td>{nen ? qty(o.hop) : money(o.ds)}</td><td>{money(o.cp)}</td></tr>)}</tbody></table></div>}
  </section>;
}
