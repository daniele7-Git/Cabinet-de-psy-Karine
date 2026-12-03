'use strict';
const test = require('node:test');
const assert = require('node:assert');
const A = require('../server/actualites.js');

test('actualités : lecture Crossref (titre, résumé sans balises, lien, date)', () => {
  const json = { message: { items: [
    { type: 'journal-article', title: ['L’écoute du jeu : une voie royale'], abstract: '<jats:p>Un résumé &amp; une <jats:italic>idée</jats:italic>.</jats:p>', URL: 'https://doi.org/10.3917/rfp.902.0381', published: { 'date-parts': [[2026, 5, 19]] } },
    { type: 'journal-issue', title: ['Numéro entier'], URL: 'https://doi.org/x' },
    { type: 'journal-article', title: [], URL: 'https://doi.org/y' }
  ] } };
  const a = A.lireCrossref(json);
  assert.strictEqual(a.length, 1);
  assert.strictEqual(a[0].titre, 'L’écoute du jeu : une voie royale');
  assert.strictEqual(a[0].resume, 'Un résumé & une idée .');
  assert.strictEqual(a[0].lien, 'https://doi.org/10.3917/rfp.902.0381');
  assert.strictEqual(a[0].date, '2026-05-19');
});

test('actualités : lecture PubMed (titre, résumé structuré, lien PubMed, références ignorées)', () => {
  const xml = '<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID Version="1">42742616</PMID><Article><Journal><JournalIssue><PubDate><Year>2026</Year><Month>Oct</Month></PubDate></JournalIssue></Journal>' +
    '<ArticleTitle>Big data and <i>psychiatry</i>.</ArticleTitle><Abstract><AbstractText Label="A">Partie 1.</AbstractText><AbstractText Label="B">Partie 2.</AbstractText></Abstract></Article></MedlineCitation>' +
    '<PubmedData><ReferenceList><Reference><ArticleTitle>Référence à ignorer</ArticleTitle></Reference></ReferenceList></PubmedData></PubmedArticle></PubmedArticleSet>';
  const a = A.lirePubmed(xml);
  assert.strictEqual(a.length, 1);
  assert.strictEqual(a[0].titre, 'Big data and psychiatry .');
  assert.strictEqual(a[0].resume, 'Partie 1. Partie 2.');
  assert.strictEqual(a[0].lien, 'https://pubmed.ncbi.nlm.nih.gov/42742616/');
  assert.strictEqual(a[0].date, '2026-10-01');
});

test('actualités : deux articles différents chaque jour, rotation dans la liste', () => {
  const liste = ['a', 'b', 'c', 'd', 'e'].map(t => ({ titre: t }));
  const j1 = A.articlesDuJour(liste, '2026-12-03').map(x => x.titre);
  const j2 = A.articlesDuJour(liste, '2026-12-04').map(x => x.titre);
  assert.strictEqual(j1.length, 2); assert.notStrictEqual(j1[0], j1[1]);
  assert.notDeepStrictEqual(j1, j2);
  assert.deepStrictEqual(A.articlesDuJour(liste, '2026-12-03'), A.articlesDuJour(liste, '2026-12-03')); // stable dans la journée
  assert.deepStrictEqual(A.articlesDuJour([], '2026-12-03'), []);
});
