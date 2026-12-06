// Yaqiin Studio – AI verse recognition in a background thread, so the app stays usable while it listens.
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1';
T.env.allowLocalModels = false;
let p = null;
self.onmessage = async ({data: m}) => {
  try {
    if (m.type === 'load') {
      if (!p) p = T.pipeline('automatic-speech-recognition', m.model, {device: 'wasm', dtype: m.dtype,
        progress_callback: e => { if (e.status === 'progress' && e.total) self.postMessage({type: 'progress', file: e.file, loaded: e.loaded, total: e.total}); }});
      await p; self.postMessage({id: m.id});
    } else { const r = await (await p)(m.audio, m.opts); self.postMessage({id: m.id, text: r.text}); }
  } catch (e) { p = null; self.postMessage({id: m.id, error: String(e && e.message || e)}); }
};
