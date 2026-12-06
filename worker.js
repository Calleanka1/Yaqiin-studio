// Yaqiin Studio – Cloudflare Worker (gratis)
// Gör tre saker:
//   /pexels?q=...   söker videoklipp hos Pexels (din nyckel stannar här, syns aldrig i appen)
//   /pixabay?q=...  söker videoklipp hos Pixabay
//   /media?url=...  hämtar video/ljud från godkända sajter och lägger på CORS så att appen får spela in dem
// Lägg in nycklarna som "Secrets" i Cloudflare: PEXELS_KEY och PIXABAY_KEY.
// Valfritt: ALLOWED_ORIGIN = adressen till din app (t.ex. https://dittnamn.github.io) så att ingen annan kan använda din Worker.

const MEDIA_HOSTS = [
  'videos.pexels.com', 'player.vimeo.com', 'vod-progressive.akamaized.net', 'images.pexels.com',
  'cdn.pixabay.com', 'pixabay.com',
  'everyayah.com', 'www.everyayah.com', 'cdn.islamic.network', 'server8.mp3quran.net',
];

function cors(env, req) {
  const origin = req.headers.get('Origin') || '*';
  const allowed = env.ALLOWED_ORIGIN ? env.ALLOWED_ORIGIN.split(',').map(s => s.trim()) : null;
  return {
    'Access-Control-Allow-Origin': allowed ? (allowed.includes(origin) ? origin : allowed[0]) : '*',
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
      duration: v.duration, author: v.user || 'Pixabay', page: v.pageURL};
  }).filter(Boolean);
  return json({results}, 200, {...h, 'Cache-Control': 'public, max-age=3600'});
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
    try {
      switch (url.pathname.replace(/\/$/, '')) {
        case '/ping': return json({ok: true, pexels: !!env.PEXELS_KEY, pixabay: !!env.PIXABAY_KEY}, 200, h);
        case '/pexels': return await pexels(url, env, h);
        case '/pixabay': return await pixabay(url, env, h);
        case '/media': return await media(url, req, h);
        default: return json({ok: true, info: 'Yaqiin Studio proxy. Använd /ping, /pexels, /pixabay eller /media.'}, 200, h);
      }
    } catch (e) {
      return json({error: String(e && e.message || e)}, 500, h);
    }
  },
};
