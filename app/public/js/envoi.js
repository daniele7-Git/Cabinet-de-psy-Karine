import { h } from './dom.js';
import { get } from './api.js';
import { toast } from './ui.js';
import { jetons, remplir, libelleJeton, numeroInternational, lienRaccourci, NOM_RACCOURCI } from './modeles.js';

// Case « numéro de téléphone d'envoi » : 10 chiffres, affichés 2 par 2 (06 12 34 56 78) ; mémorisé sur ce poste.
// Toutes les cases de ce type (Centre de message groupé, Message SMS) partagent le même numéro.
const CLE_NUMERO = 'cabinet.numeroEnvoi';
const deuxParDeux = (v) => String(v || '').replace(/\D/g, '').slice(0, 10).replace(/(\d{2})(?=\d)/g, '$1 ');
export function champNumero() {
  let memorise = '';
  try { memorise = localStorage.getItem(CLE_NUMERO) || ''; } catch { /* stockage indisponible */ }
  const champ = h('input', { class: 'entree numero-envoi', type: 'tel', inputmode: 'numeric', maxlength: 14, placeholder: '06 12 34 56 78', value: deuxParDeux(memorise), 'aria-label': "Numéro de téléphone d'envoi (10 chiffres)" });
  champ.addEventListener('input', () => {
    champ.value = deuxParDeux(champ.value);
    document.querySelectorAll('.numero-envoi').forEach(c => { if (c !== champ) c.value = champ.value; });
    try { localStorage.setItem(CLE_NUMERO, champ.value.replace(/\s/g, '')); } catch { /* stockage indisponible */ }
  });
  return champ;
}

// Encart « Envoyer » (page Messages, à droite) : choix des patients (journée ou période), cases à cocher, puis envoi groupé.
function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function ajouterJours(date, n) { const [y, m, j] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, j + n)).toISOString().slice(0, 10); }
function listeJours(debut, fin) { const l = []; for (let d = debut, i = 0; d <= fin && i < 62; d = ajouterJours(d, 1), i++) l.push(d); return l; }
const jjmm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;

