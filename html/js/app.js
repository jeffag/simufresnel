/**
 * SimuFresnel — liaison des commandes, animation, déplacement des vecteurs à la souris,
 * expressions, mode entraînement.
 */
import { dessiner, plagePour } from './ecran.js';
import { nombre, propre, si, lireNombre, clamp } from './format.js';

const $ = (id) => document.getElementById(id);
const RAD = Math.PI / 180;

/** Angle ramené dans ]−180 ; 180]. */
const norm = (deg) => {
  let a = (((deg + 180) % 360) + 360) % 360 - 180;
  if (Math.abs(a + 180) < 1e-9) a = 180;
  return a;
};
const degTexte = (d, dec = 0) => `${d > 0 ? '+' : ''}${nombre(d, dec)}°`;

/** Écriture en radians : 30° → « π/6 », 135° → « 3π/4 », sinon valeur décimale. */
function radTexte(deg) {
  const r = Math.round(deg * 1e6) / 1e6;
  if (Number.isInteger(r / 5)) {
    const pgcd = (a, b) => (b ? pgcd(b, a % b) : a);
    let p = Math.abs(r);
    let q = 180;
    const g = pgcd(p, q);
    p /= g;
    q /= g;
    if (p === 0) return '0';
    const s = `${p === 1 ? '' : p}π${q === 1 ? '' : '/' + q}`;
    return r < 0 ? `−${s}` : s;
  }
  return `${nombre(deg * RAD, 2)}`;
}

/* ---------------------------------------------------------------- état */
const etat = {
  v1: { A: 4, phi: 30 },
  v2: { A: 3, phi: -60 },
  actif2: false,
  somme: false,
  f: 50,
  frac: 0,
  lecture: true,
  vitesse: 1,
  complete: true,
  projections: true,
  angles: true,
  masque: null,
  exo: null,
  plageFigee: null,
};

const canvas = $('ecran');
let geo = null;

function sommeVect() {
  const x = etat.v1.A * Math.cos(etat.v1.phi * RAD) + etat.v2.A * Math.cos(etat.v2.phi * RAD);
  const y = etat.v1.A * Math.sin(etat.v1.phi * RAD) + etat.v2.A * Math.sin(etat.v2.phi * RAD);
  return { A: Math.hypot(x, y), phi: Math.atan2(y, x) / RAD };
}

function vecteurs() {
  const l = [{ ...etat.v1, nom: 'U₁', coul: 'c1' }];
  if (etat.actif2) l.push({ ...etat.v2, nom: 'U₂', coul: 'c2' });
  return l;
}

function plage() {
  if (etat.plageFigee) return etat.plageFigee;
  let m = etat.v1.A;
  if (etat.actif2) m = Math.max(m, etat.v2.A);
  if (etat.actif2 && etat.somme) m = Math.max(m, sommeVect().A);
  return plagePour(Math.max(m, 0.5));
}

function rendu() {
  const p = plage();
  geo = dessiner(canvas, {
    vecteurs: vecteurs(),
    somme: etat.actif2 && etat.somme ? { ...sommeVect(), nom: 'U₁+U₂', coul: 'c3' } : null,
    frac: etat.frac,
    f: etat.f,
    complete: etat.complete,
    projections: etat.projections,
    angles: etat.angles,
    masque: etat.masque,
    plage: p.plage,
    pas: p.pas,
  });
}

/* ---------------------------------------------------------------- affichages */
function expression(nom, v, classe, num = '') {
  const w = 2 * Math.PI * etat.f;
  const ph = v.phi;
  const phTxt = Math.abs(ph) < 1e-9 ? '' : ` ${ph < 0 ? '−' : '+'} ${radTexte(Math.abs(ph))}`;
  return `<p class="${classe}"><i>${nom}</i>(<i>t</i>) = ${propre(v.A, 3)} sin(${propre(w, 4)} <i>t</i>${phTxt})
    <small>Û${num} = ${nombre(v.A, 1)} V · φ${num} = ${degTexte(norm(ph), Number.isInteger(ph) ? 0 : 1)}</small></p>`;
}

