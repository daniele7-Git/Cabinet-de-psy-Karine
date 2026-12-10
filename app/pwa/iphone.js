// Démarrage propre à l'iPhone : service worker (fonctionnement hors ligne) et repères d'affichage.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* sans service worker, l'application marche quand même en ligne */ });
}
// Ouverte depuis l'écran d'accueil (plein écran) ou dans Safari.
const installee = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
document.documentElement.classList.toggle('installee', installee);
