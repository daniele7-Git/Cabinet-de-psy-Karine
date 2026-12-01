import { h } from './dom.js';
import { get } from './api.js';
import { toast } from './ui.js';
import { jetons, remplir, libelleJeton, numeroInternational } from './modeles.js';

// Encart « Envoyer » (page Messages, à droite de la bibliothèque) : choix des destinataires puis un lien « Ouvrir Messages » par patient.
function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function ajouterJours(date, n) { const [y, m, j] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, j + n)).toISOString().slice(0, 10); }
function listeJours(debut, fin) { const l = []; for (let d = debut, i = 0; d <= fin && i < 62; d = ajouterJours(d, 1), i++) l.push(d); return l; }
const jjmm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;

export function creerEnvoi({ surChoix } = {}) {
  let message = null;
  let mode = 'jour';
  let champsJetons = [];
  let destinataires = [];
  const choisis = new Set();
  let tousPatients = null;
  let demande = 0;
  const ouverts = new Set(); // patients dont le message a déjà été ouvert dans Messages

  const aujour = iso(new Date());
  const dateJour = h('input', { class: 'entree', type: 'date', value: aujour, 'aria-label': 'Jour des rendez-vous' });
  const dateDebut = h('input', { class: 'entree', type: 'date', value: aujour, 'aria-label': 'Début de la période' });
  const dateFin = h('input', { class: 'entree', type: 'date', value: ajouterJours(aujour, 6), 'aria-label': 'Fin de la période' });
  const recherche = h('input', { class: 'entree', type: 'search', placeholder: 'Rechercher un patient…', 'aria-label': 'Rechercher un patient' });

  const radio = (valeur, ...contenu) => {
    const r = h('input', { type: 'radio', name: 'envoi-mode', value: valeur, checked: valeur === mode });
    r.addEventListener('change', () => { mode = valeur; charger(); });
    return h('label', { class: 'cb envoi-option' }, r, h('span', { class: 'envoi-texte' }, ...contenu));
  };
  const options = h('div', { class: 'envoi-options' },
    radio('specifiques', 'Patient(s) spécifique(s)'),
    radio('jour', 'Patients de la journée du ', dateJour),
    radio('periode', 'Patients du ', dateDebut, ' au ', dateFin));

  // « Envoyer message : [menu déroulant] » sur une même ligne ; le menu suit (et commande) le message choisi dans la bibliothèque.
  const menuMessage = h('select', { class: 'entree', id: 'envoi-message', 'aria-label': 'Message à envoyer' });
  menuMessage.addEventListener('change', () => { if (surChoix) surChoix(menuMessage.value); });
  const enteteEnvoi = h('div', { class: 'envoi-entete' }, h('h2', { texte: 'Envoyer message :' }), menuMessage);
  let categoriesMenu = null;
  const zoneJetons = h('div', { class: 'envoi-jetons' });
  const apercu = h('div', { class: 'sms-bloc', id: 'envoi-apercu' });
  const zoneListe = h('div', { class: 'notif-destinataires' });
  const infoListe = h('p', { class: 'info-semaine' });
  const envoyer = h('button', { class: 'btn vert petit', type: 'button', texte: 'Envoyer', on: { click: () => envoyerSuivant() } });

  // Patients à qui envoyer : tous les patients concernés, ou seulement les patients cochés (mode « spécifiques »).
  const aEnvoyer = () => (mode === 'specifiques' ? destinataires.filter(d => choisis.has(d.id)) : destinataires).filter(d => numeroInternational(d.tel));
  function ouvrirMessage(d) {
    const a = h('a', { href: lien(d.tel) }); document.body.append(a); a.click(); a.remove();
    ouverts.add(d.id); dessinerListe();
  }
  // « Envoyer » ouvre, un patient à la fois, son message dans l'application Messages (un message par patient, jamais un message de groupe).
  function envoyerSuivant() {
    if (!message) return;
    const liste = aEnvoyer();
    if (!liste.length) { toast(mode === 'specifiques' ? 'Cochez au moins un patient.' : 'Aucun patient à qui envoyer.', true); return; }
    const suivant = liste.find(d => !ouverts.has(d.id));
    if (!suivant) { toast('Tous les messages ont été ouverts.'); return; }
    ouvrirMessage(suivant);
    const restants = liste.filter(d => !ouverts.has(d.id)).length;
    toast(restants ? `Message ouvert pour ${suivant.nom} ${suivant.prenom} : ${restants} restant${restants > 1 ? 's' : ''}. Cliquez de nouveau sur « Envoyer ».` : `Message ouvert pour ${suivant.nom} ${suivant.prenom} : c'était le dernier.`);
  }
  const texteFinal = () => message ? remplir(message.texte, champsJetons.map(c => c.entree.value)) : '';
  const lien = (tel) => `sms:${numeroInternational(tel)}&body=${encodeURIComponent(texteFinal())}`;

  function dessinerListe() {
    apercu.textContent = message ? texteFinal() : '';
    const specifique = mode === 'specifiques';
    recherche.style.display = specifique ? '' : 'none';
    dateJour.disabled = mode !== 'jour'; dateDebut.disabled = mode !== 'periode'; dateFin.disabled = mode !== 'periode';
    let lignes = destinataires;
    if (specifique) {
      const q = recherche.value.trim().toLowerCase();
      lignes = destinataires.filter(d => !q || `${d.nom} ${d.prenom}`.toLowerCase().includes(q) || `${d.prenom} ${d.nom}`.toLowerCase().includes(q));
    }
    const nb = specifique ? [...choisis].filter(id => destinataires.some(d => d.id === id)).length : destinataires.length;
    infoListe.textContent = message ? `${nb} patient${nb > 1 ? 's' : ''} ${specifique ? 'sélectionné' + (nb > 1 ? 's' : '') : 'concerné' + (nb > 1 ? 's' : '')} · un message s’ouvre par patient dans l’application Messages ; vérifiez-le puis envoyez-le.` : '';
    zoneListe.replaceChildren(...(lignes.length ? lignes.map(d => {
      const ok = numeroInternational(d.tel);
      const actif = !specifique || choisis.has(d.id);
      const caseP = specifique ? h('input', { type: 'checkbox', checked: choisis.has(d.id), 'aria-label': `Sélectionner ${d.nom} ${d.prenom}`, on: { change: (e) => { if (e.target.checked) choisis.add(d.id); else choisis.delete(d.id); dessinerListe(); } } }) : null;
      return h('div', { class: 'notif-destinataire' },
        h('label', { class: 'envoi-patient' }, caseP, h('span', { texte: `${d.nom} ${d.prenom}` + (d.detail ? ` (${d.detail})` : '') + (ok ? '' : ' : numéro manquant ou invalide') + (ouverts.has(d.id) ? ' ✓' : '') })),
        (ok && actif && message) ? h('a', { class: 'btn vert petit', href: lien(d.tel), role: 'button', style: { textDecoration: 'none' }, texte: 'Ouvrir Messages', on: { click: () => { ouverts.add(d.id); setTimeout(dessinerListe, 0); } } }) : null);
    }) : [h('p', { class: 'info-semaine', texte: specifique ? 'Aucun patient.' : 'Aucun patient concerné pour ces dates.' })]));
  }

  async function charger() {
    const moi = ++demande;
    if (!message) { destinataires = []; dessinerListe(); return; } // rien à envoyer tant qu'aucun message n'est choisi
    try {
      let liste = [];
      if (mode === 'specifiques') {
        if (!tousPatients) tousPatients = (await get('/api/patients')).patients.map(p => ({ id: p.id, nom: p.nom, prenom: p.prenom, tel: p.tel }));
        liste = tousPatients;
      } else {
        const debut = mode === 'jour' ? dateJour.value : dateDebut.value;
        const fin = mode === 'jour' ? dateJour.value : dateFin.value;
        if (!debut || !fin || debut > fin) liste = [];
        else {
          const reponses = await Promise.all(listeJours(debut, fin).map(d => get('/api/consultations?date=' + encodeURIComponent(d)).then(r => ({ d, r }))));
          const parPatient = new Map();
          for (const { d, r } of reponses) for (const l of r.lignes) {
            const e = parPatient.get(l.patientId) || { id: l.patientId, nom: l.nom, prenom: l.prenom, tel: l.telephone, rdv: [] };
            e.rdv.push(mode === 'jour' ? l.heure : `${jjmm(d)} ${l.heure}`); parPatient.set(l.patientId, e);
          }
          liste = [...parPatient.values()].map(e => ({ ...e, detail: e.rdv.join(', ') }));
        }
      }
      if (moi !== demande) return;
      destinataires = liste;
    } catch (e) { if (moi === demande) { destinataires = []; toast(e.message, true); } }
    if (moi === demande) dessinerListe();
  }
  [dateJour, dateDebut, dateFin].forEach(c => c.addEventListener('change', charger));
  recherche.addEventListener('input', dessinerListe);

  const panneau = h('section', { class: 'carte bloc-reglage bloc-envoi', 'aria-label': 'Envoyer le message' },
    enteteEnvoi,
    h('p', { class: 'envoi-titre-choix', texte: 'À envoyer à :' }),
    options, recherche, zoneJetons,
    h('p', { class: 'info-semaine', texte: 'Message qui sera envoyé :' }), apercu,
    infoListe, zoneListe,
    h('div', { class: 'rang', style: { justifyContent: 'flex-end' } }, envoyer));

  function afficher(m, categories) {
    message = m;
    if (categories && categories !== categoriesMenu) {
      categoriesMenu = categories;
      menuMessage.replaceChildren(...categories.map(c => h('optgroup', { label: c.titre }, c.messages.map(x => h('option', { value: x.id, texte: x.titre })))));
    }
    if (m) menuMessage.value = m.id;
    champsJetons = m ? jetons(m.texte).map((j, i, tous) => ({ jeton: j, entree: h('input', { class: 'entree', type: j.toLowerCase() === 'xx' ? 'number' : 'text', placeholder: libelleJeton(j, i + 1, tous.length), 'aria-label': libelleJeton(j, i + 1, tous.length) }) })) : [];
    champsJetons.forEach(c => c.entree.addEventListener('input', dessinerListe));
    zoneJetons.replaceChildren(...champsJetons.map((c, i) => h('div', { class: 'champ' }, h('label', { texte: libelleJeton(c.jeton, i + 1, champsJetons.length) }), c.entree)));
    ouverts.clear();
    envoyer.disabled = !m;
    charger();
  }
  afficher(null);
  return { panneau, afficher };
}
