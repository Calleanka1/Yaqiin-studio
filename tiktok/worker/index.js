// Yaqiin TikTok-tjänst (Cloudflare Worker)
// - Inloggning med TikTok (Login Kit) och lagring av nycklar i KV
// - Visar konto, statistik och kön för Yaqiin-sidan
// - Tar emot ägarens godkännande per inlägg (sekretess och interaktion väljs av ägaren)
// - Publicerar godkända inlägg på rätt tid med Direct Post och väljer omslagsruta
//
// Miljö: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET (hemliga), KV-bindning TOK.

const API = 'https://open.tiktokapis.com/v2';
const SITE = 'https://calleanka1.github.io';
const REDIRECT = 'https://calleanka1.github.io/Yaqiin-studio/tiktok.html';
const QUEUE = 'https://api.github.com/repos/Calleanka1/Yaqiin-studio/contents/queue.json?ref=media';
const SCOPES = 'user.info.basic,user.info.stats,video.list,video.upload,video.publish';
const MB = 1024 * 1024;

const cors = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Vary': 'Origin' };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', ...cors } });
const rnd = () => [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
const kget = async (env, k) => JSON.parse((await env.TOK.get(k)) || 'null');
const kput = (env, k, v, o) => env.TOK.put(k, JSON.stringify(v), o);

async function logg(env, msg) {
  const l = (await kget(env, 'log')) || [];
  l.unshift({ t: new Date().toISOString(), msg: String(msg).slice(0, 400) });
  await kput(env, 'log', l.slice(0, 60));
}

async function tokenCall(env, form) {
  const r = await fetch(API + '/oauth/token/', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'cache-control': 'no-cache' },
    body: new URLSearchParams({ client_key: env.TIKTOK_CLIENT_KEY, client_secret: env.TIKTOK_CLIENT_SECRET, ...form })
  });
  const d = await r.json();
  if (!d.access_token) throw new Error('token: ' + (d.error_description || d.error || r.status));
  return { access: d.access_token, refresh: d.refresh_token, open_id: d.open_id, scope: d.scope, exp: Date.now() + (d.expires_in - 300) * 1000, rexp: Date.now() + d.refresh_expires_in * 1000 };
}

async function access(env) {
  let t = await kget(env, 'tok');
  if (!t) throw new Error('inte inloggad');
  if (Date.now() > t.exp) {
    const n = await tokenCall(env, { grant_type: 'refresh_token', refresh_token: t.refresh });
    t = { ...t, ...n };
    await kput(env, 'tok', t);
  }
  return t.access;
}

async function tt(env, path, body, method = 'POST') {
  const r = await fetch(API + path, {
    method, headers: { authorization: 'Bearer ' + (await access(env)), 'content-type': 'application/json; charset=UTF-8' },
    body: body ? JSON.stringify(body) : undefined
  });
  const d = await r.json().catch(() => ({}));
  if (d.error && d.error.code && d.error.code !== 'ok') throw new Error(path + ': ' + d.error.code + ' ' + (d.error.message || ''));
  return d.data || {};
}

async function auth(env, req) {
  const s = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const sess = await kget(env, 'sess');
  return s && sess && sess.includes(s);
}

async function queue() {
  const r = await fetch(QUEUE, { headers: { accept: 'application/vnd.github.raw+json', 'user-agent': 'yaqiin-tiktok' }, cf: { cacheTtl: 0 } });
  if (r.ok) return (await r.json()).posts || [];
  const r2 = await fetch('https://raw.githubusercontent.com/Calleanka1/Yaqiin-studio/media/queue.json?t=' + Date.now(), { cf: { cacheTtl: 0 } });
  if (!r2.ok) throw new Error('kön: GitHub ' + r.status + '/' + r2.status);
  return (await r2.json()).posts || [];
}

