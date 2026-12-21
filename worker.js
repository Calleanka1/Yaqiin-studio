// Yaqiin Studio – Cloudflare Worker (gratis)
// Gör tre saker:
//   /pexels?q=...   söker videoklipp hos Pexels (din nyckel stannar här, syns aldrig i appen)
//   /pixabay?q=...  söker videoklipp hos Pixabay
//   /youtube?q=...&days=7  de mest visade YouTube Shorts (för fliken Idéer), plus vilka hashtaggar de använder
//   /media?url=...  hämtar video/ljud från godkända sajter och lägger på CORS så att appen får spela in dem
// Lägg in nycklarna som "Secrets" i Cloudflare: PEXELS_KEY, PIXABAY_KEY och YOUTUBE_KEY.
// Rekommenderat: ALLOWED_ORIGIN = adressen till din app, t.ex. https://yaqiin-studio.pages.dev
//   Flera adresser skiljs med komma. En stjärna fungerar för förhandsversioner: https://*.yaqiin-studio.pages.dev
//   När den är satt svarar Workern bara på anrop från de adresserna; alla andra får "Inte tillåtet" (403).

const MEDIA_HOSTS = [
  'videos.pexels.com', 'player.vimeo.com', 'vod-progressive.akamaized.net', 'images.pexels.com',
  'cdn.pixabay.com', 'pixabay.com',
  'everyayah.com', 'www.everyayah.com', 'cdn.islamic.network', 'mp3quran.net',
  'qurancdn.com', 'quranicaudio.com',   // Quran.com: ordtider (api.qurancdn.com) och ljud (download.quranicaudio.com)
];

