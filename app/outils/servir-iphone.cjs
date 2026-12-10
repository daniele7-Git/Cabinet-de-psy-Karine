'use strict';
// Essai sur ordinateur de l'application iPhone : construit app/dist-iphone puis la sert sur http://127.0.0.1:4320
// (ou sur le réseau local avec --reseau, pour l'ouvrir depuis l'iPhone pendant les essais).
// La vraie installation se fait depuis l'adresse publique (HTTPS) : voir Installation-iPhone.md.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { construire, DIST } = require('./construire-iphone.cjs');

const port = Number(process.env.PORT) || 4320;
const hote = process.argv.includes('--reseau') ? '0.0.0.0' : '127.0.0.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

console.log(construire());
http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Chaque ouverture de la page reconstruit l'application : les modifications sont visibles tout de suite.
  if (rel.endsWith('/')) { rel += 'index.html'; try { construire(); } catch (e) { console.error(e); } }
  const p = path.normalize(path.join(DIST, rel));
  if (!p.startsWith(DIST) || !fs.existsSync(p) || !fs.statSync(p).isFile()) { res.writeHead(404); res.end('Introuvable'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(p).pipe(res);
}).listen(port, hote, () => console.log(`Application iPhone : http://127.0.0.1:${port}/`));
