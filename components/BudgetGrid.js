'use client';

const money = n => Math.round(Number(n || 0)).toLocaleString('de-DE');
const qty = n => Number(n || 0).toLocaleString('en-US');
const mLabel = m => m.split('-').reverse().join('/');

export const QG = 'Toàn quốc';

// Danh sách cột ngân sách theo phạm vi: toàn quốc = 1 cột; theo miền = các miền đã chọn
export function budgetCols(scope, sel, miens) {
  if (scope === 'qg') return [QG];
  const list = (sel || miens).filter(m => miens.includes(m));
  return list.length ? list : (miens.length ? miens : ['Chưa chia miền']);
}

// Bảng ngân sách tháng x (toàn quốc | miền). mode: 'vnd' | 'suat'
export default function BudgetGrid({ ms, miens, scope, setScope, sel, setSel, mode, cells, setCells, gts }) {
  const cols = budgetCols(scope, sel, miens);
  const cell = (m, c) => cells[m + '|' + c] || '';
  const vnd = (m, c) => mode === 'vnd' ? Number(cell(m, c)) || 0 : (Number(cell(m, c)) || 0) * (gts[m] || 0);
  const cur = sel || miens;
  const toggle = x => setSel(cur.includes(x) ? cur.filter(y => y !== x) : [...cur, x]);

  return <>
    <div className="line">Phạm vi:
      <label><input type="radio" checked={scope === 'qg'} onChange={() => setScope('qg')} /> Toàn quốc (một khoản duy nhất)</label>
      <label><input type="radio" checked={scope === 'mien'} onChange={() => setScope('mien')} /> Theo miền</label>
    </div>

    {scope === 'mien' && miens.length > 0 && <div className="line">
      <span className="small">Chọn miền áp dụng:</span>
      {miens.map(x => <button type="button" key={x} className="chip"
        style={cur.includes(x) ? { background: 'var(--mint)', fontWeight: 700 } : { opacity: 0.55 }} onClick={() => toggle(x)}>{x}</button>)}
      <button type="button" className="link" onClick={() => setSel(miens)}>Chọn hết</button>
    </div>}
    {scope === 'mien' && miens.length === 0 && <p className="small">Chưa có danh sách miền. Hãy up danh sách NPP ở trang Up thông tin, hoặc chọn "Toàn quốc".</p>}

    {!ms.length ? <p className="small">Chọn thời gian chạy để hiện bảng ngân sách.</p> :
      <div style={{ overflowX: 'auto' }}><table>
        <thead><tr><th>Tháng</th>{mode === 'suat' && <th>1 suất</th>}{cols.map(c => <th key={c}>{c}</th>)}<th>Tổng VNĐ</th></tr></thead>
        <tbody>
          {ms.map(m => <tr key={m}><td>{mLabel(m)}</td>
            {mode === 'suat' && <td>{gts[m] == null ? '—' : money(gts[m])}</td>}
            {cols.map(c => <td key={c}><input type="number" style={{ width: scope === 'qg' ? 170 : 120 }} value={cell(m, c)}
              onChange={e => setCells({ ...cells, [m + '|' + c]: e.target.value })} /></td>)}
            <td><b>{money(cols.reduce((s, c) => s + vnd(m, c), 0))}</b></td></tr>)}
          <tr><td><b>Tổng</b></td>{mode === 'suat' && <td />}
            {cols.map(c => <td key={c}><b>{money(ms.reduce((s, m) => s + vnd(m, c), 0))}</b>
              {mode === 'suat' && <div className="small">{qty(ms.reduce((s, m) => s + (Number(cell(m, c)) || 0), 0))} suất</div>}</td>)}
            <td><b>{money(ms.reduce((s, m) => s + cols.reduce((t, c) => t + vnd(m, c), 0), 0))}</b></td></tr>
        </tbody></table></div>}
  </>;
}
