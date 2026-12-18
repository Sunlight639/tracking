// Đọc file 5.1 (CSV) rất lớn: đọc từng phần, gộp ngay, không giữ cả file trong bộ nhớ
import { norm } from './excel';
import { api } from './api';

const fmt = x => Number(x || 0).toLocaleString('en-US');
const s = v => String(v ?? '').trim();
// Tạo bản sao riêng của chuỗi, để không giữ lại cả khối dữ liệu gốc trong bộ nhớ
const copy = v => JSON.parse(JSON.stringify(v));

// Đọc số: hỗ trợ 150000, "150.000", "1.234.567", "1,234.56", "1.234,56"
function n(value) {
  let t = s(value).replace(/[₫đ\s]/gi, '').replace(/[^\d,.-]/g, '');
  if (!t) return 0;
  if (t.includes(',') && t.includes('.')) {
    t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (t.includes(',')) {
    const p = t.split(',');
    t = p.length === 2 && p[1].length <= 2 ? p[0] + '.' + p[1] : t.replace(/,/g, '');
  } else if (t.includes('.')) {
    const p = t.split('.');
    if ((p.length === 2 && p[1].length === 3) || p.length > 2) t = t.replace(/\./g, '');
  }
  const r = Number(t);
  return isFinite(r) ? r : 0;
}

// Vị trí cột (A = 0): E tên NPP, G tên vùng, N mã CT, W đơn gốc, AE loại hàng, AI SL KM, AJ doanh số, AK tiền CK
const C = { tenNpp: 4, vung: 6, ct: 13, don: 22, loai: 30, sl: 34, ds: 35, ck: 36 };

function splitLine(line, d) {
  if (line.indexOf('"') < 0) return line.split(d);
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch !== '"') cur += ch;
      else if (line[i + 1] === '"') { cur += '"'; i++; }
      else q = false;
    } else if (ch === '"' && cur === '') q = true;
    else if (ch === d) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function guessDelimiter(text) {
  const lines = text.split('\n').slice(0, 30);
  let best = ',', max = 0;
  [',', ';', '\t', '|'].forEach(d => lines.forEach(l => {
    const c = splitLine(l, d).length;
    if (c > max) { max = c; best = d; }
  }));
  return best;
}

// Đọc file theo từng khối, gọi onRow cho mỗi dòng
async function eachRow(file, onRow, onProg) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (head[0] === 0x50 && head[1] === 0x4b)
    throw new Error('Đây là file Excel đổi đuôi. Hãy mở bằng Excel rồi Save As -> CSV UTF-8.');
  const enc = head[0] === 0xff && head[1] === 0xfe ? 'utf-16le' : head[0] === 0xfe && head[1] === 0xff ? 'utf-16be' : 'utf-8';
  const decoder = new TextDecoder(enc);
  const reader = file.stream().getReader();
  let buf = '', pending = '', d = '', read = 0;

  const push = line => {
    if (line.endsWith('\r')) line = line.slice(0, -1);
    if (pending) line = pending + '\n' + line;
    // Số dấu nháy lẻ nghĩa là ô còn xuống dòng, ghép tiếp dòng sau
    if (line.indexOf('"') >= 0 && line.length < 100000 && (line.split('"').length - 1) % 2 === 1) { pending = line; return; }
    pending = '';
    if (line) onRow(splitLine(line, d));
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (value) { read += value.length; buf += decoder.decode(value, { stream: true }); }
    if (done) buf += decoder.decode();
    if (!d) {
      if (!done && buf.length < 65536) continue;
      d = guessDelimiter(buf.slice(0, 65536));
    }
    const lines = buf.split('\n');
    buf = done ? '' : lines.pop();
    lines.forEach(push);
    onProg(Math.min(100, Math.round(read / file.size * 100)));
    await new Promise(r => setTimeout(r, 0)); // cho trang kịp vẽ lại, không bị đơ
    if (done) break;
  }
  if (pending) onRow(splitLine(pending, d));
}

// Đọc file, tự tìm dòng tiêu đề, gọi onData cho các dòng dữ liệu phía dưới
async function scan(file, onData, onProg) {
  let cols = null, count = 0, seen = 0, first = '';
  await eachRow(file, r => {
    if (!cols) {
      if (!first) first = r.join(' | ').slice(0, 200);
      const h = r.map(x => norm(s(x)));
      const find = names => h.findIndex(x => names.map(norm).includes(x));
      const sp = find(['Mã SP', 'Mã Sản Phẩm', 'Mã Hàng']);
      if (r.length > C.ck && (sp >= 0 || find(['Mã Khuyến Mãi']) >= 0)) {
        const npp = find(['Mã NPP', 'Mã Nhà Phân Phối', 'Mã NPP/KH']);
        cols = { npp: npp >= 0 ? npp : 3, sp: sp >= 0 ? sp : 24 };
      } else if (++seen > 50) {
        throw new Error('Không tìm thấy dòng tiêu đề của file 5.1 (cần tới cột AK). Dòng đầu file: "' + first + '"');
      }
      return;
    }
    if (!r.some(x => x)) return;
    count++;
    onData(r, cols);
  }, onProg);
  if (!cols) throw new Error('Không tìm thấy dòng tiêu đề của file 5.1 (cần tới cột AK). Dòng đầu file: "' + first + '"');
  if (!count) throw new Error('File không có dữ liệu.');
  return count;
}

