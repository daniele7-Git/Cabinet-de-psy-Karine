'use strict';
// Saint du jour (calendrier français courant). 366 jours, le 29 février compris.
const PAR_MOIS = [
  "Marie|Basile|Geneviève|Odilon|Édouard|Mélaine|Raymond|Lucien|Alix|Guillaume|Paulin|Tatiana|Yvette|Nina|Rémi|Marcel|Roseline|Prisca|Marius|Sébastien|Agnès|Vincent|Barnard|François de Sales|Paul|Paule|Angèle|Thomas d'Aquin|Gildas|Martine|Marcelle",
  "Ella|Théophane|Blaise|Véronique|Agathe|Gaston|Eugénie|Jacqueline|Apolline|Arnaud|Lourdes|Félix|Béatrice|Valentin|Claude|Julienne|Alexis|Bernadette|Gabin|Aimée|Pierre Damien|Isabelle|Lazare|Modeste|Roméo|Nestor|Honorine|Romain|Auguste",
  "Aubin|Charles le Bon|Guénolé|Casimir|Olive|Colette|Félicité|Jean de Dieu|Françoise|Vivien|Rosine|Justine|Rodrigue|Mathilde|Louise|Bénédicte|Patrick|Cyrille|Joseph|Herbert|Clémence|Léa|Victorien|Karine|Gabriel|Larissa|Habib|Gontran|Gwladys|Amédée|Benjamin",
  "Hugues|Sandrine|Richard|Isidore|Irène|Marcellin|Jean-Baptiste de la Salle|Julie|Gautier|Fulbert|Stanislas|Jules|Ida|Maxime|Paterne|Benoît-Joseph|Anicet|Parfait|Emma|Odette|Anselme|Alexandre|Georges|Fidèle|Marc|Alida|Zita|Valérie|Catherine de Sienne|Robert",
  "Joseph|Boris|Philippe|Sylvain|Judith|Prudence|Gisèle|Désiré|Pacôme|Solange|Estelle|Achille|Rolande|Matthias|Denise|Honoré|Pascal|Éric|Yves|Bernardin|Constantin|Émile|Didier|Donatien|Sophie|Bérenger|Augustin|Germain|Aymar|Ferdinand|Visitation",
  "Justin|Blandine|Kévin|Clotilde|Igor|Norbert|Gilbert|Médard|Diane|Landry|Barnabé|Guy|Antoine de Padoue|Élisée|Germaine|Jean-François Régis|Hervé|Léonce|Romuald|Silvère|Rodolphe|Alban|Audrey|Jean-Baptiste|Prosper|Anthelme|Fernand|Irénée|Pierre et Paul|Martial",
  "Thierry|Martinien|Thomas|Florent|Antoine|Mariette|Raoul|Thibaut|Amandine|Ulrich|Benoît|Olivier|Henri|Camille|Donald|Carmel|Charlotte|Frédéric|Arsène|Marina|Victor|Marie-Madeleine|Brigitte|Christine|Jacques|Anne|Nathalie|Samson|Marthe|Juliette|Ignace de Loyola",
  "Alphonse|Julien Eymard|Lydie|Jean-Marie Vianney|Abel|Transfiguration|Gaétan|Dominique|Amour|Laurent|Claire|Clarisse|Hippolyte|Evrard|Marie|Armel|Hyacinthe|Hélène|Jean Eudes|Bernard|Christophe|Fabrice|Rose de Lima|Barthélemy|Louis|Natacha|Monique|Augustin|Sabine|Fiacre|Aristide",
  "Gilles|Ingrid|Grégoire|Rosalie|Raïssa|Bertrand|Reine|Nativité de Marie|Alain|Inès|Adelphe|Apollinaire|Aimé|Croix glorieuse|Roland|Édith|Renaud|Nadège|Émilie|Davy|Matthieu|Maurice|Constant|Thècle|Hermann|Côme et Damien|Vincent de Paul|Venceslas|Michel|Jérôme",
  "Thérèse de l'Enfant-Jésus|Léger|Gérard|François d'Assise|Fleur|Bruno|Serge|Pélagie|Denis|Ghislain|Firmin|Wilfried|Géraud|Juste|Thérèse d'Avila|Edwige|Baudouin|Luc|René|Adeline|Céline|Élodie|Jean de Capistran|Florentin|Crépin|Dimitri|Émeline|Simon|Narcisse|Bienvenue|Quentin",
  "Toussaint|Défunts|Hubert|Charles|Sylvie|Bertille|Carine|Geoffroy|Théodore|Léon|Martin|Christian|Brice|Sidoine|Albert|Marguerite|Élisabeth|Aude|Tanguy|Edmond|Présentation de Marie|Cécile|Clément|Flora|Catherine|Delphine|Séverin|Jacques de la Marche|Saturnin|André",
  "Florence|Viviane|François-Xavier|Barbara|Gérald|Nicolas|Ambroise|Immaculée Conception|Pierre Fourier|Romaric|Daniel|Jeanne de Chantal|Lucie|Odile|Ninon|Alice|Gaël|Gatien|Urbain|Théophile|Pierre Canisius|Françoise-Xavière|Armand|Adèle|Noël|Étienne|Jean|Innocents|David|Roger|Sylvestre"
].map(m => m.split('|'));

