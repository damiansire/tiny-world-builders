/* The buildings that were there, and what the paths bring: lamps, a fountain, benches. */
import { TAU, TINTA, bola, figura } from '../../../drawings/pincel';
import type { Fija, Lienzo, Linea, Rect } from './tipos';
import { HX, HY, caja, cara, en, enElCostado, trazo } from './volumen';

function letras(ctx: Lienzo, t: string, x: number, y: number, px: number, color = TINTA): void {
  ctx.fillStyle = color;
  ctx.font = '800 ' + px + 'px Archivo, "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t, x, y);
}
function moneda(ctx: Lienzo, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  figura(ctx, '#f2ab41', 2.4);
  bola(ctx, x, y, r * 0.66, '#ffe08a');
}

function tesoreria(ctx: Lienzo): void {
  const p = en(1);
  caja(ctx, {
    w: 206,
    d: 150,
    z: -4,
    h: 24,
    frente: '#c3ad82',
    costado: '#8f7a68',
    techo: '#dccaa2',
  });
  caja(ctx, {
    w: 172,
    d: 122,
    z: 20,
    h: 20,
    frente: '#dccaa2',
    costado: '#a38c75',
    techo: '#efe0bb',
  });
  const [fx, fy] = p(0, -46, 40),
    rr = () => {
      ctx.beginPath();
      ctx.roundRect(fx - 66, fy - 128, 132, 128, 24);
    },
    pasos = 40,
    [ax, ay] = [92 * HX, -92 * HY];
  ctx.lineJoin = 'round';
  for (let k = pasos; k >= 0; k -= 4) {
    ctx.save();
    ctx.translate((ax * k) / pasos, (ay * k) / pasos);
    rr();
    ctx.lineWidth = 5.6;
    ctx.strokeStyle = TINTA;
    ctx.stroke();
    ctx.restore();
  }
  // The corner between the top and the side is where the light ends.
  const g = ctx.createLinearGradient(fx + 66 - 60, fy - 128 - 60, fx + 66 + 60, fy - 128 + 60);
  g.addColorStop(0, '#ffcf74');
  g.addColorStop(0.485, '#ffcf74');
  g.addColorStop(0.5, '#d98a2e');
  g.addColorStop(0.55, '#d98a2e');
  g.addColorStop(0.56, '#b5691f');
  g.addColorStop(1, '#b5691f');
  ctx.fillStyle = g;
  for (let k = pasos; k >= 0; k--) {
    ctx.save();
    ctx.translate((ax * k) / pasos, (ay * k) / pasos);
    rr();
    ctx.restore();
    ctx.fill();
  }
  for (const x of [-56, 44])
    cara(
      ctx,
      [
        [fx + x, fy - 128],
        [fx + x + 12, fy - 128],
        [fx + x + 12 + ax * 0.98, fy - 128 + ay * 0.98],
        [fx + x + ax * 0.98, fy - 128 + ay * 0.98],
      ],
      '#c77a3c',
      2.4,
    );
  // The hopper, open, with coins inside.
  const t = p(24, 4, 168);
  cara(
    ctx,
    [
      [t[0] - 17, t[1]],
      [t[0] + 21, t[1]],
      [t[0] + 40, t[1] - 34],
      [t[0] - 36, t[1] - 34],
    ],
    '#bca6ea',
  );
  cara(
    ctx,
    [
      [t[0] + 21, t[1]],
      [t[0] + 40, t[1] - 34],
      [t[0] + 53, t[1] - 45],
      [t[0] + 30, t[1] - 8],
    ],
    '#8d77c4',
  );
  cara(
    ctx,
    [
      [t[0] - 36, t[1] - 34],
      [t[0] + 40, t[1] - 34],
      [t[0] + 53, t[1] - 47],
      [t[0] - 23, t[1] - 47],
    ],
    '#4c3a66',
  );
  for (const [x, y] of [
    [-8, -40],
    [22, -41],
    [7, -44],
  ])
    moneda(ctx, t[0] + x, t[1] + y, 8);
  const b = p(-38, 0, 168);
  ctx.beginPath();
  ctx.moveTo(b[0] - 21, b[1] + 1);
  ctx.quadraticCurveTo(b[0] - 16, b[1] - 3, b[0] - 16, b[1] - 10);
  ctx.arc(b[0], b[1] - 12, 16, Math.PI, 0);
  ctx.quadraticCurveTo(b[0] + 16, b[1] - 3, b[0] + 21, b[1] + 1);
  ctx.closePath();
  figura(ctx, '#ffe08a');
  bola(ctx, b[0] - 6, b[1] - 18, 3.4, '#fff8d8');
  rr();
  figura(ctx, '#f2ab41', 3);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(160, 84, 20, .22)';
  ctx.fillRect(fx - 70, fy - 26, 140, 30);
  ctx.fillStyle = '#ffd488';
  ctx.fillRect(fx - 66, fy - 122, 132, 7);
  ctx.restore();
  for (const x of [-56, 44]) {
    ctx.beginPath();
    ctx.rect(fx + x, fy - 128, 12, 128);
    figura(ctx, '#a8602a', 2.6);
    for (const y of [-116, -64, -12]) bola(ctx, fx + x + 6, fy + y, 2.7, '#f7dfa6');
  }
  ctx.beginPath();
  ctx.arc(fx, fy - 62, 38, 0, TAU);
  figura(ctx, '#fff8e6', 3);
  trazo(ctx, '#ead7ae', 3, () => ctx.arc(fx, fy - 62, 32, 0, TAU));
  letras(ctx, '32', fx, fy - 60, 40);
  enElCostado(ctx, 66, 0, 96, 1, () => {
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, TAU);
    figura(ctx, '#8d77c4', 2.6);
  });
  const v = p(66, 0, 96);
  trazo(ctx, TINTA, 9.5, () => {
    ctx.moveTo(...v);
    ctx.lineTo(v[0] + 20, v[1]);
    ctx.lineTo(v[0] + 20, v[1] - 30);
  });
  trazo(ctx, '#cbbcf2', 5, () => {
    ctx.moveTo(...v);
    ctx.lineTo(v[0] + 20, v[1]);
    ctx.lineTo(v[0] + 20, v[1] - 30);
  });
  ctx.beginPath();
  ctx.arc(v[0] + 20, v[1] - 36, 11, 0, TAU);
  figura(ctx, '#ff7d68');
  bola(ctx, v[0] + 17, v[1] - 40, 3, '#ffc4b6');
  ctx.save();
  ctx.translate(-140, 30);
  ctx.beginPath();
  ctx.rect(-4.5, -74, 9, 76);
  figura(ctx, '#85553a');
  ctx.beginPath();
  ctx.roundRect(-36, -122, 72, 54, 11);
  figura(ctx, '#dff3f1', 3);
  letras(ctx, '32', -4, -94, 27);
  ctx.beginPath();
  ctx.arc(32, -122, 14, 0, TAU);
  figura(ctx, '#fff8e6');
  ctx.fillStyle = TINTA;
  ctx.beginPath();
  ctx.roundRect(25, -125, 14, 11, 3);
  ctx.fill();
  trazo(ctx, TINTA, 2.6, () => ctx.arc(32, -126, 4, Math.PI, 0));
  ctx.restore();
  for (const [x, y] of [
    [96, 40],
    [112, 45],
    [103, 35],
    [126, 39],
  ])
    moneda(ctx, x, y, 8);
}

