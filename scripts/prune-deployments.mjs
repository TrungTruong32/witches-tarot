#!/usr/bin/env node
// Dọn bản deploy cũ của project "tarot" trên Vercel, giữ lại N bản PRODUCTION gần nhất (mặc định 5) để còn rollback.
//   node scripts/prune-deployments.mjs                 → chỉ LIỆT KÊ sẽ giữ / xoá gì (không xoá)
//   node scripts/prune-deployments.mjs --keep 8        → giữ 8 bản production
//   node scripts/prune-deployments.mjs --delete        → xoá thật (không hoàn tác được)
// Giữ: N bản production READY mới nhất + bản đang gắn tên miền production + mọi bản đang build/chờ.
// Xoá: các bản production cũ hơn, mọi bản preview, các bản build lỗi / bị huỷ.
// Dùng VERCEL_TOKEN trong .env (không in ra), gọi Vercel REST API.
import { pathToFileURL } from 'node:url';
import { loadEnv, tokenError, makeMask, SCOPE } from './deploy-lib.mjs';

export const PROJECT = 'tarot';
const API = 'https://api.vercel.com';
const FINAL = new Set(['READY', 'ERROR', 'CANCELED']);   // các bản chưa xong (BUILDING, QUEUED, INITIALIZING) không bao giờ bị xoá

/**
 * Chia danh sách bản deploy thành giữ / xoá. Hàm thuần (test được).
 * @param {{uid:string, created:number, state?:string, readyState?:string, target?:string|null}[]} list
 * @param {{ keep: number, protectedIds?: Iterable<string> }} o
 */
export function planPrune(list, { keep, protectedIds = [] }) {
  const prot = new Set(protectedIds);
  const state = d => d.state || d.readyState || '';
  const sorted = [...list].sort((a, b) => b.created - a.created);
  const keepIds = new Set(sorted.filter(d => d.target === 'production' && state(d) === 'READY').slice(0, keep).map(d => d.uid));
  const out = { keep: [], remove: [] };
  for (const d of sorted) {
    const why = keepIds.has(d.uid) ? 'production gần nhất' : prot.has(d.uid) ? 'đang gắn tên miền' : !FINAL.has(state(d)) ? 'đang build' : null;
    (why ? out.keep : out.remove).push({ ...d, why });
  }
  return out;
}

export function parseKeep(argv) {
  const i = argv.indexOf('--keep');
  if (i < 0) return 5;
  const n = Number(argv[i + 1]);
  if (!Number.isInteger(n) || n < 1) throw new Error('--keep cần số nguyên ≥ 1');
  return n;
}

async function main() {
  const argv = process.argv.slice(2);
  const doDelete = argv.includes('--delete');
  const keep = parseKeep(argv);
  const token = loadEnv().VERCEL_TOKEN;
  if (!token) { console.error('✗ Cần VERCEL_TOKEN trong .env'); process.exit(1); }
  const tErr = tokenError(token);
  if (tErr) { console.error(tErr); process.exit(1); }
  const mask = makeMask([token]);
  const call = async (method, path) => {
    const r = await fetch(API + path + (path.includes('?') ? '&' : '?') + 'slug=' + SCOPE,
      { method, headers: { authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(30000) });
    const t = await r.text();
    if (!r.ok) throw new Error(`${method} ${path.split('?')[0]} HTTP ${r.status}: ${mask(t).slice(0, 200)}`);
    return t ? JSON.parse(t) : null;
  };

  // Bản đang chạy tên miền production — luôn giữ, kể cả khi đã rollback về bản cũ
  const project = await call('GET', `/v9/projects/${PROJECT}`);
  const protectedIds = [project?.targets?.production?.id].filter(Boolean);

  const list = [];
  for (let until = null, page = 0; page < 50; page++) {
    const j = await call('GET', `/v6/deployments?projectId=${encodeURIComponent(project.id)}&limit=100${until ? '&until=' + until : ''}`);
    list.push(...(j.deployments || []));
    until = j.pagination?.next;
    if (!until) break;
  }

  const plan = planPrune(list, { keep, protectedIds });
  const row = d => `${new Date(d.created).toISOString().slice(0, 16).replace('T', ' ')}  ${(d.target || 'preview').padEnd(10)} ${(d.state || d.readyState || '').padEnd(8)} https://${d.url}`;
  console.log(`Project ${PROJECT}: ${list.length} bản deploy.\n\nGIỮ ${plan.keep.length}:`);
  for (const d of plan.keep) console.log('  ' + row(d) + `  (${d.why})`);
  console.log(`\nXOÁ ${plan.remove.length}:`);
  for (const d of plan.remove) console.log('  ' + row(d));
  if (!plan.remove.length) { console.log('  (không có gì để xoá)'); return; }
  if (!doDelete) { console.log(`\nChưa xoá gì. Chạy lại với --delete để xoá ${plan.remove.length} bản trên (không hoàn tác được).`); return; }

  let ok = 0, failed = 0;
  for (const d of plan.remove) {
    try { await call('DELETE', `/v13/deployments/${encodeURIComponent(d.uid)}`); ok++; process.stdout.write('.'); }
    catch (e) { failed++; console.error('\n✗ ' + d.url + ': ' + e.message); }
  }
  console.log(`\n✓ Đã xoá ${ok} bản${failed ? `, ✗ ${failed} bản lỗi` : ''}. Còn giữ ${plan.keep.length} bản.`);
  if (failed) process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
}
