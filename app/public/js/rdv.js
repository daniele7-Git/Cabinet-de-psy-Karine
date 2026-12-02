// Fenêtres de rendez-vous : création, modification, annulation.
import { h } from './dom.js';
import { get, post } from './api.js';
import { fenetre, confirmer, toast } from './ui.js';
import { ouvrirFiche } from './fiche.js';

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
export function creneauxDuJour(dateIso) {
  const [y, m, d] = dateIso.split('-').map(Number);
  const js = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  if (js === 6) return [];
  const fin = js === 5 ? 12 * 60 : 22 * 60;
  const l = [];
  for (let t = 7 * 60; t < fin; t += 20) l.push(String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'));
  return l;
}
export function nomJour(dateIso) {
  const [y, m, d] = dateIso.split('-').map(Number);
  return JOURS[(new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7];
}

// Nouveau rendez-vous. `date` et `heure` sont des valeurs de départ facultatives.
export async function ouvrirRendezVous({ date, heure, patientId, surCree }) {
  const { patients } = await get('/api/patients');
  const selection = h('select', { class: 'entree', id: 'rdv-patient', 'aria-label': 'Patient' });
  const remplir = (liste, choisi) => {
    selection.replaceChildren(h('option', { value: '', texte: '— Choisir un patient —' }), ...liste.map(p => h('option', { value: String(p.id), texte: `${p.nom} ${p.prenom}`, selected: choisi === p.id })), h('option', { value: 'nouveau', texte: '+ Nouveau patient…' }));
  };
  remplir(patients, patientId);
  const champDate = h('input', { class: 'entree', id: 'rdv-date', type: 'date', value: date || '' });
  const selectHeure = h('select', { class: 'entree', id: 'rdv-heure', 'aria-label': 'Heure' });
  const msg = h('div', { class: 'msg-erreur', role: 'alert' });
  const info = h('div', { class: 'info-semaine', role: 'status' });
  // Seuls les créneaux encore libres de l'agenda sont proposés pour la date choisie.
  let demande = 0;
  async function majHeures() {
    const moi = ++demande;
    info.textContent = '';
    if (!champDate.value) { selectHeure.replaceChildren(h('option', { value: '', texte: "Choisissez d'abord une date" })); selectHeure.disabled = true; return; }
    try {
      const r = await get('/api/creneaux-libres?date=' + encodeURIComponent(champDate.value));
      if (moi !== demande) return;
      if (!r.libres.length) {
        selectHeure.replaceChildren(h('option', { value: '', texte: 'Aucun créneau libre' }));
        selectHeure.disabled = true;
        info.textContent = nomJour(champDate.value) === 'dimanche' ? 'Le cabinet est fermé le dimanche : choisissez une autre date.' : 'Aucun créneau libre ce jour-là : choisissez une autre date.';
        return;
      }
      const voulu = r.libres.includes(heure) ? heure : (r.libres.includes('09:00') ? '09:00' : r.libres[0]);
      selectHeure.replaceChildren(...r.libres.map(x => h('option', { value: x, texte: x, selected: x === voulu })));
      selectHeure.disabled = false;
    } catch (e) { if (moi === demande) msg.textContent = e.message; }
  }
  majHeures();
  champDate.addEventListener('change', majHeures);
  // Lieu : deux cases à cocher côte à côte, une seule cochée à la fois (« Au cabinet » par défaut).
  const lieu = { value: 'cabinet' };
  const casesLieu = [['cabinet', 'Au cabinet'], ['distanciel', 'En distanciel']].map(([v, libelle]) => {
    const c = h('input', { type: 'checkbox', value: v, checked: v === lieu.value });
    c.addEventListener('change', () => { lieu.value = v; casesLieu.forEach(x => { x.entree.checked = x.entree.value === v; }); });
    return { entree: c, label: h('label', { class: 'cb case-lieu' }, c, ' ' + libelle) };
  });
  selection.addEventListener('change', async () => {
    if (selection.value !== 'nouveau') return;
    selection.value = '';
    ouvrirFiche({ id: null, surEnregistre: async (p) => { const r = await get('/api/patients'); remplir(r.patients, p.id); selection.value = String(p.id); } });
  });
  const f = fenetre({
    titre: 'Nouveau rendez-vous', classe: 'modif-rdv', croix: true,
    corps: [
      h('div', { class: 'champ' }, h('label', { for: 'rdv-patient', texte: 'Patient' }), selection),
      h('div', { class: 'champ' }, h('label', { for: 'rdv-date', texte: 'Date' }), champDate),
      h('div', { class: 'champ' }, h('label', { for: 'rdv-heure', texte: 'Heure' }), selectHeure),
      info,
      h('div', { class: 'champ', role: 'group', 'aria-label': 'Lieu' }, h('label', { texte: 'Lieu' }), h('div', { class: 'cases-lieu' }, casesLieu.map(x => x.label))),
      msg
    ],
    boutons: (fermer) => [
      h('button', { class: 'btn vert', type: 'button', texte: 'Ajouter', on: { click: async () => {
        msg.textContent = '';
        if (!selection.value) { msg.textContent = 'Choisissez un patient.'; return; }
        if (!champDate.value) { msg.textContent = 'Choisissez une date.'; return; }
        if (selectHeure.disabled || !selectHeure.value) { msg.textContent = 'Aucun créneau libre à cette date : choisissez une autre date.'; return; }
        try {
          await post('/api/rdv', { patientId: Number(selection.value), date: champDate.value, heure: selectHeure.value, lieu: lieu.value, repeter: false });
          fermer(); toast('Rendez-vous ajouté'); if (surCree) surCree();
        } catch (e) { msg.textContent = e.message; }
      } } })
    ]
  });
  return f;
}

// Étape 2 : « Décaler le RDV » = nouvelle date, puis nouveau créneau libre.
function ouvrirDecalage({ rdvId, nom, prenom, date, heure, surChange }) {
  const champDate = h('input', { class: 'entree', id: 'dep-date', type: 'date', value: '' });
  const selectHeure = h('select', { class: 'entree', id: 'dep-heure', disabled: true, 'aria-label': 'Nouveau créneau' }, h('option', { value: '', texte: 'Choisissez d\'abord une date' }));
  const info = h('div', { class: 'info-semaine', role: 'status' });
  const msg = h('div', { class: 'msg-erreur', role: 'alert' });
  // Seuls les créneaux libres de l'agenda sont proposés pour la nouvelle date.
  let demande = 0;
  async function chargerCreneaux() {
    const moi = ++demande;
    info.textContent = '';
    selectHeure.disabled = true;
    selectHeure.replaceChildren(h('option', { value: '', texte: 'Choisissez d\'abord une date' }));
    if (!champDate.value) return;
    try {
      const r = await get('/api/creneaux-libres?date=' + encodeURIComponent(champDate.value));
      if (moi !== demande) return;
      if (!r.libres.length) { selectHeure.replaceChildren(h('option', { value: '', texte: 'Aucun créneau libre' })); info.textContent = 'Aucun créneau libre ce jour-là : choisissez une autre date.'; return; }
      selectHeure.replaceChildren(h('option', { value: '', texte: 'Choisir un créneau' }), ...r.libres.map(x => h('option', { value: x, texte: x })));
      selectHeure.disabled = false;
    } catch (e) { if (moi === demande) msg.textContent = e.message; }
  }
  champDate.addEventListener('change', chargerCreneaux);
  const f = fenetre({
    titre: `${nom} ${prenom}`, classe: 'modif-rdv',
    corps: [
      h('div', { class: 'modif-resume' }, 'Rendez-vous du ', h('b', { texte: `${date.slice(8)}/${date.slice(5, 7)}/${date.slice(0, 4)}` }), ' à ', h('b', { texte: heure })),
      h('div', {},
          h('div', { class: 'champ' }, h('label', { for: 'dep-date', texte: 'Nouvelle date' }), champDate),
          h('div', { class: 'champ' }, h('label', { for: 'dep-heure', texte: 'Nouveau créneau' }), selectHeure),
        info),
      msg
    ],
    boutons: (fermer) => [
      h('button', { class: 'btn annuler', type: 'button', texte: 'Annuler', on: { click: fermer } }),
      h('button', { class: 'btn vert', type: 'button', texte: 'Valider', on: { click: async () => {
        msg.textContent = '';
        if (!champDate.value) { msg.textContent = 'Choisissez la nouvelle date.'; champDate.focus(); return; }
        if (!selectHeure.value) { msg.textContent = 'Choisissez le nouveau créneau.'; selectHeure.focus(); return; }
        try { await post(`/api/rdv/${rdvId}/deplacer`, { date: champDate.value, heure: selectHeure.value }); fermer(); toast('Rendez-vous déplacé'); surChange(); } catch (e) { msg.textContent = e.message; }
      } } })
    ]
  });
  return f;
}

// Clic sur un rendez-vous : « Que souhaitez-vous effectuer ? » → supprimer (la séance annulée est gardée en mémoire) ou décaler.
export function ouvrirModification({ rdvId, nom, prenom, date, heure, statut, surChange }) {
  const bloque = statut !== null && statut !== undefined;
  const msg = h('div', { class: 'msg-erreur', role: 'alert' });
  fenetre({
    titre: `${nom} ${prenom}`, classe: 'modif-rdv',
    corps: [
      h('div', { class: 'modif-resume' }, 'Rendez-vous du ', h('b', { texte: `${date.slice(8)}/${date.slice(5, 7)}/${date.slice(0, 4)}` }), ' à ', h('b', { texte: heure })),
      bloque
        ? h('p', { class: 'msg-ok', texte: 'Cette consultation a déjà un statut dans « Consultations du jour » : elle ne peut plus être déplacée ni supprimée.' })
        : h('p', { class: 'question-rdv', texte: 'Que souhaitez-vous effectuer ?' }),
      msg
    ],
    boutons: (fermer) => bloque ? [h('button', { class: 'btn', type: 'button', texte: 'Fermer', on: { click: fermer } })] : [
      h('button', { class: 'btn annuler', type: 'button', texte: 'Supprimer le RDV', on: { click: async () => {
        if (!await confirmer("Supprimer ce rendez-vous ? La séance annulée est gardée en mémoire dans l'historique.", { oui: 'Supprimer' })) return;
        try { await post(`/api/rdv/${rdvId}/annuler`); fermer(); toast('Rendez-vous supprimé (séance annulée gardée en mémoire)'); surChange(); } catch (e) { msg.textContent = e.message; }
      } } }),
      h('button', { class: 'btn vert', type: 'button', texte: 'Décaler le RDV', on: { click: () => { fermer(); ouvrirDecalage({ rdvId, nom, prenom, date, heure, surChange }); } } })
    ]
  });
}
