import * as XLSX from 'xlsx';

// Chuẩn hóa tên cột: bỏ dấu, bỏ khoảng trắng, không phân biệt hoa thường
export const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');

// Đọc số: giả định giá và quy cách là số nguyên (bỏ dấu chấm, phẩy)
const num = v => typeof v === 'number' ? v : Number(String(v).replace(/[.,\s]/g, ''));

export const NPP_SPEC = [
  { key: 'ma_npp', label: 'Mã NPP', req: true },
  { key: 'ten_npp', label: 'Tên NPP' },
  { key: 'vung', label: 'Tên vùng' },
  { key: 'mien', label: 'Tên miền' },
];

export const SP_SPEC = [
  { key: 'ma_sp', label: 'Mã SP', req: true },
  { key: 'ten_sp', label: 'Tên SP' },
  { key: 'le_loc', label: 'Số lẻ trên lốc', num: true },
  { key: 'le_thung', label: 'Số lẻ trên thùng', num: true, req: true },
  { key: 'gia_thung', label: 'Giá thùng', num: true, req: true },
];

// Đọc file nhỏ (NPP, sản phẩm): trả về mảng đối tượng theo tên cột
export async function readSheet(file) {
  if (file.size > 40 * 1024 * 1024) throw new Error('File lớn hơn 40MB. Hãy lưu thành CSV UTF-8 rồi up lại.');
  const isCsv = file.name.toLowerCase().endsWith('.csv');
  const wb = isCsv
    ? XLSX.read(await file.text(), { type: 'string' })
    : XLSX.read(await file.arrayBuffer(), { type: 'array' });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
}

// ===== Đọc file lớn tiết kiệm bộ nhớ (dùng cho 2.2, 5.1, 7.2, phân bổ, Tên CT) =====
// pick(header) trả về danh sách vị trí cột cần giữ (hoặc null = giữ hết).
// Kết quả: { header, rows (mảng mảng), pos(vị trí cột gốc -> vị trí trong rows) }
export async function readTable(file, pick) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt')) return readCsv(file, pick);
  if (file.size > 40 * 1024 * 1024)
    throw new Error('File Excel lớn hơn 40MB dễ làm trình duyệt hết bộ nhớ. Hãy mở file, chọn Lưu thành "CSV UTF-8 (Comma delimited)" rồi up file .csv.');
  const wb = XLSX.read(await file.arrayBuffer(), {
    type: 'array', dense: true, sheets: 0, cellFormula: false, cellHTML: false, cellStyles: false,
    cellNF: false, cellText: false, sheetStubs: false,
  });
  const ws = wb.Sheets[wb.SheetNames[0]];
  if (!ws || !ws['!ref']) throw new Error('File không có dữ liệu.');
  const data = ws['!data'] || ws;
  const rg = XLSX.utils.decode_range(ws['!ref']);
  const val = (r, c) => { const x = data[r] && data[r][c]; return x == null || x.v == null ? '' : x.v; };
  // Dòng tiêu đề = dòng đầu tiên (trong 11 dòng đầu) có từ 2 ô trở lên có chữ
  let hr = rg.s.r;
  for (let r = rg.s.r; r <= Math.min(rg.e.r, rg.s.r + 10); r++) {
    let k = 0;
    for (let c = rg.s.c; c <= rg.e.c; c++) if (String(val(r, c)).trim() !== '') k++;
    if (k >= 2) { hr = r; break; }
  }
  const header = [];
  for (let c = rg.s.c; c <= rg.e.c; c++) header.push(String(val(hr, c)).trim());
  const keep = pick ? pick(header) : null;
  const rows = [];
  for (let r = hr + 1; r <= rg.e.r; r++) {
    const row = keep ? keep.map(i => val(r, rg.s.c + i)) : header.map((_, i) => val(r, rg.s.c + i));
    if (row.every(x => x === '')) continue;
    rows.push(row);
  }
  wb.Sheets = null;
  const pos = keep ? new Map(keep.map((c, i) => [c, i])) : null;
  return { header, rows, pos: c => pos ? (pos.has(c) ? pos.get(c) : -1) : c };
}

