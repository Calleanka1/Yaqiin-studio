// Yaqiin Studio – writes down your own speech in the background (free, on the phone; nothing is sent anywhere). It only listens, it never makes a voice.
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
T.env.allowLocalModels = false;
let p = null, name = '';
self.onmessage = async ({data: m}) => {
  try {
    if (!p || name !== m.model) { name = m.model; const files = {};
      p = await T.pipeline('automatic-speech-recognition', m.model, {device: 'wasm', dtype: 'q8', progress_callback: e => { if (e.status === 'progress' && e.total) { files[e.file] = [e.loaded, e.total]; const v = Object.values(files); self.postMessage({p: v.reduce((a, x) => a + x[0], 0) / Math.max(1, v.reduce((a, x) => a + x[1], 0))}); } }}); }
    self.postMessage({listen: 1}); const r = await p(m.audio, m.opts); self.postMessage({text: r.text, chunks: r.chunks || []});
  } catch (e) { p = null; self.postMessage({error: String(e && e.message || e)}); }
};
