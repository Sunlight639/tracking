'use client';
import { useState } from 'react';
import '../cai-dat/cd.css';
import '../up-thong-tin/up.css';
import { readTable } from '../../lib/excel';

const letter = i => { let t = '', x = i + 1; while (x > 0) { const m = (x - 1) % 26; t = String.fromCharCode(65 + m) + t; x = Math.floor((x - 1) / 26); } return t; };
const show = v => String(v ?? '').slice(0, 60);

export default function Page() {
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setErr(''); setR(null); setBusy(true);
    try {
      const b = new Uint8Array(await file.slice(0, 4096).arrayBuffer());
      const xlsx = b[0] === 0x50 && b[1] === 0x4B;
      const label = b[0] === 0xFF && b[1] === 0xFE ? 'utf-16le' : b[0] === 0xFE && b[1] === 0xFF ? 'utf-16be' : 'utf-8';
      const enc = xlsx ? 'File Excel (.xlsx)' : label === 'utf-8' ? (b[0] === 0xEF && b[1] === 0xBB ? 'UTF-8 có BOM' : 'UTF-8') : label.toUpperCase();
      const lines = xlsx ? [] : new TextDecoder(label).decode(b).split(/\r\n|\r|\n/).filter(x => x.trim()).slice(0, 3).map(x => x.slice(0, 300));
      const t = await readTable(file, h => h.slice(0, 60).map((_, i) => i));
      setR({ name: file.name, size: file.size, enc, lines, header: t.header, rows: t.rows.length, sample: t.rows[0] || [], sample2: t.rows[1] || [] });
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }

  return <>
    <div className="hero" style={{ background: 'var(--sky)' }}>
      <h1>Kiểm tra file</h1>
      <p>Chọn file để xem máy đọc thấy gì. Không lưu gì lên hệ thống. Chụp màn hình trang này gửi người hỗ trợ nếu up file bị lỗi.</p>
    </div>
    <label className="drop" style={{ display: 'block', marginBottom: 16 }}>
      <input type="file" accept=".xlsx,.xls,.csv,.txt" onChange={pick} />{busy ? 'Đang đọc…' : 'Chọn file cần kiểm tra'}
    </label>
    {err && <div className="msg" style={{ background: 'var(--rose)' }}>Lỗi khi đọc: {err}</div>}
    {r && <>
      <section className="panel" style={{ marginBottom: 14 }}>
        <h2>{r.name}</h2>
        <p className="small">Dung lượng {(r.size / 1048576).toFixed(1)} MB · Dạng file: <b>{r.enc}</b> · Số cột đọc được: <b>{r.header.length}</b> · Số dòng dữ liệu: <b>{r.rows.toLocaleString('en-US')}</b></p>
        {r.header.length <= 1 && <div className="msg" style={{ background: 'var(--butter)' }}>Chỉ thấy 1 cột: file đang bị đọc sai cách ngăn cột. Xem "3 dòng đầu của file" bên dưới để biết file ngăn bằng ký tự gì.</div>}
        {r.lines.length > 0 && <>
          <p className="small" style={{ marginBottom: 4 }}>3 dòng đầu của file (nguyên văn):</p>
          <pre style={{ background: '#FAF9FE', border: '1px solid var(--line)', borderRadius: 10, padding: 10, whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: 12 }}>{r.lines.join('\n')}</pre>
        </>}
      </section>
      <section className="panel">
        <h2>Các cột đọc được</h2>
        <div style={{ overflowX: 'auto' }}><table>
          <thead><tr><th>Cột</th><th>Tên cột</th><th>Dòng dữ liệu 1</th><th>Dòng dữ liệu 2</th></tr></thead>
          <tbody>{r.header.slice(0, 60).map((h, i) => <tr key={i}>
            <td><b>{letter(i)}</b></td><td>{h || '(trống)'}</td><td>{show(r.sample[i])}</td><td>{show(r.sample2[i])}</td></tr>)}</tbody></table></div>
        {r.header.length > 60 && <p className="small">Chỉ hiện 60 cột đầu.</p>}
      </section>
    </>}
  </>;
}
