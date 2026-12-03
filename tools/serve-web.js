// Sunum sunucusu: `expo export --platform web` çıktısını (dist/) internetsiz sunar.
// Ek bağımlılık yok. Bilinmeyen yollar index.html'e düşer, böylece /tasks gibi bir sayfada
// tarayıcı yenilense de uygulama açılır.
//
// Kullanım: node tools/serve-web.js [port] [--no-open]

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const ROOT = path.join(__dirname, '..', 'dist');
const args = process.argv.slice(2);
const PORT = Number(args.find((a) => /^\d+$/.test(a))) || 8080;
const OPEN_BROWSER = !args.includes('--no-open');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

if (!fs.existsSync(path.join(ROOT, 'index.html'))) {
  console.error('dist/ bulunamadı → önce "npm run sunum" ile derleyin.');
  process.exit(1);
}

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const file = path.normalize(path.join(ROOT, clean));
  // dist/ dışına çıkan yolları reddet.
  if (!file.startsWith(ROOT)) return null;
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  const html = `${file}.html`;
  if (fs.existsSync(html)) return html;
  return path.join(ROOT, 'index.html');
}

http
  .createServer((req, res) => {
    const file = resolveFile(req.url || '/');
    if (!file) {
      res.writeHead(403).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, '127.0.0.1', () => {
    const url = `http://localhost:${PORT}`;
    console.log(`\nCDTP İzleme sunumda: ${url}`);
    console.log('Kapatmak için bu pencerede Ctrl+C.\n');
    if (!OPEN_BROWSER) return;
    if (process.platform === 'win32') exec(`start "" "${url}"`);
    else if (process.platform === 'darwin') exec(`open "${url}"`);
    else exec(`xdg-open "${url}"`);
  });
