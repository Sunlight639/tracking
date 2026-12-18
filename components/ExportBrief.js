'use client';
import { useState } from 'react';
import { buildBrief } from '../lib/brief';
import { BRIEF_LOG } from '../lib/brief-log';
import { BRIEF_LOG2 } from '../lib/brief-log2';
import { BRIEF_LOG3 } from '../lib/brief-log3';
import { BRIEF_LOG4 } from '../lib/brief-log4';
import { api } from '../lib/api';

const makeText = stats => buildBrief(stats) + BRIEF_LOG + BRIEF_LOG2 + BRIEF_LOG3 + BRIEF_LOG4;
const fileName = () => 'brief-ctkm-' + new Date().toISOString().slice(0, 10) + '.md';

// Lấy số dòng từng tab, chờ tối đa 15 giây (không bắt buộc cho brief)
function getStats() {
  return Promise.race([
    api('system.stats'),
    new Promise((_, rej) => setTimeout(() => rej(new Error('Apps Script phản hồi quá chậm (hơn 15 giây)')), 15000)),
  ]);
}

export default function ExportBrief() {
  const [msg, setMsg] = useState('');
  const [view, setView] = useState('');
  const [busy, setBusy] = useState(false);

  function download(text) {
    const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/markdown;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = fileName(); a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
  }

  function onDownload() {
    try {
      download(makeText(null));
      setMsg('Đã tải brief xuống. Không thấy file trong thư mục Tải xuống thì bấm "Xem" để sao chép thủ công.');
    } catch (e) { setMsg('Lỗi khi tải: ' + e.message); }
  }

  async function onCopy() {
    try {
      const text = makeText(null);
      try { await navigator.clipboard.writeText(text); setMsg('Đã sao chép brief.'); }
      catch { setView(text); setMsg('Trình duyệt chặn sao chép tự động. Hãy bấm "Chọn hết" trong khung rồi sao chép.'); }
    } catch (e) { setMsg('Lỗi: ' + e.message); }
  }

  function onView() {
    try { setView(makeText(null)); setMsg(''); } catch (e) { setMsg('Lỗi: ' + e.message); }
  }

  async function onWithStats() {
    setBusy(true); setMsg('Đang lấy số dòng dữ liệu…');
    try {
      let stats = null, note = '';
      try { stats = await getStats(); } catch (e) { note = ' (không lấy được số dòng: ' + e.message + ')'; }
      download(makeText(stats));
      setMsg('Đã tải brief' + (stats ? ' kèm số dòng dữ liệu.' : '.') + note);
    } catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy(false);
  }

  return (
    <div className="export">
      <p>Xuất toàn bộ chức năng, flow và công thức để gửi tiếp cho người làm.</p>
      <div className="row">
        <button className="btn" onClick={onDownload}>Xuất brief</button>
        <button className="btn ghost" onClick={onCopy}>Sao chép</button>
        <button className="btn ghost" onClick={onView}>Xem</button>
      </div>
      <button className="link" disabled={busy} onClick={onWithStats} style={{ marginTop: 8, padding: 0 }}>Kèm số dòng dữ liệu</button>
      {msg && <div className="status">{msg}</div>}

      {view && <div onClick={() => setView('')}
        style={{ position: 'fixed', inset: 0, background: '#2E2A4766', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 50 }}>
        <div onClick={e => e.stopPropagation()}
          style={{ background: '#fff', borderRadius: 16, padding: 16, width: '100%', maxWidth: 900, height: '85vh', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>Brief ({view.length.toLocaleString('en-US')} ký tự)</b>
            <span className="row">
              <button className="btn" onClick={e => { const ta = e.currentTarget.closest('div[style]').parentElement.querySelector('textarea'); ta.focus(); ta.select(); }}>Chọn hết</button>
              <button className="btn ghost" onClick={() => setView('')}>Đóng</button>
            </span>
          </div>
          <textarea readOnly value={view}
            style={{ flex: 1, width: '100%', font: '12px/1.5 ui-monospace, Menlo, monospace', border: '1px solid #E4E2F0', borderRadius: 10, padding: 10, resize: 'none' }} />
        </div>
      </div>}
    </div>
  );
}
