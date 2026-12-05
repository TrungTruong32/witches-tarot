// Tệp tĩnh của web nằm trong static/ (STATIC_DIR) nhưng được phục vụ ở gốc URL (/tarot.db, /icon-192.png…).
// Danh sách trắng: mọi thứ khác (.env, test.ipynb, Data/, .git/…) không bao giờ được phục vụ.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

/** Thư mục (tính từ gốc repo) chứa tệp tĩnh của web: dữ liệu bài, ảnh, icon, manifest, sitemap/robots, la-bai/. */
export const STATIC_DIR = 'static';

export const ROOT_STATIC = /^\/(tarot\.db|card_en\.json|sky\.json|cardback\.png|cardback-witches\.webp|icon-[\w-]+\.png|apple-touch-icon\.png|manifest\.webmanifest|og-image\.jpg)$/;

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json',
};

/** Bản cũ đóng băng (tham chiếu parity) — witches_tarot.html ở gốc đã bỏ khi chuyển sang bản React. */
export const LEGACY_HTML = 'tests/legacy/witches_tarot.legacy.html';

/** Máy chủ tĩnh cho bản cũ: chỉ "/" (bản sao đóng băng) + danh sách trắng, chỉ lắng nghe trên 127.0.0.1.
 *  `extra`: đường dẫn → { body, type } phục vụ thêm (vd. '/sw.js' của bản cũ lấy từ git cho upgrade-check). */
export function serveLegacy(root, port, extra = {}) {
  const server = createServer((req, res) => {
    let p;
    try { p = decodeURIComponent((req.url || '/').split('?')[0]); }
    catch { res.statusCode = 400; return res.end(); }
    const x = Object.hasOwn(extra, p) ? extra[p] : null;
    if (x) {
      res.setHeader('Content-Type', x.type);
      return res.end(x.body);
    }
    const f = p === '/' ? join(root, LEGACY_HTML) : join(root, STATIC_DIR, p);
    if ((p !== '/' && !ROOT_STATIC.test(p)) || !existsSync(f) || statSync(f).isDirectory()) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader('Content-Type', MIME[extname(f)] || 'application/octet-stream');
    res.end(readFileSync(f));
  });
  return new Promise(ok => server.listen(port, '127.0.0.1', () => ok(server)));
}
