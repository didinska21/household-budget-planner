// A dependency-free development server. All request paths stay inside app/.
import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), 'app'));
const args = process.argv.slice(2);
const flag = args.indexOf('--port');
const port = flag < 0 ? 8080 : Number(args[flag + 1]);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('--port must be an integer from 1 to 65535');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
const inside = path => { const rel = relative(root, path); return rel !== '..' && !rel.startsWith('../') && !isAbsolute(rel); };
const server = createServer(async (req, res) => {
  const fail = (status, message) => { res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }); res.end(message); };
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.setHeader('Allow', 'GET, HEAD'); return fail(405, 'Method not allowed'); }
  let pathname;
  try { pathname = decodeURIComponent((req.url || '/').split('?')[0]); }
  catch { return fail(400, 'Malformed path'); }
  if (!pathname.startsWith('/') || pathname.includes('\0') || pathname.includes('\\') || pathname.split('/').includes('..')) return fail(403, 'Path outside app/ refused');
  const candidate = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  if (!inside(candidate)) return fail(403, 'Path outside app/ refused');
  try {
    const actual = await realpath(candidate);
    if (!inside(actual)) return fail(403, 'Path outside app/ refused');
    if (!(await stat(actual)).isFile()) return fail(404, 'File not found');
    const bytes = await readFile(actual);
    res.writeHead(200, { 'Content-Type': mime[extname(actual).toLowerCase()] || 'application/octet-stream', 'Content-Length': bytes.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) { fail(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500, error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 'File not found' : 'Unable to serve file'); }
});
server.on('error', error => { console.error(`Server: ${error.message}`); process.exitCode = 1; });
server.listen(port, '0.0.0.0', () => console.log(`RUMAH TANGGA is ready at http://localhost:${port}`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
