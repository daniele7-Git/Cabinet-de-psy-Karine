// Fabrique d'éléments : le texte passe toujours par textContent, jamais par du HTML brut.
const SVG = 'http://www.w3.org/2000/svg';

export function h(tag, props, ...enfants) {
  const el = document.createElement(tag);
  appliquer(el, props);
  ajouter(el, enfants);
  return el;
}
export function s(tag, props, ...enfants) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(props || {})) if (v !== undefined && v !== null && v !== false) el.setAttribute(k, v === true ? '' : String(v));
  ajouter(el, enfants);
  return el;
}
function appliquer(el, props) {
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'texte') el.textContent = v;
    else if (k === 'on') for (const [evt, fn] of Object.entries(v)) el.addEventListener(evt, fn);
    else if (k === 'data') for (const [d, val] of Object.entries(v)) el.dataset[d] = val;
    else if (k === 'style') for (const [p, val] of Object.entries(v)) el.style.setProperty(p.startsWith('--') ? p : p.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), val);
    else if (k === 'value') { el.value = v; el.setAttribute('value', String(v)); }
    else if (k === 'checked' || k === 'selected') { el[k] = v; el.setAttribute(k, ''); }
    else if (k === 'disabled') el.disabled = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
}
function ajouter(el, enfants) {
  for (const e of enfants.flat(Infinity)) {
    if (e === null || e === undefined || e === false) continue;
    el.append(e instanceof Node ? e : document.createTextNode(String(e)));
  }
}
export function vider(el) { while (el.firstChild) el.removeChild(el.firstChild); }
export function monter(parent, ...enfants) { vider(parent); ajouter(parent, enfants); }

// Montants au format français : « 2 130 € », « 788,10 € ».
const NBSP = ' ';
export function euro(n, toujoursDecimales = false) {
  const v = Number(n) || 0;
  const entier = Number.isInteger(v) && !toujoursDecimales;
  const t = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(v);
  return t.replace(/[  ]/g, NBSP) + NBSP + '€';
}
export function decimal2(n) { return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n) || 0); }
export function jjmmaaaa(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }
