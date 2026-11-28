// Mise en forme du numéro de téléphone : chiffres 2 par 2, séparés par un espace (06 12 34 56 78).
export function formaterTelephone(texte) {
  let t = String(texte || '').trim();
  // Préfixe international en cours de frappe (+, +3, 00, 003) : on le laisse tel quel jusqu'à « +33 » ou « 0033 ».
  if (/^(\+3?|003?)$/.test(t)) return t;
  // +33 6 12 34 56 78 ou 0033 6 12 34 56 78 deviennent 06 12 34 56 78
  t = t.replace(/^(\+33|0033)\s*\(?0?\)?\s*/, '0');
  const chiffres = t.replace(/\D/g, '').slice(0, 10);
  return chiffres.replace(/(\d{2})(?=\d)/g, '$1 ');
}

// Place le curseur après le même nombre de chiffres qu'avant la mise en forme.
export function positionCurseur(formate, chiffresAvantCurseur) {
  if (chiffresAvantCurseur <= 0) return 0;
  let vus = 0;
  for (let i = 0; i < formate.length; i++) {
    if (/\d/.test(formate[i])) vus++;
    if (vus === chiffresAvantCurseur) return i + 1;
  }
  return formate.length;
}