function saintDuJour(dateIso) {
  const m = Number(dateIso.slice(5, 7)), j = Number(dateIso.slice(8, 10));
  const nom = PAR_MOIS[m - 1] && PAR_MOIS[m - 1][j - 1];
  return nom || '';
}

// Libellé affiché : « Saint X » ou « Sainte X » ; les fêtes (Noël, Toussaint…) gardent leur nom propre.
const FETES = {
  'Lourdes': 'Notre-Dame de Lourdes', 'Carmel': 'Notre-Dame du Mont-Carmel', 'Visitation': 'Visitation de la Vierge Marie',
  'Transfiguration': 'Transfiguration', 'Nativité de Marie': 'Nativité de la Vierge Marie', 'Croix glorieuse': 'La Croix glorieuse',
  'Toussaint': 'Toussaint', 'Défunts': 'Commémoration des défunts', 'Présentation de Marie': 'Présentation de la Vierge Marie',
  'Immaculée Conception': 'Immaculée Conception', 'Noël': 'Noël', 'Innocents': 'Saints Innocents',
  'Pierre et Paul': 'Saints Pierre et Paul', 'Côme et Damien': 'Saints Côme et Damien'
};
const FEMININ = new Set(('Marie|Geneviève|Alix|Tatiana|Yvette|Nina|Roseline|Prisca|Agnès|Paule|Angèle|Martine|Marcelle|Ella|Véronique|Agathe|Eugénie|Jacqueline|Apolline|Béatrice|Julienne|Bernadette|Aimée|Isabelle|Honorine|' +
  'Olive|Colette|Félicité|Françoise|Rosine|Justine|Mathilde|Louise|Bénédicte|Clémence|Léa|Karine|Larissa|Gwladys|Sandrine|Irène|Julie|Ida|Emma|Odette|Alida|Zita|Valérie|Catherine de Sienne|' +
  'Judith|Prudence|Gisèle|Solange|Estelle|Rolande|Denise|Sophie|Blandine|Clotilde|Diane|Germaine|Audrey|Mariette|Amandine|Charlotte|Marina|Marie-Madeleine|Brigitte|Christine|Anne|Nathalie|Marthe|Juliette|' +
  'Lydie|Claire|Clarisse|Hélène|Rose de Lima|Natacha|Monique|Sabine|Ingrid|Rosalie|Raïssa|Reine|Inès|Édith|Nadège|Émilie|Thècle|' +
  "Thérèse de l'Enfant-Jésus|Fleur|Pélagie|Thérèse d'Avila|Edwige|Adeline|Céline|Élodie|Émeline|Bienvenue|Sylvie|Bertille|Carine|Marguerite|Élisabeth|Aude|Cécile|Flora|Catherine|Delphine|" +
  'Florence|Viviane|Barbara|Jeanne de Chantal|Lucie|Odile|Ninon|Alice|Françoise-Xavière|Adèle').split('|'));
function libelleSaint(nom) {
  if (!nom) return '';
  if (FETES[nom]) return FETES[nom];
  return (FEMININ.has(nom) ? 'Sainte ' : 'Saint ') + nom;
}
function saintDuJourAffiche(dateIso) { return libelleSaint(saintDuJour(dateIso)); }
module.exports = { saintDuJour, saintDuJourAffiche, libelleSaint, PAR_MOIS, FEMININ, FETES };