function allowedList(env) { return env.ALLOWED_ORIGIN ? env.ALLOWED_ORIGIN.split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean) : null; }
// Where the call comes from: the Origin header, or failing that the origin part of Referer (audio and video tags often send only Referer)
function callerOrigin(req) {
  const o = req.headers.get('Origin'); if (o && o !== 'null') return o;
  try { return new URL(req.headers.get('Referer')).origin; } catch (e) { return ''; }
}
function originOk(allowed, origin) {
  return !!origin && allowed.some(a => a === origin || (a.includes('*') && new RegExp('^' + a.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+') + '$').test(origin)));
}
function cors(env, req) {
  const origin = callerOrigin(req) || '*';
  const allowed = allowedList(env);
  return {
    'Access-Control-Allow-Origin': allowed ? (originOk(allowed, origin) ? origin : allowed[0]) : '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, Content-Type',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
    'Vary': 'Origin',
  };
}
const json = (data, status, headers) => new Response(JSON.stringify(data), {status: status || 200, headers: {...headers, 'Content-Type': 'application/json'}});

function pickPexelsFile(files, orientation) {
  const vids = files.filter(f => f.file_type === 'video/mp4' && f.link);
  const target = 1080;
  const score = f => { const short = Math.min(f.width || 0, f.height || 0); return Math.abs(short - target) + (short > target ? 200 : 0); };
  vids.sort((a, b) => score(a) - score(b));
  return vids[0];
}

async function pexels(url, env, h) {
  if (!env.PEXELS_KEY) return json({error: 'PEXELS_KEY saknas i din Worker.'}, 400, h);
  const q = url.searchParams.get('q') || 'nature', page = url.searchParams.get('page') || '1';
  const orientation = url.searchParams.get('orientation') || 'portrait';
  const api = `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=18&page=${page}&orientation=${orientation}&size=medium`;
  const r = await fetch(api, {headers: {Authorization: env.PEXELS_KEY}});
  if (!r.ok) return json({error: 'Pexels svarade ' + r.status}, 502, h);
  const j = await r.json();
  const results = (j.videos || []).map(v => {
    const f = pickPexelsFile(v.video_files || [], orientation);
    return f && {id: 'px' + v.id, src: 'Pexels', thumb: v.image, url: f.link, w: f.width, h: f.height, duration: v.duration,
      author: (v.user && v.user.name) || 'Pexels', page: v.url};
  }).filter(Boolean);
  return json({results}, 200, {...h, 'Cache-Control': 'public, max-age=3600'});
}

async function pixabay(url, env, h) {
  if (!env.PIXABAY_KEY) return json({error: 'PIXABAY_KEY saknas i din Worker.'}, 400, h);
  const q = url.searchParams.get('q') || 'nature', page = url.searchParams.get('page') || '1';
  const api = `https://pixabay.com/api/videos/?key=${env.PIXABAY_KEY}&q=${encodeURIComponent(q)}&per_page=18&page=${page}&safesearch=true`;
  const r = await fetch(api);
  if (!r.ok) return json({error: 'Pixabay svarade ' + r.status}, 502, h);
  const j = await r.json();
  const results = (j.hits || []).map(v => {
    const s = v.videos || {}, f = s.large && s.large.url ? s.large : s.medium && s.medium.url ? s.medium : s.small;
    if (!f || !f.url) return null;
    return {id: 'pb' + v.id, src: 'Pixabay', thumb: f.thumbnail || (s.small && s.small.thumbnail) || '', url: f.url, w: f.width, h: f.height,
      duration: v.duration, author: v.user || 'Pixabay', page: v.pageURL, tags: v.tags || ''};
  }).filter(Boolean);
  return json({results}, 200, {...h, 'Cache-Control': 'public, max-age=3600'});
}

// YouTube: one search costs 100 of the free 10 000 daily units, so results are cached for 6 hours.
async function youtube(url, env, h) {
  if (!env.YOUTUBE_KEY) return json({error: 'YOUTUBE_KEY saknas i din Worker.'}, 400, h);
  const q = (url.searchParams.get('q') || 'quran recitation').slice(0, 80), days = Math.max(1, Math.min(365, +url.searchParams.get('days') || 7));
  const cache = caches.default, ck = new Request(`https://yaqiin-cache.invalid/yt?q=${encodeURIComponent(q.toLowerCase())}&d=${days}`);
  const hit = await cache.match(ck);
  if (hit) return new Response(await hit.text(), {status: 200, headers: {...h, 'Content-Type': 'application/json'}});
  const after = new Date(Date.now() - days * 864e5).toISOString();
  const s = await fetch(`https://www.googleapis.com/youtube/v3/search?part=id&type=video&videoDuration=short&order=viewCount&maxResults=30&publishedAfter=${after}&q=${encodeURIComponent(q)}&key=${env.YOUTUBE_KEY}`);
  if (!s.ok) { const t = await s.text(); return json({error: 'YouTube svarade ' + s.status + (/quota/i.test(t) ? ' – dagens sökningar är slut, prova igen i morgon.' : '')}, 502, h); }
  const ids = ((await s.json()).items || []).map(i => i.id && i.id.videoId).filter(Boolean);
  if (!ids.length) return json({results: [], tags: [], at: Date.now()}, 200, h);
  const v = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.join(',')}&key=${env.YOUTUBE_KEY}`);
  if (!v.ok) return json({error: 'YouTube svarade ' + v.status}, 502, h);
  const items = (await v.json()).items || [], cnt = {};
  const results = items.map(x => {
    const sn = x.snippet || {}, th = sn.thumbnails || {}, st = x.statistics || {};
    const tags = new Set(((sn.title || '') + ' ' + (sn.description || '')).match(/#[\p{L}\p{N}_]+/gu) || []);
    const views = +st.viewCount || 0;
    tags.forEach(t => { const k = t.toLowerCase(); cnt[k] = cnt[k] || {t, n: 0, v: 0}; cnt[k].n++; cnt[k].v += views; });
    return {id: x.id, title: sn.title, channel: sn.channelTitle, published: sn.publishedAt, views, likes: +st.likeCount || 0,
      thumb: (th.high || th.medium || th.default || {}).url, url: 'https://www.youtube.com/shorts/' + x.id};
  }).sort((a, b) => b.views - a.views);
  const tags = Object.values(cnt).filter(x => x.n >= 2 || results.length < 6).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, 30);
  const body = JSON.stringify({results, tags, at: Date.now()});
  await cache.put(ck, new Response(body, {headers: {'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=21600'}}));
  return new Response(body, {status: 200, headers: {...h, 'Content-Type': 'application/json'}});
}

async function media(url, req, h) {
  let target;
  try { target = new URL(url.searchParams.get('url')); } catch (e) { return json({error: 'Ogiltig adress'}, 400, h); }
  if (target.protocol !== 'https:' && target.hostname !== 'everyayah.com') return json({error: 'Bara https'}, 400, h);
  if (!MEDIA_HOSTS.some(d => target.hostname === d || target.hostname.endsWith('.' + d))) return json({error: 'Sajten är inte tillåten: ' + target.hostname}, 403, h);
  const fwd = new Headers();
  const range = req.headers.get('Range'); if (range) fwd.set('Range', range);
  const r = await fetch(target.toString(), {headers: fwd, cf: {cacheEverything: true, cacheTtl: 86400}});
  const out = new Headers(h);
  for (const k of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges', 'Last-Modified', 'ETag']) { const v = r.headers.get(k); if (v) out.set(k, v); }
  out.set('Cache-Control', 'public, max-age=86400');
  return new Response(r.body, {status: r.status, headers: out});
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: h});
    if (req.method !== 'GET' && req.method !== 'HEAD') return json({error: 'Endast GET'}, 405, h);
    const allowed = allowedList(env), path = url.pathname.replace(/\/$/, '');
    if (allowed && path !== '/ping' && !originOk(allowed, callerOrigin(req))) return json({error: 'Inte tillåtet. Den här Workern används bara av sin egen app.'}, 403, h);
    try {
      switch (url.pathname.replace(/\/$/, '')) {
        case '/ping': return json({ok: true, pexels: !!env.PEXELS_KEY, pixabay: !!env.PIXABAY_KEY, youtube: !!env.YOUTUBE_KEY}, 200, h);
        case '/pexels': return await pexels(url, env, h);
        case '/pixabay': return await pixabay(url, env, h);
        case '/youtube': return await youtube(url, env, h);
        case '/media': return await media(url, req, h);
        default: return json({ok: true, info: 'Yaqiin Studio proxy. Använd /ping, /pexels, /pixabay, /youtube eller /media.'}, 200, h);
      }
    } catch (e) {
      return json({error: String(e && e.message || e)}, 500, h);
    }
  },
};
