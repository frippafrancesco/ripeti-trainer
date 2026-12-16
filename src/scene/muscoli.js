// Muscoli in ambra per le scene descritte: la stessa resa delle tre scene fatte a mano
// (sfere unite per braccia e gambe, sagome morbide sul busto), ma calcolata dalla posa.
// Un muscolo si disegna solo se la sua faccia guarda almeno un poco verso chi guarda:
// i femorali visti da davanti non devono «trasparire» attraverso la coscia.
// Puro: riceve il costruttore e la posa, non tocca il DOM.

import { add, mul, mix, nrm, dot, cross, sub, len } from './scena-base.js';

export const MUSCOLI = [
  'quadricipiti', 'femorali', 'glutei', 'polpacci', 'addominali', 'obliqui', 'pettorali', 'dorsali',
  'deltoidi anteriori', 'deltoidi laterali', 'deltoidi posteriori', 'bicipiti', 'tricipiti',
];

const SOGLIA = -0.2; // quanto può girarsi un muscolo e restare visibile (coseno verso la camera)
const visibile = (cam, normale) => dot(nrm(normale), cam.w) > SOGLIA;

// Avanti della coscia e della tibia (verso la rotula): perpendicolare al segmento, dalla parte del petto.
function avantiDi(A, B, lat) {
  const dir = nrm(sub(B, A));
  const v = cross(dir, lat);
  return len(v) > 0.05 ? nrm(v) : [0, 0, 1];
}

// Davanti del braccio (dove sta il bicipite): dalla parte verso cui si piega l'avambraccio,
// e con il braccio disteso dalla parte del petto.
function davantiBraccio(l, f) {
  const o = nrm(sub(l.E, l.S));
  const a = nrm(sub(l.G, l.E));
  const piega = sub(a, mul(o, dot(a, o)));
  if (len(piega) > 0.25) return nrm(piega);
  const p = sub(f, mul(o, dot(f, o)));
  return len(p) > 0.05 ? nrm(p) : [0, 0, 1];
}

