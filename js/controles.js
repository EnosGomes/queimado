/* CONTROLES: transforma cada aparelho numa entrada igual, {x, z, lanca, passa, esquiva}.
   c0 a c3 são os controles, t1 e t2 as duas metades do teclado, toque é a tela do celular.
   No online, as vagas 'remoto' vão trazer essa mesma entrada pela rede, sem mudar mais nada. */
import { NADA } from './partida.js';
export const teclas = new Set(), dedo = { x: 0, y: 0, lanca: false, passa: false, esquiva: false };
export const NOME = { c0: 'Controle 1', c1: 'Controle 2', c2: 'Controle 3', c3: 'Controle 4', t1: 'Teclado', t2: 'Teclado 2', toque: 'Toque' };
export const MAPA = {
  t1: { cima: ['KeyW'], baixo: ['KeyS'], esq: ['KeyA'], dir: ['KeyD'], lanca: ['KeyF', 'KeyJ', 'Space'], passa: ['KeyG', 'KeyK'], esquiva: ['KeyH', 'KeyL'] },
  t2: { cima: ['ArrowUp'], baixo: ['ArrowDown'], esq: ['ArrowLeft'], dir: ['ArrowRight'], lanca: ['Comma', 'Numpad1'], passa: ['Period', 'Numpad2'], esquiva: ['Slash', 'IntlRo', 'Numpad3'] }
};
export const pads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.index < 4); } catch { return []; } };
const zona = v => Math.abs(v) > .22 ? v : 0;
export function bruto(d, doisTeclados) { /* direção da tela: x direita, y baixo */
  if (d[0] === 'c') { const g = pads().find(q => q.index === +d[1]); if (!g) return null; const b = i => !!g.buttons[i]?.pressed || (g.buttons[i]?.value || 0) > .4; return { x: zona(g.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y: zona(g.axes[1] || 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), lanca: b(2) || b(7), passa: b(0) || b(4), esquiva: b(1) || b(5), pausa: b(9) }; }
  if (d === 'toque') return { ...dedo };
  const m = MAPA[d], T = k => m[k].some(c => teclas.has(c)) || (d === 't1' && !doisTeclados && /cima|baixo|esq|dir/.test(k) && MAPA.t2[k].some(c => teclas.has(c))); return { x: T('dir') - T('esq'), y: T('baixo') - T('cima'), lanca: T('lanca'), passa: T('passa'), esquiva: T('esquiva') };
}
/* giro: 0 com a câmera de lado; 1 ou -1 com a câmera atrás do time (celular em pé) */
export function entradas(sala, giro) {
  const dois = sala.vagas.some(v => v.dispositivo === 't2'); return sala.vagas.map(v => { if (v.tipo !== 'local') return NADA; const e = bruto(v.dispositivo, dois); if (!e) return NADA; let { x, y } = e; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } return { x: giro ? -y * giro : x, z: giro ? x * giro : y, lanca: e.lanca, passa: e.passa, esquiva: e.esquiva }; });
}
export function treme(d, f, ms) { if (d?.[0] !== 'c') return; try { pads().find(g => g.index === +d[1])?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: f }); } catch {} }
