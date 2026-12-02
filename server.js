/**
 * ==========================================================================
 * FIT UP ACADEMIA - LOCAL STATIC & BOOKING SYNC WEB SERVER
 * Zero dependências externas (Pure Node.js Built-in HTTP)
 * ==========================================================================
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3030;
const PUBLIC_DIR = path.resolve(__dirname);
const DATA_DIR = path.join(PUBLIC_DIR, 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'agendamentos.json');
const USERS_FILE = path.join(DATA_DIR, 'usuarios.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

function readJsonFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Erro ao ler JSON:', filePath, err.message);
    return null;
  }
}

function writeJsonFile(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Erro ao salvar JSON:', filePath, err.message);
    return false;
  }
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  const urlPath = decodeURI((req.url || '/').split('?')[0]);

  // API local de sincronização entre agendamento.html e painel.html
  if (urlPath === '/api/agendamentos') {
    if (req.method === 'GET') {
      const data = readJsonFile(BOOKINGS_FILE);
      return sendJson(res, 200, { exists: Array.isArray(data), items: Array.isArray(data) ? data : [] });
    }
    if (req.method === 'POST') {
      try {
        const raw = await readRequestBody(req);
        const item = JSON.parse(raw || '{}');
        if (!item || !item.id) return sendJson(res, 400, { error: 'Agendamento inválido' });
        const existing = readJsonFile(BOOKINGS_FILE);
        const list = Array.isArray(existing) ? existing : [];
        const deduped = list.filter(b => b.id !== item.id);
        deduped.unshift(item);
        writeJsonFile(BOOKINGS_FILE, deduped);
        return sendJson(res, 201, { ok: true, item });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
    if (req.method === 'PUT') {
      try {
        const raw = await readRequestBody(req);
        const items = JSON.parse(raw || '[]');
        if (!Array.isArray(items)) return sendJson(res, 400, { error: 'Lista inválida' });
        writeJsonFile(BOOKINGS_FILE, items);
        return sendJson(res, 200, { ok: true, count: items.length });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
  }

  if (urlPath === '/api/usuarios') {
    if (req.method === 'GET') {
      const data = readJsonFile(USERS_FILE);
      return sendJson(res, 200, { exists: Array.isArray(data), items: Array.isArray(data) ? data : [] });
    }
    if (req.method === 'PUT') {
      try {
        const raw = await readRequestBody(req);
        const items = JSON.parse(raw || '[]');
        if (!Array.isArray(items)) return sendJson(res, 400, { error: 'Lista inválida' });
        writeJsonFile(USERS_FILE, items);
        return sendJson(res, 200, { ok: true, count: items.length });
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }
  }

  // Normaliza o caminho requisitado para arquivos estáticos
  let safePath = path.normalize(urlPath).replace(/^(\.\.[\/\\])+/, '');
  if (safePath === '/' || safePath === '\\') {
    safePath = '/index.html';
  }

  // Bloqueia acesso direto à pasta data/
  if (safePath.startsWith('\\data') || safePath.startsWith('/data')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Proibido');
  }

  const filePath = path.join(PUBLIC_DIR, safePath);

  // Previne Directory Traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Proibido');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(`
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head><meta charset="utf-8"><title>404 Não Encontrado</title></head>
        <body style="background:#07090e;color:#fff;font-family:sans-serif;text-align:center;padding:50px;">
          <h1 style="color:#ff5e00;">404 - Página não encontrada</h1>
          <p>O arquivo requisitado não existe na pasta da Fit Up Academia.</p>
          <a href="/" style="color:#ff944d;">Voltar para o início</a>
        </body>
        </html>
      `);
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });

    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Fit Up Academia rodando localmente!`);
  console.log(`🔗 Site:        http://localhost:${PORT}`);
  console.log(`📅 Agendamento: http://localhost:${PORT}/agendamento.html`);
  console.log(`🔐 Painel:      http://localhost:${PORT}/painel.html`);
  console.log(`📂 Pasta:       ${PUBLIC_DIR}`);
  console.log(`======================================================\n`);
});
