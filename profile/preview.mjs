import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

function transformReadmeForMode(readmeHtml, mode, cacheBust) {
  const withModeImgs = readmeHtml.replace(/<picture>([\s\S]*?)<\/picture>/g, (_, inner) => {
    const targetSrc = inner.match(
      new RegExp(`<source[^>]*media="\\(prefers-color-scheme:\\s*${mode}\\)"[^>]*srcset="([^"]+)"`)
    );
    const imgMatch = inner.match(/<img\b([^>]*)>/);
    if (!imgMatch || !targetSrc) return `<picture>${inner}</picture>`;

    const attrs = imgMatch[1].replace(/\bsrc="[^"]*"/, `src="/${targetSrc[1]}?t=${cacheBust}"`);
    return `<img${attrs}>`;
  });

  return withModeImgs.replace(/<a\s+href="(https?:\/\/[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');
}

function buildHtml({ readmeHtml, githubData, mode, bust }) {
  const lightHtml = transformReadmeForMode(readmeHtml, 'light', bust);
  const darkHtml = transformReadmeForMode(readmeHtml, 'dark', bust);

  const isSplit = mode === 'split';
  const activeMode = mode === 'dark' ? 'dark' : 'light';

  return `<!DOCTYPE html>
<html lang="en" data-theme="${activeMode}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>kananiyashvi180-svg — GitHub Profile README Preview</title>
  <style>
    :root {
      color-scheme: ${isSplit ? 'light dark' : activeMode};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      background: ${activeMode === 'dark' && !isSplit ? '#0d1117' : '#f6f8fa'};
      color: ${activeMode === 'dark' && !isSplit ? '#e6edf3' : '#1f2328'};
      transition: background 0.2s ease, color 0.2s ease;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 24px;
      border-bottom: 1px solid ${activeMode === 'dark' && !isSplit ? '#30363d' : '#d0d7de'};
      background: ${activeMode === 'dark' && !isSplit ? 'rgba(13, 17, 23, 0.92)' : 'rgba(255, 255, 255, 0.92)'};
      backdrop-filter: blur(10px);
    }
    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .brand {
      font-size: 14px;
      font-weight: 600;
    }
    .badge {
      font-size: 12px;
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid ${activeMode === 'dark' && !isSplit ? '#30363d' : '#d0d7de'};
      opacity: 0.85;
    }
    .controls {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn {
      appearance: none;
      border: 1px solid ${activeMode === 'dark' && !isSplit ? '#30363d' : '#d0d7de'};
      background: ${activeMode === 'dark' && !isSplit ? '#21262d' : '#ffffff'};
      color: inherit;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      text-decoration: none;
      cursor: pointer;
    }
    .btn.active {
      background: #E1141A;
      border-color: #E1141A;
      color: #ffffff;
    }
    .workspace {
      padding: 28px 16px 56px;
      display: flex;
      justify-content: center;
      gap: 24px;
      flex-wrap: wrap;
    }
    .github-frame {
      width: 100%;
      max-width: 920px;
      border-radius: 8px;
      padding: 24px;
      border: 1px solid #d0d7de;
      background: #ffffff;
      color: #1f2328;
    }
    .github-frame.dark {
      background: #0d1117;
      border-color: #30363d;
      color: #e6edf3;
    }
    .frame-label {
      font-size: 12px;
      font-weight: 600;
      margin-bottom: 14px;
      opacity: 0.7;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .markdown-body p {
      margin: 0 0 8px;
    }
    .markdown-body p:last-child {
      margin-bottom: 0;
    }
    .markdown-body img {
      max-width: 100%;
      height: auto;
      vertical-align: top;
      display: inline-block;
    }
    .markdown-body a {
      text-decoration: none;
      display: inline;
      cursor: pointer;
    }
    .markdown-body a img {
      cursor: pointer;
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="toolbar-left">
      <span class="brand">kananiyashvi180-svg / README.md</span>
      <span class="badge">${githubData.isSample ? 'Sample Data (Set GITHUB_TOKEN for live API)' : 'Live GitHub GraphQL Data'}</span>
    </div>
    <nav class="controls" aria-label="Theme Switcher">
      <a class="btn ${mode === 'light' ? 'active' : ''}" href="/?mode=light">Light Theme</a>
      <a class="btn ${mode === 'dark' ? 'active' : ''}" href="/?mode=dark">Dark Theme</a>
      <a class="btn ${mode === 'split' ? 'active' : ''}" href="/?mode=split">Split (Light + Dark)</a>
      <a class="btn" href="/?mode=${encodeURIComponent(mode)}&amp;bust=${Date.now()}">Replay Animation</a>
    </nav>
  </header>

  <main class="workspace">
    ${
      isSplit
        ? `<section class="github-frame light" aria-label="Light Theme Preview">
             <div class="frame-label">GitHub Light Mode</div>
             <article class="markdown-body">${lightHtml}</article>
           </section>
           <section class="github-frame dark" aria-label="Dark Theme Preview">
             <div class="frame-label">GitHub Dark Mode</div>
             <article class="markdown-body">${darkHtml}</article>
           </section>`
        : `<section class="github-frame ${activeMode}" aria-label="${activeMode} Theme Preview">
             <div class="frame-label">GitHub ${activeMode === 'dark' ? 'Dark' : 'Light'} Mode (~920px README Width)</div>
             <article class="markdown-body">${activeMode === 'dark' ? darkHtml : lightHtml}</article>
           </section>`
    }
  </main>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (pathname === '/' || pathname === '/index.html') {
      const modeParam = reqUrl.searchParams.get('mode');
      const mode = modeParam === 'dark' || modeParam === 'split' ? modeParam : 'light';
      const bust = reqUrl.searchParams.get('bust') || '1';

      const [readmeHtml, githubRaw] = await Promise.all([
        fs.readFile(path.join(ROOT_DIR, 'README.md'), 'utf8'),
        fs.readFile(path.join(ROOT_DIR, 'profile/data/github.json'), 'utf8'),
      ]);

      const html = buildHtml({
        readmeHtml,
        githubData: JSON.parse(githubRaw),
        mode,
        bust,
      });

      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }

    if (pathname.startsWith('/profile/cards/') && pathname.endsWith('.svg')) {
      const safePath = path.normalize(pathname.slice(1));
      if (!safePath.startsWith(`profile${path.sep}cards${path.sep}`)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }

      const fullPath = path.join(ROOT_DIR, safePath);
      const svg = await fs.readFile(fullPath, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(svg);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(`Server error: ${err?.message}`);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Profile README preview running at http://localhost:${PORT}`);
});
