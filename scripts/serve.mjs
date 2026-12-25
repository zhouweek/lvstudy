import http from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(project, 'dist');
const port = 4173,
  address = `http://127.0.0.1:${port}`;
const identity = createHash('sha256').update(project).digest('hex').slice(0, 16);
const show = () => {
  if (!process.argv.includes('--open')) return;
  const args =
    process.platform === 'darwin'
      ? ['open', [address]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', address]]
        : ['xdg-open', [address]];
  execFile(args[0], args[1], (error) => {
    if (error) console.error(`浏览器未自动打开，请手动访问 ${address}`);
  });
};
if (!existsSync(resolve(root, 'index.html'))) {
  console.error(
    '缺少构建文件 dist/index.html。开发者请先 npm ci，然后 npm run build；用户请使用包含 dist 的完整交付包。',
  );
  process.exit(1);
}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};
const server = http.createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405);
    res.end('Method not allowed');
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, address).pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }
  if (pathname === '/__island_health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(
      JSON.stringify({
        app: 'qingdao-knowledge-island',
        version: '1.4.0',
        identity,
        build: createHash('sha256')
          .update(readFileSync(resolve(root, 'index.html')))
          .digest('hex')
          .slice(0, 12),
      }),
    );
    return;
  }
  const path = resolve(root, pathname === '/' ? 'index.html' : `.${pathname}`);
  if (!path.startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': mime[extname(path)] || 'application/octet-stream',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'",
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(path).pipe(res);
});
server.on('error', async (error) => {
  if (error.code === 'EADDRINUSE') {
    try {
      const response = await fetch(`${address}/__island_health`, {
        signal: AbortSignal.timeout(1500),
      });
      const other = await response.json();
      if (other.app === 'qingdao-knowledge-island' && other.identity === identity) {
        console.log(`青岛知识岛已在运行：${address}`);
        show();
        return;
      }
    } catch {
      /* An unrelated service occupies the port. */
    }
    console.error(
      `4173 端口已被其他程序占用。请关闭占用程序后重试，不会自动切换端口以免改变本地数据来源。`,
    );
  } else console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`青岛知识岛已启动：${address}`);
  console.log('本地单机运行，关闭此终端停止服务。');
  show();
});
