/* REDE: liga os aparelhos direto um no outro (WebRTC, pela biblioteca PeerJS, que está em js/lib).
   Quem abre a sala é o "dono"; entram nela celulares virando controle e jogadores online. O servidor público do PeerJS só apresenta os dois lados.
   As mensagens são JSON pequenos: { t: tipo, ... }. */
const PREFIXO = 'queimado27-'; let lib = null;
const biblioteca = () => lib ||= new Promise((ok, nao) => { if (globalThis.Peer) return ok(); const s = document.createElement('script'); s.src = new URL('lib/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = () => { lib = null; nao(new Error('biblioteca')); }; document.head.append(s); });
export const sorteia = () => String(Math.floor(Math.random() * 90000) + 10000);
const prazo = (p, ms) => Promise.race([p, new Promise((_, nao) => setTimeout(() => nao(new Error('tempo')), ms))]);

/* para testar num computador só: ?canal=1 troca a internet por abas do mesmo navegador */
const local = () => globalThis.__canal || new URLSearchParams(location.search).has('canal');
function abaDono(cod, h) { const c = new BroadcastChannel(PREFIXO + cod), eu = 'dono'; c.onmessage = ({ data: d }) => { if (d.para !== eu) return; if (d.tipo === 'oi') { c.postMessage({ para: d.de, tipo: 'ola' }); h.entrou(d.de, d.dados); } else if (d.tipo === 'tchau') h.saiu(d.de); else h.chegou(d.de, d.m); }; return { codigo: cod, manda: (id, m) => c.postMessage({ para: id, m }), expulsa: id => c.postMessage({ para: id, tipo: 'tchau' }), fecha: () => c.close() }; }
function abaVisita(cod, dados, h) { const c = new BroadcastChannel(PREFIXO + cod), eu = 'v' + Math.random().toString(36).slice(2); return new Promise((ok, nao) => { const t = setTimeout(() => { c.close(); nao(new Error('sala')); }, 2500); c.onmessage = ({ data: d }) => { if (d.para !== eu) return; if (d.tipo === 'ola') { clearTimeout(t); ok({ manda: m => c.postMessage({ para: 'dono', de: eu, m }), fecha: () => { c.postMessage({ para: 'dono', de: eu, tipo: 'tchau' }); c.close(); } }); } else if (d.tipo === 'tchau') h.caiu(); else h.chegou(d.m); }; c.postMessage({ para: 'dono', de: eu, tipo: 'oi', dados }); addEventListener('pagehide', () => c.postMessage({ para: 'dono', de: eu, tipo: 'tchau' })); }); }

/* h: { entrou(id, dados), chegou(id, msg), saiu(id) } */
export async function abreSala(h, cod = sorteia(), vez = 0) {
  if (local()) return abaDono(cod, h); await prazo(biblioteca(), 12000); const peer = new Peer(PREFIXO + cod), linhas = new Map();
  try { await prazo(new Promise((ok, nao) => { peer.on('open', ok); peer.on('error', nao); }), 12000); } catch (e) { peer.destroy(); if (e.type === 'unavailable-id' && vez < 4) return abreSala(h, sorteia(), vez + 1); throw e; }
  peer.on('connection', c => { const vive = () => { if (linhas.delete(c.peer)) h.saiu(c.peer); }; c.on('open', () => { linhas.set(c.peer, c); h.entrou(c.peer, c.metadata || {}); }); c.on('data', m => h.chegou(c.peer, m)); c.on('close', vive); c.on('error', vive); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') vive(); }); });
  peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch {} }, 1500); }); peer.on('error', e => console.warn('rede', e.type));
  /* quadro de jogo é descartável: se a fila encheu, pula em vez de atrasar */
  return { codigo: cod, manda: (id, m, folga) => { const c = linhas.get(id); if (!c?.open || folga && (c.dataChannel?.bufferedAmount || 0) > 40000) return; c.send(m); }, expulsa: id => linhas.get(id)?.close(), fecha: () => peer.destroy() };
}
/* h: { chegou(msg), caiu() } */
export async function entraNaSala(cod, dados, h) {
  if (local()) return abaVisita(cod, dados, h); await prazo(biblioteca(), 12000); const peer = new Peer(); let viva = false;
  try { await prazo(new Promise((ok, nao) => { peer.on('open', ok); peer.on('error', nao); }), 12000); const c = peer.connect(PREFIXO + cod, { metadata: dados, reliable: true, serialization: 'json' });
    await prazo(new Promise((ok, nao) => { c.on('open', ok); c.on('error', nao); peer.on('error', nao); }), 14000); viva = true; const cai = () => { if (viva) { viva = false; peer.destroy(); h.caiu(); } }; c.on('data', m => h.chegou(m)); c.on('close', cai); c.on('error', cai); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') cai(); });
    return { manda: m => { if (c.open) c.send(m); }, fecha: () => { viva = false; c.close(); setTimeout(() => peer.destroy(), 200); } };
  } catch (e) { peer.destroy(); throw e; }
}
/* o visualizador de artefatos não deixa abrir conexão entre aparelhos; num site normal, como o GitHub Pages, deixa */
export const podeConectar = () => local() || !!globalThis.RTCPeerConnection && !/(^|\.)(claudeusercontent|claude|claudemcpcontent)\.(com|ai|site)$/.test(location.hostname) && self.origin !== 'null' && location.protocol !== 'file:';
export async function desenhaQR(alvo, texto) { if (!globalThis.qrcode) await new Promise((ok, nao) => { const s = document.createElement('script'); s.src = new URL('lib/qrcode.js', import.meta.url); s.onload = ok; s.onerror = nao; document.head.append(s); }); const q = qrcode(0, 'M'); q.addData(texto); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 3} ${y + 3}h1v1h-1z`; alvo.innerHTML = `<svg viewBox="0 0 ${n + 6} ${n + 6}" role="img" aria-label="QR code do controle"><path fill="#fff" d="M0 0h${n + 6}v${n + 6}H0z"/><path fill="#1d1229" d="${d}"/></svg>`; }
