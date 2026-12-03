import { h, s } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast } from '../ui.js';

// Décalage par rapport à la semaine en cours, de -4 (4 semaines avant) à +4 (4 semaines après) ; chaque clic sur « Semaine précédente / suivante » avance d'une semaine.
const LIMITE = 4;
let decalage = 0;
function decaler(iso, n) { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return t.toISOString().slice(0, 10); }
// Le dimanche (jour fermé), la semaine de travail est celle qui commence le lendemain.
function lundiDe(iso) { const [y, m, d] = iso.split('-').map(Number); const js = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; return decaler(iso, js === 6 ? 1 : -js); }

export async function rendre(ctx) {
  const ref = ctx.etat.reference;
  const A = await get('/api/agenda?lundi=' + decaler(lundiDe(ref), 7 * decalage));

  const grille = h('div', { class: 'grille-agenda', style: { 'grid-template-columns': '78px repeat(6, minmax(0, 1fr))' }, role: 'grid', 'aria-label': 'Agenda de la semaine' });
  grille.append(h('div', { class: 'tete heure', texte: 'HEURE' }), ...A.jours.map(j => h('div', { class: 'tete', texte: j.titre, title: [j.ferie, j.vacances].filter(Boolean).join(' · ') || null })));
  A.heures.forEach((heure) => {
    grille.append(h('div', { class: 'cel heure', texte: heure }));
    for (const j of A.jours) {
      const existe = j.creneaux.includes(heure);
      const cls = ['cel'];
      if (!existe) cls.push('ferme'); else { if (j.ferie) cls.push('ferie'); else if (j.vacances) cls.push('vacances'); }
      const cellule = h('div', { class: cls.join(' '), role: 'gridcell', 'aria-label': `${j.titre} ${heure}` });
      for (const e of (j.etiquettes[heure] || [])) {
        const classe = e.indisponible ? 'indispo' : e.lieu;
        const texte = `${e.nom} ${e.prenom}` + (e.lieu === 'distanciel' ? ' (d)' : '') + (e.indisponible ? ' (Indisponible → SMS)' : '');
        const b = h('button', { class: 'etiquette-rdv ' + classe, type: 'button', title: texte, 'aria-label': texte + ' : glisser pour déplacer ou jeter à la corbeille' }, texte);
        b.draggable = true; // glisser-déposer : tenir le clic, puis déposer sur un autre créneau
        b.addEventListener('dragstart', (ev) => { ev.dataTransfer.setData('text/plain', String(e.rdvId)); ev.dataTransfer.effectAllowed = 'move'; b.classList.add('glisse'); });
        b.addEventListener('dragend', () => b.classList.remove('glisse'));
        if (e.etoiles > 0) b.append(h('span', { class: 'etoiles', 'aria-label': `${e.etoiles} consultation(s) « En sus » non réglée(s)`, texte: '✱'.repeat(e.etoiles) }));
        cellule.append(b);
      }
      if (existe) {
        cellule.addEventListener('dragover', (ev) => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; cellule.classList.add('depot'); });
        cellule.addEventListener('dragleave', () => cellule.classList.remove('depot'));
        cellule.addEventListener('drop', async (ev) => {
          ev.preventDefault(); cellule.classList.remove('depot');
          const rdvId = Number(ev.dataTransfer.getData('text/plain'));
          if (!rdvId) return;
          try { await post('/api/rdv/' + rdvId + '/deplacer', { date: j.date, heure }); toast('Rendez-vous déplacé'); } catch (err) { toast(err.message, true); }
          ctx.rafraichir();
        });
      }
      grille.append(cellule);
    }
  });

  const nav = h('div', { class: 'ligne-outils' },
    h('div', { style: { display: 'flex', gap: '10px' } },
      h('button', { class: 'pastille' + (decalage < 0 ? ' actif' : ''), type: 'button', 'aria-pressed': String(decalage < 0), disabled: decalage <= -LIMITE, title: decalage <= -LIMITE ? 'Limite : 4 semaines avant la semaine en cours' : null, texte: '‹ Semaine précédente', on: { click: () => { decalage = Math.max(-LIMITE, decalage - 1); ctx.rafraichir(); } } }),
      h('button', { class: 'pastille' + (decalage === 0 ? ' actif' : ''), type: 'button', 'aria-pressed': String(decalage === 0), texte: 'Cette semaine', on: { click: () => { decalage = 0; ctx.rafraichir(); } } }),
      h('button', { class: 'pastille' + (decalage > 0 ? ' actif' : ''), type: 'button', 'aria-pressed': String(decalage > 0), disabled: decalage >= LIMITE, title: decalage >= LIMITE ? 'Limite : 4 semaines après la semaine en cours' : null, texte: 'Semaine suivante ›', on: { click: () => { decalage = Math.min(LIMITE, decalage + 1); ctx.rafraichir(); } } })));

  const legende = h('div', { class: 'legende' },
    h('span', {}, h('i', { class: 'pastille-couleur', style: { background: 'var(--cabinet)' } }), 'Au cabinet'),
    h('span', {}, h('i', { class: 'pastille-couleur', style: { background: 'var(--distance)' } }), 'À distance (d)'),
    h('span', {}, h('b', { class: 'etoiles', texte: '✱' }), ' = 1 consultation « En sus » non réglée'),
    h('span', {}, h('i', { class: 'pastille-couleur', style: { background: 'repeating-linear-gradient(135deg,#e6e6e2 0 3px,#fff 3px 6px)' } }), 'Vacances (zone C)'),
    h('span', {}, h('i', { class: 'pastille-couleur', style: { background: 'var(--ferie)' } }), 'Jour férié'));

  // Corbeille (en bas à droite) : on y glisse un rendez-vous pour le supprimer ; la séance annulée est gardée en mémoire.
  const corbeille = h('div', { class: 'corbeille', role: 'button', 'aria-label': 'Corbeille : déposer un rendez-vous pour le supprimer', title: 'Glissez un rendez-vous ici pour le supprimer' },
    s('svg', { viewBox: '0 0 24 24', width: 30, height: 30, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
      s('path', { d: 'M4 7h16' }), s('path', { d: 'M9 7V4h6v3' }), s('path', { d: 'M6 7l1 13h10l1-13' }), s('path', { d: 'M10 11v6M14 11v6' })));
  corbeille.addEventListener('dragover', (ev) => { ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; corbeille.classList.add('depot'); });
  corbeille.addEventListener('dragleave', () => corbeille.classList.remove('depot'));
  corbeille.addEventListener('drop', async (ev) => {
    ev.preventDefault(); corbeille.classList.remove('depot');
    const rdvId = Number(ev.dataTransfer.getData('text/plain'));
    if (!rdvId) return;
    try { await post('/api/rdv/' + rdvId + '/annuler'); toast('Rendez-vous supprimé (séance annulée gardée en mémoire)'); } catch (err) { toast(err.message, true); }
    ctx.rafraichir();
  });

  return page({
    titre: A.titre, icone: 'agenda', sousTitre: A.sousTitre,
    contenu: [nav, h('div', { class: 'cadre-tableau' }, grille)],
    bas: h('div', { class: 'bas-agenda' }, legende, corbeille)
  });
}
