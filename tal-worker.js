// Yaqiin Studio – writes down your own speech in the background (free, on the phone; nothing is sent anywhere). It only listens, it never makes a voice.
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
T.env.allowLocalModels = false;
if (self.crossOriginIsolated && typeof SharedArrayBuffer === 'function') try { T.env.backends.onnx.wasm.numThreads = Math.max(1, Math.min(4, navigator.hardwareConcurrency || 1)); } catch (e) {}      // several cores, where the phone allows it
// Moroccan Darija: the model lies with the app, in parts of 45 MB that are put together again here
const DAR = {'onnx/encoder_model_quantized.onnx': [2, 92214341], 'onnx/decoder_model_merged_quantized.onnx': [4, 155040675]}, net = self.fetch.bind(self);
self.fetch = async (u, o) => {
  const m = String(u && u.url || u).match(/yaqiin\/darija\/resolve\/[^/]+\/([^?]+)/); if (!m) return net(u, o); const at = q => new URL('modell/darija/' + q, self.location.href).href, D = DAR[m[1]]; if (!D) return net(at(m[1]));
  const f = m[1].replace('onnx/', ''); let i = 0, rd = null; const next = async () => { for (let k = 0; ; k++) try { const r = await net(at(f + '.' + i)); if (!r.ok) throw new Error('modell ' + r.status); return r.body.getReader(); } catch (e) { if (k > 1) throw e; await new Promise(z => setTimeout(z, 1500)); } };
  rd = await next(); return new Response(new ReadableStream({async pull(c) { for (;;) { const {done, value} = await rd.read(); if (!done) return c.enqueue(value); if (++i >= D[0]) return c.close(); rd = await next(); } }}), {status: 200, headers: {'content-type': 'application/octet-stream', 'content-length': String(D[1])}});
};
let p = null, name = '';
// Which language is spoken? The model's own first guess, among the languages the app has. → [[language, certainty], …], the surest first
async function tongue(audio, among) {
  const G = p.model.generation_config.lang_to_id, code = {swedish: 'sv', arabic: 'ar', english: 'en'}, {input_features} = await p.processor(audio.length > 480000 ? audio.slice(0, 480000) : audio), out = await p.model({input_features, decoder_input_ids: new T.Tensor('int64', new BigInt64Array([BigInt(p.model.generation_config.decoder_start_token_id)]), [1, 1])});
  const d = out.logits.data, v = among.map(l => Number(d[G['<|' + code[l] + '|>']])), m = Math.max(...v), e = v.map(x => Math.exp(x - m)), t = e.reduce((a, b) => a + b, 0); return among.map((l, i) => [l, e[i] / t]).sort((a, b) => b[1] - a[1]);
}
self.onmessage = async ({data: m}) => {
  try {
    if (!p || name !== m.model) { if (p) { const old = p; p = null; try { await old.dispose(); } catch (e) {} } name = m.model; const files = {};      // one model at a time in the memory of the phone
     
      p = await T.pipeline('automatic-speech-recognition', m.model, {device: 'wasm', dtype: 'q8', progress_callback: e => { if (e.status === 'progress' && e.total) { files[e.file] = [e.loaded, e.total]; const v = Object.values(files); self.postMessage({p: v.reduce((a, x) => a + x[0], 0) / Math.max(1, v.reduce((a, x) => a + x[1], 0))}); } }}); }
    self.postMessage({listen: 1}); const {among, ...opts} = m.opts; let langs = null; if (opts.language === 'auto') { langs = await tongue(m.audio, among); opts.language = langs[0][0]; }
    const r = await p(m.audio, opts); self.postMessage({text: r.text, chunks: r.chunks || [], lang: opts.language, langs});
  } catch (e) { p = null; self.postMessage({error: String(e && e.message || e)}); }
};
