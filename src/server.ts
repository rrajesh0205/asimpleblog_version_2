import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import service from './service.mjs';
import { parseMultipart } from './multipart.js';
import {
  renderAbout,
  renderCreate,
  renderDelete,
  renderDetail,
  renderError,
  renderHome,
  renderNotFound,
  type ArticleView,
} from './views.js';

// The build output directory; static/ and media/ are copied beside this file by the build.
const distDir = dirname(fileURLToPath(import.meta.url));
const staticDir = join(distDir, 'static');
const mediaDir = join(distDir, 'media');

// Everything arrives through the service declaration: the database dependency,
// typed client, and the reserved port. Nothing reads process.env.
const { db } = service.load();
const articles = () => db.client.orm.public.Article;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/vnd.microsoft.icon',
  '.txt': 'text/plain; charset=utf-8',
};

const MAX_BODY_BYTES = 10 * 1024 * 1024; // Django's default request size limit.

function sendHtml(res: import('node:http').ServerResponse, status: number, html: string): void {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function redirect(res: import('node:http').ServerResponse, location: string): void {
  res.writeHead(302, { Location: location });
  res.end();
}

function notFound(res: import('node:http').ServerResponse, path: string): void {
  sendHtml(res, 404, renderNotFound(path));
}

function safeJoin(baseDir: string, relative: string): string | null {
  const target = resolve(baseDir, relative);
  if (target !== baseDir && !target.startsWith(baseDir + sep)) return null;
  return target;
}

function serveFile(res: import('node:http').ServerResponse, baseDir: string, relative: string): void {
  const target = safeJoin(baseDir, relative);
  if (target === null || !existsSync(target) || !statSync(target).isFile()) {
    notFound(res, relative);
    return;
  }
  const type = MIME_TYPES[extname(target).toLowerCase()] ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type });
  createReadStream(target).pipe(res);
}

function readBody(req: import('node:http').IncomingMessage): Promise<Buffer> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sanitizeFilename(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? 'image';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_');
  return cleaned.length > 0 ? cleaned : 'image';
}

async function saveImage(file: { filename: string; data: Buffer }): Promise<string> {
  const name = `${Date.now()}-${sanitizeFilename(file.filename)}`;
  const relative = `pics/${name}`;
  await mkdir(join(mediaDir, 'pics'), { recursive: true });
  await writeFile(join(mediaDir, 'pics', name), file.data);
  return relative;
}

async function handle(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = decodeURIComponent(url.pathname);
  const method = req.method ?? 'GET';

  if (method === 'GET' || method === 'HEAD') {
    if (path.startsWith('/static/')) {
      serveFile(res, staticDir, path.slice('/static/'.length));
      return;
    }
    if (path.startsWith('/media/')) {
      serveFile(res, mediaDir, path.slice('/media/'.length));
      return;
    }
    if (path === '/' || path === '') {
      const list = await articles().orderBy((a) => a.createdAt.desc()).all();
      sendHtml(res, 200, renderHome(list));
      return;
    }
    const detail = /^\/article\/(\d+)\/?$/.exec(path);
    if (detail) {
      const article = await articles().first({ id: Number(detail[1]) });
      if (article === null) {
        notFound(res, path);
        return;
      }
      sendHtml(res, 200, renderDetail(article as ArticleView));
      return;
    }
    if (path === '/create/' || path === '/create') {
      sendHtml(res, 200, renderCreate(null, null));
      return;
    }
    const edit = /^\/create\/(\d+)\/?$/.exec(path);
    if (edit) {
      const article = await articles().first({ id: Number(edit[1]) });
      if (article === null) {
        notFound(res, path);
        return;
      }
      sendHtml(res, 200, renderCreate(article as ArticleView, null));
      return;
    }
    const remove = /^\/delete\/(\d+)\/?$/.exec(path);
    if (remove) {
      const article = await articles().first({ id: Number(remove[1]) });
      if (article === null) {
        notFound(res, path);
        return;
      }
      sendHtml(res, 200, renderDelete(article as ArticleView));
      return;
    }
    if (path === '/about/' || path === '/about') {
      const list = await articles().orderBy((a) => a.createdAt.desc()).all();
      sendHtml(res, 200, renderAbout(list));
      return;
    }
    notFound(res, path);
    return;
  }

  if (method === 'POST') {
    const body = await readBody(req);
    const contentType = req.headers['content-type'] ?? '';

    if (path === '/create/' || path === '/create' || /^\/create\/(\d+)\/?$/.test(path)) {
      const parsed = parseMultipart(body, contentType);
      const title = (parsed.fields.get('title') ?? '').trim();
      const text = parsed.fields.get('body') ?? '';
      if (title.length === 0 || text.length === 0) {
        sendHtml(res, 200, renderCreate(null, 'This field is required.'));
        return;
      }
      const imageFile = parsed.files.get('img');
      const existingId = /^\/create\/(\d+)\/?$/.exec(path);
      if (existingId) {
        // Edit: update the post, replacing the image only when one was uploaded.
        const id = Number(existingId[1]);
        const img = imageFile && imageFile.data.length > 0 ? await saveImage(imageFile) : undefined;
        await articles()
          .where({ id })
          .update(img !== undefined ? { title, body: text, img } : { title, body: text });
        redirect(res, '/');
        return;
      }
      const img = imageFile && imageFile.data.length > 0 ? await saveImage(imageFile) : null;
      await articles().create({ title, body: text, img });
      redirect(res, '/');
      return;
    }

    const remove = /^\/delete\/(\d+)\/?$/.exec(path);
    if (remove) {
      await articles().where({ id: Number(remove[1]) }).delete();
      redirect(res, '/');
      return;
    }
    notFound(res, path);
    return;
  }

  res.writeHead(405, { Allow: 'GET, HEAD, POST' });
  res.end();
}

const port = service.port();

createServer((req, res) => {
  handle(req, res).catch((err) => {
    console.error(err);
    if (!res.headersSent) sendHtml(res, 500, renderError());
    else res.end();
  });
}).listen(port, '0.0.0.0', () => {
  console.log(`asimpleblog-version-2 listening on port ${port}`);
});