// ---------- Publicering ----------
async function publish(env, p, val) {
  const ci = await tt(env, '/post/publish/creator_info/query/', {});
  if (!(ci.privacy_level_options || []).includes(val.privacy)) throw new Error('sekretessvalet finns inte längre för kontot: ' + val.privacy);
  if (p.pull) {
    const init = await tt(env, '/post/publish/video/init/', {
      post_info: {
        title: (val.caption || p.caption).slice(0, 2200), privacy_level: val.privacy, disable_comment: !val.comment, disable_duet: !val.duet, disable_stitch: !val.stitch,
        video_cover_timestamp_ms: p.cover_ms ?? 0, brand_content_toggle: !!val.brand_content, brand_organic_toggle: !!val.brand_organic
      },
      source_info: { source: 'PULL_FROM_URL', video_url: p.pull }
    });
    await logg(env, `${p.id}: TikTok hämtar själv från ${p.pull}`);
    return init.publish_id;
  }
  const head = await fetch(p.video, { method: 'HEAD', redirect: 'follow' });
  const size = Number(head.headers.get('content-length')) || p.size;
  if (!size) throw new Error('okänd filstorlek');
  const chunk = size <= 64 * MB ? size : 10 * MB, count = size <= 64 * MB ? 1 : Math.floor(size / chunk);
  const init = await tt(env, '/post/publish/video/init/', {
    post_info: {
      title: (val.caption || p.caption).slice(0, 2200), privacy_level: val.privacy, disable_comment: !val.comment, disable_duet: !val.duet, disable_stitch: !val.stitch,
      video_cover_timestamp_ms: p.cover_ms ?? 0, brand_content_toggle: !!val.brand_content, brand_organic_toggle: !!val.brand_organic
    },
    source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunk, total_chunk_count: count }
  });
  for (let i = 0; i < count; i++) {
    const a = i * chunk, b = i === count - 1 ? size - 1 : a + chunk - 1, len = b - a + 1;
    const src = await fetch(p.video, { headers: { range: `bytes=${a}-${b}` }, redirect: 'follow' });
    if (!src.ok) throw new Error('kunde inte hämta videon: ' + src.status);
    const fs = new FixedLengthStream(len);
    src.body.pipeTo(fs.writable);
    const up = await fetch(init.upload_url, { method: 'PUT', headers: { 'content-type': 'video/mp4', 'content-range': `bytes ${a}-${b}/${size}` }, body: fs.readable });
    const ut = (await up.text()).slice(0, 200);
    await logg(env, `${p.id}: del ${i + 1}/${count} (${len} byte, källa ${src.status}) → TikTok ${up.status} ${ut}`);
    if (!up.ok && up.status !== 206 && up.status !== 201) throw new Error('uppladdning del ' + (i + 1) + ': ' + up.status + ' ' + ut);
  }
  return init.publish_id;
}

async function tick(env) {
  const hb = { t: new Date().toISOString() };
  try { await tick2(env, hb); } catch (e) { hb.error = String(e.message || e); await logg(env, 'körning: ' + hb.error); }
  await kput(env, 'hb', hb);
}

async function tick2(env, hb) {
  if (!(await kget(env, 'tok'))) { hb.note = 'inte inloggad'; return; }
  const now = Date.now();
  const q = await queue(); hb.queue = q.length;
  for (const p of q) {
    const st = (await kget(env, 'st:' + p.id)) || {};
    try {
      if (st.publish_id && !['PUBLISH_COMPLETE', 'FAILED'].includes(st.status)) {
        const s = await tt(env, '/post/publish/status/fetch/', { publish_id: st.publish_id });
        st.status = s.status; st.fail = s.fail_reason || ''; st.bytes = s.uploaded_bytes ?? st.bytes;
        if (s.publicaly_available_post_id && s.publicaly_available_post_id.length) st.post_id = String(s.publicaly_available_post_id[0]);
        await kput(env, 'st:' + p.id, st);
        if (s.status === 'FAILED') await logg(env, `${p.id}: misslyckades hos TikTok: ${s.fail_reason}`);
        continue;
      }
      if (st.publish_id || st.status === 'ERROR') continue;
      const val = await kget(env, 'ok:' + p.id);
      if (!val || new Date(p.at).getTime() > now) continue;
      if (now - new Date(p.at).getTime() > 6 * 3600e3) { st.status = 'MISSED'; await kput(env, 'st:' + p.id, st); await logg(env, `${p.id}: för sent, publiceras inte`); continue; }
      st.status = 'UPLOADING'; await kput(env, 'st:' + p.id, st);
      st.publish_id = await publish(env, p, val); st.status = 'SENT'; st.sent = new Date().toISOString();
      await kput(env, 'st:' + p.id, st);
      await logg(env, `${p.id}: skickad till TikTok`);
    } catch (e) {
      st.tries = (st.tries || 0) + 1; st.status = st.tries >= 3 ? 'ERROR' : 'RETRY'; st.fail = String(e.message || e);
      if (st.status === 'RETRY') delete st.publish_id;
      await kput(env, 'st:' + p.id, st);
      await logg(env, `${p.id}: ${st.fail}`);
    }
  }
}