function mercado(ctx: Lienzo): void {
  const p = en(1),
    d = 104,
    w = 212,
    hd = d / 2,
    techoZ = 168;
  const poste = (x: number, y: number, z = techoZ): void => {
    const q = p(x, y, 0);
    ctx.beginPath();
    ctx.rect(q[0] - 5, q[1] - z, 10, z);
    figura(ctx, '#85553a');
  };
  cara(ctx, [p(-w / 2, -hd, 0), p(w / 2, -hd, 0), p(w / 2, hd, 0), p(-w / 2, hd, 0)], '#d9b98a');
  poste(-94, hd - 8);
  poste(94, hd - 8);
  // Shelves at the back, in the shade of the roof.
  cara(
    ctx,
    [p(-88, hd - 8, 6), p(88, hd - 8, 6), p(88, hd - 8, 150), p(-88, hd - 8, 150)],
    '#8c5d49',
  );
  for (const z of [74, 112]) {
    const q = p(0, hd - 14, z);
    ctx.beginPath();
    ctx.rect(q[0] - 84, q[1] - 5, 168, 6);
    figura(ctx, '#b98558', 2);
    for (let k = 0; k < 7; k++) {
      const x = q[0] - 70 + k * 23,
        a = 11 + ((k * 5 + z) % 9);
      ctx.beginPath();
      ctx.roundRect(x - 7, q[1] - 5 - a, 14, a, 3);
      figura(ctx, ['#f2604f', '#ffd58c', '#8fd0c0', '#cbbcf2'][(k + z) % 4], 2);
    }
  }
  caja(ctx, {
    w,
    d: 46,
    y: -hd + 23,
    z: -2,
    h: 62,
    frente: '#c98d4f',
    costado: '#8b5836',
    techo: '#e8b679',
  });
  const f = p(0, -hd, 0);
  trazo(ctx, 'rgba(43,27,51,.42)', 2.6, () => {
    for (const z of [20, 40]) {
      ctx.moveTo(f[0] - 104, f[1] - z);
      ctx.lineTo(f[0] + 104, f[1] - z);
    }
  });
  const m = p(0, -hd + 20, 60);
  ctx.save();
  ctx.translate(m[0], m[1]);
  ctx.beginPath();
  ctx.roundRect(-64, -36, 32, 36, 5);
  figura(ctx, '#f2604f');
  trazo(ctx, TINTA, 2.6, () => {
    ctx.moveTo(-56, -27);
    ctx.lineTo(-40, -10);
    ctx.moveTo(-40, -27);
    ctx.lineTo(-56, -10);
    ctx.moveTo(-42, -37);
    ctx.lineTo(-42, -45);
    ctx.lineTo(-35, -45);
    ctx.lineTo(-35, -36);
  });
  ctx.restore();
  caja(ctx, {
    x: 34,
    y: -hd + 20,
    z: 60,
    w: 42,
    d: 30,
    h: 36,
    frente: '#e3a765',
    costado: '#a96f3c',
    techo: '#f3c88f',
  });
  ctx.save();
  ctx.translate(m[0], m[1]);
  trazo(ctx, 'rgba(43,27,51,.6)', 2.2, () => {
    ctx.moveTo(6, -14);
    ctx.lineTo(48, -14);
    ctx.moveTo(27, 3);
    ctx.lineTo(27, -32);
  });
  for (const [x, y, c] of [
    [-18, -7, '#ff8f7a'],
    [-7, -7, '#ffd25e'],
    [-13, -16, '#8fd08a'],
    [78, -8, '#c9a8f2'],
    [88, -8, '#ff8f7a'],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, TAU);
    figura(ctx, c, 2.2);
    bola(ctx, x - 2.4, y - 2.6, 1.9, '#fff');
  }
  ctx.restore();
  poste(-94, -hd + 6);
  poste(94, -hd + 6);
  // The awning is seen from above: its stripes go from the ridge to the front, and the side closes it.
  const n = 6,
    W = w / 2 + 14,
    zr = 194,
    zf = 150,
    yf = -hd - 20,
    yr = 12,
    yb = hd + 8;
  cara(ctx, [p(W * 0.92, yr, zr), p(W, yb, zf + 6), p(W, yf, zf)], '#2f7d74');
  for (let k = 0; k < n; k++) {
    const a = -1 + (2 * k) / n,
      b = a + 2 / n;
    cara(
      ctx,
      [
        p(a * W * 0.92, yr, zr),
        p(b * W * 0.92, yr, zr),
        p(b * W, yb, zf + 14),
        p(a * W, yb, zf + 14),
      ],
      k % 2 ? '#3f978a' : '#e2ddcf',
      2.4,
    );
  }
  for (let k = 0; k < n; k++) {
    const a = -1 + (2 * k) / n,
      b = a + 2 / n,
      u = p(a * W, yf, zf),
      v = p(b * W, yf, zf),
      r = (v[0] - u[0]) / 2;
    ctx.beginPath();
    ctx.moveTo(...p(a * W * 0.92, yr, zr));
    ctx.lineTo(...p(b * W * 0.92, yr, zr));
    ctx.lineTo(v[0], v[1] + 7);
    ctx.ellipse(u[0] + r, u[1] + 7, r, r * 0.86, 0, 0, Math.PI);
    ctx.closePath();
    figura(ctx, k % 2 ? '#4fb39b' : '#fbf8ef', 3);
    ctx.fillStyle = 'rgba(70, 40, 90, .12)';
    ctx.beginPath();
    ctx.moveTo(...u);
    ctx.lineTo(...v);
    ctx.lineTo(v[0], v[1] + 7);
    ctx.ellipse(u[0] + r, u[1] + 7, r, r * 0.86, 0, 0, Math.PI);
    ctx.fill();
  }
  const c = p(0, yr, zr);
  for (const x of [-42, 42]) {
    ctx.beginPath();
    ctx.rect(c[0] + x - 4, c[1] - 18, 8, 22);
    figura(ctx, '#85553a');
  }
  cara(
    ctx,
    [
      [c[0] + 62, c[1] - 68],
      [c[0] + 72, c[1] - 76],
      [c[0] + 72, c[1] - 24],
      [c[0] + 62, c[1] - 14],
    ],
    '#1c1522',
  );
  ctx.beginPath();
  ctx.roundRect(c[0] - 64, c[1] - 72, 128, 56, 12);
  figura(ctx, '#3a2f47', 3);
  ctx.beginPath();
  ctx.roundRect(c[0] - 58, c[1] - 66, 116, 44, 8);
  ctx.fillStyle = '#2b2433';
  ctx.fill();
  moneda(ctx, c[0] - 35, c[1] - 44, 14);
  trazo(ctx, '#8a4f1d', 2.4, () => {
    ctx.moveTo(c[0] - 38, c[1] - 50);
    ctx.quadraticCurveTo(c[0] - 41, c[1] - 44, c[0] - 38, c[1] - 38);
    ctx.moveTo(c[0] - 32, c[1] - 50);
    ctx.quadraticCurveTo(c[0] - 29, c[1] - 44, c[0] - 32, c[1] - 38);
  });
  letras(ctx, '4', c[0], c[1] - 43, 32, '#fff6e6');
  bola(ctx, c[0] + 35, c[1] - 44, 11, '#6fe0b4');
  ctx.save();
  ctx.translate(156, 30);
  ctx.beginPath();
  ctx.rect(-5, -128, 10, 132);
  figura(ctx, '#85553a');
  cara(
    ctx,
    [
      [24, -126],
      [-20, -126],
      [-34, -113],
      [-20, -100],
      [24, -100],
    ],
    '#ffd58c',
    3,
  );
  cara(
    ctx,
    [
      [-24, -90],
      [20, -90],
      [34, -77],
      [20, -64],
      [-24, -64],
    ],
    '#cbbcf2',
    3,
  );
  letras(ctx, 'A', 0, -112, 19);
  letras(ctx, 'B', 0, -76, 19);
  ctx.restore();
  caja(ctx, {
    x: -136,
    y: -50,
    w: 38,
    d: 34,
    h: 30,
    frente: '#e3a765',
    costado: '#a96f3c',
    techo: '#f3c88f',
  });
  const q = p(-136, -50, 34);
  for (let k = 0; k < 6; k++) {
    ctx.beginPath();
    ctx.arc(q[0] - 13 + (k % 3) * 13, q[1] - (k > 2 ? 9 : 0), 7, 0, TAU);
    figura(ctx, k % 2 ? '#ff8f7a' : '#ffb14e', 2);
  }
}

