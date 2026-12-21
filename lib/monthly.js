import { readTable, norm } from './excel';
import { api } from './api';

// Cột Doanh Số trong file 5.1 (chữ cột Excel). Theo header thực tế là AJ.
// Để trống = không dùng, cột Doanh số trong bảng theo dõi suất sẽ ẩn.
const COT_DOANH_SO = 'AJ';

// Cột Mã NPP và Mã SP trong file 5.1 (chữ cột Excel). Để trống = tự tìm theo tên tiêu đề
// (theo header thực tế: Mã NPP ở cột D, Mã Sản Phẩm ở cột Y).
const COT_MA_NPP = '';
const COT_MA_SP = '';

const s = v => String(v ?? '').trim();
const fmt = x => Number(x || 0).toLocaleString('en-US');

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

// Chữ cột Excel -> số thứ tự (A = 0) và ngược lại
const colNum = L => L.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
const colLetter = i => { let t = '', x = i + 1; while (x > 0) { const m = (x - 1) % 26; t = String.fromCharCode(65 + m) + t; x = Math.floor((x - 1) / 26); } return t; };

// Đọc file chỉ giữ các cột cần dùng.
// names: tên tiêu đề cột (dùng "A|B" nếu chấp nhận một trong hai tên; thêm dấu ? ở đầu nếu cột không bắt buộc);
// letters: chữ cột Excel.
async function table(file, names = [], letters = []) {
  const col = {};
  const t = await readTable(file, header => {
    if (header.length < 2)
      throw new Error('Không nhận ra các cột của file (chỉ thấy 1 cột). Dòng đầu file: "' + String(header[0] || '').slice(0, 200) +
        '". Hãy lưu lại thành CSV UTF-8 (Comma delimited) hoặc gửi mình dòng này.');
    const h = {};
    header.forEach((x, i) => { if (h[norm(x)] === undefined) h[norm(x)] = i; });
    const miss = [];
    names.forEach(raw => {
      const optional = raw.startsWith('?'), spec = optional ? raw.slice(1) : raw;
      const hit = spec.split('|').find(x => h[norm(x)] !== undefined);
      if (hit === undefined) { if (!optional) miss.push(spec.replace(/\|/g, ' hoặc ')); }
      else col[spec] = h[norm(hit)];
    });
    if (miss.length) throw new Error('Thiếu cột bắt buộc: ' + miss.join(', '));
    letters.forEach(L => {
      if (colNum(L) >= header.length) throw new Error('File phải có tới cột ' + L + ' nhưng chỉ có ' + header.length + ' cột.');
      col[L] = colNum(L);
    });
    return [...new Set(Object.values(col))];
  });
  if (!t.rows.length) throw new Error('File không có dữ liệu.');
  return {
    rows: t.rows, header: t.header,
    has: k => col[k] !== undefined,
    at: (r, k) => col[k] === undefined ? '' : r[t.pos(col[k])],
  };
}

export const FILES = [
  { id: 'f22', label: 'File 2.2', desc: 'Doanh số', key: 'f22' },
  { id: 'f51', label: 'File 5.1', desc: 'Khuyến mãi', key: 'km51' },
  { id: 'f72', label: 'File 7.2', desc: 'Trưng bày', key: 'f72' },
  { id: 'f54', label: 'File 5.4', desc: 'Khách tham gia CTTL', key: 'f54' },
  { id: 'pb', label: 'Phân bổ', desc: 'Suất phân bổ', key: 'pb' },
  { id: 'ten', label: 'Tên CT', desc: 'Quy ước Mã CT và Tên CT', key: 'ten' },
];

