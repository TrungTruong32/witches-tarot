// GET /api/keepalive — Vercel Cron gọi mỗi ngày (vercel.json → "crons") để project Supabase gói free
// không bị tự pause vì "không đủ hoạt động trong 7 ngày".
// - Chỉ chạy khi có header Authorization: Bearer <CRON_SECRET> (Vercel Cron tự gửi khi biến CRON_SECRET được đặt).
// - Gọi RPC db_size_bytes() (chỉ đọc, đã có từ migration 20261118120000_storage_guard.sql): POST, body rỗng, không query string.
// Biến môi trường: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET
import { timingSafeEqual } from 'node:crypto';
import { json, fetchT } from './_guard.js';

const authorized = req => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get('authorization') || '');
  const want = Buffer.from('Bearer ' + secret);
  return got.length === want.length && timingSafeEqual(got, want);
};

export async function GET(req) {
  if (!authorized(req)) return json(401, { ok: false, error: 'unauthorized' });
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return json(503, { ok: false, error: 'storage not configured' });
  try {
    const r = await fetchT(url.replace(/\/+$/, '') + '/rest/v1/rpc/db_size_bytes', {
      method: 'POST', headers: { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: '{}' }, 15000);
    if (!r.ok) return json(502, { ok: false, error: 'supabase ' + r.status });
    const bytes = Number(await r.text());
    return json(200, { ok: true, db_mb: Math.round(bytes / 1048576) });
  } catch (e) {
    return json(502, { ok: false, error: String(e?.name || 'error') });
  }
}
