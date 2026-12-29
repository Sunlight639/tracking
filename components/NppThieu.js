// ===== Tìm mã NPP có trong dữ liệu tháng nhưng chưa có trong danh sách NPP =====
// Đặt CUỐI danh sách file (sau NppQuanLy.gs). Không cần chạy setup().
Object.assign(API, {
  'nppql.mien51save': d => {
    const vung = {};
    Object.keys(d.vung).forEach(v => vung[normName_(v)] = d.vung[v]);
    cfg_('mien51|' + d.thang, JSON.stringify({ ma: d.ma, vung: vung }));
    return true;
  },

  'nppql.thieu': d => {
    const list = npqList_(), co = {}, mienOf = {};
    list.forEach(r => {
      if (r.ten_npp && r.vung && r.mien) co[String(r.ma_npp).trim()] = true;
      if (r.vung && r.mien) mienOf[normName_(r.vung)] = { vung: r.vung, mien: r.mien };
    });
    const out = {};
    [['DoanhSo22', '2.2'], ['KM51', '5.1'], ['Don51', '5.1'], ['TB72KH', '7.2'], ['TichLuy54', '5.4']].forEach(t => {
      read_(t[0]).forEach(r => {
        const ma = String(r.ma_npp || '').trim();
        if (r.thang !== d.thang || !ma || co[ma]) return;
        const o = out[ma] = out[ma] || { ma_npp: ma, ten_npp: '', vung: '', mien: '', files: [] };
        if (o.files.indexOf(t[1]) < 0) o.files.push(t[1]);
        if (t[0] === 'Don51') {
          if (!o.ten_npp && r.npp && String(r.npp) !== ma) o.ten_npp = String(r.npp);
          if (!o.vung && r.vung) o.vung = String(r.vung);
        }
      });
    });
    // Miền lấy từ cột I của file 5.1: theo mã NPP, không có thì theo vùng
    const m51 = JSON.parse(cfg_('mien51|' + d.thang) || '{"ma":{},"vung":{}}');
    const rows = Object.keys(out).map(k => {
      const o = out[k], old = list.find(r => String(r.ma_npp).trim() === k), v = mienOf[normName_(o.vung)];
      if (v) { o.vung = v.vung; o.mien = v.mien; }
      o.mien = m51.ma[k] || m51.vung[normName_(o.vung)] || o.mien;
      if (old) ['ten_npp', 'vung', 'mien'].forEach(f => { if (old[f]) o[f] = old[f]; });
      return o;
    });
    return { rows: rows, vungs: Object.keys(mienOf).map(k => mienOf[k]) };
  },
});