function baliza(ctx: Lienzo): void {
  const disco = (y: number, rx: number, ry: number, h: number, a: string, b: string): void => {
    ctx.beginPath();
    ctx.moveTo(-rx, y - h);
    ctx.lineTo(-rx, y);
    ctx.ellipse(0, y, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(rx, y - h);
    ctx.ellipse(0, y - h, rx, ry, 0, 0, Math.PI, false);
    ctx.closePath();
    figura(ctx, a, 3);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(60, 30, 80, .2)';
    ctx.fillRect(rx * 0.3, y - h - 2, rx, h + ry + 4);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, y - h, rx, ry, 0, 0, TAU);
    figura(ctx, b, 3);
  };
  disco(8, 82, 28, 12, '#c3ad82', '#dccaa2');
  disco(-8, 62, 21, 10, '#dccaa2', '#efe0bb');
  const R = (z: number) => 43 - z * 0.108,
    tramo = (z0: number, z1: number, color: string): void => {
      const a = R(z0),
        b = R(z1),
        y0 = -18 - z0,
        y1 = -18 - z1;
      ctx.beginPath();
      ctx.moveTo(-b, y1);
      ctx.lineTo(-a, y0);
      ctx.ellipse(0, y0, a, a * 0.34, 0, Math.PI, 0, true);
      ctx.lineTo(b, y1);
      ctx.ellipse(0, y1, b, b * 0.34, 0, 0, Math.PI, false);
      ctx.closePath();
      figura(ctx, color, 3);
    };
  for (const [a, b, c] of [
    [0, 38, '#cbbcf2'],
    [38, 72, '#fff8e6'],
    [72, 110, '#cbbcf2'],
    [110, 138, '#fff8e6'],
  ] as const)
    tramo(a, b, c);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-R(138), -156);
  ctx.lineTo(-R(0), -18);
  ctx.ellipse(0, -18, R(0), R(0) * 0.34, 0, Math.PI, 0, true);
  ctx.lineTo(R(138), -156);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = 'rgba(84, 52, 130, .26)';
  ctx.beginPath();
  ctx.moveTo(8, -170);
  ctx.quadraticCurveTo(14, -60, 17, 10);
  ctx.lineTo(60, 10);
  ctx.lineTo(60, -170);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath();
  ctx.moveTo(-20, -170);
  ctx.lineTo(-31, 0);
  ctx.lineTo(-23, 4);
  ctx.lineTo(-14, -170);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(-12, -28);
  ctx.arc(0, -28, 12, Math.PI, 0);
  ctx.lineTo(12, -4);
  ctx.closePath();
  figura(ctx, '#6a5a8f', 3);
  bola(ctx, 6, -18, 2, '#ffe08a');
  for (const y of [-78, -120]) {
    ctx.beginPath();
    ctx.roundRect(-7, y - 10, 14, 20, 7);
    figura(ctx, '#ffd96a', 2.4);
  }
  disco(-154, 44, 15, 11, '#85553a', '#a8704a');
  ctx.beginPath();
  ctx.moveTo(-26, -166);
  ctx.lineTo(-26, -196);
  ctx.arc(0, -196, 26, Math.PI, 0);
  ctx.lineTo(26, -166);
  ctx.ellipse(0, -166, 26, 8, 0, 0, Math.PI);
  ctx.closePath();
  figura(ctx, '#ff5a4a', 3);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#d63a3a';
  ctx.beginPath();
  ctx.moveTo(9, -226);
  ctx.quadraticCurveTo(16, -190, 10, -150);
  ctx.lineTo(40, -150);
  ctx.lineTo(40, -226);
  ctx.fill();
  ctx.restore();
  trazo(ctx, 'rgba(255,255,255,.75)', 5, () => ctx.arc(0, -196, 16, Math.PI * 1.05, Math.PI * 1.4));
  trazo(ctx, TINTA, 2.6, () => {
    for (const x of [-42, -28, -10, 10, 28, 42]) {
      const y = -165 + 15 * Math.sqrt(1 - (x / 44) ** 2) - 0;
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 15);
    }
    ctx.moveTo(-42, -176);
    ctx.ellipse(0, -180, 44, 15, 0, Math.PI * 0.94, Math.PI * 0.06, true);
  });
  ctx.save();
  ctx.translate(74, 24);
  ctx.beginPath();
  ctx.rect(-3.5, -42, 7, 44);
  figura(ctx, '#85553a');
  ctx.beginPath();
  ctx.roundRect(-16, -78, 32, 40, 8);
  figura(ctx, '#ffd58c', 3);
  bola(ctx, 0, -57, 6, TINTA);
  trazo(ctx, TINTA, 3, () => {
    ctx.moveTo(0, -57);
    ctx.lineTo(8, -69);
  });
  ctx.restore();
}

