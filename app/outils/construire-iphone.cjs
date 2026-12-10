'use strict';
// Construit l'application iPhone (web app installable) dans app/dist-iphone/ :
//  - les pages de public/ (les mêmes que sur ordinateur) ;
//  - les règles métier de core/ regroupées dans js/noyau.js (aucune réécriture : le même code) ;
//  - le « serveur » de pwa/ qui tourne dans la page, avec les données chiffrées dans l'iPhone ;
//  - le manifeste, le service worker (fonctionne sans réseau) et version.json.
// Usage : node outils/construire-iphone.cjs
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const APP = path.join(__dirname, '..');
const DIST = path.join(APP, 'dist-iphone');
const MODULES = ['core/dates.js', 'core/calendars.js', 'core/saints.js', 'core/domain.js', 'core/views.js', 'core/notifications.js', 'core/praticien.js', 'server/backup.js', 'server/seed-demo.js', 'server/actualites.js'];

function copier(src, dest) {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const a = path.join(src, e.name), b = path.join(dest, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); copier(a, b); } else fs.copyFileSync(a, b);
  }
}
function fichiers(d, base = d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => {
    const p = path.join(d, e.name);
    return e.isDirectory() ? fichiers(p, base) : [path.relative(base, p).split(path.sep).join('/')];
  }).sort();
}

// ----- noyau.js : modules CommonJS de core/ et server/ enveloppés pour le navigateur -----
function noyau() {
  const corps = MODULES.map(m => {
    const src = fs.readFileSync(path.join(APP, m), 'utf8');
    return `  ${JSON.stringify(m)}: function (module, exports, require, fetch) {\n${src}\n  }`;
  }).join(',\n');
  return `// Fichier produit par outils/construire-iphone.cjs : ne pas modifier à la main.
// Les règles métier de la version ordinateur (core/, server/backup.js, seed-demo.js, actualites.js), telles quelles.
const SOURCES = {
${corps}
};

// Remplaçants de node:fs et node:path : seul le cache public des actualités les utilise (gardé dans localStorage).
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* plein */ } } };
const fsNavigateur = {
  readFileSync(p) { const v = ls.get('fs:' + p); if (v === null) throw Object.assign(new Error('Absent : ' + p), { code: 'ENOENT' }); return v; },
  writeFileSync(p, v) { ls.set('fs:' + p, String(v)); },
  existsSync(p) { return ls.get('fs:' + p) !== null; },
  mkdirSync() {}, readdirSync() { return []; }, unlinkSync() {}, copyFileSync() { throw new Error('Indisponible sur iPhone'); }
};
const pathNavigateur = {
  sep: '/',
  join: (...p) => p.join('/').replace(/\\/+/g, '/'),
  dirname: (p) => p.replace(/\\/[^/]*$/, '') || '/',
  isAbsolute: (p) => String(p).startsWith('/')
};
// Le navigateur refuse d'envoyer un User-Agent choisi : on ne garde que les en-têtes autorisés.
function fetchNavigateur(url, options = {}) {
  const entetes = {};
  for (const [k, v] of Object.entries(options.headers || {})) if (k.toLowerCase() === 'accept') entetes[k] = v;
  return globalThis.fetch(url, { ...options, headers: entetes });
}

const charges = {};
function resoudre(depuis, demande) {
  const parties = depuis.split('/').slice(0, -1);
  for (const x of demande.split('/')) { if (x === '..') parties.pop(); else if (x !== '.') parties.push(x); }
  return parties.join('/');
}
export function requireCabinet(nom) {
  if (nom === 'node:fs' || nom === 'fs') return fsNavigateur;
  if (nom === 'node:path' || nom === 'path') return pathNavigateur;
  if (charges[nom]) return charges[nom].exports;
  const f = SOURCES[nom];
  if (!f) throw new Error('Module introuvable : ' + nom);
  const module = { exports: {} };
  charges[nom] = module;
  f(module, module.exports, (d) => requireCabinet(d.startsWith('.') ? resoudre(nom, d) : d), fetchNavigateur);
  return module.exports;
}
`;
}