// Callback per manichino(): restituisce { coscia, polpaccio, busto, braccio, spalla } che disegnano i muscoli scelti.
export function callbackMuscoli(nomi, ps, cam) {
  const ha = (n) => nomi.indexOf(n) >= 0;
  const { T, lat, f, u } = ps;
  const opz = {};

  if (ha('quadricipiti') || ha('femorali')) {
    opz.coscia = (k, g, s, l) => {
      const { Hj, K } = l;
      const ant = avantiDi(Hj, K, lat);
      if (ha('quadricipiti') && visibile(cam, ant)) {
        k.corpo(g, 'muscolo', [[add(mix(Hj, K, 0.3), mul(ant, 3.2)), 5.6], [add(mix(Hj, K, 0.6), mul(ant, 3.4)), 5.4], [add(mix(Hj, K, 0.88), mul(ant, 2.2)), 3.8]], { nome: 'quadricipiti', dettaglio: true, asse: false });
      }
      const die = mul(ant, -1);
      if (ha('femorali') && visibile(cam, die)) {
        k.corpo(g, 'muscolo', [[add(mix(Hj, K, 0.25), mul(die, 3.4)), 5.4], [add(mix(Hj, K, 0.55), mul(die, 3.6)), 5.2], [add(mix(Hj, K, 0.85), mul(die, 2.4)), 3.6]], { nome: 'femorali', dettaglio: true, asse: false });
      }
    };
  }
  if (ha('polpacci')) {
    opz.polpaccio = (k, g, s, l) => {
      const { K, A } = l;
      const die = mul(avantiDi(K, A, lat), -1);
      if (!visibile(cam, die)) return;
      k.corpo(g, 'muscolo', [[add(mix(K, A, 0.18), mul(die, 2.6)), 4.4], [add(mix(K, A, 0.34), mul(die, 3.2)), 4.8], [add(mix(K, A, 0.55), mul(die, 1.8)), 3.0]], { nome: 'polpacci', dettaglio: true, asse: false });
    };
  }

  const busto = [];
  if (ha('glutei')) {
    busto.push((k, g, sl) => {
      if (!visibile(cam, add(mul(f, -1), mul(u, -0.3)))) return;
      for (const s of [-sl, sl]) {
        k.corpo(g, 'muscolo', [[T(s * 7.5, 1, -4.6), 6.2], [T(s * 8.5, 8, -4.4), 5.8], [T(s * 10, -3, -2.6), 4.4]], { nome: 'glutei', dettaglio: true, asse: false });
      }
    });
  }
  if (ha('dorsali')) {
    busto.push((k, g, sl) => {
      if (!visibile(cam, add(mul(lat, sl), mul(f, -0.6)))) return;
      k.muscolo(g, [T(sl * 16.5, 40.5, -3), T(sl * 19.6, 34, -3), T(sl * 19.4, 26, -3.4), T(sl * 16.5, 18, -3.6), T(sl * 13.2, 12.5, -2.5), T(sl * 13.8, 20, 2), T(sl * 16.6, 29, 3), T(sl * 17.6, 36.5, 1.5)], { nome: 'dorsali' });
    });
  }
  if (ha('pettorali')) {
    busto.push((k, g, sl) => {
      if (!visibile(cam, f)) return;
      for (const s of [-sl, sl]) {
        k.muscolo(g, [T(s * 2.2, 41.5, 12.6), T(s * 2.2, 27.5, 14.2), T(s * 8, 23.5, 15.2), T(s * 14.5, 27, 13.6), T(s * 18.5, 37.5, 9.4), T(s * 15, 42.5, 10.2), T(s * 8.5, 43.5, 11.6)], { nome: 'pettorali' });
      }
    });
  }
  if (ha('addominali')) {
    busto.push((k, g) => {
      if (!visibile(cam, f)) return;
      k.muscolo(g, [T(-4.6, 24.5, 14.2), T(-5.4, 17, 12.9), T(-4.6, 8.5, 11.4), T(0, 7, 11.6), T(4.6, 8.5, 11.4), T(5.4, 17, 12.9), T(4.6, 24.5, 14.2), T(0, 25.5, 14.6)], { nome: 'addominali' });
    });
  }
  if (ha('obliqui')) {
    busto.push((k, g, sl) => {
      for (const s of [-sl, sl]) {
        if (!visibile(cam, add(mul(lat, s), mul(f, 0.5)))) continue;
        k.muscolo(g, [T(s * 13.4, 25, 6), T(s * 14.2, 17, 4), T(s * 12.6, 9, 5), T(s * 9.6, 9.5, 10.2), T(s * 10.4, 18, 11.4), T(s * 11.4, 25, 10.4)], { nome: 'obliqui' });
      }
    });
  }
  if (busto.length) opz.busto = (k, g, sl) => { for (const b of busto) b(k, g, sl); };

  if (ha('bicipiti') || ha('tricipiti')) {
    opz.braccio = (k, g, s, l) => {
      const { S, E } = l;
      const ant = davantiBraccio(l, f);
      if (ha('bicipiti') && visibile(cam, ant)) {
        k.corpo(g, 'muscolo', [[add(mix(S, E, 0.3), mul(ant, 2.2)), 3.0], [add(mix(S, E, 0.56), mul(ant, 2.8)), 3.7], [add(mix(S, E, 0.84), mul(ant, 1.9)), 2.6]], { nome: 'bicipiti', dettaglio: true, asse: false });
      }
      const die = mul(ant, -1);
      if (ha('tricipiti') && visibile(cam, die)) {
        k.corpo(g, 'muscolo', [[add(mix(S, E, 0.42), mul(die, 2.4)), 3.6], [add(mix(S, E, 0.72), mul(die, 2.2)), 3.2], [add(mix(S, E, 0.92), mul(die, 1.4)), 2.4]], { nome: 'tricipiti', dettaglio: true, asse: false });
      }
    };
  }
  const delt = ['deltoidi anteriori', 'deltoidi laterali', 'deltoidi posteriori'].filter(ha);
  if (delt.length) {
    opz.spalla = (k, g, s, l) => {
      const { S, E } = l;
      const fuori = mul(lat, s);
      const voci = {
        'deltoidi anteriori': [f, [[add(S, mul(f, 3.6), mul(fuori, 0.6)), 3.9], [add(mix(S, E, 0.22), mul(f, 2.6)), 3.0]]],
        'deltoidi laterali': [fuori, [[add(S, mul(fuori, 3.6), mul(u, 0.8)), 4.1], [add(mix(S, E, 0.24), mul(fuori, 2.8)), 3.1]]],
        'deltoidi posteriori': [mul(f, -1), [[add(S, mul(f, -3.6), mul(fuori, 0.8)), 3.9], [add(mix(S, E, 0.22), mul(f, -2.6)), 3.0]]],
      };
      for (const n of delt) {
        const [normale, sfere] = voci[n];
        if (visibile(cam, normale)) k.corpo(g, 'muscolo', sfere, { nome: n, dettaglio: true, asse: false });
      }
    };
  }
  return opz;
}
