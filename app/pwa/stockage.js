// Petit stockage clé -> texte dans l'iPhone (IndexedDB). Rien ne quitte l'appareil.
// Plusieurs clés peuvent être écrites dans une seule transaction : tout est écrit, ou rien.
let BASE = 'cabinet-karine';
const TABLE = 'fichiers';
let ouverture = null;
// Mode démonstration : une base séparée, qui ne touche jamais aux vraies données.
export function utiliserPrefixe(p) { if (!ouverture) BASE = 'cabinet-karine' + (p ? '-' + p.replace(/\W/g, '') : ''); }

function base() {
  if (!ouverture) {
    ouverture = new Promise((resolve, reject) => {
      const req = indexedDB.open(BASE, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(TABLE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return ouverture;
}
function attendre(req) { return new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); }
function fin(tx) { return new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error || new Error('Écriture annulée')); }); }

export async function lire(cle) {
  const db = await base();
  const v = await attendre(db.transaction(TABLE).objectStore(TABLE).get(cle));
  return v === undefined ? null : v;
}
// ecrire({ cle: valeur, autre: null }) : null supprime la clé.
export async function ecrire(valeurs) {
  const db = await base();
  const tx = db.transaction(TABLE, 'readwrite');
  const t = tx.objectStore(TABLE);
  for (const [cle, v] of Object.entries(valeurs)) { if (v === null) t.delete(cle); else t.put(v, cle); }
  return fin(tx);
}
export async function cles(prefixe) {
  const db = await base();
  const toutes = await attendre(db.transaction(TABLE).objectStore(TABLE).getAllKeys());
  return toutes.filter(c => typeof c === 'string' && c.startsWith(prefixe));
}
// Demande à Safari de ne jamais effacer ces données pour faire de la place.
export async function rendrePersistant() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch { /* non disponible */ }
  return false;
}
