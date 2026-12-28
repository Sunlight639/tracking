// ===== Theo dõi Ontop và CT nền, phân bổ nhập ở Cài đặt chương trình =====
// Đặt CUỐI danh sách file (sau CTNen.gs và NganSachLoai.gs). Không cần chạy setup().
// 1 suất = 1 đơn gốc đã đạt (Ontop: có chiết khấu; CT nền: có hàng tặng), tính riêng theo vùng.
function pbCalc_(thang, loai) {
  var cds = read_('CaiDatCT').map(function (c) { c.q = JSON.parse(c.quy_dinh_json || '{}'); return c; });
  var byMa = {}; cds.forEach(function (c) { byMa[c.ma_ct] = c; });
  var progs = {}, ctOf = {};
  cds.forEach(function (c) {
    var goc = (c.q.chung && byMa[c.q.chung]) || c;
    if (goc.phan_loai !== loai) return;
    var ten = String(goc.ten_viet_tat || goc.ma_ct).trim(), k = normName_(ten);
    var p = progs[k] = progs[k] || { ten: ten, codes: [], co_pb: false, pb: {} };
    p.codes.push(c.ma_ct);
    ctOf[normName_(c.ma_ct)] = { p: k, ma: c.ma_ct };
    if (goc.q.co_pb) { p.co_pb = true; if (!Object.keys(p.pb).length) p.pb = (goc.q.pb || {})[thang] || {}; }
  });

  var warn = [], nppMap = ctnNppMap_(thang, warn), nameMa = ctnNameMa_(nppMap), gia = ctnGia_(thang, warn).by;
  var mienOf = {};
  Object.keys(nppMap).forEach(function (k) { mienOf[normName_(nppMap[k].vung)] = nppMap[k].mien; });

  var orders = {}, loose = [];
  read_('Don51').forEach(function (r) {
    if (r.thang !== thang) return;
    var c = ctOf[normName_(r.ma_ct)];
    if (!c) return;
    var hop = Number(r.sl_km) || 0, g = hop && r.ma_sp ? ctnGiaOf_(gia, thang, nk_(r.ma_sp)) : null;
    var nk = ctnNppKey_(r, nppMap, nameMa);
    var line = { p: c.p, ma: c.ma, vung: String(r.vung), npp: nk, ten_npp: (nppMap[nk] && nppMap[nk].ten) || r.npp,
      ds: r.ma_don ? Number(r.doanh_so) || 0 : 0, hop: hop, cp: (Number(r.tien_ck) || 0) + (g ? hop * g.gia : 0) };
    if (!r.ma_don) { loose.push(line); return; }
    var key = c.p + '|' + normName_(r.vung) + '|' + r.ma_don;
    var o = orders[key] = orders[key] || { p: c.p, ma_don: r.ma_don, vung: line.vung, owner: null, lines: [] };
    o.lines.push(line);
    if (String(r.pos) === '1' && !o.owner) o.owner = line;
  });
  return { progs: progs, orders: orders, loose: loose, mienOf: mienOf, warn: warn };
}

Object.assign(API, {
  'tiendo.pb': function (d) {
    var c = pbCalc_(d.thang, d.loai), rows = {};
    var add = function (l, suat) {
      var k = [l.p, l.ma, normName_(l.vung), l.npp].join('|');
      var x = rows[k] = rows[k] || { p: l.p, ma_ct: l.ma, mien: c.mienOf[normName_(l.vung)] || '(Chưa rõ miền)', vung: l.vung,
        npp: l.npp, ten_npp: l.ten_npp, suat: 0, ds: 0, hop: 0, cp: 0 };
      x.suat += suat; x.ds += l.ds; x.hop += l.hop; x.cp += l.cp;
    };
    Object.keys(c.orders).forEach(function (k) { var o = c.orders[k]; o.lines.forEach(function (l) { add(l, l === o.owner ? 1 : 0); }); });
    c.loose.forEach(function (l) { add(l, 0); });
    var progs = Object.keys(c.progs).map(function (k) {
      var p = c.progs[k];
      var pb = Object.keys(p.pb).map(function (v) {
        return { vung: v, mien: c.mienOf[normName_(v)] || '(Chưa rõ miền)', suat: Number(p.pb[v]) || 0 };
      });
      return { p: k, ten: p.ten, codes: p.codes, co_pb: p.co_pb, pb: pb };
    });
    return { progs: progs, rows: Object.keys(rows).map(function (k) { return rows[k]; }), warn: c.warn };
  },
  'tiendo.pbdon': function (d) {
    var c = pbCalc_(d.thang, d.loai);
    return Object.keys(c.orders).map(function (k) { return c.orders[k]; }).filter(function (o) {
      return o.p === d.p && normName_(o.vung) === normName_(d.vung) && o.lines.some(function (l) { return l.npp === d.npp; });
    }).map(function (o) {
      var x = { ma_don: o.ma_don, ma_ct: [], suat: o.owner && o.owner.npp === d.npp ? 1 : 0, ds: 0, hop: 0, cp: 0 };
      o.lines.filter(function (l) { return l.npp === d.npp; }).forEach(function (l) {
        if (x.ma_ct.indexOf(l.ma) < 0) x.ma_ct.push(l.ma);
        x.ds += l.ds; x.hop += l.hop; x.cp += l.cp;
      });
      x.ma_ct = x.ma_ct.join(', ');
      return x;
    }).sort(function (a, b) { return b.cp - a.cp; }).slice(0, 2000);
  },
});
