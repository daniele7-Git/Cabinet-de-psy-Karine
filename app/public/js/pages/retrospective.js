import { h, s, euro } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast, imprimer } from '../ui.js';

let lundiAffiche = null;
const NS = 'http://www.w3.org/2000/svg';
function decaler(iso, n) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); }
// Le dimanche (jour fermé), la semaine de travail est celle qui commence le lendemain.
function lundiDe(iso) { const [y, m, d] = iso.split('-').map(Number); const js = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; return decaler(iso, js === 6 ? 1 : -js); }

// Histogramme à 2 barres par jour (SVG, sans bibliothèque).
function histogramme({ jours, series, axeTitre, graduations, formater, largeur = 640, hauteur = 380, pas }) {
  const L = largeur, H = hauteur, gauche = 66, droite = 10, haut = 34, bas = 34;
  const max = Math.max(...jours.flatMap(j => series.map(sr => Number(j[sr.cle]) || 0)), 0);
  const maxAxe = graduations(max);
  const ticks = []; for (let v = 0; v <= maxAxe + 1e-9; v += pas(maxAxe)) ticks.push(v);
  const yDe = (v) => haut + (H - haut - bas) * (1 - v / maxAxe);
  const svg = s('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img', 'aria-label': axeTitre });
  for (const t of ticks) {
    svg.append(s('line', { x1: gauche, x2: L - droite, y1: yDe(t), y2: yDe(t), stroke: '#ece9e1', 'stroke-width': 1 }));
    svg.append(s('text', { x: gauche - 10, y: yDe(t) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#222' }, formater.axe(t)));
  }
  svg.append(s('line', { x1: gauche, x2: gauche, y1: haut, y2: H - bas, stroke: '#999' }), s('line', { x1: gauche, x2: L - droite, y1: H - bas, y2: H - bas, stroke: '#999' }));
  const titre = s('text', { transform: `translate(14 ${(H - bas + haut) / 2}) rotate(-90)`, 'text-anchor': 'middle', 'font-size': 12, fill: '#333' }, axeTitre);
  svg.append(titre);
  const largeurJour = (L - gauche - droite) / jours.length;
  jours.forEach((j, i) => {
    const x0 = gauche + i * largeurJour;
    const lb = Math.min(60, largeurJour / 2.3); // largeur de l'emplacement d'une barre
    const bw = Math.max(12, Math.round(lb * 0.58)); // la barre elle-même est plus fine
    series.forEach((sr, k) => {
      const v = j[sr.cle];
      // Les deux barres d'un même jour sont rapprochées : seulement 3 px d'écart entre elles.
      const centre = x0 + largeurJour / 2 + (k - (series.length - 1) / 2) * (bw + 3);
      if (v === null || v === undefined) {
        svg.append(s('text', { x: centre, y: H - bas - 6, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 'bold', fill: '#222' }, '-'));
        return;
      }
      const y = yDe(v);
      svg.append(s('rect', { x: centre - bw / 2, y, width: bw, height: Math.max(0, H - bas - y), fill: sr.couleur }));
      // Valeur sur une ligne, unité sur la ligne du dessous, pour que les étiquettes ne se chevauchent pas.
      const [valeurTexte, ...unite] = formater.valeur(v, sr).split(' ');
      const etiquette = s('text', { x: centre, y: y - (unite.length ? 18 : 6), 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 'bold', fill: '#111' }, s('tspan', { x: centre, dy: 0 }, valeurTexte));
      if (unite.length) etiquette.append(s('tspan', { x: centre, dy: 13 }, unite.join(' ')));
      svg.append(etiquette);
    });
    svg.append(s('text', { x: x0 + largeurJour / 2, y: H - bas + 22, 'text-anchor': 'middle', 'font-size': 12, fill: '#111' }, j.libelle));
  });
  return svg;
}
// Le graphique est redessiné à la taille exacte de l'encart, pour remplir toute sa hauteur.
function zoneGraphique(dessiner) {
  const z = h('div', { class: 'zone-svg' });
  z.dessiner = dessiner;
  z.append(dessiner(640, 380));
  return z;
}
export function apresAffichage(racine) {
  for (const z of racine.querySelectorAll('.zone-svg')) {
    const redessiner = () => { const w = Math.round(z.clientWidth), hh = Math.round(z.clientHeight); if (w > 200 && hh > 150) z.replaceChildren(z.dessiner(w, hh)); };
    redessiner();
    if (typeof ResizeObserver !== 'undefined') { let t = null; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(redessiner, 120); }).observe(z); }
  }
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
    zoneGraphique((largeur, hauteur) => histogramme({ largeur, hauteur, jours: R.jours, series: [{ cle: 'cabinet', couleur: '#0d6bb8', libelle: 'Au cabinet' }, { cle: 'distanciel', couleur: '#f5922c', libelle: 'En distanciel' }],
      axeTitre: 'Nombre de consultations', graduations: (m) => Math.max(4, Math.ceil(m)), pas: (m) => (m > 16 ? Math.ceil(m / 8) : 1), formater: { axe: (v) => String(v), valeur: (v) => String(v) } })),
    legende([{ couleur: '#0d6bb8', libelle: 'Au cabinet' }, { couleur: '#f5922c', libelle: 'En distanciel' }]));
  // Répartition des honoraires bruts par jour : sommes encaissées, Au cabinet / En distanciel (Danny, 09/12/2026).
  const g2 = h('section', { class: 'carte graphique', 'aria-label': 'Répartition des Honoraires bruts par jour' },
    h('h2', { texte: 'Répartition des Honoraires bruts par jour' }),
    zoneGraphique((largeur, hauteur) => histogramme({ largeur, hauteur, jours: R.jours, series: [{ cle: 'honorairesCabinet', couleur: '#0d6bb8', libelle: 'Au cabinet', unite: ' €' }, { cle: 'honorairesDistanciel', couleur: '#f5922c', libelle: 'En distanciel', unite: ' €' }],
      axeTitre: 'Euros', graduations: (m) => Math.max(60, Math.ceil(m / 60) * 60), pas: (m) => (m > 480 ? Math.ceil(m / 480) * 60 : (m > 240 ? 60 : 30)), formater: { axe: (v) => v + ' €', valeur: (v, sr) => Math.round(v) + (sr.unite || '') } })),
    legende([{ couleur: '#0d6bb8', libelle: 'Au cabinet' }, { couleur: '#f5922c', libelle: 'En distanciel' }]));

  const nav = [
    h('button', { class: 'pastille', type: 'button', texte: '‹', 'aria-label': 'Semaine précédente', on: { click: () => { lundiAffiche = decaler(R.lundi, -7); ctx.rafraichir(); } } }),
    h('button', { class: 'pastille' + (R.lundi === lundiDe(ref) ? ' actif' : ''), type: 'button', texte: 'Cette semaine', on: { click: () => { lundiAffiche = lundiDe(ref); ctx.rafraichir(); } } }),
    h('button', { class: 'btn vert nette', type: 'button', texte: 'Imprimer / Export PDF', on: { click: () => imprimer(h('div', {}, h('h1', { class: 'impr-titre', texte: R.titre }), h('p', { class: 'impr-sous', texte: R.sousTitre }), cartes.cloneNode(true), g1.cloneNode(true), g2.cloneNode(true))) } })
  ];
  return page({
    titre: R.titre, icone: 'horloge', sousTitre: R.sousTitre, actions: nav,
    contenu: [cartes, h('div', { class: 'graphiques' }, g1, g2)], bas: null
  });
}
