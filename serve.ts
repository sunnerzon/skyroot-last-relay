// Serves game/ on this machine only: `node serve.ts [port]`. The tools import
// `serveGame` so tests run against the same files the player gets.
import { createReadStream, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDirectory = fileURLToPath(new URL('./game', import.meta.url));
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
};

/** The file a URL path names, or null when it is missing or outside game/. */
function fileFor(pathname: string): string | null {
  try {
    const path = resolve(gameDirectory, '.' + decodeURIComponent(pathname.endsWith('/') ? `${pathname}index.html` : pathname));
    return path.startsWith(gameDirectory + sep) && statSync(path).isFile() ? path : null;
  } catch {
    return null;
  }
}

/** Starts listening on 127.0.0.1; port 0 picks a free one. */
export function serveGame(port = 0): Promise<{ server: Server; url: string }> {
  const server = createServer((request, response) => {
    const file = fileFor(new URL(request.url ?? '/', 'http://local').pathname);
    if (!file) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, { 'content-type': contentTypes[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(response);
  });
  return new Promise((ready, failed) => {
    server.once('error', failed);
    server.listen(port, '127.0.0.1', () => {
      const address = server.address();
      const actual = address && typeof address === 'object' ? address.port : port;
      ready({ server, url: `http://127.0.0.1:${actual}/` });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await serveGame(Number(process.argv[2]) || 8080);
  console.log(`Playing at ${url}`);
}
