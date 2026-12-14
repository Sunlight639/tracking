import { readSheet, norm } from './excel';
import { api } from './api';

// Cột chứa Doanh số của đơn hàng trong file 5.1 (chữ cột Excel, ví dụ 'AB').
// Để trống = chưa dùng, cột Doanh số trong bảng theo dõi suất sẽ ẩn.
const COT_DOANH_SO = '';

const s = v => String(v ?? '').trim();

// Đọc số: hỗ trợ 150000, "150.000", "1.234.567", "1,234.56", "1.234,56"
function n(value) {
  if (typeof value === 'number') return isFinite(value) ? value : 0;
  let t = s(value).replace(/[₫đ\s]/gi, '').replace(/[^\d,.-]/g, '');
  if (!t) return 0;
  if (t.includes(',') && t.includes('.')) {
    t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (t.includes(',')) {
    const p = t.split(',');
    t = p.length === 2 && p[1].length <= 2 ? p[0].replace(/\./g, '') + '.' + p[1] : t.replace(/,/g, '');
  } else if (t.includes('.')) {
    const p = t.split('.');
    if ((p.length === 2 && p[1].length === 3) || p.length > 2) t = t.replace(/\./g, '');
  }
  const r = Number(t);
  return isFinite(r) ? r : 0;
}

// Chữ cột Excel -> số thứ tự (A = 0)
const colNum = L => L.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;

function cols(raw, need) {
  const map = {};
  Object.keys(raw[0] || {}).forEach(k => map[norm(k)] = k);
  const miss = need.filter(x => !map[norm(x)]);
  if (miss.length) throw new Error('Thiếu cột bắt buộc: ' + miss.join(', '));
  return x => map[norm(x)];
}

export const FILES = [
  { id: 'f22', label: 'File 2.2', desc: 'Doanh số', key: 'f22' },
  { id: 'f51', label: 'File 5.1', desc: 'Khuyến mãi', key: 'km51' },
  { id: 'f72', label: 'File 7.2', desc: 'Trưng bày', key: 'f72' },
  { id: 'pb', label: 'Phân bổ', desc: 'Suất phân bổ', key: 'pb' },
  { id: 'ten', label: 'Tên CT', desc: 'Quy ước Mã CT và Tên CT', key: 'ten' },
];

// Đọc file, lọc và gộp ngay trên trình duyệt. Trả về { tên bảng: [dòng] }
export async function parseMonthly(id, file, thang) {
  const raw = await readSheet(file);
  if (!raw.length) throw new Error('File không có dữ liệu.');
  const g = {};

  if (id === 'f22') {
    const c = cols(raw, ['Mã NPP', 'Mã Sản Phẩm', 'Số lượng Lẻ', 'Doanh Số', 'Brand']);
    raw.forEach(r => {
      if (!s(r[c('Brand')])) return;
      const npp = s(r[c('Mã NPP')]), sp = s(r[c('Mã Sản Phẩm')]), k = npp + '|' + sp;
      const o = g[k] = g[k] || { ma_npp: npp, ma_sp: sp, sl_le: 0, doanh_so: 0 };
      o.sl_le += n(r[c('Số lượng Lẻ')]); o.doanh_so += n(r[c('Doanh Số')]);
    });
    return { f22: Object.values(g) };
  }

  if (id === 'f51') {
    // Theo vị trí cột: E = tên NPP, G = tên vùng, N = mã CT, W = mã đơn hàng, AE = loại hàng, AK = tiền chiết khấu
    const K = Object.keys(raw[0]);
    if (K.length <= colNum('AK')) throw new Error('File 5.1 phải có tới cột AK, nhưng file chỉ có ' + K.length + ' cột.');
    const at = (r, L) => r[K[colNum(L)]];
    const c = cols(raw, ['Mã NPP', 'Mã SP', 'Số Lượng KM']);
    const cds = await api('caidat.list');
    const nen = new Set(cds.filter(x => x.phan_loai === 'CT nền').map(x => x.ma_ct));
    if (nen.size && !raw.some(r => norm(at(r, 'AE')) === 'hangkm'))
      throw new Error('Có CT nền nhưng cột AE ("' + K[colNum('AE')] + '") không có giá trị "Hàng KM". Hãy kiểm tra lại file 5.1.');
    const dsCol = COT_DOANH_SO.trim().toUpperCase();
    if (dsCol && K.length <= colNum(dsCol)) throw new Error('File 5.1 không có cột ' + dsCol + ' (cột Doanh số).');

    const don = {}, ord = {};
    raw.forEach(r => {
      const ct = s(at(r, 'N')).split(',')[0].trim();
      if (!ct) return;
      const isNen = nen.has(ct), hkm = norm(at(r, 'AE')) === 'hangkm';
      if (isNen && !hkm) return; // CT nền: chỉ lấy dòng "Hàng KM"
      const npp = s(r[c('Mã NPP')]), sp = s(r[c('Mã SP')]);
      const t = n(at(r, 'AK')), sl = n(r[c('Số Lượng KM')]);
      const vung = s(at(r, 'G')), tenNpp = s(at(r, 'E')) || npp, ma = s(at(r, 'W'));

      // Bảng chi phí (theo NPP, mã CT, SP)
      const k = npp + '|' + ct + '|' + sp;
      const o = g[k] = g[k] || { ma_npp: npp, ma_ct: ct, ma_sp: sp, sl_km: 0, tien_ck: 0 };
      o.sl_km += sl; o.tien_ck += t;

      // Bảng đơn hàng (theo mã CT, vùng, mã đơn, NPP) cho tab Theo dõi suất CT
      const dk = [ct, vung, ma, tenNpp].join('|');
      const d = don[dk] = don[dk] || { ma_ct: ct, vung, ma_don: ma, npp: tenNpp, tien_ck: 0, doanh_so: 0, pos: '' };
      d.tien_ck += t;
      if (dsCol) d.doanh_so += n(at(r, dsCol));
      if (isNen ? sl > 0 : t > 0) d.pos = '1';

      // Bảng suất cũ (theo mã CT, vùng, NPP)
      if (ma) {
        const ok = ct + '|' + ma;
        const od = ord[ok] = ord[ok] || { ma_ct: ct, vung, ma_npp: npp, tien: 0, hkm: false };
        od.tien += t;
        if (isNen && sl > 0) od.hkm = true;
      }
    });
    const su = {};
    Object.values(ord).forEach(o => {
      if (nen.has(o.ma_ct) ? !o.hkm : o.tien <= 0) return;
      const k = o.ma_ct + '|' + o.vung + '|' + o.ma_npp;
      const x = su[k] = su[k] || { ma_ct: o.ma_ct, vung: o.vung, ma_npp: o.ma_npp, so_suat: 0 };
      x.so_suat++;
    });
    return { km51: Object.values(g), suat51: Object.values(su), don51: Object.values(don) };
  }

  if (id === 'f72') {
    const c = cols(raw, ['Kỳ', 'Mã NPP', 'Mã CTTB', 'Trade chấm']);
    const ky = thang.replace('-', '');
    raw.forEach(r => {
      if (s(r[c('Kỳ')]) !== ky || norm(r[c('Trade chấm')]) !== 'dat') return;
      const npp = s(r[c('Mã NPP')]), ct = s(r[c('Mã CTTB')]);
      g[npp + '|' + ct] = { ma_npp: npp, ma_ct: ct };
    });
    return { f72: Object.values(g) };
  }

  if (id === 'ten') {
    // Cột A = Mã CT, cột B = Tên CT. Nhiều mã có thể cùng một tên, mỗi mã chỉ một tên.
    const K = Object.keys(raw[0]);
    if (K.length < 2) throw new Error('File Tên CT cần 2 cột: Mã CT, Tên CT.');
    raw.forEach((r, i) => {
      const code = s(r[K[0]]), name = s(r[K[1]]);
      if (!code && !name) return;
      if (!code || !name) throw new Error('File Tên CT, dòng ' + (i + 2) + ': phải có đủ Mã CT và Tên CT.');
      if (code.includes(',')) throw new Error('File Tên CT, dòng ' + (i + 2) + ': mỗi dòng chỉ một Mã CT.');
      const k = code.toLowerCase();
      if (g[k] && g[k].ten_ct.toLowerCase() !== name.toLowerCase())
        throw new Error('Mã CT "' + code + '" đang được gán cho nhiều Tên CT khác nhau.');
      g[k] = { ma_ct: code, ten_ct: name };
    });
    return { ten: Object.values(g) };
  }

  // Phân bổ: cột thứ 3 có thể đặt tên "Tên CT" hoặc "Mã CT"
  const map = {};
  Object.keys(raw[0]).forEach(k => map[norm(k)] = k);
  const miss = ['Tên Miền', 'Tên vùng', 'Cơ cấu CT', 'Suất phân bổ'].filter(x => !map[norm(x)]);
  const ctCol = map[norm('Tên CT')] || map[norm('Mã CT')];
  if (!ctCol) miss.push('Tên CT');
  if (miss.length) throw new Error('Thiếu cột bắt buộc: ' + miss.join(', '));
  raw.forEach(r => {
    const mien = s(r[map[norm('Tên Miền')]]), vung = s(r[map[norm('Tên vùng')]]), ct = s(r[ctCol]);
    if (!ct) return;
    const k = mien + '|' + vung + '|' + ct;
    const o = g[k] = g[k] || { mien, vung, ma_ct: ct, co_cau: s(r[map[norm('Cơ cấu CT')]]), suat: 0 };
    o.suat += n(r[map[norm('Suất phân bổ')]]);
  });
  return { pb: Object.values(g) };
}

// Gửi lên theo đợt 3.000 dòng, mỗi đợt thử lại tối đa 3 lần
export async function sendTable(thang, file, rows, onProg) {
  await api('dulieu.begin', { thang, file });
  const B = 3000;
  for (let i = 0; i < rows.length; i += B) {
    const batch = i / B + 1;
    for (let t = 0; ; t++) {
      try { await api('dulieu.append', { thang, file, batch, rows: rows.slice(i, i + B) }); break; }
      catch (e) { if (t >= 2) throw e; }
    }
    onProg(Math.min(i + B, rows.length), rows.length);
  }
  await api('dulieu.finish', { thang, file, total: rows.length });
}
