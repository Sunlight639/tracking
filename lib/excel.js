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

export async function readSheet(file) {
  if (file.size > 40 * 1024 * 1024) throw new Error('File lớn hơn 40MB. Hãy lưu thành CSV UTF-8 rồi up lại.');
  const isCsv = file.name.toLowerCase().endsWith('.csv');
  const wb = isCsv
    ? XLSX.read(await file.text(), { type: 'string' })
    : XLSX.read(await file.arrayBuffer(), { type: 'array' });
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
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
