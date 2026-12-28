'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import './cai-dat/cd.css';
import { api } from '../lib/api';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const compact = n => {
  n = Number(n || 0); const a = Math.abs(n);
  return a >= 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + ' tỷ'
    : a >= 1e6 ? (n / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace('.', ',') + ' tr'
    : a >= 1e3 ? Math.round(n / 1e3) + ' k' : String(Math.round(n));
};
const mShort = m => m.slice(5) + '/' + m.slice(2, 4);
const COLORS = { 'CT nền': '#9ED9BF', Ontop: '#F2A7B5', CTKM: '#8FB8F0', CTTL: '#F5D77A', CTTB: '#C3B5F0', 'CT khác': '#F4B98F', 'Chưa cài đặt': '#C9C6D8', 'Không mã CT': '#E0DDEC' };
const colorOf = l => COLORS[l] || '#C9C6D8';
const barColor = p => p >= 100 ? '#F2A7B5' : p >= 80 ? '#F5D77A' : '#9ED9BF';
const ST = { 'Bình thường': 'var(--mint)', 'Sắp đầy': 'var(--butter)', 'Vượt định biên': 'var(--rose)' };

function Donut({ data }) {
  const total = data.reduce((s, x) => s + x.v, 0);
  const R = 60, C = 2 * Math.PI * R;
  let off = 0;
  return <svg viewBox="0 0 160 160" width="190" height="190" style={{ flexShrink: 0 }}>
    <circle cx="80" cy="80" r={R} fill="none" stroke="#EEEAF8" strokeWidth="26" />
    {total > 0 && data.filter(x => x.v > 0).map(x => {
      const len = x.v / total * C;
      const el = <circle key={x.k} cx="80" cy="80" r={R} fill="none" stroke={x.color} strokeWidth="26"
        strokeDasharray={len + ' ' + (C - len)} strokeDashoffset={-off} transform="rotate(-90 80 80)">
        <title>{x.k}: {money(x.v)} ({Math.round(x.v / total * 100)}%)</title></circle>;
      off += len; return el;
    })}
    <text x="80" y="76" textAnchor="middle" fontSize="11" fill="#6E6A86">Tổng chi phí</text>
    <text x="80" y="94" textAnchor="middle" fontSize="14" fontWeight="700" fill="#2E2A47">{compact(total)}</text>
  </svg>;
}

function MonthBars({ months, loais }) {
  const W = 640, H = 230, P = { l: 52, r: 12, t: 12, b: 28 };
  const max = Math.max(1, ...months.map(m => Math.max(m.ns, m.tong)));
  const bw = (W - P.l - P.r) / Math.max(months.length, 1);
  const y = v => P.t + (H - P.t - P.b) * (1 - v / max);
  return <svg viewBox={'0 0 ' + W + ' ' + H} style={{ width: '100%' }}>
    {[0, 0.5, 1].map(f => <g key={f}>
      <line x1={P.l} x2={W - P.r} y1={y(max * f)} y2={y(max * f)} stroke="#E4E2F0" />
      <text x={P.l - 6} y={y(max * f) + 4} textAnchor="end" fontSize="10" fill="#6E6A86">{compact(max * f)}</text></g>)}
    {months.map((m, i) => {
      let acc = 0; const x = P.l + i * bw + bw * 0.2, w = bw * 0.6;
      return <g key={m.thang}>
        {loais.map(l => {
          const v = m.by[l] || 0; if (!v) return null;
          const y1 = y(acc + v), h = y(acc) - y1; acc += v;
          return <rect key={l} x={x} y={y1} width={w} height={h} rx="2" fill={colorOf(l)}><title>{mShort(m.thang)} · {l}: {money(v)}</title></rect>;
        })}
        {m.ns > 0 && <line x1={x - 5} x2={x + w + 5} y1={y(m.ns)} y2={y(m.ns)} stroke="#2E2A47" strokeWidth="2" strokeDasharray="4 2">
          <title>Ngân sách {mShort(m.thang)}: {money(m.ns)}</title></line>}
        <text x={x + w / 2} y={H - 9} textAnchor="middle" fontSize="10" fill="#6E6A86">{mShort(m.thang)}</text>
      </g>;
    })}
  </svg>;
}

function Track({ pct, color }) {
  return <div style={{ background: 'var(--line)', borderRadius: 99, height: 9 }}>
    <div style={{ width: Math.min(pct, 100) + '%', background: color, height: 9, borderRadius: 99 }} /></div>;
}

export default function Home() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('tongquan.data').then(setD).catch(e => setErr(e.message)); }, []);

  const Hero = <div className="hero" style={{ background: 'var(--sky)' }}>
    <h1>Tổng quan chương trình</h1><p>Theo dõi ngân sách, chi phí, cảnh báo và suất phân bổ. Thêm hoặc sửa thông báo ở Cài đặt chương trình.</p></div>;
  if (!d) return <>{Hero}<p className="small">{err ? 'Chưa kết nối được dữ liệu: ' + err : 'Đang tải…'}</p></>;

  const c = d.counts;
  const pctAll = c.ns > 0 ? c.cp / c.ns * 100 : null;
  const loais = Object.keys(d.byLoai).sort((a, b) => d.byLoai[b] - d.byLoai[a]);
  const donut = loais.map(l => ({ k: l, v: d.byLoai[l], color: colorOf(l) }));
  const top = d.tbs.filter(t => t.pct != null).sort((a, b) => b.pct - a.pct).slice(0, 8);
  const late = d.tbs.filter(t => t.qua_han);
  const maxMien = Math.max(1, ...d.mien.map(r => Math.max(r.ns, r.cp)));
  const Kpi = ({ bg, v, label, hint }) => <div className="alert" style={{ background: bg }}><b>{v}</b>{label}{hint && <div className="small">{hint}</div>}</div>;

  return <>
    {Hero}
    <div className="grid">
      <Kpi bg="var(--sky)" v={compact(c.ns)} label="Tổng ngân sách" hint={c.tong + ' thông báo, ' + c.chay + ' đang chạy'} />
      <Kpi bg="var(--mint)" v={compact(c.cp)} label="Đã chi" hint={pctAll == null ? 'Chưa có ngân sách' : Math.round(pctAll) + '% ngân sách'} />
      <Kpi bg="var(--rose)" v={c.vuot} label="Thông báo vượt ngân sách" hint="từ 100%" />
      <Kpi bg="var(--butter)" v={c.sap} label="Thông báo sắp vượt" hint="từ 80% đến dưới 100%" />
      <Kpi bg="var(--peach)" v={c.qua_han} label="Quá hạn chưa quyết toán" hint={late.slice(0, 4).map(t => t.so_tb).join(', ')} />
      <Kpi bg="var(--lav)" v={c.chua_cai} label="Mã CT chưa cài đặt" hint={c.chua_cai ? 'Cài ở Cài đặt chương trình' : 'Đã cài đủ'} />
    </div>

    <div className="cd-grid" style={{ marginBottom: 18 }}>
      <section className="panel">
        <h2>Chi phí theo phân loại chương trình</h2>
        {loais.length === 0 ? <p className="small">Chưa có chi phí. Up dữ liệu tháng hoặc nhập chi phí tay.</p> :
          <div className="row" style={{ alignItems: 'center', flexWrap: 'nowrap' }}>
            <Donut data={donut} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {donut.map(x => <div key={x.k} className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap', marginBottom: 6 }}>
                <span><span className="dot" style={{ background: x.color, display: 'inline-block', marginRight: 8 }} />{x.k}
                  {d.ctCount[x.k] ? <span className="small"> ({d.ctCount[x.k]} mã CT)</span> : null}</span>
                <b title={money(x.v)}>{compact(x.v)}</b></div>)}
            </div>
          </div>}
      </section>
      <section className="panel">
        <h2>Chi phí theo tháng và ngân sách</h2>
        {d.months.length === 0 ? <p className="small">Chưa có dữ liệu theo tháng.</p> : <>
          <MonthBars months={d.months} loais={loais} />
          <p className="small">Cột là chi phí xếp chồng theo phân loại; vạch nét đứt là ngân sách của tháng đó.</p></>}
      </section>
    </div>

    <div className="cd-grid" style={{ marginBottom: 18 }}>
      <section className="panel">
        <h2>Thông báo theo % ngân sách đã dùng</h2>
        {top.length === 0 ? <p className="small">Chưa có thông báo có ngân sách.</p> : top.map(t => <div key={t.id} style={{ marginBottom: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
            <span style={{ minWidth: 0 }}><b>{t.so_tb}</b> <span className="small">{t.ten}</span></span>
            <b style={{ color: t.pct >= 100 ? '#B5455A' : 'inherit' }}>{Math.round(t.pct)}%</b></div>
          <Track pct={t.pct} color={barColor(t.pct)} />
          <div className="small">{money(t.cp)} / {money(t.ns)}{t.qua_han ? ' · quá hạn chưa quyết toán' : ''}</div>
        </div>)}
      </section>
      <section className="panel">
        <h2>Ngân sách và chi phí theo miền</h2>
        {d.mien.length === 0 ? <p className="small">Chưa có dữ liệu theo miền.</p> : <>
          {d.mien.map(r => <div key={r.mien} style={{ marginBottom: 12 }}>
            <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}><b>{r.mien}</b>
              <span className="small">{r.ns > 0 ? Math.round(r.cp / r.ns * 100) + '%' : '—'}</span></div>
            <Track pct={r.ns / maxMien * 100} color="#B9CDF3" />
            <div style={{ height: 3 }} />
            <Track pct={r.cp / maxMien * 100} color={r.ns > 0 && r.cp > r.ns ? '#F2A7B5' : '#9ED9BF'} />
            <div className="small">Ngân sách {compact(r.ns)} · Chi phí {compact(r.cp)}</div>
          </div>)}
          <p className="small">Thanh xanh dương: ngân sách. Thanh xanh lá (hồng nếu vượt): chi phí.</p></>}
      </section>
    </div>

    <section className="panel" style={{ marginBottom: 18 }}>
      <h2>Suất phân bổ{d.suat ? ' (tháng ' + d.suat.thang.split('-').reverse().join('/') + ')' : ''}</h2>
      {!d.suat ? <p className="small">Chưa có dữ liệu phân bổ. Up file Phân bổ và file 5.1 ở Theo dõi tiến độ.</p> : <>
        <div className="row" style={{ marginBottom: 12 }}>
          {['Bình thường', 'Sắp đầy', 'Vượt định biên'].map(k => <span key={k} className="tag" style={{ background: ST[k], fontSize: 13, padding: '4px 12px' }}>{k}: {d.suat.dem[k] || 0} / {d.suat.tong_vung} vùng</span>)}
        </div>
        {d.suat.top.length === 0 ? <p className="small">Chưa có vùng nào từ 80% định biên.</p> :
          <div style={{ overflowX: 'auto' }}><table>
            <thead><tr><th>Chương trình</th><th>Vùng</th><th>Đã dùng / định biên</th><th>%</th><th>Trạng thái</th></tr></thead>
            <tbody>{d.suat.top.map(r => <tr key={r.ten + r.vung}><td>{r.ten}</td><td>{r.vung}</td><td>{money(r.dung)} / {money(r.pb)}</td>
              <td style={{ minWidth: 110 }}><Track pct={r.pt} color={barColor(r.pt)} /><span className="small">{Math.round(r.pt)}%</span></td>
              <td><span className="tag" style={{ background: ST[r.tt] }}>{r.tt}</span></td></tr>)}</tbody></table></div>}
        <p className="small"><Link href="/tien-do" style={{ color: 'var(--violet)' }}>Xem chi tiết ở Theo dõi tiến độ</Link></p></>}
    </section>
  </>;
}
