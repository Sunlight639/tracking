// Gọi Apps Script qua cổng /api/gas. Lệnh đặt theo quy tắc nhom.viec (vd: thongbao.list)
// Lỗi kết nối có ghi rõ lệnh nào lỗi và mã HTTP. Lệnh chỉ đọc dữ liệu được thử lại tối đa 3 lần.

// Lệnh GHI dữ liệu: không bao giờ tự thử lại (tránh ghi trùng)
const WRITE = /\.(save|hide|assign|delete|begin|append|finish|clear|run|now|start|chunk|setct)$/;

const flag = (e, retry) => { e.retry = retry; return e; };

async function call(action, data) {
  let r;
  try {
    r = await fetch('/api/gas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, data }) });
  } catch (e) {
    throw flag(new Error('[' + action + '] Không gửi được yêu cầu (mất mạng, bị chặn hoặc dữ liệu quá lớn). ' + (e && e.message ? '(' + e.message + ')' : '')), true);
  }

  const text = await r.text();
  let j = null;
  try { j = JSON.parse(text); } catch { j = null; }

  if (!j) {
    const why = r.status === 413 ? 'dữ liệu gửi lên quá lớn (Vercel giới hạn khoảng 4,5MB mỗi lần)'
      : r.status === 504 || r.status === 502 ? 'quá thời gian chờ ở máy chủ'
      : r.status === 401 || r.status === 403 ? 'bị từ chối truy cập'
      : r.status >= 500 ? 'máy chủ báo lỗi (thường là quá thời gian chờ)'
      : 'phản hồi không hợp lệ';
    throw flag(new Error('[' + action + '] HTTP ' + r.status + ': ' + why + '. Phản hồi đầu: ' + text.trim().slice(0, 120)), r.status >= 500);
  }

  if (!j.ok) throw new Error(j.error || ('[' + action + '] Lỗi không rõ'));
  return j.data;
}

export async function api(action, data = {}) {
  const tries = WRITE.test(action) ? 1 : 3;
  let last = null;
  for (let t = 0; t < tries; t++) {
    if (t > 0) await new Promise(res => setTimeout(res, 1500 * t));
    try { return await call(action, data); }
    catch (e) { last = e; if (!e.retry) throw e; }
  }
  throw last;
}
