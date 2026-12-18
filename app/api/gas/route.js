// Cổng trung gian: chuyển yêu cầu từ web sang Apps Script
// Link Web App lấy từ biến môi trường GAS_URL trên Vercel (hoặc dán vào giữa hai dấu nháy bên dưới)
const LINK_APPS_SCRIPT = '';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // cho phép mỗi lệnh chạy tối đa 60 giây (mặc định chỉ 10 giây)

export async function POST(req) {
  const url = process.env.GAS_URL || LINK_APPS_SCRIPT;
  if (!url) return Response.json({ ok: false, error: 'Chưa đặt GAS_URL trên Vercel và chưa dán link vào app/api/gas/route.js' });
  const body = await req.text();

  // Tự ngắt sau 55 giây để trả về lỗi dễ hiểu, trước khi Vercel tự cắt lúc 60 giây
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 55000);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, redirect: 'follow', cache: 'no-store', signal: ctl.signal });
    const text = await r.text();
    const head = text.trim().slice(0, 200);
    if (head.startsWith('<')) {
      return Response.json({ ok: false, error: 'Apps Script trả về trang web thay vì dữ liệu (thường do quá thời gian chạy hoặc quyền truy cập chưa là "Bất kỳ ai"). Hãy thử lại; nếu vẫn lỗi, kiểm tra Apps Script > Thực thi để xem lỗi.' });
    }
    if (!head.startsWith('{')) {
      return Response.json({ ok: false, error: 'Phản hồi không hợp lệ từ Apps Script: ' + head });
    }
    return new Response(text, { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    const slow = e && e.name === 'AbortError';
    return Response.json({
      ok: false,
      error: slow
        ? 'Apps Script phản hồi quá chậm (hơn 55 giây). Hãy thử lại; nếu lặp lại, dữ liệu trong Google Sheet có thể đã quá lớn.'
        : 'Không gọi được Apps Script: ' + (e && e.message ? e.message : e),
    });
  } finally {
    clearTimeout(timer);
  }
}
