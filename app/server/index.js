'use strict';
// Point d'entrée : démarre le serveur local et ouvre le navigateur.
const { exec } = require('node:child_process');
const { creerApp } = require('./app.js');
const { PRATICIEN } = require('../core/praticien.js');

const demo = process.argv.includes('--demo');
const sansNavigateur = process.argv.includes('--sans-navigateur');
const port = Number(process.env.CABINET_PORT) || (demo ? 4318 : 4317);

function ouvrir(url) {
  if (sansNavigateur) return;
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => { /* si l'ouverture échoue, l'adresse est affichée dans la fenêtre */ });
}

const app = creerApp({ demo, port, actualites: true });
app.demarrer().then((p) => {
  const url = `http://127.0.0.1:${p}`;
  console.log('');
  console.log(demo ? '  Cabinet de psychiatrie — MODE DÉMONSTRATION (données fictives)' : '  ' + PRATICIEN.cabinet + ' — ' + PRATICIEN.titre);
  console.log('  Le site est prêt : ' + url);
  console.log('  Ne fermez pas cette fenêtre tant que vous utilisez le site.');
  console.log('  Pour arrêter : fermez cette fenêtre.');
  console.log('');
  ouvrir(url);
}).catch((e) => {
  if (e && e.code === 'EADDRINUSE') {
    const url = `http://127.0.0.1:${port}`;
    console.log('\n  Le site est déjà ouvert. Ouverture de la page : ' + url + '\n');
    ouvrir(url);
    return;
  }
  console.error('\n  Impossible de démarrer le site :', e.message, '\n');
  process.exitCode = 1;
});

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { app.arreter().then(() => process.exit(0)); });
