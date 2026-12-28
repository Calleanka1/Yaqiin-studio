// Yaqiin Studio – after listening: Arabic words that the phone misheard are compared with the hadith books and written as they stand there.
// Nothing is added and nothing is taken away: only a word that was heard, and that is almost the word of the book in the same place, is changed. Every change is shown.
// The books: kallor/, from github.com/fawazahmed0/hadith-api (public domain), without vowel signs; fetched only when Arabic is written down.
window.RATT = (() => {
const BOOKS = [['kallor/bukhari.json', 'Sahih al-Bukhari', 'bukhari'], ['kallor/muslim.json', 'Sahih Muslim', 'muslim']];
const strip = t => String(t || '').normalize('NFC').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200c-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/ٱ/g, 'ا').replace(/["“”«»\-–]/g, ' ');
const nrm = t => strip(t).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤ]/g, 'و').replace(/ئ/g, 'ي').replace(/[^\u0621-\u064A ]/g, '').replace(/ء/g, '');
const ed = (a, b) => { let p = Array.from({length: b.length + 1}, (_, j) => j); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; };
let DB = null;
async function load() { if (DB) return DB; const D = [], R = await Promise.allSettled(BOOKS.map(async ([f, n, u]) => { const r = await fetch(f); if (!r.ok) throw new Error('bok ' + r.status); (await r.json()).forEach(([no, t]) => D.push({n, u, no, t, k: ' ' + nrm(t).replace(/ +/g, ' ').trim() + ' '})); })); if (!D.length) throw new Error('inga böcker'); if (R.every(q => q.status === 'fulfilled')) DB = D; return D; }
// phrases that every hadith has, for the words before the hadith itself
const SAY = ['رضي الله عنه', 'رضي الله عنها', 'رضي الله عنهما', 'رضي الله عنهم', 'صلى الله عليه وسلم', 'روى البخاري', 'رواه البخاري', 'روى مسلم', 'رواه مسلم', 'رواه البخاري ومسلم', 'روى البخاري ومسلم', 'رسول الله', 'اللهم إني أعوذ بك', 'أبي هريرة', 'أنس بن مالك', 'عبد الله بن عمر', 'عبد الله بن عباس', 'عبد الله بن مسعود', 'عبد الله بن عمرو', 'أبي سعيد الخدري', 'جابر بن عبد الله', 'عمر بن الخطاب', 'علي بن أبي طالب', 'عثمان بن عفان', 'أبي بكر الصديق', 'أبي موسى الأشعري', 'معاذ بن جبل', 'أبي ذر الغفاري', 'أبي الدرداء', 'سهل بن سعد', 'النعمان بن بشير', 'عائشة أم المؤمنين', 'أبي أيوب الأنصاري', 'حذيفة بن اليمان', 'البراء بن عازب', 'زيد بن ثابت', 'سعد بن أبي وقاص', 'أسامة بن زيد', 'تميم الداري', 'أبو داود', 'أبو داود والترمذي', 'الترمذي', 'النسائي', 'ابن ماجه'].map(t => ({w: t.split(' '), k: nrm(t).replace(/ /g, '')}));
function put(W, i, n, words, fix) {                    // n heard words → the words of the book, in the same stretch of time
  const a = W.slice(i, i + n), s = a[0].s, e = a[n - 1].e, L = words.map(w => Math.max(1, nrm(w).length)), T = L.reduce((x, y) => x + y, 0), old = a.map(q => q.w).join(' '), now = words.join(' '); let c = 0;
  if (nrm(old).replace(/ /g, '') !== nrm(now).replace(/ /g, '')) { const A = a.map(q => q.w), B = [...words], eq = (x, y) => nrm(x) === nrm(y); while (A.length > 1 && B.length > 1 && eq(A[0], B[0])) { A.shift(); B.shift(); } while (A.length > 1 && B.length > 1 && eq(A[A.length - 1], B[B.length - 1])) { A.pop(); B.pop(); } fix.push([A, B].map(q => q.join(' ').replace(/[،؛,.:؟?!]+$/, ''))); }
  const N = words.length === n ? words.map((w, j) => ({...a[j], w})) : words.map((w, j) => { const q = {w, s: s + (e - s) * c / T}; c += L[j]; q.e = s + (e - s) * c / T; return q; }); W.splice(i, n, ...N);
}
function phrases(W, fix) {                                  // the surest place first, so that a word beside the phrase is never taken with it
  const C = []; for (let i = 0; i < W.length; i++) for (const q of SAY) for (let n = Math.max(1, q.w.length - 1); n <= q.w.length + 1 && i + n <= W.length; n++) { const h = W.slice(i, i + n).map(x => nrm(x.w)).join(''); if (Math.abs(h.length - q.k.length) > 3) continue; const d = ed(h, q.k), r = d / q.k.length; if (r <= 0.23 && d <= 3) C.push({i, n, q, r}); }
  C.sort((a, b) => a.r - b.r || b.q.k.length - a.q.k.length); const took = new Set(), L = []; for (const c of C) { let free = true; for (let k = c.i; k < c.i + c.n; k++) if (took.has(k)) free = false; if (!free) continue; for (let k = c.i; k < c.i + c.n; k++) took.add(k); L.push(c); }
  L.sort((a, b) => b.i - a.i).forEach(({i, n, q}) => { const last = W[i + n - 1].w.match(/[،؛,.:؟?!]+$/), w = [...q.w]; if (last) w[w.length - 1] += last[0]; put(W, i, n, w, fix); });
}
// Words often said in reminders that the phone hears in pieces. Changed only when something was heard that is no word in the books.
const OFTA = ['ولو أذنبت ألف مرة', 'ولو أذنبت مليون مرة', 'ولو أذنبت', 'شاربا للخمر', 'الذنوب جميعا', 'إن سرعة الاستغفار', 'سرعة الاستغفار', 'الاستغفار', 'توبة الكذابين', 'أستغفر الله العظيم', 'سبحان الله وبحمده', 'لا حول ولا قوة إلا بالله', 'توكلت على الله', 'إن شاء الله', 'الحمد لله رب العالمين', 'يوم القيامة', 'بسم الله الرحمن الرحيم'].map(q => ({w: q.split(' '), k: nrm(q).replace(/ /g, '')}));
let VOC = null; const vocab = D => { if (VOC) return VOC; const n = new Map(); D.forEach(h => h.k.split(' ').forEach(w => w && n.set(w, (n.get(w) || 0) + 1))); return VOC = new Set([...n].filter(q => q[1] > 2).map(q => q[0])); };
function often(W, fix, D) {
  const V = vocab(D), C = []; for (let i = 0; i < W.length; i++) for (const q of OFTA) for (let n = 1; n <= q.w.length + 1 && i + n <= W.length; n++) { const T = W.slice(i, i + n).map(x => nrm(x.w)), h = T.join(''); if (h === q.k || Math.abs(h.length - q.k.length) > 3 || T.every(w => V.has(w)) || W.slice(i, i + n - 1).some(x => /[.!?؟]$/.test(x.w))) continue; const d = ed(h, q.k); if (d <= 3 && d / q.k.length <= 0.23) C.push({i, n, q, r: d / q.k.length}); }
  C.sort((a, b) => b.q.k.length - a.q.k.length || a.r - b.r); const took = new Set(), L = []; for (const c of C) { let free = true; for (let k = c.i; k < c.i + c.n; k++) if (took.has(k)) free = false; if (!free) continue; for (let k = c.i; k < c.i + c.n; k++) took.add(k); L.push(c); }
  L.sort((a, b) => b.i - a.i).forEach(({i, n, q}) => { const last = W[i + n - 1].w.match(/[،؛,.:؟?!]+$/), w = [...q.w]; if (last) w[w.length - 1] += last[0]; put(W, i, n, w, fix); });
}
// Is it only a mishearing? Not when the book has another small word in front (و، ف، ب، ل), and not when more than two letters differ.
const near = (a, b) => { const x = a.map(nrm).join(''), y = b.map(nrm).join(''); if (x === y) return true; if (PLAIN.has(x)) return false; const [s, l] = x.length < y.length ? [x, y] : [y, x]; if (l.length - s.length === 1 && l.endsWith(s) && /^[وفبلك]/.test(l)) return false; const d = ed(x, y); return d <= 2 && d / l.length <= 0.4; };
const PLAIN = new Set('رسول الله صلي عليه وسلم قال قالت يقول عن رضي عنه عنها عنهما النبي ان كان بن ابي ابو عبد البخاري مسلم روي رواه'.split(' '));
function align(W, h) {                                      // heard words along the text of the book: groups of 1–2 words against 1–2 words
  const S = strip(h.t.replace(/((?:قال|يقول|قالت|تقول)) ?:? ?["“«]/g, '$1: ')).replace(/ +([،؛,.:؟?!])/g, '$1').split(/\s+/).filter(w => nrm(w)), H = W.map(q => nrm(q.w)), K = S.map(nrm), n = H.length, m = K.length, C = Array.from({length: n + 1}, () => new Float32Array(m + 1).fill(1e9)), B = Array.from({length: n + 1}, () => new Array(m + 1).fill(null)); C[0].fill(0);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const c = C[i][j]; if (c > 1e8) continue; const go = (a, b, v, t) => { if (c + v < C[i + a][j + b] - 1e-6) { C[i + a][j + b] = c + v; B[i + a][j + b] = [a, b, t]; } }; if (i < n) go(1, 0, 1); if (j < m && i > 0 && i < n) go(0, 1, 0.8);
    for (const [a, b] of [[1, 1], [1, 2], [2, 1], [2, 2]]) { if (i + a > n || j + b > m) continue; const x = H.slice(i, i + a).join(''), y = K.slice(j, j + b).join(''), L = Math.max(x.length, y.length); if (Math.abs(x.length - y.length) > L * 0.45) continue; const r = x === y ? 0 : ed(x, y) / L; if (r <= 0.42) go(a, b, r * 2.2 + (a + b > 2 ? 0.06 : 0), r); } }
  let j = 0; for (let q = 1; q <= m; q++) if (C[n][q] < C[n][j]) j = q; const G = []; let cost = C[n][j]; for (let i = n; i > 0;) { const b = B[i][j]; if (!b) break; i -= b[0]; j -= b[1]; if (b[2] != null) G.unshift({i, n: b[0], w: S.slice(j, j + b[1]), r: b[2]}); }
  return {G, cost, hit: G.reduce((x, g) => x + (g.r < 0.01 ? g.n : 0), 0), own: G.reduce((x, g) => x + (g.r < 0.01 && !PLAIN.has(nrm(g.w.join(''))) ? 1 : 0), 0), h};
}
// ---- verses that are recited in the middle of a talk are written exactly as they stand in the Quran (Tanzil, kallor/koran.json) ----
let KO = null; async function koran() {
  if (KO) return KO; const r = await fetch('kallor/koran.json'); if (!r.ok) throw new Error('koran ' + r.status); const T = [], ix = new Map();
  (await r.json()).forEach(([s, a, t]) => { let w = t.split(/\s+/).filter(q => nrm(q)); if (a === 1 && s !== 1 && s !== 9) w = w.slice(4); w.forEach((q, i) => T.push({q, k: nrm(q), s, a, i})); });
  for (let i = 0; i + 1 < T.length; i++) { if (T[i + 1].s !== T[i].s) continue; const k = T[i].k + ' ' + T[i + 1].k, L = ix.get(k); if (L) L.push(i); else ix.set(k, [i]); } return KO = {T, ix}; }
async function verses(W, fix) {                            // → [{ref, words}], W changed in place; a word of a verse gets q: its number
  const {T, ix} = await koran(), H = W.map(q => nrm(q.w)), n = W.length, out = [], like = (a, b) => a === b || a.length > 2 && b.length > 2 && ed(a, b) <= 2 && ed(a, b) / Math.max(a.length, b.length) <= 0.4; let i = 0;
  while (i < n - 1) { let best = null; for (const p of (ix.get(H[i] + ' ' + H[i + 1]) || []).slice(0, 400)) {
      let a = i, b = i + 2, x = p, y = p + 2, hit = 2; const s = T[p].s; while (b < n && y < T.length && T[y].s === s && like(H[b], T[y].k) && !(H[b] !== T[y].k && b + 1 < n && !(y + 1 < T.length && like(H[b + 1], T[y + 1].k)))) { if (H[b] === T[y].k) hit++; b++; y++; }
      while (a > 0 && W[a - 1].q == null && x > 0 && T[x - 1].s === s && like(H[a - 1], T[x - 1].k) && !(H[a - 1] !== T[x - 1].k && !(a > 1 && x > 1 && like(H[a - 2], T[x - 2].k)))) { a--; x--; if (H[a] === T[x].k) hit++; }
      if (!best || hit > best.hit || hit === best.hit && b - a > best.b - best.a) best = {a, b, x, y, hit}; }
    if (best && best.b - best.a >= 4 && best.hit >= Math.max(4, (best.b - best.a) * 0.6) && T.slice(best.x, best.y).map(q => q.k).join('').length >= 15) { const no = out.length, t0 = T[best.x], t1 = T[best.y - 1]; for (let j = best.a; j < best.b; j++) { const t = T[best.x + j - best.a], old = W[j].w; if (H[j] !== t.k) fix.push([old.replace(/[،؛,.:؟?!]+$/, ''), t.q]); W[j].w = t.q; W[j].q = no; } out.push({ref: t0.s + ':' + t0.a + (t1.a !== t0.a ? '–' + t1.a : ''), words: T.slice(best.x, best.y).map(q => q.k)}); i = best.b; } else i++; }
  return out; }
// W: [{w, s, e}] is changed in place. Returns {src, url, fix: [[heard, written]]}
async function run(W) {
  const fix = []; phrases(W, fix); let src = '', url = '', off = false;
  try { const D = await load(); often(W, fix, D); const H = W.map(q => nrm(q.w)), two = new Set(); for (let i = 0; i + 2 < H.length; i++) two.add(' ' + H.slice(i, i + 3).join(' ') + ' '); const T = [...two], R = [];
    if (W.length >= 5 && W.length < 900) for (const h of D) { let c = 0; for (const s of T) if (h.k.includes(s)) c++; if (c > 1) R.push([c, h]); }
    R.sort((a, b) => b[0] - a[0] || a[1].k.length - b[1].k.length); const A = R.slice(0, 8).map(q => align(W, q[1])).sort((a, b) => a.cost - b.cost), q = A[0];
    if (q && q.own >= 4 && q.hit >= Math.max(5, W.length * 0.45)) { const ok = q.G.map((g, k) => g.r < 0.01 || (g.n === g.w.length ? g.w.every((w, z) => near([W[g.i + z].w], [w])) : near(W.slice(g.i, g.i + g.n).map(x => x.w), g.w)) && [k - 3, k - 2, k - 1, k + 1, k + 2, k + 3].filter(z => q.G[z] && q.G[z].r < 0.01 && Math.abs(q.G[z].i - g.i) < 5).length >= 2); for (let k = q.G.length - 1; k >= 0; k--) if (ok[k]) put(W, q.G[k].i, q.G[k].n, q.G[k].w.map(w => w.replace(/رضى/, 'رضي')), fix); src = q.h.n + ' ' + q.h.no; url = 'https://sunnah.com/' + q.h.u + ':' + q.h.no; } }
  catch (e) { off = true; }
  let kor = []; if (!src) try { kor = await verses(W, fix); } catch (e) {}
  return {src, url, fix, off, kor};
}
// Which of the books has this hadith? Nothing is changed. → ['Sahih al-Bukhari', 'Sahih Muslim'], one of them or none: most of the words must stand there, in the same order
async function where(text) {
  const W = strip(text).split(/\s+/).filter(w => nrm(w)).map((w, i) => ({w, s: i, e: i + 1})), H = W.map(q => nrm(q.w)); if (W.length < 5 || W.length > 600) return []; const D = await load(), T = [...new Set(H.slice(2).map((_, i) => ' ' + H.slice(i, i + 3).join(' ') + ' '))], best = {};
  for (const [, n] of BOOKS) { const R = []; for (const h of D) { if (h.n !== n) continue; let c = 0; for (const s of T) if (h.k.includes(s)) c++; if (c > 1) R.push([c, h]); } R.sort((a, b) => b[0] - a[0] || a[1].k.length - b[1].k.length); const q = R.slice(0, 4).map(r => align(W, r[1])).sort((a, b) => b.hit - a.hit || a.cost - b.cost)[0]; if (q && q.own >= 4 && q.hit >= W.length * 0.65) best[n] = q.hit; }
  const m = Math.max(0, ...Object.values(best)); return BOOKS.map(b => b[1]).filter(n => best[n] >= m * 0.92 && best[n] > 0);
}
return {run, where, nrm};
})();
