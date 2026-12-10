// Gọi Apps Script qua cổng /api/gas. Lệnh đặt theo quy tắc nhom.viec (vd: thongbao.list)
export async function api(action, data = {}) {
  const r = await fetch('/api/gas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, data }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Lỗi không rõ');
  return j.data;
}