// ----- index.html pour l'iPhone -----
function indexIphone(html, PRATICIEN) {
  return html
    .replace('<html lang="fr">', '<html lang="fr" data-mode="iphone">')
    .replace('<meta name="viewport" content="width=device-width, initial-scale=1">',
      ['<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
        '  <meta name="theme-color" content="#0f3556">',
        '  <meta name="apple-mobile-web-app-capable" content="yes">',
        '  <meta name="mobile-web-app-capable" content="yes">',
        '  <meta name="apple-mobile-web-app-status-bar-style" content="default">',
        `  <meta name="apple-mobile-web-app-title" content="Cabinet">`,
        '  <meta name="format-detection" content="telephone=no">',
        '  <link rel="manifest" href="manifest.webmanifest">',
        '  <link rel="apple-touch-icon" href="assets/icone-180.png">'].join('\n'))
    .replace(/<title>[^<]*<\/title>/, `<title>Cabinet du ${PRATICIEN.titre}</title>`)
    .replace('<link rel="icon" href="data:,">', '<link rel="icon" href="assets/icone-192.png">')
    .replace('href="/app.css"', 'href="app.css"').replace('href="/iphone.css"', 'href="iphone.css"')
    .replace('<script type="module" src="/js/main.js"></script>', '<script type="module" src="js/iphone.js"></script>\n  <script type="module" src="js/main.js"></script>');
}

function construire() {
  const { PRATICIEN } = require(path.join(APP, 'core', 'praticien.js'));
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  copier(path.join(APP, 'public'), DIST);
  for (const f of fs.readdirSync(path.join(APP, 'pwa'))) {
    if (f === 'sw.js' || !f.endsWith('.js')) continue;
    fs.copyFileSync(path.join(APP, 'pwa', f), path.join(DIST, 'js', f));
  }
  fs.writeFileSync(path.join(DIST, 'js', 'noyau.js'), noyau());
  // Chemins absolus (« /assets/… ») -> relatifs : le site peut être publié dans un sous-dossier.
  for (const f of fichiers(DIST).filter(f => /\.(js|css)$/.test(f))) {
    const p = path.join(DIST, f);
    fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/(['"(])\/assets\//g, '$1assets/'));
  }
  fs.writeFileSync(path.join(DIST, 'index.html'), indexIphone(fs.readFileSync(path.join(DIST, 'index.html'), 'utf8'), PRATICIEN));
  fs.writeFileSync(path.join(DIST, 'manifest.webmanifest'), JSON.stringify({
    name: `${PRATICIEN.cabinet} — ${PRATICIEN.titre}`, short_name: 'Cabinet', lang: 'fr',
    start_url: './', scope: './', display: 'standalone', orientation: 'any',
    background_color: '#fbf3e4', theme_color: '#0f3556',
    icons: [{ src: 'assets/icone-192.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/icone-512.png', sizes: '512x512', type: 'image/png' }, { src: 'assets/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
  }, null, 2));
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

  // Version = empreinte de tous les fichiers : change à chaque modification publiée.
  const liste = fichiers(DIST).filter(f => !f.startsWith('.'));
  const h = crypto.createHash('sha256');
  for (const f of liste) h.update(f + '\0').update(fs.readFileSync(path.join(DIST, f)));
  const version = h.digest('hex').slice(0, 16);
  fs.writeFileSync(path.join(DIST, 'version.json'), JSON.stringify({ version }));
  const sw = fs.readFileSync(path.join(APP, 'pwa', 'sw.js'), 'utf8')
    .replace("'__VERSION__'", JSON.stringify(version))
    .replace("['__FICHIERS__']", JSON.stringify(['./', ...liste.filter(f => f !== 'index.html')]));
  fs.writeFileSync(path.join(DIST, 'sw.js'), sw);
  return { version, nombre: liste.length + 2 };
}

if (require.main === module) {
  const r = construire();
  console.log(`Application iPhone construite dans app/dist-iphone (${r.nombre} fichiers, version ${r.version}).`);
}
module.exports = { construire, DIST };
