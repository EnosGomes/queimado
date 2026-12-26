/* CONTROLES: transforma cada aparelho numa entrada igual, {x, z, lanca, passa, agarra, esquiva, pula, abaixa, zoa}.
   tm: teclado e mouse (só um jogador) · t1: teclado WASD · t2: teclado setas · c0 a c3: controles · v1 a v4: celular por QR code · toque: a tela.
   No online, as vagas 'remoto' (r1 a r3) recebem essa mesma entrada pela rede. */
import { NADA } from './partida.js';
export const ACOES = ['lanca', 'passa', 'agarra', 'esquiva', 'pula', 'abaixa', 'zoa'];
export const NOME_ACAO = { lanca: 'Queimar', passa: 'Passar', agarra: 'Agarrar', esquiva: 'Esquivar', pula: 'Pular (e confirmar)', abaixa: 'Abaixar (e voltar)', zoa: 'Zoar', pausa: 'Pausar', zoom: 'Trocar o zoom' };
export const teclas = new Set(), dedo = { x: 0, y: 0, ...Object.fromEntries(ACOES.map(a => [a, false])) };
/* o mouse é de quem escolheu "teclado e mouse". ax e az apontam da criança para o cursor; jogo.js atualiza */
export const rato = { ativo: false, ax: 0, az: 0, acoes: {} };
export const virtuais = new Map(); /* v1..v4 -> { e: entrada, id } */
const T1 = { cima: ['KeyW'], baixo: ['KeyS'], esq: ['KeyA'], dir: ['KeyD'], lanca: ['KeyF', 'KeyJ'], passa: ['KeyG', 'KeyK'], agarra: ['KeyR', 'KeyI'], esquiva: ['KeyH', 'KeyL'], pula: ['Space'], abaixa: ['KeyC', 'ShiftLeft'], zoa: ['KeyE', 'KeyU'] };
export const MAPA = { tm: T1, t1: T1, t2: { cima: ['ArrowUp'], baixo: ['ArrowDown'], esq: ['ArrowLeft'], dir: ['ArrowRight'], lanca: ['Comma', 'Numpad1'], passa: ['Period', 'Numpad2'], agarra: ['KeyM', 'Numpad4'], esquiva: ['Slash', 'IntlRo', 'Numpad3'], pula: ['Enter', 'Numpad0'], abaixa: ['ShiftRight', 'Numpad5'], zoa: ['KeyN', 'Numpad6'] } };
export const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.index < 4); } catch { return []; } };
const padDe = d => pads().find(g => g.index === +d[1]);

/* ---- que controle é esse? O navegador diz o fabricante no nome; o desenho dos botões na tela segue a marca ---- */
export const marca = g => /054c|playstation|dualshock|dualsense|wireless controller/i.test(g.id) ? 'ps' : /057e|nintendo|switch|joy-?con|pro controller/i.test(g.id) ? 'nintendo' : /xbox|045e|xinput/i.test(g.id) ? 'xbox' : 'generico';
const NOMES = { ps: 'PlayStation', nintendo: 'Nintendo', xbox: 'Xbox', generico: 'Controle' };
const FACE = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu'], ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options'], nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+'], generico: ['A ✕', 'B ○', 'X □', 'Y △', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start'] };
export const nomeDisp = d => d[0] === 'c' ? (g => `${g ? NOMES[marca(g)] : 'Controle'} ${+d[1] + 1}`)(padDe(d)) : d[0] === 'v' ? `Celular ${d[1]}` : d[0] === 'r' ? `Online ${d[1]}` : { tm: 'Teclado e mouse', t1: 'Teclado WASD', t2: 'Teclado setas', toque: 'Toque na tela' }[d];

