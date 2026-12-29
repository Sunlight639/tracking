'use client';
import { useEffect, useState } from 'react';
import '../cai-dat/cd.css';
import '../up-thong-tin/up.css';
import { api } from '../../lib/api';
import { FILES, parseMonthly, sendTable } from '../../lib/monthly';
import { parse22 } from '../../lib/doc22';
import { ChiPhiView, ThuongView, SaoLuuView } from '../../components/TienDoViews';
import PhanBoView from '../../components/PhanBoView';
import NppThieu, { luuMien51 } from '../../components/NppThieu';
import ShopSuaView from '../../components/ShopSuaView';

const qty = n => Number(n || 0).toLocaleString('en-US');
const thisMonth = () => new Date().toISOString().slice(0, 7);
const mLabel = m => m.split('-').reverse().join('/');
const TABS = [
  ['dl', 'Dữ liệu tháng'], ['cp', 'Chi phí và ngân sách'],
  ['suatct', 'Theo dõi Ontop'], ['ctnen', 'Theo dõi CT nền'],
  ['shopsua', 'Shop sữa'], ['shopsi', 'Shop sỉ'], ['sampling', 'Sampling'],
  ['th', 'Thưởng NPP'],
];
const SOON = { shopsi: 'Shop sỉ', sampling: 'Sampling' };
function stLabel(v) {
  if (!v) return ['Chưa up', 'var(--lav)'];
  const [a, b] = v.split('|');
  return a === 'xong' ? ['Đã up ' + qty(b) + ' dòng (đã gộp)', 'var(--mint)'] : ['Đang dở, hãy up lại', 'var(--butter)'];
}

function ComingSoon({ name }) {
  return <section className="panel">
    <h2>Theo dõi {name}</h2>
    <p className="small">Chưa cài đặt quy tắc theo dõi cho {name}. Khi chốt quy tắc, mục này sẽ được bổ sung.</p>
  </section>;
}