function majTextes() {
  const exo = etat.exo;
  const T = 1 / etat.f;
  // puces de la barre
  $('pU1').textContent = exo ? '?' : `${nombre(etat.v1.A, 1)} V`;
  $('pPhi1').textContent = exo ? '?' : degTexte(etat.v1.phi);
  $('pF').textContent = si(etat.f, 'Hz');
  if (etat.actif2 && !exo) {
    const d = norm(etat.v2.phi - etat.v1.phi);
    $('pDephasage').textContent = `${degTexte(d)} ${d === 0 ? '(en phase)' : Math.abs(d) === 180 ? '(opposition)' : d > 0 ? '(u₂ en avance)' : '(u₂ en retard)'}`;
  } else $('pDephasage').textContent = exo && etat.actif2 ? '?' : '—';

  // sorties des curseurs
  $('a1Val').textContent = `${nombre(etat.v1.A, 1)} V`;
  $('phi1Val').textContent = degTexte(etat.v1.phi);
  $('a2Val').textContent = `${nombre(etat.v2.A, 1)} V`;
  $('phi2Val').textContent = degTexte(etat.v2.phi);
  $('vitesseVal').textContent = `× ${propre(etat.vitesse)}`;

  // expressions
  const ex = $('expressions');
  if (exo) {
    ex.innerHTML = `<p class="masquee">Expressions masquées pendant l'exercice.</p>`;
  } else {
    const w = 2 * Math.PI * etat.f;
    let h = expression('u₁', etat.v1, 'e1', '₁');
    if (etat.actif2) h += expression('u₂', etat.v2, 'e2', '₂');
    if (etat.actif2 && etat.somme) h += expression('u₁+u₂', sommeVect(), 'e3');
    h += `<p><small style="margin:0">ω = 2π<i>f</i> = ${propre(w, 4)} rad/s · <i>T</i> = ${si(T, 's')}</small></p>`;
    ex.innerHTML = h;
  }

  // valeur instantanée
  const t = etat.frac * T;
  $('tTexte').textContent = `t = ${si(t, 's', 3)}`;
  if (exo) {
    $('instant').textContent = '—';
  } else {
    const u = (v) => v.A * Math.sin((v.phi + 360 * etat.frac) * RAD);
    let h = `<span style="color:var(--c1)">u₁ = ${nombre(u(etat.v1), 2)} V</span>`;
    if (etat.actif2) h += `<br><span style="color:var(--c2)">u₂ = ${nombre(u(etat.v2), 2)} V</span>`;
    if (etat.actif2 && etat.somme) h += `<br><span style="color:var(--c3)">u₁+u₂ = ${nombre(u(sommeVect()), 2)} V</span>`;
    $('instant').innerHTML = h;
  }
  $('temps').value = etat.frac;
  $('lire').textContent = etat.lecture ? '⏸' : '▶';
}

function majCommandes() {
  $('a1').value = etat.v1.A;
  $('phi1').value = etat.v1.phi;
  $('a2').value = etat.v2.A;
  $('phi2').value = etat.v2.phi;
  $('actif2').checked = etat.actif2;
  $('bloc2').disabled = !etat.actif2;
  $('somme').checked = etat.somme;
  $('freq').value = String(etat.f);
  $('vitesse').value = etat.vitesse;
  $('complete').checked = etat.complete;
  $('projections').checked = etat.projections;
  $('angles').checked = etat.angles;
}

function tout() {
  majCommandes();
  majTextes();
  rendu();
}

