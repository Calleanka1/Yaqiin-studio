// Yaqiin Studio – writes down your own speech in the background (free, on the phone; nothing is sent anywhere). It only listens, it never makes a voice.
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
T.env.allowLocalModels = false;
let p = null, name = '';
// Which language is spoken? The model's own first guess, among the languages the app has. → [[language, certainty], …], the surest first
async function tongue(audio, among) {
  const G = p.model.generation_config.lang_to_id, code = {swedish: 'sv', arabic: 'ar', english: 'en'}, {input_features} = await p.processor(audio.length > 480000 ? audio.slice(0, 480000) : audio), out = await p.model({input_features, decoder_input_ids: new T.Tensor('int64', new BigInt64Array([BigInt(p.model.generation_config.decoder_start_token_id)]), [1, 1])});
  const d = out.logits.data, v = among.map(l => Number(d[G['<|' + code[l] + '|>']])), m = Math.max(...v), e = v.map(x => Math.exp(x - m)), t = e.reduce((a, b) => a + b, 0); return among.map((l, i) => [l, e[i] / t]).sort((a, b) => b[1] - a[1]);
}
self.onmessage = async ({data: m}) => {
  try {
    if (!p || name !== m.model) { name = m.model; const files = {};
      p = await T.pipeline('automatic-speech-recognition', m.model, {device: 'wasm', dtype: 'q8', progress_callback: e => { if (e.status === 'progress' && e.total) { files[e.file] = [e.loaded, e.total]; const v = Object.values(files); self.postMessage({p: v.reduce((a, x) => a + x[0], 0) / Math.max(1, v.reduce((a, x) => a + x[1], 0))}); } }}); }
    self.postMessage({listen: 1}); const {among, ...opts} = m.opts; let langs = null; if (opts.language === 'auto') { langs = await tongue(m.audio, among); opts.language = langs[0][0]; }
    const r = await p(m.audio, opts); self.postMessage({text: r.text, chunks: r.chunks || [], lang: opts.language, langs});
  } catch (e) { p = null; self.postMessage({error: String(e && e.message || e)}); }
};