function DataTab({ thang }) {
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const load = () => api('dulieu.status', { thang }).then(setSt).catch(e => setMsg(e.message));
  useEffect(() => { setSt(null); load(); }, [thang]);

  async function runCalc(prefix) {
    setBusy('Đang tính chi phí và thưởng tháng ' + mLabel(thang) + '…');
    try { await api('tinh.run', { thang }); setMsg((prefix ? prefix + ' ' : '') + 'Đã tính xong tháng ' + mLabel(thang) + '.'); }
    catch (e) { setMsg((prefix ? prefix + ' ' : '') + 'Lỗi khi tính: ' + e.message); }
    setBusy(''); load();
  }
  async function upload(f, e) {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    setMsg('');
    try {
      const isCsv = /\.(csv|txt)$/i.test(file.name);
      if (f.id === 'f22' && !isCsv && file.size > 15 * 1024 * 1024)
        throw new Error('File Excel quá nặng (' + Math.round(file.size / 1048576) + 'MB). Hãy mở bằng Excel, Save As -> CSV UTF-8 rồi up lại.');
      setBusy('Đang đọc và gộp ' + f.label + '… (file lớn có thể mất vài phút, đừng đóng tab)');
      const parsed = f.id === 'f22' && isCsv
        ? await parse22(file, p => setBusy('Đang đọc và gộp ' + f.label + ': ' + p + '% (đừng đóng tab)'))
        : await parseMonthly(f.id, file, thang);
      const { _note, ...tables } = parsed;
      if (f.id === 'f51') await luuMien51(file, thang);
      for (const [name, rows] of Object.entries(tables))
        await sendTable(thang, name, rows, (d, t) => setBusy('Đang gửi ' + f.label + ': ' + qty(d) + ' / ' + qty(t) + ' dòng'));
      await runCalc(f.label + ' đã lưu.' + (_note ? ' ' + _note : ''));
    } catch (err) { setMsg('Lỗi ' + f.label + ': ' + err.message); setBusy(''); load(); }
  }
  async function clearMonth() {
    if (!confirm('Xóa TOÀN BỘ dữ liệu và kết quả tính của tháng ' + mLabel(thang) + '?')) return;
    setBusy('Đang xóa…');
    try { await api('dulieu.clear', { thang }); setMsg('Đã xóa dữ liệu tháng ' + mLabel(thang) + '.'); }
    catch (e) { setMsg('Lỗi: ' + e.message); }
    setBusy(''); load();
  }

  return <>
    <div className="row" style={{ alignItems: 'center', marginBottom: 14 }}>
      <button className="btn" disabled={!!busy} onClick={() => runCalc()}>Tính lại</button>
      <button className="btn ghost" disabled={!!busy} onClick={clearMonth}>Xóa dữ liệu tháng này</button>
      {st?.tinh_luc && <span className="small">Tính lần cuối: {new Date(st.tinh_luc).toLocaleString('vi-VN')}</span>}
    </div>
    {busy && <div className="msg" style={{ background: 'var(--sky)' }}>{busy}</div>}
    {msg && !busy && <div className="msg">{msg}</div>}
    <NppThieu thang={thang} refresh={st?.tinh_luc} />
    <div className="grid">
      {FILES.filter(f => f.id !== 'ten' && f.id !== 'pb').map(f => {
        const [label, color] = stLabel(st?.[f.key]);
        return <section key={f.id} className="up-card">
          <div className="up-head" style={{ background: color }}><h2>{f.label}</h2><span>{f.desc}</span></div>
          <div className="up-body">
            <span className="small">{st ? label : 'Đang tải…'}</span>
            <label className="drop" style={{ opacity: busy ? 0.5 : 1 }}>
              <input type="file" accept=".xlsx,.xls,.csv" disabled={!!busy} onChange={e => upload(f, e)} />Chọn file {f.label}
            </label>
          </div>
        </section>;
      })}
    </div>
    <div className="cd-grid">
      <section className="panel">
        <h2>Cảnh báo tính toán ({st?.warn?.length || 0})</h2>
        {!st?.warn?.length ? <p className="small">Không có cảnh báo.</p> :
          <ul className="errs" style={{ maxHeight: 260 }}>{st.warn.map(w => <li key={w}>{w}</li>)}</ul>}
        <p className="small">Cài đặt chương trình (CT nền, CTTL, Shop sữa) trước khi up 5.1, 2.2, 7.2 và 5.4. Tên CT lấy từ Cài đặt chương trình. File 2.2 lớn nên lưu CSV UTF-8 để đọc từng phần. Đổi cài đặt sau khi up thì up lại file tương ứng.</p>
      </section>
      <SaoLuuView />
    </div>
  </>;
}

export default function Page() {
  const [thang, setThang] = useState(thisMonth());
  const [tab, setTab] = useState('dl');
  return <>
    <div className="hero" style={{ background: 'var(--mint)' }}>
      <h1>Theo dõi tiến độ</h1>
      <p>Chọn tháng, up dữ liệu hệ thống và xem chi phí, suất, thưởng NPP.</p>
    </div>
    <div className="row" style={{ alignItems: 'center', marginBottom: 18 }}>
      <label className="field">Tháng <input type="month" value={thang} onChange={e => setThang(e.target.value)} /></label>
      <div className="row" style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 12, padding: 4, flexWrap: 'wrap' }}>
        {TABS.map(([k, l]) => <button key={k} className={'btn' + (tab === k ? '' : ' ghost')}
          style={tab === k ? {} : { background: 'transparent' }} onClick={() => setTab(k)}>{l}</button>)}
      </div>
    </div>
    {tab === 'dl' && <DataTab thang={thang} />}
    {tab === 'cp' && <ChiPhiView thang={thang} />}
    {tab === 'suatct' && <PhanBoView key="ontop" loai="Ontop" thang={thang} />}
    {tab === 'ctnen' && <PhanBoView key="nen" loai="CT nền" thang={thang} />}
    {tab === 'shopsua' && <ShopSuaView thang={thang} />}
    {SOON[tab] && <ComingSoon name={SOON[tab]} />}
    {tab === 'th' && <ThuongView thang={thang} />}
  </>;
}
