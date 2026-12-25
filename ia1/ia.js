// Busca por imagem no próprio aparelho: compara a foto com os 1.025 Pokémon.
// Modelo: SigLIP base (Google, Apache 2.0), parte de visão, versão ONNX de 8 bits.
// vetores.bin: 1.025 x 768 bytes (int8), soma dos vetores do desenho oficial e do modelo 3D.
// Arquivos desta pasta ficam em cache fixo: se algum mudar, crie outra pasta (ia2) e ajuste sw.js e index.html.
import * as ort from './ort.wasm.bundle.min.mjs';
const MODELO = 'https://huggingface.co/Xenova/siglip-base-patch16-224/resolve/4649052661e53c7000355844105f8a1792088239/onnx/vision_model_quantized.onnx';
const SHA = 'ef14a954f3d57e1806666432bd9785004c1dc27100aa260eee0cb0f10a5de058';
const TOTAL = 99499129, N = 1025, D = 768, T = 224;
const RECORTES = [0.8, 0.6, 0.42, 0.32];
ort.env.wasm.wasmPaths = new URL('./', import.meta.url).href;
ort.env.wasm.numThreads = 1;

let pronto = null;
const abrir = () => caches.open('pokedex-ia');

async function baixar() {
  const c = await abrir();
  if (!(await c.match('modelo'))) {
    const r = await fetch(MODELO);
    if (!r.ok) throw new Error('rede');
    const buf = new Uint8Array(TOTAL), l = r.body.getReader();
    let n = 0, pct = -1;
    for (;;) {
      const { done, value } = await l.read();
      if (done) break;
      if (n + value.length > TOTAL) throw new Error('arquivo');
      buf.set(value, n); n += value.length;
      const p = Math.floor(n / TOTAL * 100);
      if (p !== pct) postMessage({ tipo: 'progresso', pct: pct = p });
    }
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (n !== TOTAL || h !== SHA) throw new Error('arquivo');
    await c.addAll(['ia.js', 'ort.wasm.bundle.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm', 'vetores.bin'].map(f => new URL(f, import.meta.url).href));
    await c.put('modelo', new Response(buf));
  }
}

const preparar = () => pronto ??= (async () => {
  const m = await (await abrir()).match('modelo');
  if (!m) throw new Error('sem modelo');
  const v = await fetch(new URL('vetores.bin', import.meta.url));
  if (!v.ok) throw new Error('vetores');
  const vet = new Int8Array(await v.arrayBuffer());
  const s = await ort.InferenceSession.create(new Uint8Array(await m.arrayBuffer()), { executionProviders: ['wasm'] });
  return { s, vet };
})().catch(e => { pronto = null; throw e; });

async function buscar(foto) {
  let bm;
  try { bm = await createImageBitmap(foto); } catch { throw new Error('imagem'); }
  const { s, vet } = await preparar();
  const cv = new OffscreenCanvas(T, T), x = cv.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  const nota = new Float32Array(N).fill(-Infinity);
  for (const k of RECORTES) {
    const l = Math.min(bm.width, bm.height) * k;
    x.fillStyle = '#fff'; x.fillRect(0, 0, T, T);
    x.drawImage(bm, (bm.width - l) / 2, (bm.height - l) / 2, l, l, 0, 0, T, T);
    const px = x.getImageData(0, 0, T, T).data, e = new Float32Array(3 * T * T);
    for (let i = 0; i < T * T; i++) for (let c = 0; c < 3; c++) e[c * T * T + i] = px[i * 4 + c] / 127.5 - 1;
    const q = (await s.run({ pixel_values: new ort.Tensor('float32', e, [1, 3, T, T]) }, ['pooler_output'])).pooler_output.data;
    const norma = Math.hypot(...q);
    for (let p = 0; p < N; p++) {
      let z = 0;
      for (let j = 0; j < D; j++) z += q[j] * vet[p * D + j];
      nota[p] = Math.max(nota[p], z / norma);
    }
  }
  bm.close();
  return [...nota.keys()].sort((a, b) => nota[b] - nota[a]).slice(0, 6).map(i => i + 1);
}

const acoes = { baixar, preparar: async () => { await preparar(); }, buscar: d => buscar(d.foto) };
onmessage = async ({ data }) => {
  try { postMessage({ tipo: 'ok', id: data.id, valor: await acoes[data.acao](data) }); }
  catch (e) { postMessage({ tipo: 'erro', id: data.id, erro: String(e?.message || e) }); }
};
