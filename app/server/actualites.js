'use strict';
// Encart « Actualités » de l'Accueil : derniers articles des revues, récupérés une fois par jour
// auprès de services publics et gratuits (Crossref et PubMed), sans compte ni clé.
// Seul l'identifiant de la revue (ISSN ou nom) est envoyé : aucune donnée du cabinet ne sort.
// Chaque jour, deux articles différents de chaque revue sont affichés (rotation dans les articles récents).
const fs = require('node:fs');
const path = require('node:path');

const REVUES = [
  { id: 'rfp', revue: 'Revue française de psychanalyse', lien: 'https://shs.cairn.info/revue-francaise-de-psychanalyse', source: 'crossref', issn: '0035-2942' },
  { id: 'rep', revue: 'Recherches en psychanalyse', lien: 'https://shs.cairn.info/revue-recherches-en-psychanalyse', source: 'crossref', issn: '1965-0213' },
  { id: 'wps', revue: 'World Psychiatry', lien: 'https://onlinelibrary.wiley.com/journal/20515545', source: 'pubmed', journal: 'World Psychiatry', issn: '1723-8617' }
];
const NB_RECENTS = 40;     // articles récents gardés par revue (réserve pour la rotation quotidienne)
const NB_AFFICHES = 2;     // articles affichés par revue et par jour
const DELAI_MS = 20000;
const AGENT = 'CabinetPsy/1.0 (logiciel local de cabinet)';

// ---------- Nettoyage du texte ----------
const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function texteBrut(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (m, x) => String.fromCodePoint(parseInt(x, 16)))
    .replace(/&#(\d+);/g, (m, x) => String.fromCodePoint(Number(x)))
    .replace(/&([a-z]+);/gi, (m, x) => ENTITES[x.toLowerCase()] || m)
    .replace(/\s+/g, ' ').trim();
}
function couper(s, n) { s = texteBrut(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }

// ---------- Lecture des réponses ----------
// Crossref : https://api.crossref.org/journals/{ISSN}/works
function lireCrossref(json) {
  const items = (json && json.message && json.message.items) || [];
  return items
    .filter(i => i && Array.isArray(i.title) && i.title[0] && (!i.type || i.type === 'journal-article'))
    .map(i => ({
      titre: couper(i.title[0], 200),
      resume: i.abstract ? couper(i.abstract, 600) : '',
      lien: i.URL || (i.DOI ? 'https://doi.org/' + i.DOI : ''),
      date: dateCrossref(i)
    }))
    .filter(a => a.titre && /^https:\/\//.test(a.lien))
    .filter((a, i, tous) => tous.findIndex(b => b.titre.toLowerCase() === a.titre.toLowerCase()) === i); // une seule fois chaque article (versions papier / en ligne)
}
function dateCrossref(i) {
  const p = (i.published || i['published-online'] || i['published-print'] || i.issued || {})['date-parts'];
  const d = Array.isArray(p) && p[0] ? p[0] : [];
  return d.length ? [d[0], String(d[1] || 1).padStart(2, '0'), String(d[2] || 1).padStart(2, '0')].join('-') : '';
}
// PubMed : efetch au format XML (titre, résumé, date, identifiant PMID).
function lirePubmed(xml) {
  const blocs = String(xml || '').split('<PubmedArticle>').slice(1);
  return blocs.map(b => {
    const citation = b.split('<ReferenceList>')[0];
    const pmid = (citation.match(/<PMID[^>]*>(\d+)<\/PMID>/) || [])[1];
    const titre = (citation.match(/<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/) || [])[1];
    const resume = (citation.match(/<AbstractText[^>]*>[\s\S]*?<\/AbstractText>/g) || []).map(texteBrut).join(' ');
    const date = citation.match(/<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>(?:[\s\S]*?<Month>(\w+)<\/Month>)?/);
    return {
      titre: couper(titre, 200),
      resume: couper(resume, 600),
      lien: pmid ? 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/' : '',
      date: date ? date[1] + '-' + moisPubmed(date[2]) + '-01' : ''
    };
  }).filter(a => a.titre && a.lien);
}
const MOIS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function moisPubmed(m) {
  if (!m) return '01';
  if (/^\d+$/.test(m)) return String(Number(m)).padStart(2, '0');
  const i = MOIS_EN.indexOf(m.slice(0, 3));
  return String(i >= 0 ? i + 1 : 1).padStart(2, '0');
}

// ---------- Rotation quotidienne ----------
// Le jour donne la position de départ : deux articles différents chaque jour, on reprend au début une fois la liste parcourue.
function numeroJour(dateIso) { return Math.floor(Date.UTC(+dateIso.slice(0, 4), +dateIso.slice(5, 7) - 1, +dateIso.slice(8, 10)) / 86400000); }
function articlesDuJour(articles, dateIso, n = NB_AFFICHES) {
  if (!articles.length) return [];
  const debut = (numeroJour(dateIso) * n) % articles.length;
  const choix = [];
  for (let k = 0; k < Math.min(n, articles.length); k++) choix.push(articles[(debut + k) % articles.length]);
  return choix;
}

// ---------- Récupération sur Internet ----------
async function telecharger(url, type) {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), DELAI_MS);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': AGENT, Accept: type === 'json' ? 'application/json' : 'application/xml' }, signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return type === 'json' ? r.json() : r.text();
  } finally { clearTimeout(minuteur); }
}
async function depuisCrossref(issn) {
  const url = `https://api.crossref.org/journals/${encodeURIComponent(issn)}/works?sort=published&order=desc&rows=${NB_RECENTS + 10}&select=title,abstract,URL,DOI,type,published,published-online,published-print,issued`;
  return lireCrossref(await telecharger(url, 'json')).slice(0, NB_RECENTS);
}
async function depuisPubmed(journal) {
  const terme = encodeURIComponent(`"${journal}"[jour] AND hasabstract`);
  const ids = (await telecharger(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${terme}&retmax=${NB_RECENTS}&sort=pub_date&retmode=json`, 'json'));
  const liste = ((ids && ids.esearchresult && ids.esearchresult.idlist) || []).filter(x => /^\d+$/.test(x));
  if (!liste.length) return [];
  return lirePubmed(await telecharger(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=${liste.join(',')}&retmode=xml`, 'xml'));
}
async function recupererRevue(r) {
  if (r.source === 'pubmed') {
    try { const a = await depuisPubmed(r.journal); if (a.length) return a; } catch { /* PubMed indisponible : on essaie Crossref */ }
  }
  return depuisCrossref(r.issn);
}