/* ---------------------------------------------------------------- commandes */
const lier = (id, fn, evt = 'input') => $(id).addEventListener(evt, (e) => { fn(e.target); majTextes(); rendu(); });
lier('a1', (el) => (etat.v1.A = +el.value));
lier('phi1', (el) => (etat.v1.phi = +el.value));
lier('a2', (el) => (etat.v2.A = +el.value));
lier('phi2', (el) => (etat.v2.phi = +el.value));
lier('actif2', (el) => { etat.actif2 = el.checked; $('bloc2').disabled = !el.checked; }, 'change');
lier('somme', (el) => (etat.somme = el.checked), 'change');
lier('freq', (el) => (etat.f = +el.value), 'change');
lier('vitesse', (el) => (etat.vitesse = +el.value));
lier('complete', (el) => (etat.complete = el.checked), 'change');
lier('projections', (el) => (etat.projections = el.checked), 'change');
lier('angles', (el) => (etat.angles = el.checked), 'change');
lier('temps', (el) => { etat.frac = +el.value; etat.lecture = false; });
lier('lire', () => (etat.lecture = !etat.lecture), 'click');
lier('zero', () => (etat.frac = 0), 'click');

document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, select, textarea, button')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    etat.lecture = !etat.lecture;
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    etat.lecture = false;
    etat.frac = clamp(etat.frac + (e.key === 'ArrowRight' ? 1 : -1) / 72, 0, 2);
  } else return;
  majTextes();
  rendu();
});

/* ---------------------------------------------------------------- animation */
let avant = performance.now();
function boucle(maintenant) {
  const dt = Math.min(0.1, (maintenant - avant) / 1000);
  avant = maintenant;
  if (etat.lecture && !glisse) {
    etat.frac += (dt * etat.vitesse) / 4; // un tour en 4 s à la vitesse × 1
    if (etat.frac >= 2) etat.frac -= 2;
    majTextes();
    rendu();
  }
  requestAnimationFrame(boucle);
}

/* ---------------------------------------------------------------- vecteurs déplaçables */
let glisse = null;
function pointe(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left - canvas.clientLeft, y: e.clientY - r.top - canvas.clientTop };
}
function vecteurSous(p) {
  if (!geo || etat.exo) return null;
  const cand = etat.actif2 ? ['v2', 'v1'] : ['v1'];
  for (const n of cand) {
    const v = etat[n];
    const th = (v.phi + 360 * etat.frac) * RAD;
    const x = geo.cx + Math.cos(th) * v.A * geo.k;
    const y = geo.cy - Math.sin(th) * v.A * geo.k;
    if (Math.hypot(p.x - x, p.y - y) < 18) return n;
  }
  return null;
}
canvas.addEventListener('pointerdown', (e) => {
  const n = vecteurSous(pointe(e));
  if (!n) return;
  glisse = n;
  etat.plageFigee = plage();
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointe(e);
  if (!glisse) {
    canvas.style.cursor = vecteurSous(p) ? 'grab' : '';
    return;
  }
  const dx = p.x - geo.cx;
  const dy = geo.cy - p.y;
  const v = etat[glisse];
  v.A = clamp(Math.round((Math.hypot(dx, dy) / geo.k) * 10) / 10, 0, 10);
  v.phi = norm(Math.round(norm(Math.atan2(dy, dx) / RAD - 360 * etat.frac) / 5) * 5);
  majCommandes();
  majTextes();
  rendu();
});
const lacher = () => {
  if (!glisse) return;
  glisse = null;
  etat.plageFigee = null;
  canvas.style.cursor = '';
  rendu();
};
canvas.addEventListener('pointerup', lacher);
canvas.addEventListener('pointercancel', lacher);

/* ---------------------------------------------------------------- thème, plein écran, taille */
$('theme').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'sombre' ? 'clair' : 'sombre';
  document.documentElement.dataset.theme = t;
  localStorage.setItem('theme', t);
  rendu();
});
$('pleinEcran').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else $('scene').requestFullscreen?.();
});
function taille() {
  const w = canvas.clientWidth;
  const h = w < 600 ? w * 0.75 : clamp(w * 0.46, 300, document.fullscreenElement ? innerHeight - 260 : 560);
  canvas.style.height = `${Math.round(h)}px`;
  rendu();
}
new ResizeObserver(taille).observe($('ecranCadre'));
document.addEventListener('fullscreenchange', taille);