// Đọc CSV theo luồng, không nạp cả file vào bộ nhớ một lần.
// Tự nhận: UTF-8, UTF-16, dấu ngăn cột , ; tab |, xuống dòng kiểu Windows/Mac/Linux,
// và bỏ qua các dòng tiêu đề báo cáo phía trên dòng tên cột.
async function readCsv(file, pick) {
  const reader = file.stream().getReader();
  let dec = null, delim = ',', field = '', row = [], inQ = false, pend = false;
  let header = null, keep = null, firstRow = null, first = true;
  const rows = [];
  const setHeader = h => { header = h.map(x => x.trim()); keep = pick ? pick(header) : null; };
  const endRow = () => {
    row.push(field); field = '';
    const filled = row.filter(x => x.trim() !== '').length;
    if (filled === 0) { row = []; return; }
    if (!header) {
      if (filled >= 2) setHeader(row);
      else if (!firstRow) firstRow = row;
    } else rows.push(keep ? keep.map(i => row[i] ?? '') : row);
    row = [];
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (!dec) {
      let label = 'utf-8';
      if (value && value.length >= 2 && value[0] === 0xFF && value[1] === 0xFE) label = 'utf-16le';
      else if (value && value.length >= 2 && value[0] === 0xFE && value[1] === 0xFF) label = 'utf-16be';
      dec = new TextDecoder(label);
    }
    const text = done ? dec.decode() : dec.decode(value, { stream: true });
    if (first && text) {
      first = false;
      const line = text.split(/\r|\n/)[0];
      const cnt = { ',': 0, ';': 0, '\t': 0, '|': 0 };
      for (const ch of line) if (ch in cnt) cnt[ch]++;
      delim = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
      if (!cnt[delim]) delim = ',';
    }
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (pend) { pend = false; if (ch === '"') { field += '"'; continue; } inQ = false; }
      if (inQ) { if (ch === '"') pend = true; else field += ch; continue; }
      if (ch === '"' && field === '') inQ = true;
      else if (ch === delim) { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') endRow();
      else field += ch;
    }
    if (done) break;
  }
  if (field !== '' || row.length) endRow();
  if (!header && firstRow) setHeader(firstRow);
  if (!header) throw new Error('File không có dữ liệu.');
  const pos = keep ? new Map(keep.map((c, i) => [c, i])) : null;
  return { header, rows, pos: c => pos ? (pos.has(c) ? pos.get(c) : -1) : c };
}

export function mapRows(raw, spec) {
  if (!raw.length) throw new Error('File không có dòng dữ liệu.');
  const cols = {};
  Object.keys(raw[0]).forEach(k => cols[norm(k)] = k);
  const missing = spec.filter(s => s.req && !cols[norm(s.label)]).map(s => s.label);
  if (missing.length) throw new Error('Thiếu cột bắt buộc: ' + missing.join(', '));

  const valid = [], errors = [];
  raw.forEach((r, i) => {
    const o = {}, bad = [];
    spec.forEach(s => {
      const col = cols[norm(s.label)];
      const rawv = col ? r[col] : '';
      let v = String(rawv).trim();
      if (s.num && v !== '') {
        const n = num(rawv);
        if (isNaN(n)) bad.push(s.label + ' không phải số'); else v = n;
      }
      if (s.req && (v === '' || (s.num && v <= 0))) bad.push('thiếu ' + s.label);
      o[s.key] = v;
    });
    if (bad.length) errors.push({ row: i + 2, why: bad.join(', ') }); else valid.push(o);
  });
  return { valid, errors };
}

export function exportXlsx(filename, spec, rows) {
  const data = rows.map(r => Object.fromEntries(
    spec.map(s => [s.label, s.num ? Number(r[s.key] || 0) : String(r[s.key] ?? '')])));
  const ws = XLSX.utils.json_to_sheet(data, { header: spec.map(s => s.label) });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, filename);
}