// ---------- Cache local (données publiques, non chiffrées) ----------
function creerActualites({ dossier, aujourdhui, actif = true }) {
  const fichier = path.join(dossier, 'actualites.json');
  let cache = { majLe: '', revues: {} };
  try { const c = JSON.parse(fs.readFileSync(fichier, 'utf8')); if (c && typeof c === 'object' && c.revues) cache = c; } catch { /* pas encore de cache */ }
  let enCours = null;

  async function actualiser() {
    if (!actif) return;
    if (enCours) return enCours;
    enCours = (async () => {
      let change = false;
      for (const r of REVUES) {
        try {
          const articles = await recupererRevue(r);
          if (articles.length) { cache.revues[r.id] = articles; change = true; }
        } catch { /* hors ligne ou service indisponible : on garde les derniers articles connus */ }
      }
      if (change) {
        cache.majLe = aujourdhui();
        try { fs.mkdirSync(dossier, { recursive: true }); fs.writeFileSync(fichier, JSON.stringify(cache)); } catch { /* écriture impossible : le cache reste en mémoire */ }
      }
    })().finally(() => { enCours = null; });
    return enCours;
  }
  // Une fois par jour : au démarrage, puis à chaque consultation si la date a changé.
  // (ou tout de suite si une revue vient d'être ajoutée à la liste)
  function verifier() { if (actif && (cache.majLe !== aujourdhui() || REVUES.some(r => !cache.revues[r.id]))) actualiser().catch(() => {}); }

  function vue() {
    verifier();
    const jour = aujourdhui();
    return {
      majLe: cache.majLe || null,
      // On affiche de préférence des articles qui ont un résumé (court texte du sujet sous le titre).
      revues: REVUES.map(r => {
        const tous = cache.revues[r.id] || [];
        const avecResume = tous.filter(a => a.resume);
        return { revue: r.revue, lien: r.lien, articles: articlesDuJour(avecResume.length >= NB_AFFICHES ? avecResume : tous, jour) };
      })
    };
  }
  return { actualiser, verifier, vue };
}

module.exports = { creerActualites, lireCrossref, lirePubmed, articlesDuJour, texteBrut, REVUES };