/* ---------------------------------------------------------------- entraînement */
const SCORE = 'simufresnel-score';
const score = JSON.parse(localStorage.getItem(SCORE) || '{"juste":0,"total":0}');
const afficherScore = () => ($('score').textContent = score.total ? `Score : ${score.juste} / ${score.total}` : '');
let sauvegarde = null;

const hasard = (min, max, pas) => min + pas * Math.floor(Math.random() * ((max - min) / pas + 1));

function nouveau() {
  if (!sauvegarde) sauvegarde = structuredClone({ ...etat, exo: null });
  const type = $('typeExo').value;
  const deux = $('exoDeux').checked;
  const v1 = { A: hasard(1, 8, 0.5), phi: norm(hasard(-165, 180, 15)) };
  let v2 = { A: hasard(1, 8, 0.5), phi: 0 };
  if (deux) {
    let d;
    do d = hasard(-165, 180, 15); while (d === 0);
    v2.phi = norm(v1.phi + d);
  }
  Object.assign(etat, {
    v1, v2, actif2: deux, somme: false, frac: 0, lecture: false,
    complete: true, projections: true, angles: false,
    masque: type === 'vecteur' ? 'courbe' : 'diagramme',
    exo: { type, deux, compte: false },
  });
  $('commandesMasque').hidden = false;
  $('questions').hidden = false;
  $('quitter').hidden = false;
  $('bilan').hidden = true;
  $('corrige').hidden = true;
  for (const q of document.querySelectorAll('.question')) {
    q.classList.remove('juste', 'faux');
    q.querySelector('.verdict').textContent = '';
    const i = q.querySelector('input, select');
    i.value = '';
    q.hidden = !deux && ['a2', 'dphi', 'sens'].includes(q.dataset.q);
  }
  $('consigne').textContent =
    type === 'vecteur'
      ? 'Lisez sur le diagramme de Fresnel (à t = 0) la longueur et l’angle de chaque vecteur. Graduations : cercles en volts, rayons tous les 15°.'
      : 'Lisez sur la sinusoïde l’amplitude et la phase à l’origine : u(0) = Û sin φ, et regardez si la courbe monte ou descend à t = 0.';
  tout();
  $('scene').scrollIntoView({ behavior: 'smooth' });
}

function sensAttendu(d) {
  if (d === 0) return 'phase';
  if (Math.abs(d) === 180) return 'opposition';
  return d > 0 ? 'avance' : 'retard';
}

function verifier(e) {
  e.preventDefault();
  const exo = etat.exo;
  if (!exo) return;
  const d = norm(etat.v2.phi - etat.v1.phi);
  const attendus = {
    a1: (r) => Math.abs(r - etat.v1.A) <= Math.max(0.05 * etat.v1.A, 0.15),
    phi1: (r) => Math.abs(norm(r - etat.v1.phi)) <= 5,
    a2: (r) => Math.abs(r - etat.v2.A) <= Math.max(0.05 * etat.v2.A, 0.15),
    dphi: (r) => Math.abs(norm(r - d)) <= 5,
  };
  let juste = 0;
  let total = 0;
  for (const q of document.querySelectorAll('.question:not([hidden])')) {
    const id = q.dataset.q;
    let ok;
    if (id === 'sens') ok = $('rSens').value === sensAttendu(d);
    else {
      const r = lireNombre(q.querySelector('input').value);
      ok = Number.isFinite(r) && attendus[id](r);
    }
    total++;
    if (ok) juste++;
    q.classList.toggle('juste', ok);
    q.classList.toggle('faux', !ok);
    q.querySelector('.verdict').textContent = ok ? '✔ juste' : '✘ à revoir';
  }
  const b = $('bilan');
  b.hidden = false;
  b.classList.toggle('bravo', juste === total);
  b.textContent = juste === total ? `Bravo, tout est juste (${juste}/${total}) !` : `${juste} réponse(s) juste(s) sur ${total}.`;
  if (!exo.compte) {
    exo.compte = true;
    score.total++;
    if (juste === total) score.juste++;
    localStorage.setItem(SCORE, JSON.stringify(score));
    afficherScore();
  }
}