export async function parse51(file, onStatus) {
  const cds = await api('caidat.list');
  const cfg = {}; cds.forEach(c => cfg[c.ma_ct] = c);
  const nen = new Set(cds.filter(x => x.phan_loai === 'CT nền').map(x => x.ma_ct));
  const needSp = ct => {
    const c = cfg[ct];
    if (!c) return false;
    if (c.phan_loai === 'CT nền') return true;
    if (c.phan_loai === 'CTTL' || c.phan_loai === 'CTTB') return false;
    const dv = c.quy_dinh && c.quy_dinh.tang_dv;
    return dv === 'thung' || dv === 'le' || dv === 'loc';
  };
  const ctOf = r => s(r[C.ct]).split(',')[0].trim();
  const isHkm = r => norm(s(r[C.loai])) === 'hangkm';

  // Lượt 1: tìm các đơn đã dùng suất (đơn = cặp vùng + mã đơn ở cột W; CT nền cần dòng Hàng KM có số lượng > 0)
  const pos = new Map();
  let coHkm = false;
  await scan(file, (r, col) => {
    const hkm = nen.size ? isHkm(r) : false;
    if (hkm) coHkm = true;
    const ct = ctOf(r); if (!ct) return;
    const isNen = nen.has(ct);
    if (isNen && !hkm) return;
    const ma = s(r[C.don]); if (!ma) return;
    if (!(isNen ? n(r[C.sl]) > 0 : n(r[C.ck]) > 0)) return;
    const vung = s(r[C.vung]), k = ct + '|' + vung + '|' + ma;
    if (!pos.has(k)) pos.set(k, { ct: copy(ct), vung: copy(vung), npp: copy(s(r[col.npp])) });
  }, p => onStatus('Bước 1/2: đang đọc file ' + p + '%'));
  if (nen.size && !coHkm)
    throw new Error('Có CT nền nhưng cột AE không có giá trị "Hàng KM". Hãy kiểm tra lại file 5.1.');

  // Lượt 2: gộp. Giống lib/monthly.js: bảng đơn hàng có thêm mã NPP, mã SP và số hộp tặng (sl_km) của CT nền
  const g = new Map(), don = new Map(), rest = new Map();
  const count = await scan(file, (r, col) => {
    const ct = ctOf(r); if (!ct) return;
    const isNen = nen.has(ct);
    if (isNen && !isHkm(r)) return;
    const npp = s(r[col.npp]), spRaw = s(r[col.sp]);
    const t = n(r[C.ck]), sl = n(r[C.sl]), ds = n(r[C.ds]);
    const vung = s(r[C.vung]), tenNpp = s(r[C.tenNpp]) || npp, ma = s(r[C.don]);

    // Bảng chi phí (theo NPP, mã CT, và SP nếu cần)
    const sp = needSp(ct) ? spRaw : '';
    const k = npp + '|' + ct + '|' + sp;
    let o = g.get(k);
    if (!o) g.set(k, o = { ma_npp: copy(npp), ma_ct: copy(ct), ma_sp: copy(sp), sl_km: 0, tien_ck: 0 });
    o.sl_km += sl; o.tien_ck += t;

    // Bảng đơn hàng (Theo dõi Ontop và Theo dõi CT nền)
    const sp3 = isNen ? spRaw : '';
    const ok = ct + '|' + vung + '|' + ma;
    const dung = !!ma && pos.has(ok);
    const map = dung ? don : rest;
    const dk = dung ? ok + '|' + tenNpp + '|' + npp + '|' + sp3 : ct + '|' + vung + '|' + tenNpp + '|' + npp + '|' + sp3;
    let x = map.get(dk);
    if (!x) map.set(dk, x = {
      ma_ct: copy(ct), vung: copy(vung), ma_don: dung ? copy(ma) : '', npp: copy(tenNpp),
      tien_ck: 0, doanh_so: 0, pos: '', ma_npp: copy(npp), ma_sp: copy(sp3), sl_km: 0,
    });
    x.tien_ck += t; x.doanh_so += ds;
    if (isNen) x.sl_km += sl;
    if (dung && (isNen ? sl > 0 : t > 0)) x.pos = '1';
  }, p => onStatus('Bước 2/2: đang gộp dữ liệu ' + p + '%'));

  const su = new Map();
  pos.forEach(o => {
    const k = o.ct + '|' + o.vung + '|' + o.npp;
    let x = su.get(k);
    if (!x) su.set(k, x = { ma_ct: o.ct, vung: o.vung, ma_npp: o.npp, so_suat: 0 });
    x.so_suat++;
  });

  const km51 = [...g.values()], don51 = [...don.values(), ...rest.values()];
  return {
    km51, suat51: [...su.values()], don51,
    _note: 'Đã đọc ' + fmt(count) + ' dòng; lưu ' + fmt(km51.length) + ' dòng chi phí và ' + fmt(don51.length) + ' dòng đơn hàng (' + fmt(pos.size) + ' đơn đã dùng suất).',
  };
}
