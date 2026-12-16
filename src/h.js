// Helper DOM sicuro: il testo passa sempre da nodi di testo, mai da innerHTML.
const HREF_OK = /^(https:\/\/|#|\.\/)/;

function aggiungi(nodo, figlio) {
  if (figlio === null || figlio === undefined || figlio === false || figlio === true) return;
  if (Array.isArray(figlio)) { for (const f of figlio) aggiungi(nodo, f); return; }
  if (typeof figlio === 'string' || typeof figlio === 'number') {
    nodo.appendChild(document.createTextNode(String(figlio)));
    return;
  }
  nodo.appendChild(figlio);
}

export function h(tag, attrs, ...figli) {
  const el = document.createElement(tag);
  if (attrs && typeof attrs === 'object' && !Array.isArray(attrs) && !(attrs instanceof Node)) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === 'class') {
        el.className = String(v);
      } else if (k === 'href') {
        if (HREF_OK.test(String(v))) el.setAttribute('href', String(v));
      } else if (k === 'value') {
        el.value = String(v);
      } else if (k === 'disabled') {
        el.disabled = true;
      } else if (k === 'checked' || k === 'selected') {
        el[k] = true;
      } else if (k === 'id' || k === 'type' || k === 'role' || k === 'title' || k === 'for' ||
                 k === 'name' || k === 'placeholder' || k === 'min' || k === 'max' || k === 'step' ||
                 k === 'rel' || k === 'target' || k === 'lang' || k === 'tabindex' ||
                 k === 'inputmode' || k === 'autocomplete' || k === 'enterkeyhint' ||
                 k.startsWith('aria-') || k.startsWith('data-')) {
        el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    aggiungi(el, figli);
  } else {
    aggiungi(el, [attrs, ...figli]);
  }
  if (tag === 'a' && el.getAttribute('target') === '_blank') el.setAttribute('rel', 'noopener');
  return el;
}

export function riempi(nodo, ...figli) {
  while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  aggiungi(nodo, figli);
  return nodo;
}