/* ---- botões: padrão do navegador, chute para controle genérico e o mapa que a pessoa gravou, nessa ordem de força ---- */
const PADRAO = { lanca: [2, 7], passa: [3], agarra: [5], esquiva: [4], pula: [0], abaixa: [1], zoa: [6], pausa: [9], zoom: [8] };
const CRU = { ps: { lanca: [0, 7], passa: [3], agarra: [5], esquiva: [4], pula: [1], abaixa: [2], zoa: [6], pausa: [9], zoom: [8] }, nintendo: { lanca: [2, 7], passa: [3], agarra: [5], esquiva: [4], pula: [0], abaixa: [1], zoa: [6], pausa: [9], zoom: [8] }, generico: { lanca: [3, 7], passa: [0], agarra: [5], esquiva: [4], pula: [2], abaixa: [1], zoa: [6], pausa: [9], zoom: [8] } };
let gravados = {}; try { gravados = JSON.parse(localStorage.getItem('queimado-botoes')) || {}; } catch {}
export const temMapa = d => !!gravados[padDe(d)?.id];
export function gravaMapa(d, m) { const g = padDe(d); if (!g) return; if (m) gravados[g.id] = m; else delete gravados[g.id]; try { localStorage.setItem('queimado-botoes', JSON.stringify(gravados)); } catch {} }
const aperta = (g, i) => !!g.buttons[i]?.pressed || (g.buttons[i]?.value || 0) > .4, zona = v => Math.abs(v) > .22 ? v : 0;
/* o que está apertado agora, para a tela de configurar: { b } botão ou { e, s } eixo */
export function apertado(d, repouso) { const g = padDe(d); if (!g) return null; for (let i = 0; i < g.buttons.length; i++) if (aperta(g, i)) return { b: i }; for (let i = 2; i < g.axes.length; i++) { const v = g.axes[i] - (repouso?.[i] || 0); if (Math.abs(v) > .6) return { e: i, s: Math.sign(v), z: repouso?.[i] || 0 }; } return null; }
export const repouso = d => [...(padDe(d)?.axes || [])];
function leiaPad(g) {
  const meu = gravados[g.id], tab = g.mapping === 'standard' ? PADRAO : CRU[marca(g)] || CRU.generico, on = a => meu?.[a] ? ('b' in meu[a] ? aperta(g, meu[a].b) : (g.axes[meu[a].e] - meu[a].z) * meu[a].s > .5) : tab[a].some(i => aperta(g, i));
  let x = zona(g.axes[0] || 0), y = zona(g.axes[1] || 0); if (g.mapping === 'standard' || g.buttons.length >= 16) { x += aperta(g, 15) - aperta(g, 14); y += aperta(g, 13) - aperta(g, 12); }
  const h = g.mapping === 'standard' ? undefined : g.axes[9]; if (h !== undefined && Math.abs(h) <= 1.01) { const k = Math.round((h + 1) * 3.5); if (Math.abs((h + 1) * 3.5 - k) < .12 && !(h === 0)) { x += [0, 1, 1, 1, 0, -1, -1, -1][k]; y += [-1, -1, 0, 1, 1, 1, 0, -1][k]; } } /* cruz digital de controle genérico vem num eixo só */
  return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), ...Object.fromEntries(Object.keys(PADRAO).map(a => [a, on(a)])) };
}
const vazio = { x: 0, y: 0 };
export function bruto(d, setasLivres = true) { /* direção da tela: x direita, y baixo */
  if (d[0] === 'c') { const g = padDe(d); return g ? leiaPad(g) : null; } if (d[0] === 'v') return virtuais.get(d)?.e || vazio; if (d === 'toque') return { ...dedo }; const m = MAPA[d]; if (!m) return null;
  const T = k => m[k].some(c => teclas.has(c)) || d !== 't2' && setasLivres && /cima|baixo|esq|dir/.test(k) && MAPA.t2[k].some(c => teclas.has(c)); return { x: T('dir') - T('esq'), y: T('baixo') - T('cima'), ...Object.fromEntries(ACOES.map(a => [a, T(a) || d === 'tm' && Object.values(rato.acoes).includes(a)])) };
}
/* os nomes dos botões de cada ação, para a ajuda na tela */
export function legenda(d, setasLivres) {
  if (d[0] === 'c') { const g = padDe(d), f = FACE[g ? marca(g) : 'generico'], meu = g && gravados[g.id]; return ACOES.map(a => meu?.[a] ? 'b' in meu[a] ? (g.mapping === 'standard' && f[meu[a].b]) || `botão ${meu[a].b + 1}` : `eixo ${meu[a].e}` : PADRAO[a].map(i => f[i]).join(' ou ')); }
  if (d === 't2') return [', ou 1', '. ou 2', 'M ou 4', '; ou 3', 'Enter ou 0', 'Shift ou 5', 'N ou 6']; if (d === 'tm' || d === 't1') return setasLivres ? ['F ou J', 'G ou K', 'R ou I', 'H ou L', 'Espaço', 'C ou Shift', 'E ou U'] : ['F', 'G', 'R', 'H', 'Espaço', 'C', 'E']; return null;
}
/* giro: o eixo da câmera em radianos, ou uma função que dá o de cada vaga (tela dividida). Para cima no direcional é sempre para cima na tela */
export function naQuadra(e, giro, comRato) { if (!e) return NADA; let { x, y } = e; const c = Math.cos(giro), s = Math.sin(giro), m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } return { x: x * c + y * s, z: y * c - x * s, ...Object.fromEntries(ACOES.map(a => [a, !!e[a]])), ...(comRato && rato.ativo ? { ax: rato.ax, az: rato.az } : {}) }; }
export function entradas(sala, giro, remotas) { const livres = !sala.vagas.some(v => v.dispositivo === 't2'); return sala.vagas.map((v, i) => v.tipo === 'remoto' ? remotas?.get(v.dispositivo) || NADA : v.tipo !== 'local' ? NADA : naQuadra(bruto(v.dispositivo, livres), typeof giro === 'function' ? giro(i) : giro, v.dispositivo === 'tm')); }
/* quem joga online usa tudo o que tiver à mão: teclado, mouse, toque e qualquer controle */
export function tudoJunto() { const l = [bruto('tm'), bruto('toque'), ...pads().map(leiaPad)], r = { x: 0, y: 0 }; for (const e of l) { if (Math.hypot(e.x, e.y) > Math.hypot(r.x, r.y)) { r.x = e.x; r.y = e.y; } for (const a of ACOES) r[a] ||= !!e[a]; } return r; }
export const avisa = { treme: null }; /* jogo.js põe aqui como mandar a tremida para o celular */
export function treme(d, f, ms) { if (!d) return; if (d[0] === 'v') return avisa.treme?.(d, ms); if (d[0] !== 'c') return; try { padDe(d)?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f }); } catch {} }
