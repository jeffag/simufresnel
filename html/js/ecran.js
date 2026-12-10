/**
 * Dessin de l'écran : diagramme de Fresnel à gauche, sinusoïdes à droite.
 * Convention : u(t) = Û sin(ωt + φ) ; le vecteur tourne dans le sens inverse des
 * aiguilles d'une montre et la valeur instantanée est sa projection sur l'axe vertical.
 * Les deux parties partagent la même échelle verticale : la projection est une horizontale.
 */
import { si, propre } from './format.js';

const RAD = Math.PI / 180;
const PLAGES = [
  [2, 0.5],
  [5, 1],
  [10, 2],
  [15, 3],
  [20, 5],
];

/** Plage verticale (V) et pas de graduation adaptés à la plus grande amplitude. */
export function plagePour(amax) {
  for (const [p, pas] of PLAGES) if (amax * 1.08 <= p) return { plage: p, pas };
  return { plage: 20, pas: 5 };
}

function couleurs() {
  const s = getComputedStyle(document.documentElement);
  const v = (n) => s.getPropertyValue(n).trim();
  return {
    fond: v('--ecran-fond'),
    grille: v('--ecran-grille'),
    axe: v('--ecran-axe'),
    texte: v('--ecran-texte'),
    c1: v('--c1'),
    c2: v('--c2'),
    c3: v('--c3'),
    sombre: document.documentElement.dataset.theme === 'sombre',
  };
}

function fleche(ctx, x0, y0, x1, y1, taille = 9) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - Math.cos(a) * taille * 0.6, y1 - Math.sin(a) * taille * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - taille * Math.cos(a - 0.4), y1 - taille * Math.sin(a - 0.4));
  ctx.lineTo(x1 - taille * Math.cos(a + 0.4), y1 - taille * Math.sin(a + 0.4));
  ctx.closePath();
  ctx.fill();
}

function hachures(ctx, x, y, w, h, c, titre, sous) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = c.sombre ? '#151a2e' : '#f1edfd';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = c.sombre ? '#221c40' : '#e4dcfd';
  ctx.lineWidth = 10;
  for (let i = -h; i < w + h; i += 28) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + h, y);
    ctx.stroke();
  }
  ctx.fillStyle = c.sombre ? '#c4b5fd' : '#4c1d95';
  ctx.textAlign = 'center';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(titre, x + w / 2, y + h / 2 - 4);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(sous, x + w / 2, y + h / 2 + 18);
  ctx.restore();
}

const angleNormal = (deg) => {
  let a = ((deg + 180) % 360 + 360) % 360 - 180;
  if (a === -180) a = 180;
  return a;
};

/**
 * etat : { vecteurs: [{ A, phi, nom, coul }], somme: {…}|null, frac (t/T, 0 → 2), f,
 *          complete, projections, angles, masque: null | 'diagramme' | 'courbe', plage, pas }
 * Renvoie la géométrie du diagramme (pour attraper les vecteurs à la souris).
 */