export function creerEnvoi({ surChoix } = {}) {
  let message = null;
  let mode = 'jour';
  let champsJetons = [];
  let destinataires = [];
  const coches = new Set();   // patients cochés
  const ouverts = new Set();  // patients dont le message a déjà été ouvert dans Messages
  let demande = 0;

  const aujour = iso(new Date());
  const dateJour = h('input', { class: 'entree', type: 'date', value: aujour, 'aria-label': 'Jour des rendez-vous' });
  const dateDebut = h('input', { class: 'entree', type: 'date', value: aujour, 'aria-label': 'Début de la période' });
  const dateFin = h('input', { class: 'entree', type: 'date', value: ajouterJours(aujour, 6), 'aria-label': 'Fin de la période' });

  // Créneau horaire facultatif (journée) : « de [h]h à [h]h » ; vide = toute la journée.
  // Les heures proposées suivent le planning des consultations : lundi-vendredi de 7h à 22h, samedi de 7h à 12h.
  const heureDe = h('select', { class: 'entree envoi-heure', 'aria-label': 'Heure de début (h)' });
  const heureA = h('select', { class: 'entree envoi-heure', 'aria-label': 'Heure de fin (h)' });
  function majHeures() {
    const [y, m, j] = (dateJour.value || aujour).split('-').map(Number);
    const samedi = new Date(Date.UTC(y, m - 1, j)).getUTCDay() === 6;
    const fin = samedi ? 12 : 22;
    const garde = (s, ok) => (ok(Number(s.value)) ? s.value : '');
    const de0 = heureDe.value, a0 = heureA.value;
    const opt = (v, t) => h('option', { value: String(v), texte: t });
    const liste = (debut, dernier) => { const l = []; for (let x = debut; x <= dernier; x++) l.push(opt(x, String(x).padStart(2, '0') + ':00')); return l; };
    heureDe.replaceChildren(opt('', '--:--'), ...liste(7, fin - 1));
    heureA.replaceChildren(opt('', '--:--'), ...liste(8, fin));
    heureDe.value = de0 !== '' && Number(de0) <= fin - 1 ? de0 : '';
    heureA.value = a0 !== '' && Number(a0) <= fin ? a0 : '';
  }
  const dansCreneau = (hhmm) => {
    const hh = Number(hhmm.slice(0, 2)); const de = heureDe.value === '' ? 0 : Number(heureDe.value); const a = heureA.value === '' ? 24 : Number(heureA.value);
    return hh >= de && hh < a; // « de 9h à 12h » : rendez-vous commençant de 9h00 à 11h59
  };

  const radio = (valeur, ...contenu) => {
    const r = h('input', { type: 'radio', name: 'envoi-mode', value: valeur, checked: valeur === mode });
    r.addEventListener('change', () => { mode = valeur; charger(); });
    return h('label', { class: 'cb envoi-option' }, r, h('span', { class: 'envoi-texte ligne-' + valeur }, ...contenu));
  };
  const options = h('div', { class: 'envoi-options' },
    radio('jour', 'Patients du ', dateJour, h('span', { class: 'envoi-mot', texte: 'de' }), heureDe, h('span', { class: 'envoi-mot', texte: 'à' }), heureA),
    radio('periode', 'Patients du ', dateDebut, h('span', { class: 'envoi-mot', texte: 'au' }), dateFin));

  // « Envoyer message : » + menu déroulant sur une même ligne ; le menu suit (et commande) le message choisi dans la bibliothèque.
  const menuMessage = h('select', { class: 'entree', id: 'envoi-message', 'aria-label': 'Message à envoyer' });
  menuMessage.addEventListener('change', () => { if (surChoix) surChoix(menuMessage.value); });
  const enteteEnvoi = h('div', { class: 'envoi-entete' }, h('h2', { texte: 'Objet :' }), menuMessage);
  let categoriesMenu = null;

  const zoneJetons = h('div', { class: 'envoi-jetons' });
  const apercu = h('div', { class: 'sms-bloc', id: 'envoi-apercu' });
  const zoneListe = h('div', { class: 'notif-destinataires' });
  const infoListe = h('p', { class: 'info-semaine' });
  const toutCocher = h('input', { type: 'checkbox', 'aria-label': 'Tout cocher' });
  toutCocher.addEventListener('change', () => {
    for (const d of destinataires) { if (toutCocher.checked) coches.add(d.id); else coches.delete(d.id); }
    dessinerListe();
  });
  const barreCoches = h('label', { class: 'envoi-patient envoi-tout' }, toutCocher, h('span', { texte: 'Tout cocher' }));
  const envoyer = h('button', { class: 'btn vert petit', type: 'button', texte: 'Envoyer', on: { click: () => envoyerGroupe() } });

  const texteFinal = () => message ? remplir(message.texte, champsJetons.map(c => c.entree.value)) : '';
  const cochesValides = () => destinataires.filter(d => coches.has(d.id) && numeroInternational(d.tel));

  // « Envoyer » lance le raccourci Apple « Envoyer aux patients » (Mac du docteur) : un SMS séparé part vers chaque patient coché,
  // depuis le numéro du docteur ; les patients ne voient pas les autres destinataires et les envois apparaissent dans la messagerie du docteur.
  function envoyerGroupe() {
    if (!message) return;
    const liste = cochesValides();
    if (!liste.length) { toast('Cochez au moins un patient (avec un numéro valide).', true); return; }
    const texte = texteFinal();
    if (/\[[^\]]+\]/.test(texte)) { toast("Complétez d'abord les éléments entre crochets du message.", true); return; }
    if (!/Mac|iPhone|iPad/.test(navigator.platform + ' ' + navigator.userAgent)) { toast("L'envoi se fait depuis le Mac du docteur (application Raccourcis d'Apple).", true); return; }
    const a = h('a', { href: lienRaccourci(texte, liste.map(d => numeroInternational(d.tel))) });
    document.body.append(a); a.click(); a.remove();
    liste.forEach(d => ouverts.add(d.id));
    dessinerListe();
    toast(`Envoi lancé pour ${liste.length} patient${liste.length > 1 ? 's' : ''} : un SMS séparé pour chacun (raccourci « ${NOM_RACCOURCI} »).`);
  }

  // Une colonne si tous les patients tiennent dans l'encart ; sinon 3 colonnes (remplies de haut en bas), avec défilement vertical au-delà.
  const encartPatients = h('div', { class: 'envoi-encart-patients', role: 'group', 'aria-label': 'Patients' });
  function disposerColonnes() {
    const n = destinataires.length;
    const ligne = (zoneListe.firstElementChild && zoneListe.firstElementChild.offsetHeight) || 30;
    const dispo = encartPatients.clientHeight - (barreCoches.offsetHeight || 0) - 14;
    const capacite = Math.max(1, Math.floor(dispo / ligne));
    const colonnes = n > capacite;
    zoneListe.classList.toggle('en-colonnes', colonnes);
    zoneListe.style.gridTemplateRows = colonnes ? 'repeat(' + Math.ceil(n / 3) + ', auto)' : '';
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => disposerColonnes()).observe(encartPatients);

  function dessinerListe() {
    apercu.textContent = message ? texteFinal() : '';
    dateJour.disabled = mode !== 'jour'; heureDe.disabled = mode !== 'jour'; heureA.disabled = mode !== 'jour'; dateDebut.disabled = mode !== 'periode'; dateFin.disabled = mode !== 'periode';
    const nb = destinataires.filter(d => coches.has(d.id)).length;
    toutCocher.checked = destinataires.length > 0 && nb === destinataires.length;
    barreCoches.style.display = destinataires.length ? '' : 'none';
    infoListe.textContent = message && destinataires.length
      ? `${nb} patient${nb > 1 ? 's' : ''} coché${nb > 1 ? 's' : ''} sur ${destinataires.length}. « Envoyer » envoie le message à chaque patient coché séparément : les patients ne voient pas les autres destinataires.`
      : '';
    zoneListe.replaceChildren(...(destinataires.length ? destinataires.map(d => {
      const ok = numeroInternational(d.tel);
      const caseP = h('input', { type: 'checkbox', checked: coches.has(d.id), 'aria-label': `Cocher ${d.prenom} ${d.nom}`, on: { change: (e) => { if (e.target.checked) coches.add(d.id); else coches.delete(d.id); dessinerListe(); } } });
      return h('div', { class: 'notif-destinataire' },
        h('label', { class: 'envoi-patient' }, caseP, h('span', { title: d.detail || null }, `${d.prenom} ${d.nom}`, d.detail ? h('span', { class: 'envoi-detail', texte: ` (${d.detail})` }) : null, (ok ? '' : ' : numéro manquant ou invalide') + (ouverts.has(d.id) ? ' ✓' : ''))));
    }) : [h('p', { class: 'info-semaine', texte: message ? 'Aucun patient concerné pour ces dates.' : '' })]));
    disposerColonnes();
  }

  async function charger() {
    const moi = ++demande;
    if (!message) { destinataires = []; dessinerListe(); return; }
    try {
      const debut = mode === 'jour' ? dateJour.value : dateDebut.value;
      const fin = mode === 'jour' ? dateJour.value : dateFin.value;
      let liste = [];
      if (debut && fin && debut <= fin) {
        const reponses = await Promise.all(listeJours(debut, fin).map(d => get('/api/consultations?date=' + encodeURIComponent(d)).then(r => ({ d, r }))));
        const parPatient = new Map();
        for (const { d, r } of reponses) for (const l of r.lignes) {
          if (mode === 'jour' && !dansCreneau(l.heure)) continue;
          const e = parPatient.get(l.patientId) || { id: l.patientId, nom: l.nom, prenom: l.prenom, tel: l.telephone, rdv: [] };
          e.rdv.push(mode === 'jour' ? l.heure : `${jjmm(d)} ${l.heure}`); parPatient.set(l.patientId, e);
        }
        liste = [...parPatient.values()].map(e => ({ ...e, detail: e.rdv.join(', ') }));
      }
      if (moi !== demande) return;
      destinataires = liste;
      for (const id of [...coches]) if (!liste.some(d => d.id === id)) coches.delete(id); // on ne garde que les patients encore listés
    } catch (e) { if (moi === demande) { destinataires = []; toast(e.message, true); } }
    if (moi === demande) dessinerListe();
  }
  [dateJour, dateDebut, dateFin].forEach(c => c.addEventListener('change', charger));
  [heureDe, heureA].forEach(c => c.addEventListener('change', charger));
  dateJour.addEventListener('change', majHeures);
  majHeures();

  const numeroEnvoi = champNumero();

  encartPatients.append(barreCoches, zoneListe);
  const panneau = h('section', { class: 'carte bloc-reglage bloc-envoi', 'aria-label': 'Centre de message groupé' },
    h('h2', { class: 'envoi-centre', texte: 'Centre de message groupé' }),
    enteteEnvoi,
    h('p', { class: 'envoi-titre-choix', texte: 'À envoyer à :' }),
    options, zoneJetons,
    h('p', { class: 'info-semaine ligne-numero-envoi' }, 'Ci-dessous le contenu du message que vos patients recevront du ', numeroEnvoi), apercu,
    infoListe,
    encartPatients,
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
