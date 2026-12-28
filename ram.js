// Yaqiin Studio – Islamic label banners for Hadith and Eget tal. Loaded only there; the Quran mode never touches this file.
// All patterns are drawn here in code. The colours are taken from the scene that is shown.
window.RAM = (() => {
const TAU = 6.283185, P8 = Math.PI / 8, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const hsl = (h, s, l, a = 1) => `hsla(${Math.round(h)},${Math.round(s)}%,${Math.round(l)}%,${a})`;
const toHsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const far = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
const tint = h => h > 46 && h < 75 ? 40 : h >= 75 && h < 105 ? 128 : h;      // never lime: tile walls do not have it
// the colours of a picture → a dark ground, two enamel colours and a metal that suits them
function pal(src) {
  const c = mk(36, 64), x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(src, 0, 0, 36, 64); const D = x.getImageData(0, 0, 36, 64).data, B = Array.from({length: 24}, () => [0, 0, 0]); let warm = 0, tot = 0;
  for (let i = 0; i < D.length; i += 4) { const [h, s, l] = toHsl(D[i], D[i + 1], D[i + 2]), w = s * Math.min(l, 1 - l) * 2 + 0.002, q = B[Math.floor(h / 15) % 24]; q[0] += w; q[1] += w * s; q[2] += w * l; tot += w; if (h < 60 || h > 330) warm += w; }
  const W = B.map((q, i) => q[0] + 0.5 * (B[(i + 1) % 24][0] + B[(i + 23) % 24][0])), i1 = W.indexOf(Math.max(...W)), h0 = i1 * 15 + 7.5, h1 = tint(h0); let i2 = -1, best = 0; W.forEach((v, i) => { if (far(i * 15 + 7.5, h0) >= 45 && v > best) { best = v; i2 = i; } });
  const h2 = tint(best > tot * 0.05 ? i2 * 15 + 7.5 : (h1 + 165) % 360), metal = warm / tot > 0.72 && far(h1, 30) < 30 ? 44 : 40 + 4 * Math.cos(h1 / 57);
  return {id: [i1, i2, Math.round(metal)].join(), h1, h2, ground: hsl(h1, 52, 9), ground2: hsl(h1, 50, 23), soft: hsl(h1, 48, 13, 0.86), e1: hsl(h1, 42, 38), e2: hsl(h2, 50, 44), m1: hsl(metal, 82, 82), m2: hsl(metal - 3, 66, 62), m3: hsl(metal - 12, 58, 40), text: '#fff8e8', dim: hsl(metal, 16, 58), text2: hsl(metal, 60, 90)};
}
const star = (x, X, Y, R, rot = 0, q = 0.7654) => { x.beginPath(); for (let i = 0; i < 16; i++) { const a = rot + i * P8 - Math.PI / 2, r = i % 2 ? R * q : R; x.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); } x.closePath(); };
const metal = (x, p, x0, y0, x1, y1) => { const g = x.createLinearGradient(x0, y0, x1, y1); [p.m3, p.m1, p.m2, p.m3, p.m1, p.m2, p.m3].forEach((c, i) => g.addColorStop(i / 6, c)); return g; };
// an eight-pointed star of inlay: metal edge, enamel, a smaller star turned inside
function boss(x, p, X, Y, R, c = p.e2) { x.save(); star(x, X, Y, R); x.fillStyle = p.ground; x.fill(); x.lineWidth = R * 0.1; x.stroke(); star(x, X, Y, R * 0.78); x.fillStyle = c; x.fill(); x.lineWidth = R * 0.05; x.stroke(); star(x, X, Y, R * 0.5, P8, 0.62); x.fillStyle = p.ground2; x.fill(); x.lineWidth = R * 0.055; x.stroke(); x.beginPath(); x.arc(X, Y, R * 0.15, 0, TAU); x.fillStyle = x.strokeStyle; x.fill(); x.restore(); }
// stars and crosses, the classic tile wall
function tiles(x, p, X0, Y0, X1, Y1, s, a = 1) { x.save(); x.globalAlpha = a; for (let i = Math.floor(X0 / s) - 1; i * s <= X1 + s; i++) for (let j = Math.floor(Y0 / s) - 1; j * s <= Y1 + s; j++) { const X = i * s, Y = j * s; star(x, X, Y, s * 0.5); x.fillStyle = (i + j) % 2 ? p.e1 : p.e2; x.fill(); x.lineWidth = s * 0.045; x.stroke(); star(x, X, Y, s * 0.2, P8); x.fillStyle = p.ground; x.fill(); x.lineWidth = s * 0.03; x.stroke(); } x.restore(); }
const box = (x, a, b, c, d) => { x.beginPath(); x.rect(a, b, c - a, d - b); };
const CACHE = new Map();
// the empty banner for one palette, drawn once. o {label, y, a, ph (top, half width, height)}, src: the source under it
function layer(W, H, o, p, src) {
  const key = JSON.stringify([W, H, o, p.id, src]); if (CACHE.has(key)) { const c = CACHE.get(key); CACHE.delete(key); CACHE.set(key, c); return c; } const c = mk(W, H), x = c.getContext('2d'), u = Math.min(W, H) / 720, w = W / u, h = H / u; x.scale(u, u); x.lineJoin = 'miter';
  if (PN[o.label]) panel(x, u, w / 2, o, p, src);
  CACHE.set(key, c); if (CACHE.size > 7) CACHE.delete(CACHE.keys().next().value); return c;
}
// ---------- the panel that carries the text: at most two lines at a time ----------
// a side that swells outwards from one point to the next, for the lobed ends
const bulge = (x, A, B, k) => { const dx = B[0] - A[0], dy = B[1] - A[1], n = [dy * k, -dx * k]; x.bezierCurveTo(A[0] + n[0], A[1] + n[1], B[0] + n[0], B[1] + n[1], B[0], B[1]); },
ends = (x, X, Y, a, h, side) => { x.beginPath(); x.moveTo(X - a, Y); x.lineTo(X + a, Y); side(1); x.lineTo(X - a, Y + h); side(-1); x.closePath(); },
rim = (x, M, path, i) => { M(() => path(0)); x.lineWidth = 3.6; path(0); x.stroke(); x.save(); x.globalAlpha = 0.75; x.lineWidth = 0.9; path(i); x.stroke(); x.restore(); },
PN = {
  flik: ['Flikig', (x, p, X, Y, a, h, M) => rim(x, M, i => { const A = a - i * 0.2, T = Y + i, H = h - 2 * i, e = 40 - i * 0.6; ends(x, X, T, A, H, s => { const m = T + H / 2, st = Math.min(9, H * 0.08), an = [-90, -56, -20, 20, 56, 90].map(d => [X + s * (A + 5 + e * Math.cos(d / 57.3)), m + s * (H / 2 - st) * Math.sin(d / 57.3)]); x.quadraticCurveTo(X + s * (A + 1), an[0][1], an[0][0], an[0][1]); for (let j = 1; j < 6; j++) bulge(x, an[j - 1], an[j], 0.44); x.quadraticCurveTo(X + s * (A + 1), an[5][1], X + s * A, m + s * H / 2); }); }, 6)],
  spets: ['Spets', (x, p, X, Y, a, h, M) => { rim(x, M, i => { const A = a - i * 0.4, T = Y + i, H = h - 2 * i, e = 44 - i; ends(x, X, T, A, H, s => { const m = T + H / 2, q = s * H / 2; x.bezierCurveTo(X + s * (A + 20), m - q, X + s * (A + 14), m - q * 0.42, X + s * (A + 26), m - q * 0.24); x.quadraticCurveTo(X + s * (A + 34), m - q * 0.12, X + s * (A + e), m); x.quadraticCurveTo(X + s * (A + 34), m + q * 0.12, X + s * (A + 26), m + q * 0.24); x.bezierCurveTo(X + s * (A + 14), m + q * 0.42, X + s * (A + 20), m + q, X + s * A, m + q); }); }, 6); for (const s of [-1, 1]) boss(x, p, X + s * (a + 11), Y + h / 2, 10); }],
  bage: ['Båge', (x, p, X, Y, a, h, M) => rim(x, M, i => { const A = a - i * 0.3, T = Y + i, H = h - 2 * i, e = 42 - i * 0.8; ends(x, X, T, A, H, s => { const m = T + H / 2, q = s * H / 2; x.lineTo(X + s * A, m - q * 0.8); x.lineTo(X + s * (A + 7), m - q * 0.8); x.bezierCurveTo(X + s * (A + 24), m - q * 0.72, X + s * (A + 30), m - q * 0.3, X + s * (A + e), m); x.bezierCurveTo(X + s * (A + 30), m + q * 0.3, X + s * (A + 24), m + q * 0.72, X + s * (A + 7), m + q * 0.8); x.lineTo(X + s * A, m + q * 0.8); x.lineTo(X + s * A, m + q); }); }, 6)],
  stjarna: ['Stjärna', (x, p, X, Y, a, h, M) => { const R = Math.min(30, h * 0.34); rim(x, M, i => { const T = Y + 5 + i, H = h - 10 - 2 * i, A = a + 14; ends(x, X, T, A, H, s => { const m = T + H / 2; x.lineTo(X + s * A, m + s * H / 2); }); }, 6); for (const s of [-1, 1]) { x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8; boss(x, p, X + s * (a + 27), Y + h / 2, R); x.restore(); } }],      // X, Y the top middle, a half the width, h the height
  kartusch: ['Kartusch', (x, p, X, Y, a, h, M) => { const path = i => { const L = X - a + i, R = X + a - i, T = Y + i, B = Y + h - i, r = 19 - i * 0.3, c = 60; x.beginPath(); x.moveTo(L + r, T); x.lineTo(X - c, T); x.bezierCurveTo(X - c + 26, T, X - 34, T - 3, X - 18, T - 7); x.quadraticCurveTo(X - 6, T - 10, X, T - 16); x.quadraticCurveTo(X + 6, T - 10, X + 18, T - 7); x.bezierCurveTo(X + 34, T - 3, X + c - 26, T, X + c, T); x.lineTo(R - r, T); x.quadraticCurveTo(R - r, T + r, R, T + r); x.lineTo(R, B - r); x.quadraticCurveTo(R - r, B - r, R - r, B); x.lineTo(L + r, B); x.quadraticCurveTo(L + r, B - r, L, B - r); x.lineTo(L, T + r); x.quadraticCurveTo(L + r, T + r, L + r, T); x.closePath(); };
    M(() => path(0)); x.lineWidth = 2.8; path(0); x.stroke(); x.lineWidth = 1; path(5); x.stroke(); for (const [q, r] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) boss(x, p, X + q * (a - 5), Y + (r ? h - 5 : 5), 8.5); boss(x, p, X, Y, 8); }],
  platta: ['Platta', (x, p, X, Y, a, h, M) => { const path = i => { const A = a - i, T = Y + i, B = Y + h - i, n = 11; x.beginPath(); [[-A + n, T], [A - n, T], [A - n, T + n], [A, T + n], [A, B - n], [A - n, B - n], [A - n, B], [-A + n, B], [-A + n, B - n], [-A, B - n], [-A, T + n], [-A + n, T + n]].forEach(([q, r], j) => j ? x.lineTo(X + q, r) : x.moveTo(X + q, r)); x.closePath(); };
    M(() => path(0)); for (const s of [0, 1]) { x.save(); path(4); x.clip(); const y0 = s ? Y + h - 13 : Y; box(x, X - a, y0, X + a, y0 + 13); x.clip(); x.translate(X, y0 + 6.5); tiles(x, p, -a, -7, a, 7, 13); x.restore(); x.lineWidth = 1.4; x.beginPath(); x.moveTo(X - a + 4, s ? y0 : y0 + 13); x.lineTo(X + a - 4, s ? y0 : y0 + 13); x.stroke(); } x.lineWidth = 2.8; path(0); x.stroke(); x.lineWidth = 1; path(5); x.stroke(); }]};
const TM = mk(4, 4).getContext('2d'), FONT = {ar: n => `700 ${n}px "YHals","Amiri",serif`, q: n => `400 ${n}px "Amiri Quran","Amiri",serif`, sv: n => `600 ${n}px "YHals",Inter,sans-serif`}, LH = {ar: 1.5, q: 1.95, sv: 1.34};
const bare = v => v.replace(/[\u064B-\u065F\u0670]/g, '').replace(/ٱ/g, 'ا'), tied = (v, n) => n != null && /^[وفبل]?رسول$/.test(bare(v)) && /^الله/.test(bare(n));      // رسول الله is never parted
function wrap(words, font, maxW, rtl) {
  TM.font = font; TM.direction = rtl ? 'rtl' : 'ltr'; const sp = TM.measureText(' ').width, m = words.map(v => TM.measureText(v).width), wd = r => r.reduce((a, b) => a + b[2] + sp, -sp);
  const go = lim => { const L = [[]]; let w = 0; words.forEach((v, i) => { const pair = tied(v, words[i + 1]) ? sp + m[i + 1] : 0; if (w && w + sp + m[i] + pair > lim) { L.push([]); w = 0; } L[L.length - 1].push([v, i, m[i]]); w += (w ? sp : 0) + m[i]; }); return L; };
  let L = go(maxW), n = L.length; for (let q = maxW * 0.97; n > 1 && q > maxW * 0.4; q *= 0.97) { const z = go(q); if (z.length > n || z.some(r => wd(r) > maxW)) break; L = z; } return {L, sp, w: Math.max(...L.map(wd))};
}
// a row → parts of at most two lines, cut at a pause in the sentence when there is one near
function parts(words, kind, n, maxW) {
  const f = FONT[kind](n), rtl = kind !== 'sv', all = wrap(words, f, maxW, rtl); if (all.L.length <= 2) return [{from: 0, ...all}];
  for (let k = Math.ceil(all.L.length / 2); k <= words.length; k++) { const out = [], len = words.map(v => v.length + 1), tot = len.reduce((a, b) => a + b, 0); let from = 0, sum = 0; const cuts = [0];
    for (let c = 1; c < k; c++) { let best = -1, bs = 1e9; sum = 0; words.forEach((v, i) => { sum += len[i]; if (i + 1 <= cuts[c - 1] || i + 1 > words.length - (k - c) || tied(v, words[i + 1])) return; const d = Math.abs(sum - tot * c / k) / (tot / k) - (/[.!?؟»]$/.test(v) ? 0.3 : /[،؛:,;]$/.test(v) ? 0.24 : 0); if (d < bs) { bs = d; best = i + 1; } }); if (best > 0) cuts.push(best); }
    cuts.forEach((a, i) => { const q = wrap(words.slice(a, cuts[i + 1]), f, maxW, rtl); out.push({from: a, ...q}); }); if (out.every(q => q.L.length <= 2) || k === words.length) return out; }
}
function panel(x, u, X, o, p, src) {
  const {y: Y, a, ph} = o; x.strokeStyle = metal(x, p, X - a, Y, X + a, Y + ph);
  PN[o.label][1](x, p, X, Y, a, ph, f => { x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 16 * u; f(); const g = x.createLinearGradient(0, Y, 0, Y + ph); g.addColorStop(0, p.ground2); g.addColorStop(1, p.ground); x.fillStyle = g; x.globalAlpha = 0.94; x.fill(); x.restore(); x.save(); f(); x.clip(); x.globalAlpha = 0.09; x.lineWidth = 1.2; for (let i = -9; i <= 9; i++) for (let j = 0; j * 36 < ph + 36; j++) { star(x, X + i * 36, Y + j * 36, 18); x.stroke(); } x.restore(); });
  if (src) { let n = 14.5; const f = () => `500 ${n}px Inter,sans-serif`; x.font = f(); while (x.measureText(src).width > 440 && n > 11.5) { n -= 0.5; x.font = f(); } const b = Math.min(a - 24, x.measureText(src).width / 2 + 16), y = Y + ph; x.beginPath(); x.moveTo(X - b, y - 11); x.lineTo(X + b, y - 11); x.lineTo(X + b + 11, y); x.lineTo(X + b, y + 11); x.lineTo(X - b, y + 11); x.lineTo(X - b - 11, y); x.closePath(); x.fillStyle = p.ground; x.fill(); x.lineWidth = 1.8; x.stroke(); x.textAlign = 'center'; x.direction = 'ltr'; x.fillStyle = p.text2; x.fillText(src, X, y + 5, 2 * b); }
}
// one part in the panel and the translation of its row under it
// o {y, ph}, P the two palettes, D {q: the part, kind, n, T: when each of its words is said, a, b, sv, sn, ra, rb, hot, hotM, hl, last}
function text(g, W, H, t, o, P, D) {
  const u = Math.min(W, H) / 720, w = W / u, p = P[2] >= 0.5 || !P[1] ? P[0] : P[1], ez = v => { v = cl(v); return v * v * (3 - 2 * v); }, fade = (a, b) => Math.min(ez((t - a) / 0.32 + 0.25), D.last && b === D.end ? 1 : ez((b - t) / 0.2)), rtl = D.kind !== 'sv', q = D.q, lh = D.n * LH[D.kind];
  g.save(); g.scale(u, u); g.textBaseline = 'alphabetic'; g.font = FONT[D.kind](D.n); g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = rtl ? 'right' : 'left'; let cur = -1; if (D.T) D.T.forEach((v, i) => { if (v != null && t >= v - 0.06) cur = i; });
  const A = fade(D.a, D.b); let Y = o.y + (o.ph - q.L.length * lh) / 2 + lh * (D.kind === 'q' ? 0.62 : D.kind === 'ar' ? 0.7 : 0.72) + (1 - ez((t - D.a) / 0.4 + 0.2)) * 8;
  q.L.forEach(L => { const lw = L.reduce((s, v) => s + v[2] + q.sp, -q.sp); let X = w / 2 + (rtl ? 1 : -1) * lw / 2; L.forEach(([v, i, m]) => { const on = D.T && i === cur, e = on ? cl((t - D.T[i] + 0.06) / 0.18) : 0; g.globalAlpha = A; g.fillStyle = on || !D.T && D.hotM && D.hotM.has(i) ? D.hl : !D.T || i < cur ? p.text : p.dim; if (e) { g.shadowColor = D.hl; g.shadowBlur = 15 * u * e; } g.fillText(v, X, Y); g.shadowBlur = 0; X += (rtl ? -1 : 1) * (m + q.sp); }); Y += lh; });
  if (D.sv && D.sv.length) { const n = D.sn, f = `500 ${n}px "YHals",Inter,sans-serif`, S = wrap(D.sv, f, Math.min(w - 130, 580), false), y0 = o.y + o.ph + 17, ph = S.L.length * n * 1.3 + 14, bw = S.w / 2 + 20, X0 = w / 2, r = 9;
    g.globalAlpha = fade(D.ra, D.rb); g.beginPath(); g.moveTo(X0 - bw + r, y0); g.lineTo(X0 + bw - r, y0); g.quadraticCurveTo(X0 + bw - r, y0 + r, X0 + bw, y0 + r); g.lineTo(X0 + bw, y0 + ph - r); g.quadraticCurveTo(X0 + bw - r, y0 + ph - r, X0 + bw - r, y0 + ph); g.lineTo(X0 - bw + r, y0 + ph); g.quadraticCurveTo(X0 - bw + r, y0 + ph - r, X0 - bw, y0 + ph - r); g.lineTo(X0 - bw, y0 + r); g.quadraticCurveTo(X0 - bw + r, y0 + r, X0 - bw + r, y0); g.closePath(); g.fillStyle = p.soft; g.fill(); g.strokeStyle = p.m2; g.lineWidth = 1.4; g.stroke();
    g.font = f; g.direction = 'ltr'; g.textAlign = 'left'; let y = y0 + 7 + n; S.L.forEach(L => { let X = X0 - L.reduce((s, v) => s + v[2] + S.sp, -S.sp) / 2; L.forEach(([v, i, m]) => { g.fillStyle = D.hot && D.hot.has(i) ? D.hl : '#f3f3fa'; g.fillText(v, X, y); X += m + S.sp; }); y += n * 1.3; }); }
  g.restore();
}
const fonts = () => Promise.all([document.fonts.load('700 40px Amiri', 'سمعت'), document.fonts.load('500 30px Inter', 'Aö'), document.fonts.load('600 30px Inter', 'Aö'), document.fonts.load('400 40px "Amiri Quran"', 'ٱلعسر')]).then(() => CACHE.clear(), () => {});
const names = q => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, v[0]]));
return {pal, layer, text, parts, wrap, fonts, LH, names: names(PN)};
})();
