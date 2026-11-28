import { h, s, euro, decimal2 } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast, imprimer } from '../ui.js';

let lundiAffiche = null;
const NS = 'http://www.w3.org/2000/svg';
function decaler(iso, n) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); }
function lundiDe(iso) { const [y, m, d] = iso.split('-').map(Number); const js = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; return decaler(iso, -js); }

// Histogramme à 2 barres par jour (SVG, sans bibliothèque).
function histogramme({ jours, series, axeTitre, graduations, formater, hauteur = 300, pas }) {
  const L = 1180, H = hauteur, gauche = 78, droite = 16, haut = 26, bas = 34;
  const max = Math.max(...jours.flatMap(j => series.map(sr => Number(j[sr.cle]) || 0)), 0);
  const maxAxe = graduations(max);
  const ticks = []; for (let v = 0; v <= maxAxe + 1e-9; v += pas(maxAxe)) ticks.push(v);
  const yDe = (v) => haut + (H - haut - bas) * (1 - v / maxAxe);
  const svg = s('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img', 'aria-label': axeTitre });
  for (const t of ticks) {
    svg.append(s('line', { x1: gauche, x2: L - droite, y1: yDe(t), y2: yDe(t), stroke: '#ece9e1', 'stroke-width': 1 }));
    svg.append(s('text', { x: gauche - 10, y: yDe(t) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#222' }, formater.axe(t)));
  }
  svg.append(s('line', { x1: gauche, x2: gauche, y1: haut, y2: H - bas, stroke: '#999' }), s('line', { x1: gauche, x2: L - droite, y1: H - bas, y2: H - bas, stroke: '#999' }));
  const titre = s('text', { transform: `translate(18 ${(H - bas + haut) / 2}) rotate(-90)`, 'text-anchor': 'middle', 'font-size': 13, fill: '#333' }, axeTitre);
  svg.append(titre);
  const largeurJour = (L - gauche - droite) / jours.length;
  jours.forEach((j, i) => {
    const x0 = gauche + i * largeurJour;
    const lb = Math.min(86, largeurJour / 3.2);
    series.forEach((sr, k) => {
      const v = j[sr.cle];
      const x = x0 + largeurJour / 2 - lb + k * lb;
      if (v === null || v === undefined) {
        svg.append(s('text', { x: x + lb / 2, y: H - bas - 6, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 'bold', fill: '#222' }, '-'));
        return;
      }
      const y = yDe(v);
      svg.append(s('rect', { x, y, width: lb - 1, height: Math.max(0, H - bas - y), fill: sr.couleur }));
      svg.append(s('text', { x: x + lb / 2, y: y - 6, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 'bold', fill: '#111' }, formater.valeur(v, sr)));
    });
    svg.append(s('text', { x: x0 + largeurJour / 2, y: H - bas + 22, 'text-anchor': 'middle', 'font-size': 15, fill: '#111' }, j.libelle));
  });
  return svg;
}
function legende(series) {
  return h('div', { class: 'legende-graphique' }, series.map(sr => h('span', {}, h('i', { class: 'pastille-couleur', style: { background: sr.couleur, display: 'inline-block', width: '18px', height: '14px', marginRight: '8px', verticalAlign: '-2px' } }), sr.libelle)));
}

export async function rendre(ctx) {
  const ref = ctx.etat.reference;
  if (!lundiAffiche) lundiAffiche = lundiDe(ref);
  const R = await get('/api/retrospective?lundi=' + lundiAffiche);
  const c = R.cartes;

  const taux = h('input', { type: 'text', inputmode: 'decimal', value: String(R.taux).replace('.', ','), 'aria-label': 'Taux de l\'abattement', title: 'Taux modifiable (0,37 par défaut)' });
  const appliquer = async () => { try { await post('/api/reglages/taux', { taux: taux.value }); toast('Taux enregistré'); ctx.rafraichir(); } catch (e) { toast(e.message, true); taux.value = String(R.taux).replace('.', ','); } };
  taux.addEventListener('change', appliquer);
  taux.addEventListener('keydown', (e) => { if (e.key === 'Enter') appliquer(); });

  const carte = (cls, lib, val, pct, extra) => h('div', { class: 'carte-retro ' + cls }, h('div', { class: 'lib', texte: lib }), h('div', { class: 'val', texte: val }), pct !== null ? h('div', { class: 'pct', texte: pct + ' %' }) : null, extra || null);
  const cartes = h('div', { class: 'cartes-retro' },
    carte('', 'Honoraires perçus (bruts)', euro(c.percu.valeur), c.percu.pourcentage),
    carte('', 'Consultations honorées', String(c.honorees.valeur), c.honorees.pourcentage),
    carte('peche', 'Moyenne séance', euro(c.moyenneSeance), null),
    carte('', 'Net perçu (après abattement)', euro(c.net, true), null, h('div', { class: 'taux' }, 'Taux :', taux)),
    carte('peche', 'Honoraires en sus', euro(c.enSus.valeur), c.enSus.pourcentage),
    carte('', 'Consultations annulées', String(c.annulees.valeur), c.annulees.pourcentage));

  const g1 = h('section', { class: 'carte graphique', 'aria-label': 'Répartition des consultations par jour' },
    h('h2', { texte: 'Répartition des consultations par jour' }),
    histogramme({ jours: R.jours, series: [{ cle: 'cabinet', couleur: '#0d6bb8', libelle: 'Au cabinet' }, { cle: 'distanciel', couleur: '#f5922c', libelle: 'En distanciel' }],
      axeTitre: 'Nombre de consultations', graduations: (m) => Math.max(4, Math.ceil(m)), pas: (m) => (m > 16 ? Math.ceil(m / 8) : 1), formater: { axe: (v) => String(v), valeur: (v) => String(v) } }),
    legende([{ couleur: '#0d6bb8', libelle: 'Au cabinet' }, { couleur: '#f5922c', libelle: 'En distanciel' }]));
  const g2 = h('section', { class: 'carte graphique', 'aria-label': 'Rendement et revenu par jour' },
    h('h2', { texte: 'Rendement et revenu par jour' }),
    histogramme({ jours: R.jours, series: [{ cle: 'rendement', couleur: '#10a083', libelle: 'Rendement horaire (€/h)', unite: ' €/h' }, { cle: 'revenuMoyen', couleur: '#cdaa45', libelle: 'Revenu moyen par séance (€)', unite: ' €' }],
      axeTitre: 'Euros', graduations: (m) => Math.max(10, Math.ceil(m / 10) * 10), pas: (m) => (m > 100 ? Math.ceil(m / 80) * 10 : 10), formater: { axe: (v) => v + ' €', valeur: (v, sr) => decimal2(v) + (sr.unite || '') }, hauteur: 320 }),
    legende([{ couleur: '#10a083', libelle: 'Rendement horaire (€/h)' }, { couleur: '#cdaa45', libelle: 'Revenu moyen par séance (€)' }]));

  const dues = h('section', { class: 'carte graphique', 'aria-label': 'Sommes dues' },
    h('h2', { texte: 'Sommes dues' }),
    R.sommesDues.length ? h('table', { class: 'tab tab-dues' },
      h('thead', {}, h('tr', {}, h('th', { texte: 'Patient' }), h('th', { class: 'n', texte: 'Somme due' }), h('th', { class: 'c', texte: 'À reporter' }))),
      h('tbody', {}, R.sommesDues.map(d => h('tr', {}, h('td', {}, h('span', { class: 'nom-gras', texte: d.nom }), ' ' + d.prenom), h('td', { class: 'n montant-du', texte: euro(d.du) }),
        h('td', { class: 'c' }, h('input', { type: 'checkbox', class: 'rond', checked: d.reporte, 'aria-label': `Reporter la somme due de ${d.nom} ${d.prenom} à la semaine suivante`, on: { click: async (e) => { e.preventDefault(); try { await post('/api/retrospective/reporter', { lundi: R.lundi, patientId: d.patientId, reporte: !d.reporte }); ctx.rafraichir(); } catch (er) { toast(er.message, true); } } } })))))) : h('p', { class: 'info-semaine', texte: 'Aucune somme due cette semaine.' }));

  const nav = [
    h('button', { class: 'pastille', type: 'button', texte: '‹', 'aria-label': 'Semaine précédente', on: { click: () => { lundiAffiche = decaler(R.lundi, -7); ctx.rafraichir(); } } }),
    h('button', { class: 'pastille' + (R.lundi === lundiDe(ref) ? ' actif' : ''), type: 'button', texte: 'Cette semaine', on: { click: () => { lundiAffiche = lundiDe(ref); ctx.rafraichir(); } } }),
    h('button', { class: 'pastille', type: 'button', texte: '›', 'aria-label': 'Semaine suivante', on: { click: () => { lundiAffiche = decaler(R.lundi, 7); ctx.rafraichir(); } } }),
    h('button', { class: 'btn vert', type: 'button', texte: 'Imprimer / Export PDF', on: { click: () => imprimer(h('div', {}, h('h1', { class: 'impr-titre', texte: R.titre }), h('p', { class: 'impr-sous', texte: R.sousTitre }), cartes.cloneNode(true), g1.cloneNode(true), g2.cloneNode(true))) } })
  ];
  return page({
    titre: R.titre, icone: 'horloge', sousTitre: R.sousTitre, actions: nav,
    contenu: [cartes, h('div', { class: 'graphiques' }, g1, g2, dues)], bas: null
  });
}