// ---------- Webb ----------
async function handle(req, env) {
  const u = new URL(req.url), path = u.pathname;
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  if (path === '/login') {
    const state = rnd();
    await kput(env, 'state:' + state, 1, { expirationTtl: 600 });
    const a = new URL('https://www.tiktok.com/v2/auth/authorize/');
    a.search = new URLSearchParams({ client_key: env.TIKTOK_CLIENT_KEY, scope: SCOPES, response_type: 'code', redirect_uri: REDIRECT, state }).toString();
    return Response.redirect(a.toString(), 302);
  }

  if (path === '/callback' && req.method === 'POST') {
    const { code, state } = await req.json();
    if (!state || !(await env.TOK.get('state:' + state))) return json({ error: 'Inloggningen har gått ut. Försök igen.' }, 400);
    await env.TOK.delete('state:' + state);
    const t = await tokenCall(env, { grant_type: 'authorization_code', code, redirect_uri: REDIRECT });
    const owner = await env.TOK.get('owner');
    if (owner && owner !== t.open_id) return json({ error: 'Det här är inte ägarens TikTok-konto.' }, 403);
    if (!owner) await env.TOK.put('owner', t.open_id);
    await kput(env, 'tok', t);
    const s = rnd(), sess = ((await kget(env, 'sess')) || []).slice(-4);
    sess.push(s); await kput(env, 'sess', sess);
    await logg(env, 'inloggad med TikTok');
    return json({ session: s });
  }

  if (path === '/health') {
    const q = await queue(), sum = {};
    for (const p of q) sum[p.id] = { approved: !!(await env.TOK.get('ok:' + p.id)), ...(({ status, fail, bytes, sent }) => ({ status: status || null, fail: fail || null, bytes, sent }))((await kget(env, 'st:' + p.id)) || {}) };
    sum.log = ((await kget(env, 'log')) || []).slice(0, 8).map(l => l.t.slice(11, 19) + ' ' + l.msg);
    return json({ ok: true, connected: !!(await env.TOK.get('tok')), lastRun: await kget(env, 'hb'), posts: sum });
  }
  if (path === '/media') {
    // Söker videoklipp hos Pexels och Pixabay med nycklarna som ligger hemligt i tjänsten.
    const src = u.searchParams.get('src') || 'pexels', q = u.searchParams.get('q') || '', page = u.searchParams.get('page') || '1', ori = u.searchParams.get('orientation') || '';
    if (!q) return json({ error: 'q saknas' }, 400);
    const out = [];
    if (src === 'pexels') {
      if (!env.PEXELS_API_KEY) return json({ error: 'PEXELS_API_KEY saknas' }, 500);
      const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=40&page=${page}${ori ? '&orientation=' + ori : ''}`, { headers: { Authorization: env.PEXELS_API_KEY } });
      if (!r.ok) return json({ error: 'pexels ' + r.status }, 502);
      for (const v of (await r.json()).videos || []) {
        const files = (v.video_files || []).filter(x => x.link && x.width).sort((a, b) => b.width * b.height - a.width * a.height);
        const best = files.find(x => Math.min(x.width, x.height) <= 1080) || files[0], small = files[files.length - 1];
        out.push({ id: 'px' + v.id, page: v.url, dur: v.duration, w: best && best.width, h: best && best.height, url: best && best.link, preview: small && small.link, thumb: v.image });
      }
    } else if (src === 'pixabay') {
      if (!env.PIXABAY_API_KEY) return json({ error: 'PIXABAY_API_KEY saknas' }, 500);
      const r = await fetch(`https://pixabay.com/api/videos/?key=${env.PIXABAY_API_KEY}&q=${encodeURIComponent(q)}&per_page=50&page=${page}&safesearch=true`);
      if (!r.ok) return json({ error: 'pixabay ' + r.status }, 502);
      for (const v of (await r.json()).hits || []) {
        const V = v.videos || {}, best = (V.large && V.large.url) ? V.large : V.medium;
        out.push({ id: 'pb' + v.id, page: v.pageURL, tags: v.tags, dur: v.duration, w: best && best.width, h: best && best.height, url: best && best.url, preview: (V.tiny || V.small || {}).url, thumb: (V.tiny || {}).thumbnail });
      }
    } else return json({ error: 'src ska vara pexels eller pixabay' }, 400);
    return json({ src, q, count: out.length, videos: out });
  }
  if (path === '/run' && req.method === 'POST') { await tick(env); return json(await kget(env, 'hb')); }

  if (!(await auth(env, req))) return json({ error: 'logga in' }, 401);

  if (path === '/status') {
    const out = {};
    const safe = async (k, fn) => { try { out[k] = await fn(); } catch (e) { (out.errors = out.errors || []).push(String(e.message || e)); } };
    await safe('user', async () => (await tt(env, '/user/info/?fields=open_id,avatar_url,display_name,follower_count,following_count,likes_count,video_count', null, 'GET')).user);
    await safe('creator', () => tt(env, '/post/publish/creator_info/query/', {}));
    await safe('videos', async () => (await tt(env, '/video/list/?fields=id,title,cover_image_url,share_url,view_count,like_count,comment_count,share_count,create_time', { max_count: 20 })).videos || []);
    if (out.errors) out.error = out.errors.join(' · ');
    const t = await kget(env, 'tok'); out.scope = t && t.scope;
    out.log = ((await kget(env, 'log')) || []).slice(0, 15);
    return json(out);
  }

  if (path === '/queue') {
    const q = await queue();
    for (const p of q) { p.ok = await kget(env, 'ok:' + p.id); p.st = await kget(env, 'st:' + p.id); }
    return json({ posts: q });
  }

  if (path === '/approve' && req.method === 'POST') {
    const b = await req.json();
    const p = (await queue()).find(x => x.id === b.id);
    if (!p) return json({ error: 'okänt inlägg' }, 404);
    const st = await kget(env, 'st:' + p.id);
    if (st && st.publish_id) return json({ error: 'redan skickat' }, 409);
    if (b.undo) { await env.TOK.delete('ok:' + p.id); await logg(env, `${p.id}: godkännande ångrat`); return json({ ok: true }); }
    const ci = await tt(env, '/post/publish/creator_info/query/', {});
    if (p.seconds && ci.max_video_post_duration_sec && p.seconds > ci.max_video_post_duration_sec) return json({ error: 'videon är längre än kontot får publicera' }, 400);
    if (!(ci.privacy_level_options || []).includes(b.privacy)) return json({ error: 'välj vem som får se videon' }, 400);
    if (!b.music) return json({ error: 'godkänn TikToks musikvillkor' }, 400);
    if (b.brand_content && b.privacy === 'SELF_ONLY') return json({ error: 'reklamsamarbeten kan inte vara privata' }, 400);
    const val = { caption: String(b.caption || p.caption).slice(0, 2200), brand_content: !!b.brand_content, brand_organic: !!b.brand_organic, privacy: b.privacy, comment: !!b.comment && !ci.comment_disabled, duet: !!b.duet && !ci.duet_disabled, stitch: !!b.stitch && !ci.stitch_disabled, at: new Date().toISOString() };
    await kput(env, 'ok:' + p.id, val);
    if (st && st.status === 'ERROR') await env.TOK.delete('st:' + p.id);
    await logg(env, `${p.id}: godkänd (${val.privacy})`);
    return json({ ok: true });
  }

  if (path === '/logout' && req.method === 'POST') {
    await env.TOK.delete('tok'); await env.TOK.delete('sess');
    await logg(env, 'utloggad');
    return json({ ok: true });
  }

  return json({ error: 'finns inte' }, 404);
}

export default {
  async fetch(req, env) {
    try { return await handle(req, env); } catch (e) { return json({ error: String(e.message || e) }, 500); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(tick(env)); }
};