/* What appears by itself. */
function farol(ctx: Lienzo): void {
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 4, 0, 0, TAU);
  figura(ctx, '#5b4a78', 2.4);
  ctx.beginPath();
  ctx.rect(-2.6, -62, 5.2, 62);
  figura(ctx, '#6a5a8f', 2.2);
  ctx.beginPath();
  ctx.moveTo(-7, -62);
  ctx.lineTo(7, -62);
  ctx.lineTo(10, -82);
  ctx.lineTo(-10, -82);
  ctx.closePath();
  figura(ctx, '#ffe08a', 2.4);
  bola(ctx, -2, -73, 4.4, '#fff8d8');
  ctx.beginPath();
  ctx.moveTo(-13, -82);
  ctx.quadraticCurveTo(0, -98, 13, -82);
  ctx.closePath();
  figura(ctx, '#6a5a8f', 2.4);
}
function fuente(ctx: Lienzo): void {
  const aro = (y: number, rx: number, h: number, a: string, b: string, c: string): void => {
    const ry = rx * 0.42;
    ctx.beginPath();
    ctx.moveTo(-rx, y - h);
    ctx.lineTo(-rx, y);
    ctx.ellipse(0, y, rx, ry, 0, Math.PI, 0, true);
    ctx.lineTo(rx, y - h);
    ctx.ellipse(0, y - h, rx, ry, 0, 0, Math.PI, false);
    ctx.closePath();
    figura(ctx, a, 2.8);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(60, 30, 90, .2)';
    ctx.fillRect(rx * 0.35, y - h - ry, rx, h + ry * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, y - h, rx, ry, 0, 0, TAU);
    figura(ctx, b, 2.8);
    ctx.beginPath();
    ctx.ellipse(0, y - h + 1.5, rx - 8, ry - 4, 0, 0, TAU);
    figura(ctx, c, 2.2);
  };
  aro(6, 52, 17, '#cfc2e0', '#efe6f6', '#58c0cb');
  trazo(ctx, '#a9e6e2', 2.4, () => ctx.ellipse(0, -9, 30, 11, 0, 0.3, 2.7));
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.quadraticCurveTo(-4, -30, -6, -42);
  ctx.lineTo(6, -42);
  ctx.quadraticCurveTo(4, -30, 8, -8);
  ctx.closePath();
  figura(ctx, '#cfc2e0', 2.6);
  aro(-40, 24, 8, '#cfc2e0', '#efe6f6', '#7fd6d8');
}
function banco(ctx: Lienzo): void {
  caja(ctx, {
    w: 46,
    d: 16,
    z: 12,
    h: 4,
    frente: '#c98d4f',
    costado: '#8b5836',
    techo: '#e8b679',
    ancho: 2.2,
  });
  for (const x of [-19, 17]) {
    ctx.beginPath();
    ctx.rect(x - 2, -12 + 2, 4, 13);
    figura(ctx, '#7a4f38', 2);
  }
  const q = en(1)(0, 8, 16);
  ctx.beginPath();
  ctx.roundRect(q[0] - 23, q[1] - 17, 46, 9, 2);
  figura(ctx, '#dba266', 2.2);
}

