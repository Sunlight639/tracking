// Đọc file 2.2 (CSV) lớn: đọc từng phần, gộp ngay, không giữ cả file trong bộ nhớ.
// Ra 2 bảng: f22 (theo Mã NPP x Mã SP, cho CTTL/CTTB cũ) và ds22kh (theo Mã KH x Mã SP, cho CTTB theo khách)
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

const NAMES = {
  npp: ['Mã NPP', 'Mã Nhà Phân Phối'],
  sp: ['Mã Sản Phẩm', 'Mã SP', 'Mã Hàng'],
  sl: ['Số lượng Lẻ'],
  ds: ['Doanh Số'],
  kh: ['Mã KH', 'Mã Khách Hàng'],
};

export async function parse22(file, onStatus) {
  // Chỉ giữ các sản phẩm nằm trong quy định của CTTL/CTTB (Theo hệ thống).
  // Bảng theo khách chỉ dành cho SP của CTTB.
  const cds = await api('caidat.list');
  const spSet = new Set(), spKh = new Set();
  cds.filter(c => (c.phan_loai === 'CTTL' || c.phan_loai === 'CTTB') && c.cach_tinh === 'he_thong').forEach(c => {
    ((c.quy_dinh && c.quy_dinh.sp) || []).forEach(x => { spSet.add(String(x)); if (c.phan_loai === 'CTTB') spKh.add(String(x)); });
  });
  if (!spSet.size)
    return { f22: [], ds22kh: [], _note: 'Chưa có CTTL/CTTB nào (Theo hệ thống) kèm sản phẩm áp dụng nên chưa cần lưu dữ liệu 2.2. Cài đặt xong thì up lại file này.' };

  const g = new Map(), gk = new Map();
  let cols = null, count = 0, seen = 0, first = '';
  await eachRow(file, r => {
    if (!cols) {
      if (!first) first = r.join(' | ').slice(0, 200);
      const h = r.map(x => norm(s(x)));
      const find = names => h.findIndex(x => names.map(norm).includes(x));
      const c = { npp: find(NAMES.npp), sp: find(NAMES.sp), sl: find(NAMES.sl), ds: find(NAMES.ds), kh: find(NAMES.kh) };
      if (c.npp >= 0 && c.sp >= 0 && c.sl >= 0 && c.ds >= 0) {
        if (spKh.size && c.kh < 0)
          throw new Error('File 2.2 thiếu cột Mã KH (cần để tính CTTB theo khách). Dòng tiêu đề: "' + first + '".');
        cols = c;
      } else if (++seen > 50)
        throw new Error('Không tìm thấy dòng tiêu đề của file 2.2 (cần các cột Mã NPP, Mã Sản Phẩm, Số lượng Lẻ, Doanh Số). Dòng đầu file: "' + first + '". Hãy kiểm tra có đúng file 2.2 không.');
      return;
    }
    if (!r.some(x => x)) return;
    count++;
    const sp = s(r[cols.sp]);
    const inNpp = spSet.has(sp), inKh = spKh.has(sp);
    if (!inNpp && !inKh) return;
    const sl = n(r[cols.sl]), tien = n(r[cols.ds]);
    if (inNpp) {
      const npp = s(r[cols.npp]), k = npp + '|' + sp;
      let o = g.get(k);
      if (!o) g.set(k, o = { ma_npp: copy(npp), ma_sp: copy(sp), sl_le: 0, doanh_so: 0 });
      o.sl_le += sl; o.doanh_so += tien;
    }
    if (inKh) {
      const kh = s(r[cols.kh]);
      if (!kh) return;
      const k = kh + '|' + sp;
      let o = gk.get(k);
      if (!o) gk.set(k, o = { ma_kh: copy(kh), ma_sp: copy(sp), sl_le: 0, doanh_so: 0 });
      o.sl_le += sl; o.doanh_so += tien;
    }
  }, p => onStatus(p));

  if (!cols)
    throw new Error('Không tìm thấy dòng tiêu đề của file 2.2 (cần các cột Mã NPP, Mã Sản Phẩm, Số lượng Lẻ, Doanh Số). Dòng đầu file: "' + first + '".');
  if (!count) throw new Error('File không có dữ liệu.');
  const out = [...g.values()], outKh = [...gk.values()];
  return {
    f22: out, ds22kh: outKh,
    _note: 'Đã đọc ' + fmt(count) + ' dòng, lưu ' + fmt(out.length) + ' dòng theo NPP và ' + fmt(outKh.length) + ' dòng theo khách (chỉ các sản phẩm thuộc CTTL/CTTB).',
  };
}