export function dessiner(canvas, etat) {
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const c = couleurs();
  ctx.fillStyle = c.fond;
  ctx.fillRect(0, 0, W, H);

  const { plage, pas } = etat;
  const S = Math.min(H, W * 0.42); // largeur du diagramme
  const cx = S / 2 + 6;
  const cy = H / 2;
  const R = H / 2 - 34; // rayon correspondant à la plage
  const k = R / plage; // pixels par volt
  const gx0 = S + 40;
  const gx1 = W - 24;
  const xDe = (frac) => gx0 + (frac / 2) * (gx1 - gx0);
  const fracMod = etat.frac;
  const lignes = [...etat.vecteurs, ...(etat.somme ? [etat.somme] : [])];
  const theta = (v, frac) => (v.phi + 360 * frac) * RAD;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  /* ---------------- diagramme de Fresnel */
  ctx.strokeStyle = c.grille;
  ctx.lineWidth = 1;
  for (let r = pas; r <= plage + 1e-9; r += pas) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * k, 0, 2 * Math.PI);
    ctx.stroke();
  }
  // rayons tous les 15°, graduations en degrés tous les 45°
  ctx.font = '10.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let d = 0; d < 360; d += 15) {
    const a = d * RAD;
    ctx.strokeStyle = c.grille;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * pas * k, cy - Math.sin(a) * pas * k);
    ctx.lineTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R);
    ctx.stroke();
    ctx.strokeStyle = c.texte;
    const t0 = d % 45 === 0 ? 9 : 5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R, cy - Math.sin(a) * R);
    ctx.lineTo(cx + Math.cos(a) * (R - t0), cy - Math.sin(a) * (R - t0));
    ctx.stroke();
    if (d % 45 === 0 && d % 90 !== 0) {
      ctx.fillStyle = c.texte;
      const lbl = `${angleNormal(d)}°`.replace('-', '−');
      ctx.fillText(lbl, cx + Math.cos(a) * (R - 20), cy - Math.sin(a) * (R - 20));
    }
  }
  // axes
  ctx.strokeStyle = c.axe;
  ctx.fillStyle = c.axe;
  ctx.lineWidth = 1.4;
  fleche(ctx, cx - R - 10, cy, cx + R + 18, cy);
  fleche(ctx, cx, cy + R + 10, cx, cy - R - 22);
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = c.texte;
  ctx.fillText('origine des phases', cx + R + 16, cy + 14);
  ctx.textAlign = 'left';
  ctx.fillText('0°', cx + R + 2, cy - 10);
  ctx.textAlign = 'center';
  ctx.fillText('90°', cx + 18, cy - R + 4);
  ctx.fillText('180°', cx - R - 4, cy - 10);
  // graduations en volts sur l'axe vertical
  ctx.textAlign = 'right';
  for (let r = pas; r <= plage + 1e-9; r += pas) {
    ctx.fillText(propre(r), cx - 5, cy - r * k);
    ctx.fillText(propre(-r), cx - 5, cy + r * k);
  }
  ctx.font = 'italic 15px "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = c.axe;
  ctx.fillText('u (V)', cx + 8, cy - R - 18);

  if (etat.masque !== 'diagramme') {
    // trajectoires
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 1.2;
    for (const v of etat.vecteurs) {
      ctx.strokeStyle = c[v.coul];
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, v.A * k, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);

    // angles : position à t = 0 (en fantôme) et angle courant ωt + φ
    if (etat.angles) {
      etat.vecteurs.forEach((v, i) => {
        const r = 30 + i * 16;
        const a0 = 0;
        const th = theta(v, fracMod);
        const thN = angleNormal(th / RAD) * RAD;
        ctx.strokeStyle = c[v.coul];
        ctx.fillStyle = c[v.coul];
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, r, -a0, -thN, thN > 0);
        ctx.stroke();
        if (fracMod > 0.0001) {
          const p = v.phi * RAD;
          ctx.globalAlpha = 0.45;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(p) * v.A * k, cy - Math.sin(p) * v.A * k);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
        }
      });
    }

    // somme : parallélogramme
    if (etat.somme && etat.vecteurs.length === 2) {
      const [v1, v2] = etat.vecteurs;
      const t1 = theta(v1, fracMod);
      const t2 = theta(v2, fracMod);
      const x1 = cx + Math.cos(t1) * v1.A * k;
      const y1 = cy - Math.sin(t1) * v1.A * k;
      const x2 = cx + Math.cos(t2) * v2.A * k;
      const y2 = cy - Math.sin(t2) * v2.A * k;
      const xs = x1 + (x2 - cx);
      const ys = y1 + (y2 - cy);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = c.c2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(xs, ys); ctx.stroke();
      ctx.strokeStyle = c.c1;
      ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(xs, ys); ctx.stroke();
      ctx.setLineDash([]);
    }

    // vecteurs
    for (const v of lignes) {
      const th = theta(v, fracMod);
      const x = cx + Math.cos(th) * v.A * k;
      const y = cy - Math.sin(th) * v.A * k;
      ctx.strokeStyle = c[v.coul];
      ctx.fillStyle = c[v.coul];
      ctx.lineWidth = 3;
      if (v.A * k > 4) fleche(ctx, cx, cy, x, y, 12);
      ctx.font = 'italic 600 17px "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lx = cx + Math.cos(th) * (v.A * k + 16);
      const ly = cy - Math.sin(th) * (v.A * k + 16);
      ctx.fillText(v.nom, lx, ly);
    }
    ctx.fillStyle = c.axe;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, 2 * Math.PI);
    ctx.fill();
  }

  /* ---------------- sinusoïdes */
  const T = 1 / etat.f;
  ctx.strokeStyle = c.grille;
  ctx.lineWidth = 1;
  for (let r = -plage; r <= plage + 1e-9; r += pas) {
    ctx.beginPath();
    ctx.moveTo(gx0, cy - r * k);
    ctx.lineTo(gx1, cy - r * k);
    ctx.stroke();
  }
  ctx.font = '11px system-ui, sans-serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  for (let q = 1; q <= 8; q++) {
    const x = xDe(q / 4);
    ctx.strokeStyle = c.grille;
    ctx.beginPath();
    ctx.moveTo(x, cy - R);
    ctx.lineTo(x, cy + R);
    ctx.stroke();
    ctx.fillStyle = c.texte;
    const noms = ['', 'T/4', 'T/2', '3T/4', 'T', '5T/4', '3T/2', '7T/4', '2T'];
    ctx.fillText(noms[q], x, cy + R + 6);
    ctx.fillText(si((q / 4) * T, 's', 3), x, cy + R + 20);
  }
  ctx.strokeStyle = c.axe;
  ctx.fillStyle = c.axe;
  ctx.lineWidth = 1.4;
  fleche(ctx, gx0, cy, gx1 + 14, cy);
  fleche(ctx, gx0, cy + R + 10, gx0, cy - R - 22);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.fillStyle = c.texte;
  for (let r = pas; r <= plage + 1e-9; r += pas) {
    ctx.fillText(propre(r), gx0 - 5, cy - r * k);
    ctx.fillText(propre(-r), gx0 - 5, cy + r * k);
  }
  ctx.fillText('0', gx0 - 5, cy + 9);
  ctx.font = 'italic 15px "Times New Roman", serif';
  ctx.fillStyle = c.axe;
  ctx.textAlign = 'left';
  ctx.fillText('u (V)', gx0 + 8, cy - R - 18);
  ctx.textAlign = 'right';
  ctx.fillText('t', gx1 + 12, cy - 12);

  const u = (v, frac) => v.A * Math.sin(theta(v, frac));
  const courbe = (v, de, a) => {
    const n = Math.max(2, Math.round(((a - de) / 2) * (gx1 - gx0) / 2));
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const fr = de + ((a - de) * i) / n;
      const x = xDe(fr);
      const y = cy - u(v, fr) * k;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  };

  if (etat.masque !== 'courbe') {
    for (const v of lignes) {
      ctx.strokeStyle = c[v.coul];
      if (etat.complete) {
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        courbe(v, 0, 2);
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      ctx.lineWidth = 2.6;
      if (fracMod > 0) courbe(v, 0, fracMod);
    }

    // projections : de l'extrémité du vecteur jusqu'au point de la courbe
    if (etat.projections && etat.masque !== 'diagramme') {
      for (const v of lignes) {
        const th = theta(v, fracMod);
        const xv = cx + Math.cos(th) * v.A * k;
        const y = cy - Math.sin(th) * v.A * k;
        const xc = xDe(fracMod);
        ctx.strokeStyle = c[v.coul];
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(Math.min(xv, cx), y);
        ctx.lineTo(xc, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.fillStyle = c[v.coul];
        ctx.beginPath();
        ctx.arc(cx, y, 3.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    for (const v of lignes) {
      const xc = xDe(fracMod);
      const y = cy - u(v, fracMod) * k;
      ctx.fillStyle = c[v.coul];
      ctx.beginPath();
      ctx.arc(xc, y, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
    // repère de l'instant t
    ctx.strokeStyle = c.texte;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xDe(fracMod), cy - R);
    ctx.lineTo(xDe(fracMod), cy + R);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  if (etat.masque === 'diagramme') hachures(ctx, 0, 0, S + 14, H, c, 'Diagramme masqué', 'Lisez la sinusoïde !');
  if (etat.masque === 'courbe') hachures(ctx, S + 18, 0, W - S - 18, H, c, 'Courbe masquée', 'Lisez le diagramme de Fresnel !');

  return { cx, cy, k };
}
