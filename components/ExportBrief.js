'use client';
import { useState } from 'react';
import { buildBrief } from '../lib/brief';
import { api } from '../lib/api';

export default function ExportBrief() {
  const [msg, setMsg] = useState('');
  async function getText() {
    let stats = null;
    try { stats = await api('system.stats'); } catch { /* chưa kết nối thì bỏ qua số liệu */ }
    return buildBrief(stats);
  }
  async function download() {
    const text = await getText();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
    a.download = 'brief-ctkm-' + new Date().toISOString().slice(0, 10) + '.md';
    a.click();
    setMsg('Đã tải brief xuống');
  }
  async function copy() {
    await navigator.clipboard.writeText(await getText());
    setMsg('Đã sao chép brief');
  }
  return (
    <div className="export">
      <p>Xuất toàn bộ chức năng, flow và công thức để gửi tiếp cho người làm.</p>
      <div className="row">
        <button className="btn" onClick={download}>Xuất brief</button>
        <button className="btn ghost" onClick={copy}>Sao chép</button>
      </div>
      {msg && <div className="status">{msg}</div>}
    </div>
  );
}