function correction() {
  const exo = etat.exo;
  if (!exo) return;
  const { v1, v2 } = etat;
  const d = norm(v2.phi - v1.phi);
  const T = 1 / etat.f;
  const u0 = v1.A * Math.sin(v1.phi * RAD);
  let h = '<h3>Correction</h3><ul>';
  h += `<li><i>Û</i><sub>1</sub> = <b>${nombre(v1.A, 1)} V</b> : ${exo.type === 'vecteur' ? 'longueur du vecteur U₁, lue sur les cercles gradués' : 'valeur maximale de la courbe u₁'}.</li>`;
  if (exo.type === 'vecteur') {
    h += `<li><i>φ</i><sub>1</sub> = <b>${degTexte(v1.phi)}</b> (${radTexte(v1.phi)} rad) : angle entre l'axe horizontal et U₁, compté dans le sens inverse des aiguilles d'une montre.</li>`;
  } else {
    h += `<li><i>u</i><sub>1</sub>(0) = ${nombre(u0, 2)} V, donc sin <i>φ</i><sub>1</sub> = ${nombre(u0, 2)} / ${nombre(v1.A, 1)} = ${nombre(Math.sin(v1.phi * RAD), 2)}. La courbe ${Math.cos(v1.phi * RAD) >= 0 ? 'monte' : 'descend'} à <i>t</i> = 0, donc <i>φ</i><sub>1</sub> = <b>${degTexte(v1.phi)}</b>.</li>`;
  }
  if (exo.deux) {
    h += `<li><i>Û</i><sub>2</sub> = <b>${nombre(v2.A, 1)} V</b>, <i>φ</i><sub>2</sub> = ${degTexte(v2.phi)}.</li>`;
    h += `<li>Déphasage <i>φ</i><sub>2</sub> − <i>φ</i><sub>1</sub> = <b>${degTexte(d)}</b> : <i>u</i><sub>2</sub> est <b>${{ phase: 'en phase avec', opposition: 'en opposition avec', avance: 'en avance sur', retard: 'en retard sur' }[sensAttendu(d)]}</b> <i>u</i><sub>1</sub>`;
    if (d !== 0) h += `, décalage Δ<i>t</i> = ${propre(Math.abs(d))} / 360 × ${si(T, 's')} = ${si((Math.abs(d) / 360) * T, 's')}`;
    h += '.</li>';
  }
  h += '</ul>';
  $('corrige').innerHTML = h;
  $('corrige').hidden = false;
  // on dévoile tout
  etat.masque = null;
  etat.angles = true;
  etat.exo = { ...exo, fini: true };
  $('commandesMasque').hidden = true;
  etat.exo = null;
  tout();
}

function quitter() {
  if (sauvegarde) Object.assign(etat, sauvegarde);
  sauvegarde = null;
  etat.exo = null;
  etat.masque = null;
  $('commandesMasque').hidden = true;
  $('questions').hidden = true;
  $('quitter').hidden = true;
  $('consigne').textContent = 'Choisissez ce que vous lisez, puis cliquez sur « Nouvel exercice » : les réglages sont masqués.';
  tout();
}

$('nouveau').addEventListener('click', nouveau);
$('questions').addEventListener('submit', verifier);
$('correction').addEventListener('click', correction);
$('quitter').addEventListener('click', quitter);
afficherScore();

/* ---------------------------------------------------------------- démarrage */
tout();
taille();
requestAnimationFrame(boucle);
