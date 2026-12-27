/* REPLAY: o que não depende do jogo. Gravar o vídeo da tela, baixar, compartilhar e guardar jogadas no navegador.
   A fita, a câmera e os botões do reprodutor moram em jogo.js. */
const JOGO = 'queimado', FORMATO = 1; export const MAX_REPLAYS = 20;

/* ---------- vídeo ---------- */
const FORMATOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const formatoVideo = () => typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : FORMATOS.find(f => MediaRecorder.isTypeSupported(f)) || '';
const nomeArquivo = tipo => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${JOGO}-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.${tipo.includes('mp4') ? 'mp4' : 'webm'}`; };
/* tela: o canvas do jogo. som: { ctx, saida } ou nada. enfeita(c, L, A) desenha por cima.
   Chame quadro() logo depois de desenhar a cena, na mesma função. pronto devolve o arquivo, ou null se cancelou ou falhou */
export function gravaVideo({ tela, som, enfeita }) {
  const tipo = formatoVideo(); if (!tipo) return null;
  const e = Math.min(1, 1280 / Math.max(tela.width, tela.height)), par = n => Math.max(2, Math.round(n * e / 2) * 2), c = document.createElement('canvas'); c.width = par(tela.width); c.height = par(tela.height);
  const x = c.getContext('2d', { alpha: false }), fluxo = c.captureStream(30), partes = []; let ponte = null, base = null, vale = true, fechou = false, fim = false, g = null, ok;
  if (som) {
    ponte = som.ctx.createMediaStreamDestination(); som.saida.connect(ponte); fluxo.addTrack(ponte.stream.getAudioTracks()[0]);
    /* som contínuo que ninguém ouve: sem ele o navegador não grava o silêncio e os sons podem sair fora de hora */
    base = som.ctx.createConstantSource(); const g0 = som.ctx.createGain(); g0.gain.value = .0001; base.connect(g0).connect(ponte); base.start();
  }
  const pronto = new Promise(r => { ok = r; }), sai = () => { if (document.hidden) V.cancela(); };
  const arruma = () => { if (fechou) return; fechou = true; document.removeEventListener('visibilitychange', sai); if (ponte) { som.saida.disconnect(ponte); base.stop(); } fluxo.getTracks().forEach(t => t.stop()); const b = vale && partes.length ? new Blob(partes, { type: tipo.split(';')[0] }) : null; ok(b?.size ? new File([b], nomeArquivo(tipo), { type: b.type }) : null); };
  const V = {
    pronto, quadro() { x.drawImage(tela, 0, 0, c.width, c.height); enfeita?.(x, c.width, c.height); },
    /* espera um pouco para guardar o último quadro */
    termina() { if (fim) return; fim = true; setTimeout(() => { if (g.state !== 'inactive') g.stop(); }, 250); },
    cancela() { vale = false; if (g && g.state !== 'inactive') g.stop(); else arruma(); }
  };
  try { g = new MediaRecorder(fluxo, { mimeType: tipo, videoBitsPerSecond: 7e6 }); g.ondataavailable = q => { if (q.data.size) partes.push(q.data); }; g.onstop = arruma; g.onerror = () => { vale = false; arruma(); }; V.quadro(); g.start(500); } catch { vale = false; arruma(); return null; }
  document.addEventListener('visibilitychange', sai); return V;
}
export function salvaArquivo(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
export const podeCompartilhar = f => { try { return !!navigator.canShare?.({ files: [f] }); } catch { return false; } };
export const compartilha = f => navigator.share({ files: [f] }).catch(() => {});

/* ---------- jogadas guardadas no navegador ---------- */
const banco = () => new Promise((ok, nao) => { const p = indexedDB.open(`${JOGO}-replays`, 1); p.onupgradeneeded = () => { p.result.createObjectStore('lista', { keyPath: 'id' }); p.result.createObjectStore('fitas'); }; p.onsuccess = () => ok(p.result); p.onerror = p.onblocked = () => nao(p.error || new Error('ocupado')); });
async function noBanco(modo, faz) { const b = await banco(); try { return await new Promise((ok, nao) => { const t = b.transaction(['lista', 'fitas'], modo), q = faz(t.objectStore('lista'), t.objectStore('fitas')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => nao(t.error); }); } finally { b.close(); } }
const passaPor = (dados, F) => new Response(new Blob([dados]).stream().pipeThrough(F)).arrayBuffer();
export const listaReplays = async () => { try { return (await noBanco('readonly', l => l.getAll())).sort((a, b) => b.quando - a.quando).map(r => ({ ...r, abre: r.formato === FORMATO })); } catch { return []; } };
/* l: a jogada; as fotos já são textos JSON. Devolve 'ok', 'cheio' ou 'erro' */
export async function guardaReplay(l, cena) {
  try {
    if ((await noBanco('readonly', x => x.count())) >= MAX_REPLAYS) return 'cheio'; const { f, marcas, ...resto } = l, t = `{"f":[${f.join()}],"marcas":${JSON.stringify(marcas)}}`, zip = typeof CompressionStream !== 'undefined', fita = zip ? await passaPor(t, new CompressionStream('gzip')) : t, id = `${l.quando}-${Math.random().toString(36).slice(2, 8)}`;
    await noBanco('readwrite', (a, b) => { a.put({ ...resto, id, formato: FORMATO, segundos: f.length / l.hz, cena, zip }); b.put(fita, id); }); return 'ok';
  } catch { return 'erro'; }
}
/* devolve a jogada com as fotos, ou null se não abre mais */
export async function pegaReplay(item) {
  try {
    if (item.formato !== FORMATO) return null; const q = await noBanco('readonly', (a, b) => b.get(item.id)), d = JSON.parse(item.zip ? new TextDecoder().decode(await passaPor(q, new DecompressionStream('gzip'))) : q);
    return Array.isArray(d.f) && d.f.length > item.bate + 1 && d.f.every(s => s?.js?.length === 8 && s.b) ? { ...item, F: d.f, marcas: d.marcas } : null;
  } catch { return null; }
}
export const apagaReplay = id => noBanco('readwrite', (a, b) => { a.delete(id); b.delete(id); }).then(() => true, () => false);
