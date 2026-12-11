import { readSheet, norm } from './excel';
import { api } from './api';

const s = v => String(v ?? '').trim();
const n = v => typeof v === 'number' ? v : Number(String(v).replace(/[,\s]/g, '')) || 0;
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
    // Cột N = Mã Khuyến Mãi, AI = Số Lượng KM (đơn vị nhỏ nhất), AK = Tiền CK, AE = loại hàng ("Hàng KM")
    const c = cols(raw, ['Mã Khuyến Mãi', 'Mã NPP', 'Mã SP', 'Số Lượng KM', 'Tiền CK', 'Số Đơn Hàng Gốc', 'Tên vùng']);
    const colAE = Object.keys(raw[0])[30];
    const cds = await api('caidat.list');
    const nen = new Set(cds.filter(x => x.phan_loai === 'CT nền').map(x => x.ma_ct));
    if (nen.size && (!colAE || !raw.some(r => norm(r[colAE]) === 'hangkm')))
      throw new Error('Có CT nền nhưng cột AE' + (colAE ? ' ("' + colAE + '")' : '') + ' không có giá trị "Hàng KM". Hãy kiểm tra lại vị trí cột trong file 5.1.');
    const ord = {};
    raw.forEach(r => {
      const ct = s(r[c('Mã Khuyến Mãi')]).split(',')[0].trim();
      if (!ct) return;
      const isNen = nen.has(ct), hkm = colAE ? norm(r[colAE]) === 'hangkm' : false;
      if (isNen && !hkm) return; // CT nền: chỉ lấy dòng "Hàng KM"
      const npp = s(r[c('Mã NPP')]), sp = s(r[c('Mã SP')]), t = n(r[c('Tiền CK')]), sl = n(r[c('Số Lượng KM')]);
      const k = npp + '|' + ct + '|' + sp;
      const o = g[k] = g[k] || { ma_npp: npp, ma_ct: ct, ma_sp: sp, sl_km: 0, tien_ck: 0 };
      o.sl_km += sl; o.tien_ck += t;
      const ok = ct + '|' + s(r[c('Số Đơn Hàng Gốc')]);
      const od = ord[ok] = ord[ok] || { ma_ct: ct, vung: s(r[c('Tên vùng')]), ma_npp: npp, tien: 0, hkm: false };
      od.tien += t;
      if (isNen && sl > 0) od.hkm = true;
    });
    const su = {};
    Object.values(ord).forEach(o => {
      // CT nền: đơn có dòng Hàng KM tính 1 suất; CT khác: đơn có tổng Tiền CK > 0 tính 1 suất
      if (nen.has(o.ma_ct) ? !o.hkm : o.tien <= 0) return;
      const k = o.ma_ct + '|' + o.vung + '|' + o.ma_npp;
      const x = su[k] = su[k] || { ma_ct: o.ma_ct, vung: o.vung, ma_npp: o.ma_npp, so_suat: 0 };
      x.so_suat++;
    });
    return { km51: Object.values(g), suat51: Object.values(su) };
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
  const c = cols(raw, ['Tên Miền', 'Tên vùng', 'Mã CT', 'Cơ cấu CT', 'Suất phân bổ']);
  raw.forEach(r => {
    const mien = s(r[c('Tên Miền')]), vung = s(r[c('Tên vùng')]), ct = s(r[c('Mã CT')]), k = mien + '|' + vung + '|' + ct;
    const o = g[k] = g[k] || { mien, vung, ma_ct: ct, co_cau: s(r[c('Cơ cấu CT')]), suat: 0 };
    o.suat += n(r[c('Suất phân bổ')]);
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
