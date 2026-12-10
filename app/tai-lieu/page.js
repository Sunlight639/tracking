'use client';
import { useEffect, useState } from 'react';
import '../cai-dat/cd.css';
import '../up-thong-tin/up.css';
import { api } from '../../lib/api';

const CHUNK = 1572864; // 1,5MB (bội số 256KB theo yêu cầu của Drive)
const MAX = 50 * 1024 * 1024;
const dLabel = d => d ? d.slice(0, 10).split('-').reverse().join('/') : '';
const toB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.onerror = () => rej(new Error('Không đọc được file')); r.readAsDataURL(blob); });

async function uploadPdf(file, onProg) {
  const url = await api('pdf.start', { name: file.name, size: file.size });
  for (let start = 0; start < file.size; start += CHUNK) {
    const data = await toB64(file.slice(start, start + CHUNK));
    let r;
    for (let t = 0; ; t++) {
      try { r = await api('pdf.chunk', { url, start, size: file.size, data }); break; }
      catch (e) { if (t >= 2) throw e; }
    }
    onProg(Math.min(start + CHUNK, file.size) / file.size);
    if (r.done) return r.file_id;
  }
  throw new Error('Tải lên chưa hoàn tất, hãy thử lại.');
}

export default function Page() {
  const [list, setList] = useState([]);
  const [counts, setCounts] = useState({});
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const [pdfs, setPdfs] = useState(null);
  const [ten, setTen] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [view, setView] = useState(null);

  useEffect(() => {
    Promise.all([api('thongbao.list'), api('pdf.counts')]).then(([a, c]) => {
      const goc = a.filter(t => !t.goc_id && !t.an).sort((x, y) => x.tao_luc < y.tao_luc ? 1 : -1);
      setList(a.filter(t => !t.an)); setCounts(c);
      const want = window.location.hash.slice(1);
      setSel(a.find(t => t.id === want) || goc[0] || null);
    }).catch(e => setMsg(e.message));
  }, []);
  const loadPdfs = t => { setPdfs(null); api('pdf.list', { tb_id: t.id }).then(setPdfs).catch(e => setMsg(e.message)); };
  useEffect(() => { if (sel) { loadPdfs(sel); window.location.hash = sel.id; } }, [sel]);

  async function upload() {
    if (!ten.trim()) return setMsg('Hãy nhập tên tài liệu.');
    if (!file) return setMsg('Hãy chọn file PDF.');
    if (file.size > MAX) return setMsg('File lớn hơn 50MB, hãy nén lại rồi tải lên.');
    setMsg('');
    try {
      setBusy('Đang tải lên 0%');
      const file_id = await uploadPdf(file, p => setBusy('Đang tải lên ' + Math.round(p * 100) + '%'));
      await api('pdf.finish', { tb_id: sel.id, ten: ten.trim(), file_id });
      setTen(''); setFile(null); setMsg('Đã tải lên ' + ten.trim() + '.');
      setCounts(c => ({ ...c, [sel.id]: (c[sel.id] || 0) + 1 })); loadPdfs(sel);
    } catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy('');
  }
  async function del(p) {
    if (!confirm('Xóa tài liệu "' + p.ten + '"?')) return;
    await api('pdf.delete', { id: p.id });
    setCounts(c => ({ ...c, [sel.id]: Math.max((c[sel.id] || 1) - 1, 0) })); loadPdfs(sel);
  }

  const shown = list.filter(t => (t.so_tb + ' ' + t.ten).toLowerCase().includes(q.toLowerCase()));
  const goc = shown.filter(t => !t.goc_id);

  return <>
    <div className="hero" style={{ background: 'var(--rose)' }}>
      <h1>Tài liệu PDF</h1>
      <p>Mỗi thông báo có thể có nhiều PDF, tối đa 50MB mỗi file. File lưu trong thư mục Drive "PDF CTKM". Muốn người khác xem được thì chia sẻ thư mục đó cho họ.</p>
    </div>
    {msg && <div className="msg">{msg}</div>}
    <div className="cd-grid" style={{ gridTemplateColumns: 'minmax(0,.8fr) minmax(0,1.4fr)' }}>
      <section className="panel">
        <input type="text" placeholder="Tìm số TB hoặc tên" value={q} onChange={e => setQ(e.target.value)} style={{ width: '100%', marginBottom: 12 }} />
        {goc.length === 0 && <p className="small">Chưa có thông báo nào.</p>}
        {goc.map(g => [g, ...shown.filter(c => c.goc_id === g.id)].map(t =>
          <button key={t.id} onClick={() => setSel(t)} style={{ display: 'flex', justifyContent: 'space-between', width: '100%', textAlign: 'left', font: 'inherit', border: 0, cursor: 'pointer', padding: '10px 12px', paddingLeft: t.goc_id ? 30 : 12, borderRadius: 12, marginBottom: 4, background: sel?.id === t.id ? 'var(--lav)' : 'transparent', color: 'var(--ink)' }}>
            <span><b>{t.goc_id ? '↳ ' : ''}{t.so_tb}</b><span className="small"> {t.ten}</span></span>
            <span className="tag">{counts[t.id] || 0} PDF</span>
          </button>))}
      </section>

      <section className="panel">
        {!sel ? <p className="small">Chọn một thông báo ở bên trái.</p> : <>
          <h2>{sel.so_tb}: {sel.ten}</h2>
          <div className="rule">
            <h3>Tải lên PDF</h3>
            <div className="row" style={{ alignItems: 'center' }}>
              <input type="text" placeholder="Tên tài liệu (bắt buộc)" value={ten} onChange={e => setTen(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
              <label className="btn ghost" style={{ display: 'inline-block' }}>
                <input type="file" accept="application/pdf,.pdf" style={{ display: 'none' }} onChange={e => setFile(e.target.files[0] || null)} />
                {file ? file.name.slice(0, 28) : 'Chọn file PDF'}
              </label>
              <button className="btn" disabled={!!busy} onClick={upload}>{busy || 'Tải lên'}</button>
            </div>
          </div>
          {!pdfs ? <p className="small">Đang tải…</p> : pdfs.length === 0 ? <p className="small">Thông báo này chưa có PDF.</p> :
            <table><thead><tr><th>Tên tài liệu</th><th>Ngày tải</th><th /></tr></thead>
              <tbody>{pdfs.map(p => <tr key={p.id}><td><b>{p.ten}</b></td><td>{dLabel(p.tao_luc)}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="link" onClick={() => setView(p)}>Xem</button>
                  <a className="link" href={'https://drive.google.com/file/d/' + p.file_id + '/view'} target="_blank" rel="noreferrer">Mở tab mới</a>
                  <a className="link" href={'https://drive.google.com/uc?export=download&id=' + p.file_id}>Tải xuống</a>
                  <button className="link" onClick={() => del(p)}>Xóa</button>
                </td></tr>)}</tbody></table>}
        </>}
      </section>
    </div>

    {view && <div style={{ position: 'fixed', inset: 0, background: '#2E2A4733', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 16, zIndex: 20 }} onClick={() => setView(null)}>
      <div className="panel" style={{ width: '100%', maxWidth: 900, height: '85vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}><h2 style={{ margin: 0 }}>{view.ten}</h2><button className="btn ghost" onClick={() => setView(null)}>Đóng</button></div>
        <iframe src={'https://drive.google.com/file/d/' + view.file_id + '/preview'} style={{ flex: 1, border: 0, borderRadius: 12 }} />
        <p className="small">Nếu không hiện được, hãy đăng nhập tài khoản Google đã được chia sẻ thư mục "PDF CTKM".</p>
      </div>
    </div>}
  </>;
}