// Đọc file, lọc và gộp ngay trên trình duyệt. Trả về { tên bảng: [dòng], _note: ghi chú hiển thị }
export async function parseMonthly(id, file, thang) {
  const g = {};

  if (id === 'f22') {
    // File 2.2 chỉ giữ các sản phẩm nằm trong quy định của CTTL/CTTB; bảng theo khách chỉ cho SP của CTTB
    const cds = await api('caidat.list');
    const spSet = new Set(), spKh = new Set();
    cds.filter(c => (c.phan_loai === 'CTTL' || c.phan_loai === 'CTTB') && c.cach_tinh === 'he_thong').forEach(c => {
      ((c.quy_dinh && c.quy_dinh.sp) || []).forEach(x => { spSet.add(String(x)); if (c.phan_loai === 'CTTB') spKh.add(String(x)); });
    });
    if (!spSet.size)
      return { f22: [], ds22kh: [], _note: 'Chưa có CTTL/CTTB nào (Theo hệ thống) kèm sản phẩm áp dụng nên chưa cần lưu dữ liệu 2.2. Cài đặt xong thì up lại file này.' };

    const KH = 'Mã KH|Mã Khách Hàng';
    const { rows, at, has } = await table(file, ['Mã NPP', 'Mã Sản Phẩm', 'Số lượng Lẻ', 'Doanh Số', '?' + KH]);
    if (spKh.size && !has(KH)) throw new Error('File 2.2 thiếu cột Mã KH (cần để tính CTTB theo khách).');
    const gk = {};
    rows.forEach(r => {
      const sp = s(at(r, 'Mã Sản Phẩm'));
      const inNpp = spSet.has(sp), inKh = spKh.has(sp);
      if (!inNpp && !inKh) return;
      const sl = n(at(r, 'Số lượng Lẻ')), tien = n(at(r, 'Doanh Số'));
      if (inNpp) {
        const npp = s(at(r, 'Mã NPP')), k = npp + '|' + sp;
        const o = g[k] = g[k] || { ma_npp: npp, ma_sp: sp, sl_le: 0, doanh_so: 0 };
        o.sl_le += sl; o.doanh_so += tien;
      }
      if (inKh) {
        const kh = s(at(r, KH));
        if (!kh) return;
        const k = kh + '|' + sp;
        const o = gk[k] = gk[k] || { ma_kh: kh, ma_sp: sp, sl_le: 0, doanh_so: 0 };
        o.sl_le += sl; o.doanh_so += tien;
      }
    });
    const out = Object.values(g), outKh = Object.values(gk);
    return {
      f22: out, ds22kh: outKh,
      _note: 'Đã đọc ' + fmt(rows.length) + ' dòng, lưu ' + fmt(out.length) + ' dòng theo NPP và ' + fmt(outKh.length) + ' dòng theo khách (chỉ các sản phẩm thuộc CTTL/CTTB).',
    };
  }

  if (id === 'f51') {
    // Theo vị trí cột: E = tên NPP, G = tên vùng, N = mã CT (có thể NHIỀU mã, ngăn cách bằng ; hoặc ,),
    // W = mã đơn hàng gốc, AE = loại hàng, AH = sản lượng bán, AI = số lượng KM (đơn vị nhỏ nhất),
    // AK = tiền chiết khấu, AJ = doanh số.
    // Mã NPP và Mã SP: theo chữ cột nếu điền ở đầu file, nếu không thì tìm theo tên tiêu đề.
    const dsCol = COT_DOANH_SO.trim().toUpperCase();
    const lNpp = COT_MA_NPP.trim().toUpperCase(), lSp = COT_MA_SP.trim().toUpperCase();
    const NPP = 'Mã NPP|Mã Nhà Phân Phối|Mã NPP/KH', SP = 'Mã SP|Mã Sản Phẩm|Mã Hàng';
    const letters = ['E', 'G', 'N', 'W', 'AE', 'AH', 'AI', 'AK'].concat(dsCol ? [dsCol] : [], lNpp ? [lNpp] : [], lSp ? [lSp] : []);
    const names = [].concat(lNpp ? [] : ['?' + NPP], lSp ? [] : ['?' + SP]);
    const { rows, header, at, has } = await table(file, names, letters);

    const kNpp = lNpp || NPP, kSp = lSp || SP;
    if (!has(kNpp) || !has(kSp)) {
      const list = header.slice(0, 45).map((h, i) => colLetter(i) + ': ' + (h || '(trống)')).join(' | ');
      throw new Error('Không tìm thấy cột ' + [!has(kNpp) && 'Mã NPP', !has(kSp) && 'Mã SP'].filter(Boolean).join(' và ') +
        ' trong file 5.1. Các cột hiện có: ' + list +
        '. Hãy điền chữ cột đúng vào COT_MA_NPP / COT_MA_SP ở đầu file lib/monthly.js (hoặc gửi mình danh sách cột này).');
    }

    const cds = await api('caidat.list');
    const cfg = {}; cds.forEach(c => cfg[c.ma_ct] = c);
    const nen = new Set(cds.filter(x => x.phan_loai === 'CT nền').map(x => x.ma_ct));
    const isHkm = r => norm(at(r, 'AE')) === 'hangkm';
    if (nen.size && !rows.some(isHkm))
      throw new Error('Có CT nền nhưng cột AE ("' + header[colNum('AE')] + '") không có giá trị "Hàng KM". Hãy kiểm tra lại file 5.1.');
    // Chỉ CT tặng hàng (thùng, lẻ, lốc) và CT nền mới cần biết sản phẩm để tính chi phí
    const needSp = ct => {
      const c = cfg[ct];
      if (!c) return false;
      if (c.phan_loai === 'CT nền') return true;
      if (c.phan_loai === 'CTTL' || c.phan_loai === 'CTTB') return false;
      const dv = c.quy_dinh && c.quy_dinh.tang_dv;
      return dv === 'thung' || dv === 'le' || dv === 'loc';
    };
    // Cột N của một dòng có thể chứa nhiều mã CT (vd "26FRO78T12_01;26TQ12_21"): tách theo ; hoặc ,
    const codesOf = r => [...new Set(s(at(r, 'N')).split(/[;,]/).map(x => x.trim()).filter(Boolean))];

    // Lượt 1: tìm các đơn đã dùng suất (đơn có ít nhất một dòng đạt điều kiện), nhớ NPP nhận suất đầu tiên.
    // Dòng tiền CK và số lượng KM tính cho mã ĐẦU TIÊN của dòng.
    const pos = new Map();
    rows.forEach(r => {
      const ct = codesOf(r)[0]; if (!ct) return;
      const isNen = nen.has(ct);
      if (isNen && !isHkm(r)) return;
      const ma = s(at(r, 'W')); if (!ma) return;
      const t = n(at(r, 'AK')), sl = n(at(r, 'AI'));
      if (!(isNen ? sl > 0 : t > 0)) return;
      const vung = s(at(r, 'G')), k = ct + '|' + vung + '|' + ma;
      if (!pos.has(k)) pos.set(k, { ct, vung, npp: s(at(r, kNpp)) });
    });

    // Lượt 2: gộp. Đơn đã dùng suất giữ từng đơn; các đơn còn lại gộp theo (mã CT, vùng, NPP)
    const don = {}, rest = {};
    const mkRow = (ct, vung, ma, tenNpp, npp, sp3) => ({ ma_ct: ct, vung, ma_don: ma, npp: tenNpp, tien_ck: 0, doanh_so: 0, pos: '', ma_npp: npp, ma_sp: sp3, sl_km: 0, sl_mua: 0 });
    const getRow = (ct, vung, ma, tenNpp, npp, sp3) => {
      const ok = ct + '|' + vung + '|' + ma;
      if (ma && pos.has(ok)) {
        const dk = ok + '|' + tenNpp + '|' + npp + '|' + sp3;
        return don[dk] = don[dk] || mkRow(ct, vung, ma, tenNpp, npp, sp3);
      }
      const rk = ct + '|' + vung + '|' + tenNpp + '|' + npp + '|' + sp3;
      return rest[rk] = rest[rk] || mkRow(ct, vung, '', tenNpp, npp, sp3);
    };
    let multi = 0;
    rows.forEach(r => {
      const codes = codesOf(r); if (!codes.length) return;
      const npp = s(at(r, kNpp)), sp = s(at(r, kSp));
      const t = n(at(r, 'AK')), sl = n(at(r, 'AI')), mua = n(at(r, 'AH'));
      const vung = s(at(r, 'G')), tenNpp = s(at(r, 'E')) || npp, ma = s(at(r, 'W'));
      const ds = dsCol ? n(at(r, dsCol)) : 0, hkm = isHkm(r);
      if (codes.length > 1 && (t || sl)) multi++;

      codes.forEach((ct, i) => {
        const isNen = nen.has(ct);
        const ok = ct + '|' + vung + '|' + ma, isPos = !!ma && pos.has(ok);

        if (isNen && !hkm) {
          // CT nền: dòng "Hàng Bán" chỉ dùng để lấy số hộp mua của đơn đã dùng suất
          if (mua > 0 && isPos) getRow(ct, vung, ma, tenNpp, npp, sp).sl_mua += mua;
          return;
        }
        if (i > 0) {
          // Mã CT thứ hai trở đi trên cùng dòng: chỉ nhận doanh số (tiền CK và số lượng KM chỉ tính cho mã đầu)
          if (!isNen && ds) getRow(ct, vung, ma, tenNpp, npp, '').doanh_so += ds;
          return;
        }

        // Bảng chi phí (theo NPP, mã CT, và SP nếu cần)
        const sp2 = needSp(ct) ? sp : '';
        const k = npp + '|' + ct + '|' + sp2;
        const o = g[k] = g[k] || { ma_npp: npp, ma_ct: ct, ma_sp: sp2, sl_km: 0, tien_ck: 0 };
        o.sl_km += sl; o.tien_ck += t;

        // Bảng đơn hàng (Theo dõi Ontop và Theo dõi CT nền)
        const d = getRow(ct, vung, ma, tenNpp, npp, isNen ? sp : '');
        d.tien_ck += t; d.doanh_so += ds;
        if (isNen) d.sl_km += sl;
        if (isPos && (isNen ? sl > 0 : t > 0)) d.pos = '1';
      });
    });

    // Bảng suất (theo mã CT, vùng, NPP nhận suất)
    const su = {};
    pos.forEach(o => {
      const k = o.ct + '|' + o.vung + '|' + o.npp;
      const x = su[k] = su[k] || { ma_ct: o.ct, vung: o.vung, ma_npp: o.npp, so_suat: 0 };
      x.so_suat++;
    });

    // Số liệu kiểm tra hiện trong ghi chú sau khi up: nếu ghi chú không có chữ "Bản đọc mới" nghĩa là web chưa chạy bản này
    let dsPos = 0, muaSum = 0;
    Object.values(don).forEach(d => { if (!nen.has(d.ma_ct)) dsPos += d.doanh_so; muaSum += d.sl_mua; });

    const km51 = Object.values(g), don51 = Object.values(don).concat(Object.values(rest));
    return {
      km51, suat51: Object.values(su), don51,
      _note: 'Đã đọc ' + fmt(rows.length) + ' dòng; lưu ' + fmt(km51.length) + ' dòng chi phí và ' + fmt(don51.length) + ' dòng đơn hàng (' + fmt(pos.size) + ' đơn đã dùng suất).' +
        ' Bản đọc mới: doanh số của các đơn Ontop/CT khác đã dùng suất ' + fmt(dsPos) + ', số hộp mua của CT nền ' + fmt(muaSum) + '.' +
        (multi ? ' Có ' + fmt(multi) + ' dòng nhiều mã CT kèm tiền CK hoặc số lượng KM, các số này chỉ tính cho mã đầu tiên của dòng.' : ''),
    };
  }

  if (id === 'f72') {
    // Bảng f72: NPP đạt trưng bày (giữ cho tính theo NPP). Bảng tb72kh: từng khách x mã CTTB kèm kết quả chấm của Trade.
    const { rows, at } = await table(file, ['Kỳ', 'Mã NPP', 'Mã CTTB', 'Trade chấm', 'Mã Khách Hàng', '?Tên Khách Hàng']);
    const ky = thang.replace('-', ''), kh = {};
    rows.forEach(r => {
      if (s(at(r, 'Kỳ')) !== ky) return;
      const npp = s(at(r, 'Mã NPP')), ct = s(at(r, 'Mã CTTB')), dat = norm(at(r, 'Trade chấm')) === 'dat';
      if (dat) g[npp + '|' + ct] = { ma_npp: npp, ma_ct: ct };
      const ma = s(at(r, 'Mã Khách Hàng'));
      if (!ma) return;
      const k = ma + '|' + ct;
      const o = kh[k] = kh[k] || { ma_kh: ma, ten_kh: s(at(r, 'Tên Khách Hàng')), ma_ct: ct, ma_npp: npp, dat: '', cham: '' };
      if (dat) o.dat = '1';
      if (!o.cham || dat) o.cham = s(at(r, 'Trade chấm'));
    });
    return { f72: Object.values(g), tb72kh: Object.values(kh) };
  }

  if (id === 'f54') {
    // File 5.4: khách đăng ký CTTL. Chỉ giữ khách của các CTTL được chọn ở CTTB có tick "Có tham gia CTTL".
    // Cột Trạng Thái: "Đã duyệt" hoặc "Chờ xét duyệt". Danh sách chính vẫn là 7.2: khách phải có ở 7.2 rồi mới xét 5.4 và trạng thái.
    const cds = await api('caidat.list');
    const codes = new Set();
    cds.filter(c => c.phan_loai === 'CTTB' && c.cach_tinh === 'he_thong' && c.quy_dinh && c.quy_dinh.co_cttl)
      .forEach(c => (c.quy_dinh.cttl || []).forEach(x => codes.add(String(x))));
    if (!codes.size)
      return { f54: [], _note: 'Chưa có CTTB nào tick "Có tham gia CTTL" và chọn CTTL nên chưa cần lưu 5.4. Cài đặt xong thì up lại file này.' };
    const { rows, at, has } = await table(file, ['Mã NPP', 'Mã CTTL', 'Mã Khách Hàng', '?Tên Khách Hàng', '?Trạng Thái']);
    const hasTT = has('Trạng Thái');
    const inFile = new Set();
    rows.forEach(r => {
      const cttl = s(at(r, 'Mã CTTL')); inFile.add(cttl);
      if (!codes.has(cttl)) return;
      const ma = s(at(r, 'Mã Khách Hàng')); if (!ma) return;
      const raw = hasTT ? s(at(r, 'Trạng Thái')) : '', t = norm(raw);
      const tt = !raw ? '' : t.startsWith('daduyet') ? 'Đã duyệt' : t.includes('tuchoi') ? 'Từ chối' : 'Chờ xét duyệt';
      const k = ma + '|' + cttl, cur = g[k];
      if (cur && cur.trang_thai === 'Đã duyệt' && tt !== 'Đã duyệt') return; // khách có nhiều dòng: ưu tiên Đã duyệt
      g[k] = { ma_npp: s(at(r, 'Mã NPP')), ma_cttl: cttl, ma_kh: ma, ten_kh: s(at(r, 'Tên Khách Hàng')), trang_thai: tt };
    });
    const out = Object.values(g), dem = {};
    out.forEach(x => { const l = x.trang_thai || '(không có)'; dem[l] = (dem[l] || 0) + 1; });
    return {
      f54: out,
      _note: out.length
        ? 'Đã đọc ' + fmt(rows.length) + ' dòng, lưu ' + fmt(out.length) + ' khách của ' + codes.size + ' CTTL đã chọn (' +
          Object.keys(dem).map(l => l + ' ' + fmt(dem[l])).join(', ') + ').' +
          (hasTT ? '' : ' File không có cột Trạng Thái nên mọi khách được coi là Đã duyệt.')
        : 'Không có khách nào thuộc CTTL đã chọn (' + [...codes].join(', ') + '). Các mã CTTL trong file: ' + [...inFile].slice(0, 5).join(', ') + '. Hãy kiểm tra mã CTTL.',
    };
  }

  if (id === 'ten') {
    // Cột A = Mã CT, cột B = Tên CT. Nhiều mã có thể cùng một tên, mỗi mã chỉ một tên.
    const { rows, at } = await table(file, [], ['A', 'B']);
    rows.forEach((r, i) => {
      const code = s(at(r, 'A')), name = s(at(r, 'B'));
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
  const CT = 'Tên CT|Mã CT';
  const { rows, at } = await table(file, ['Tên Miền', 'Tên vùng', CT, 'Cơ cấu CT', 'Suất phân bổ']);
  rows.forEach(r => {
    const mien = s(at(r, 'Tên Miền')), vung = s(at(r, 'Tên vùng')), ct = s(at(r, CT));
    if (!ct) return;
    const k = mien + '|' + vung + '|' + ct;
    const o = g[k] = g[k] || { mien, vung, ma_ct: ct, co_cau: s(at(r, 'Cơ cấu CT')), suat: 0 };
    o.suat += n(at(r, 'Suất phân bổ'));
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
