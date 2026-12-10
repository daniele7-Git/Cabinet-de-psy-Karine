// Appels au serveur local. Un 401 « verrouillé » renvoie vers l'écran de connexion.
export class ErreurApi extends Error {
  constructor(message, statut, donnees) { super(message); this.statut = statut; this.donnees = donnees || {}; this.erreurs = (donnees && donnees.erreurs) || []; }
}
let auVerrouillage = () => {};
export function surVerrouillage(fn) { auVerrouillage = fn; }
let auCodeObsolete = () => {};
export function surCodeObsolete(fn) { auCodeObsolete = fn; }

// Sur iPhone (page construite par outils/construire-iphone.cjs), le « serveur » tourne dans la page :
// mêmes routes, mêmes réponses, données chiffrées dans l'iPhone.
export const IPHONE = document.documentElement.dataset.mode === 'iphone';
let serveurLocal = null;
async function appelLocal(methode, chemin, corps) {
  if (!serveurLocal) serveurLocal = import('./serveur-local.js').then(async (m) => { await m.demarrer(); return m; });
  const s = await serveurLocal;
  const r = await s.traiter(methode, chemin, corps);
  return { status: r.statut, ok: r.statut >= 200 && r.statut < 300, json: async () => r.donnees };
}

export async function api(methode, chemin, corps) {
  let res;
  if (IPHONE) {
    try { res = await appelLocal(methode, chemin, corps); } catch (e) { serveurLocal = null; console.error(e); throw new ErreurApi("L'application n'a pas pu démarrer : fermez-la puis rouvrez-la.", 0); }
  } else try {
    res = await fetch(chemin, {
      method: methode, credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Cabinet': '1' },
      body: corps === undefined ? undefined : JSON.stringify(corps)
    });
  } catch {
    throw new ErreurApi('Le site ne répond plus. Vérifiez que la fenêtre noire du lanceur est toujours ouverte.', 0);
  }
  let donnees = null;
  try { donnees = await res.json(); } catch { donnees = null; }
  if (res.status === 401 && donnees && donnees.verrouille) { auVerrouillage(); throw new ErreurApi('Session verrouillée', 401, donnees); }
  if (res.status === 404 && donnees && donnees.erreur === 'Page inconnue') { auCodeObsolete(); throw new ErreurApi("Le site n'est plus à jour avec cette page : il doit être redémarré.", 404, donnees); }
  if (!res.ok) throw new ErreurApi((donnees && donnees.erreur) || 'Erreur inattendue', res.status, donnees);
  return donnees;
}
export const get = (chemin) => api('GET', chemin);
export const post = (chemin, corps) => api('POST', chemin, corps === undefined ? {} : corps);
export const put = (chemin, corps) => api('PUT', chemin, corps);
