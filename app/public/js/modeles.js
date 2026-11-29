// Éléments entre crochets d'un message ([date], [heure], [XX]) : repérage et remplissage.
// Fonctions pures, sans accès à la page.

// Liste, dans l'ordre du texte, des éléments entre crochets (un par occurrence).
export function jetons(texte) {
  const liste = [];
  const re = /\[([^\]\n]+)\]/g;
  let m;
  while ((m = re.exec(String(texte || ''))) !== null) liste.push(m[1]);
  return liste;
}

// Remplace chaque occurrence, dans l'ordre, par la valeur correspondante.
// Une valeur absente ou vide laisse l'élément entre crochets tel quel.
export function remplir(texte, valeurs) {
  let i = 0;
  return String(texte || '').replace(/\[([^\]\n]+)\]/g, (tel) => {
    const v = valeurs[i++];
    return v === undefined || String(v).trim() === '' ? tel : String(v).trim();
  });
}

// Libellé lisible d'un champ à compléter : « Date (1ʳᵉ) », « Heure », « XX »…
export function libelleJeton(jeton, rang, total) {
  const base = jeton === 'XX' ? 'Nombre de minutes' : jeton.charAt(0).toUpperCase() + jeton.slice(1);
  return total > 1 ? `${base} ${rang}` : base;
}

// Numéro de téléphone au format international pour un lien sms:
export function numeroInternational(tel) {
  const c = String(tel || '').replace(/\D/g, '');
  return /^0[1-9]\d{8}$/.test(c) ? '+33' + c.slice(1) : null;
}