/** How it is drawn, the box of its picture, and its shadow on the ground. */
export interface Obra {
  readonly d: (ctx: Lienzo) => void;
  readonly caja: Rect;
  readonly sombra: Linea | null;
}
const obra = (d: Obra['d'], caja: Rect, sombra: Obra['sombra']): Obra => ({ d, caja, sombra });
export type NombreDeObra = Exclude<Fija['id'], 'remache'> | 'farol' | 'fuente' | 'banco';
export const OBRAS: Record<NombreDeObra, Obra> = {
  tesoreria: obra(
    tesoreria,
    [-190, -260, 190, 60],
    [
      [-105, 28],
      [100, 28],
      [170, 40],
      [210, 5],
      [180, -30],
      [40, -34],
      [-70, -30],
    ],
  ),
  mercado: obra(
    mercado,
    [-190, -300, 200, 60],
    [
      [-120, 24],
      [108, 24],
      [180, 36],
      [206, 0],
      [160, -30],
      [-90, -26],
    ],
  ),
  baliza: obra(
    baliza,
    [-100, -240, 110, 50],
    [
      [-80, 12],
      [-40, 32],
      [40, 36],
      [150, 46],
      [168, 30],
      [70, -8],
      [0, -20],
      [-70, -8],
    ],
  ),
  farol: obra(farol, [-24, -104, 24, 14], null),
  fuente: obra(
    fuente,
    [-64, -70, 64, 40],
    [
      [-54, 6],
      [-20, 30],
      [40, 30],
      [92, 24],
      [80, 2],
      [40, -16],
      [-40, -14],
    ],
  ),
  banco: obra(
    banco,
    [-36, -44, 40, 14],
    [
      [-24, 2],
      [30, 6],
      [40, -4],
      [20, -8],
      [-20, -8],
    ],
  ),
};
