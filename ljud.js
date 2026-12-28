// Yaqiin Studio – small sounds when the scenes change. Every sound is made here, out of noise and water-like pitches: nothing is fetched, nothing is borrowed.
// Sounds of nature and of things only: no instruments, no bells, no voices. Never over the Quran.
window.LJUD = (() => {
const NAMES = {svisch: 'Svisch', droppe: 'Vattendroppe', splash: 'Splash', bubbla: 'Bubbla', blad: 'Blad vänds', penna: 'Penna skriver', regn: 'Regn', vind: 'Vind', vag: 'Våg', sten: 'Tung sten', duns: 'Duns', kedja: 'Kedja', tick: 'Klocka tickar', sand: 'Sand rinner', hjarta: 'Hjärtslag', eld: 'Eld', faglar: 'Fåglar', dorr: 'Dörr', mynt: 'Mynt', steg: 'Steg'};
const SEC = {svisch: 0.7, droppe: 0.7, splash: 1.2, bubbla: 0.5, blad: 0.7, penna: 1.1, regn: 1.8, vind: 1.7, vag: 1.8, sten: 1, duns: 0.6, kedja: 0.9, tick: 1.2, sand: 1.3, hjarta: 1.2, eld: 1.4, faglar: 1.2, dorr: 0.8, mynt: 0.8, steg: 1.1};
function make(sr, name) {                                   // → Float32Array, one channel, at most about 0.9
  const N = Math.ceil(sr * (SEC[name] || 0.7)), o = new Float32Array(N); let s = 7 + name.length * 13 + name.charCodeAt(0); const R = () => (s = (s * 16807) % 2147483647) / 2147483647, TP = 2 * Math.PI;
  // noise through a filter whose middle moves: f(q), width, loudness a(q); q runs 0 → 1
  const noise = (t0, d, f, Q, a) => { let l = 0, b = 0; const i0 = Math.floor(t0 * sr), n = Math.floor(d * sr); for (let i = 0; i < n && i0 + i < N; i++) { const q = i / n, w = 2 * Math.sin(Math.PI * Math.min(0.16, f(q) / sr)), x = R() * 2 - 1; l += w * b; const h = x - l - b / Q; b += w * h; if (i0 + i >= 0) o[i0 + i] += b * a(q); } };
  const tone = (t0, d, f, a) => { let p = 0; const i0 = Math.floor(t0 * sr), n = Math.floor(d * sr); for (let i = 0; i < n && i0 + i < N; i++) { const q = i / n; p += TP * f(q) / sr; o[i0 + i] += Math.sin(p) * a(q); } };
  const bump = (q, p = 0.35) => q < p ? Math.sin(q / p * Math.PI / 2) ** 2 : Math.cos((q - p) / (1 - p) * Math.PI / 2) ** 2, dec = (q, k = 5) => Math.min(1, q * 60) * Math.exp(-k * q) * (1 - q);
  const drop = (t, f, v, d = 0.13) => tone(t, d, q => f * (1 + 1.3 * q * q), q => v * dec(q, 4)), knock = (t, f, v, d = 0.28) => { tone(t, d, q => f * (1 - 0.45 * q), q => v * dec(q, 5)); noise(t, 0.05, () => f * 6, 0.8, q => v * 0.5 * (1 - q)); };
  if (name === 'svisch') noise(0, 0.7, q => 350 + 1900 * bump(q, 0.45), 1.6, q => 0.5 * bump(q, 0.45));
  if (name === 'droppe') { drop(0.02, 620, 0.6); drop(0.17, 900, 0.3, 0.1); drop(0.33, 700, 0.12, 0.1); }
  if (name === 'splash') { noise(0, 0.9, q => 2600 - 1700 * q, 0.8, q => 0.5 * dec(q, 5)); noise(0.03, 0.35, () => 500, 1, q => 0.5 * dec(q, 5)); for (let i = 0; i < 9; i++) drop(0.12 + 0.75 * R() ** 1.3, 450 + 900 * R(), 0.26 * (1 - i / 12), 0.09); }
  if (name === 'bubbla') { tone(0.01, 0.09, q => 260 + 620 * q * q, q => 0.7 * bump(q, 0.3)); tone(0.17, 0.07, q => 380 + 760 * q * q, q => 0.4 * bump(q, 0.3)); tone(0.29, 0.06, q => 320 + 700 * q * q, q => 0.22 * bump(q, 0.3)); }
  if (name === 'blad') { noise(0, 0.34, q => 2400 + 2600 * q, 0.9, q => 0.36 * bump(q, 0.6) * (0.6 + 0.4 * R())); noise(0.3, 0.3, q => 4200 - 2400 * q, 0.9, q => 0.5 * dec(q, 5)); }
  if (name === 'penna') for (let i = 0; i < 7; i++) noise(0.03 + i * 0.145, 0.07 + 0.06 * R(), q => 3300 + 900 * Math.sin(q * 9 + i), 1.4, q => (0.16 + 0.1 * R()) * bump(q, 0.4));
  if (name === 'regn') { noise(0, 1.8, () => 5200, 0.6, q => 0.13 * bump(q, 0.3)); noise(0, 1.8, () => 1500, 0.6, q => 0.07 * bump(q, 0.3)); for (let i = 0; i < 26; i++) drop(1.6 * R(), 1100 + 1600 * R(), 0.07 * R() + 0.02, 0.035); }
  if (name === 'vind') noise(0, 1.7, q => 330 + 260 * Math.sin(q * 5.5) ** 2, 2.6, q => 0.42 * bump(q, 0.5));
  if (name === 'vag') { noise(0, 1.8, q => 380 + 900 * bump(q, 0.5), 0.8, q => 0.42 * bump(q, 0.5)); noise(0.7, 1.1, () => 3600, 0.6, q => 0.12 * bump(q, 0.25)); }
  if (name === 'sten') { noise(0, 0.8, q => 150 + 90 * Math.sin(q * 40), 1.2, q => 0.9 * bump(q, 0.4) * (0.55 + 0.45 * Math.sin(q * 70) ** 2)); knock(0.72, 82, 0.7); }
  if (name === 'duns') knock(0.01, 95, 0.9, 0.4);
  if (name === 'kedja') for (let i = 0; i < 7; i++) { const t = 0.02 + i * 0.1 + 0.03 * R(), v = 0.2 * (1 - i / 9); for (const f of [2137, 3391, 4703, 5879]) tone(t, 0.06, () => f * (0.94 + 0.12 * R() * 0.02 + i * 0.012), q => v * 0.4 * dec(q, 9)); noise(t, 0.03, () => 3800, 1, q => v * (1 - q)); }
  if (name === 'tick') for (let i = 0; i < 3; i++) { noise(0.03 + i * 0.4, 0.03, () => i % 2 ? 2300 : 3000, 3, q => 0.8 * dec(q, 6)); tone(0.03 + i * 0.4, 0.03, () => i % 2 ? 900 : 1200, q => 0.2 * dec(q, 6)); }
  if (name === 'sand') noise(0, 1.3, () => 6000, 0.7, q => 0.2 * bump(q, 0.3) * (0.7 + 0.3 * R()));
  if (name === 'hjarta') for (const t of [0.02, 0.62]) { knock(t, 66, 0.8, 0.2); knock(t + 0.19, 54, 0.55, 0.2); }
  if (name === 'eld') { noise(0, 1.4, () => 420, 0.8, q => 0.16 * bump(q, 0.4)); for (let i = 0; i < 20; i++) noise(1.25 * R(), 0.012 + 0.012 * R(), () => 1800 + 2600 * R(), 2, q => 0.4 * R() * (1 - q)); }
  if (name === 'faglar') for (const [t, f] of [[0.02, 3100], [0.15, 3500], [0.27, 3000], [0.66, 2700], [0.78, 3300]]) tone(t, 0.09, q => f + 700 * Math.sin(q * 3.14) + 160 * Math.sin(q * 30), q => 0.16 * bump(q, 0.4));
  if (name === 'dorr') { noise(0, 0.45, q => 420 + 260 * Math.sin(q * 26), 7, q => 0.26 * bump(q, 0.6)); knock(0.47, 105, 0.8, 0.28); }
  if (name === 'mynt') for (let i = 0; i < 5; i++) { const t = 0.02 + i * 0.1 + 0.04 * R(); for (const f of [4210, 5630, 7310]) tone(t, 0.1, () => f * (1 + 0.02 * i), q => 0.1 * (1 - i / 7) * dec(q, 7)); }
  if (name === 'steg') for (let i = 0; i < 3; i++) { knock(0.02 + i * 0.36, 120, 0.35, 0.12); noise(0.05 + i * 0.36, 0.12, () => 1300, 0.8, q => 0.14 * dec(q, 5)); }
  let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.abs(o[i])); const k = m ? 0.85 / m : 1, tail = Math.min(N, Math.floor(sr * 0.03)); for (let i = 0; i < N; i++) o[i] *= k * Math.min(1, i / (sr * 0.002)) * Math.min(1, (N - i) / tail); return o;
}
// what is heard with each scene; everything else gets the soft swish
const HEAR = {hbok: 'penna', rullen: 'blad', black: 'penna', bibliotek: 'blad', brunnby: 'droppe', lagereld: 'eld', spar: 'steg', lyktor: 'svisch', gardslykta: 'vind', palmmoske: 'vind', medina: 'vind', tjanst: 'splash', wudu: 'splash', djur: 'droppe', falt: 'droppe', strand: 'vag', bat: 'vag', oro: 'bubbla', oro_natt: 'tick', oro_bat: 'vag', oro_regn: 'regn', sorg: 'droppe', sorg_2: 'regn', sorg_3: 'svisch', orkar: 'sten', orkar_2: 'steg', orkar_3: 'sten', lat: 'svisch', lat_2: 'faglar', lat_3: 'sand', snal: 'mynt', snal_2: 'kedja', snal_3: 'regn', feg: 'vind', feg_2: 'droppe', feg_3: 'vind', skuldb: 'duns', skuldb_2: 'kedja', skuldb_3: 'blad', fortryck: 'duns', fortryck_2: 'sten', fortryck_3: 'bubbla', skydd: 'vind', storm: 'regn', regn: 'regn', fonster: 'regn', vind: 'vind', hjarta: 'hjarta', visk_dorr: 'dorr', viskning: 'vind', visk_hj: 'hjarta', skvaller: 'bubbla', avund: 'eld', varning: 'eld', skatt: 'mynt', marknad: 'mynt', oken: 'steg', kamel: 'steg', dadel: 'faglar', tid: 'tick', port: 'dorr', granne: 'dorr', borda: 'steg', berg: 'steg', far: 'steg', grav: 'vind'};
const LOUD = {svisch: 0.8, regn: 0.9, vind: 0.9, vag: 0.9, sand: 0.7, tick: 0.55, kedja: 0.6, mynt: 0.55, blad: 0.7, penna: 0.5, faglar: 0.55, eld: 0.8};
const QUIET = /^(salat|jamaat|koran|tak|dhikr|kaba|moske|larare)$/;                 // prayer and Quran stay silent
// the storyboard → [{t, s, v}]. mode 'mjuk': only the swish; 'scen': the sound of the scene
function plan(B, mode, quran) { const L = []; let last = null; B.forEach((q, i) => { const p = B[i - 1]; if (p && p.v === q.v && p.a0 === q.a0) return; if (quran && quran(q)) return; if (QUIET.test(q.v)) return; const s = mode === 'mjuk' ? 'svisch' : /^b_/.test(q.v) ? 'blad' : HEAR[q.v] || 'svisch'; if (last && last.s === s && q.a - last.t < 2.5) return; L.push(last = {t: Math.max(0, q.a - (s === 'svisch' ? 0.3 : 0.1)), s, v: LOUD[s] || 1}); }); return L; }
const C = new Map(); const get = (c, s) => { const k = c.sampleRate + s; if (!C.has(k)) { const d = make(c.sampleRate, s), b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); C.set(k, b); } return C.get(k); };
return {NAMES, SEC, make, plan, get, HEAR};
})();
