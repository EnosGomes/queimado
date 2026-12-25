/* MÚSICA: um baião original tocado na hora, sem arquivos. Zabumba, triângulo, baixo, sanfona e pífano.
   Cada tempo tem 4 passos; cada compasso, 8. A melodia usa a quarta aumentada e a sétima menor, o jeito nordestino. */
const N = s => 440 * 2 ** (s / 12), _ = null;
/* notas em semitons a partir do lá; um número por passo */
const A1 = [3, _, 7, _, 10, _, 12, 10, 9, _, 7, _, 5, 7, _, _, 3, _, 7, _, 10, _, 12, 15, 13, _, 12, _, 10, _, _, _,
  15, _, 13, 12, 10, _, 12, _, 9, _, 10, 9, 7, _, 5, _, 7, 9, 10, 7, 5, _, 3, _, 1, _, 3, _, 3, _, _, _];
const B1 = [10, 10, _, 9, 7, _, 7, _, 10, 10, _, 9, 7, _, 3, _, 12, 12, _, 10, 9, _, 9, _, 10, 9, 7, 5, 7, _, _, _,
  10, 10, _, 9, 7, _, 7, _, 13, 13, _, 12, 10, _, 10, _, 9, _, 7, _, 5, _, 3, 5, 3, _, 7, _, 3, _, _, _];
const ACORDES = [0, 0, 10, 0, 0, 5, 10, 0], NOTAS = { 0: [3, 7, 10], 5: [0, 3, 8], 10: [1, 5, 8] };
let ac, bus, chiado, relogio = null, prox = 0, passo = 0, pressa = 1;

function voz(f, t, dur, vol, tipo, corte, detune = 0) { const o = ac.createOscillator(), g = ac.createGain(), q = ac.createBiquadFilter(); o.type = tipo; o.frequency.value = f; o.detune.value = detune; q.type = 'lowpass'; q.frequency.value = corte; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.setValueAtTime(vol, t + Math.max(.021, dur * .7)); g.gain.linearRampToValueAtTime(.0001, t + dur); o.connect(q).connect(g).connect(bus); o.start(t); o.stop(t + dur + .02); }
function pele(t, f, vol, dur) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02); }
function lata(t, f, vol, dur) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = chiado; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 5; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(q).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .02); }

function toca(p, t, d) {
  const volta = Math.floor(p / 64) % 4, c = Math.floor(p / 8) % 8, k = p % 8, raiz = ACORDES[c], mel = volta < 2 ? A1 : B1, n = mel[p % 64];
  if (k === 0) pele(t, 58, .5, .3); if (k === 3) pele(t, 62, .4, .24); if (k === 4 || k === 6) lata(t, 1700, .16, .05); if (k === 7 && c % 2) pele(t, 72, .22, .16);
  lata(t, 8200, k % 4 === 2 ? .3 : .12, k % 4 === 2 ? .2 : .04);
  if (k === 0 || k === 3 || k === 6) voz(N(raiz + 3 - 36 + (k === 6 ? 7 : 0)), t, d * 1.8, .26, 'triangle', 700);
  if (k === 2 || k === 5) for (const a of NOTAS[raiz]) for (const e of [-7, 7]) voz(N(a - 12), t, d * .9, .022, 'sawtooth', 1500, e);
  if (n !== _) { let l = 1; while (l < 4 && mel[(p + l) % 64] === _) l++; if (volta % 2 === 0) { voz(N(n), t, d * l * .95, .075, 'triangle', 5200); voz(N(n) * 2, t, d * l * .8, .012, 'sine', 6000); } else for (const e of [-6, 6]) voz(N(n - 12), t, d * l * .95, .034, 'sawtooth', 2300, e); }
}
export const musica = {
  /* recebe o contexto e a saída do som.js e fica agendando um pouquinho à frente */
  comeca(contexto, saida, ruido) { ac = contexto; bus = saida; chiado = ruido; if (relogio) return; prox = ac.currentTime + .1; relogio = setInterval(() => { if (ac.state !== 'running') return; if (prox < ac.currentTime) prox = ac.currentTime + .05; while (prox < ac.currentTime + .3) { const d = 60 / (108 * pressa) / 4; if (bus.gain.value > .0005) toca(passo, prox + (passo % 2 ? d * .08 : 0), d); passo++; prox += d; } }, 90); },
  pressa(v) { pressa = v; }
};
