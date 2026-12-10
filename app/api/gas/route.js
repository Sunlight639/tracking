// Cổng trung gian: giấu link Apps Script (biến môi trường GAS_URL trên Vercel)
export async function POST(req) {
  const url = process.env.GAS_URL;
  if (!url) return Response.json({ ok: false, error: 'Chưa đặt GAS_URL trên Vercel' });
  const body = await req.text();
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, redirect: 'follow' });
    return new Response(await r.text(), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    return Response.json({ ok: false, error: 'Không gọi được Apps Script: ' + e.message });
  }
}
