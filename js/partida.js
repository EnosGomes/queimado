/* PARTIDA DE QUEIMADO: regras, bola e a cabeça dos bots. Aqui não tem desenho, som nem controle.
   x é o comprimento da quadra, z atravessa, y é a altura. Jogadores 0 a 3 são o time 0; 4 a 7, o time 1.

   PRONTO PARA O ONLINE:
   - a partida nasce de uma "sala" (JSON puro, veja sala.js) e anda em passos fixos de 1/60 s;
   - cada passo recebe 8 entradas iguais ({x, z, lanca, passa, agarra, esquiva, pula, abaixa, zoa}), venham de controle, teclado, bot ou rede;
   - quem mira com o mouse manda também {ax, az}, a direção apontada, separada da direção em que anda;
   - o sorteio usa a semente da sala, então sala + entradas iguais dão a mesma partida;
   - foto() devolve o estado inteiro em JSON e poe(foto) volta para ele (acerto e correção de atraso). */
import { TURMA, BOLAS, NIVEIS } from './turma.js';
export const CAMPO = { X: 9, FUNDO: 13.8, Z: 5.4, LIM: 6, R: .16 };
export const REGRAS = { minutos: 5, tempos: 2, posse: 10, volta: true };
export const DT = 1 / 60;
export const MIRA = [.8, .94]; /* faixa da barra de força que dá a bolada perfeita */
const { X, FUNDO, Z, LIM, R } = CAMPO, VEL = 5.2, PULO = 5.3, GP = 14;
/* o corpo é um pouco mais largo que o desenho, para a bola menor não passar raspando */
const CORPO = .4;
/* altura de cada um: em pé, abaixado e na cambalhota */
const EM_PE = 1.5, ABAIXADO = .78, NO_CHAO = .6;
const hip = Math.hypot, lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => hip(a.x - b.x, a.z - b.z), giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const NADA = Object.freeze({ x: 0, z: 0, lanca: false, passa: false, agarra: false, esquiva: false, pula: false, abaixa: false, zoa: false });
const PARCEIRO = NIVEIS.normal;

export class Partida {
  constructor(sala, ev = () => {}) {
    this.sala = sala; this.ev = ev; this.bola = BOLAS.find(b => b.id === sala.bola) || BOLAS[1]; this.d = sala.vagas.map(v => TURMA[v.crianca]);
    const gente = t => sala.vagas.slice(t * 4, t * 4 + 4).some(v => v.tipo !== 'bot'), n = NIVEIS[sala.nivel] || NIVEIS.normal; this.niveis = [0, 1].map(t => gente(t) && !gente(1 - t) ? PARCEIRO : n);
    this.dur = (sala.minutos || REGRAS.minutos) * 60;
    this.s = { sem: sala.semente || 1, q: 0, tempo: 1, relogio: this.dur, ouro: false, rodada: 0, pontos: [0, 0], est: 'saida', t: 0, venceu: -1, posse: { time: -1, t: 0 },
      js: sala.vagas.map((_, i) => ({ i, time: i >> 2, st: 'campo', x: 0, z: 0, r: 0, vx: 0, vz: 0, stun: 0, mov: null, cdA: 0, cdE: 0, jan: 0, inv: 0, sem: 0, carga: -1, trava: 0, b: 0, y: 0, vy: 0, abx: false, zoa: 0, prov: 0, fol: 1, uso: 0, cansado: false, suor: 0, suj: 0, ia: { id: -1, a: '', t: 0, f: 0, alvo: -1, fase: i * 1.7, dx: 0, dz: 0 }, n: { queimou: 0, agarrou: 0, esquivou: 0, levou: 0 } })),
      b: { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, dono: -1, quente: -1, quem: -1, alvo: -1, para: -1, id: 0, alt: 0, t: 0, cur: 0, perf: false, fogo: false, livre: 0 } };
    this.arma();
  }
  get js() { return this.s.js; } get b() { return this.s.b; } get dono() { return this.s.js[this.s.b.dono] || null; }
  foto() { return JSON.stringify(this.s); }
  poe(f) { this.s = JSON.parse(f); }
  /* a versão enxuta, para o replay e para mandar pela rede: sem a cabeça dos bots e com números curtos */
  resumo() { return JSON.stringify(this.s, (k, v) => k === 'ia' ? undefined : typeof v === 'number' ? Math.round(v * 1000) / 1000 : v); }
  poder() { return !!(this.sala.poder || this.bola.fogo); }
  rnd() { let a = this.s.sem = (this.s.sem + 0x6D2B79F5) | 0; a = Math.imul(a ^ a >>> 15, 1 | a); a = a + Math.imul(a ^ a >>> 7, 61 | a) ^ a; return ((a ^ a >>> 14) >>> 0) / 4294967296; }
  acaso(a, b) { return a + this.rnd() * (b - a); }
  sino() { return (this.rnd() + this.rnd() + this.rnd()) * 2 / 3 - 1; }
  /* para que lado o time ataca: troca no segundo tempo */
  sent(t) { return (t === 0 ? 1 : -1) * (this.s.tempo === 1 ? 1 : -1); }
  vivos(t) { return this.js.filter(p => p.time === t && (p.st === 'campo' || p.st === 'voltando')); }
  alvos(t) { return this.js.filter(p => p.time !== t && p.st === 'campo'); }
  muda(e, t) { this.s.est = e; this.s.t = t; }

  arma() {
    const s = this.s; s.rodada++; for (const p of this.js) { const k = this.sent(p.time), l = p.i % 4; Object.assign(p, { st: 'campo', x: -k * 7.6, z: (l - 1.5) * 2.7, r: k * Math.PI / 2, vx: 0, vz: 0, stun: 0, mov: null, cdA: 0, cdE: 0, jan: 0, inv: 0, sem: 0, carga: -1, trava: 0, y: 0, vy: 0, abx: false, zoa: 0, prov: 0, fol: Math.min(this.teto(p), p.fol + .35) }); p.ia.id = -1; }
    Object.assign(s.b, { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0, dono: -1, quente: -1, quem: -1, alvo: -1, para: -1, livre: 0 }); s.posse = { time: -1, t: 0 }; s.corrida = true; this.muda('saida', 1.9); this.ev('rodada', { n: s.rodada });
  }

  passo(ent) {
    const s = this.s, dt = DT; s.q++; s.t -= dt; if (s.est === 'fim' || s.est === 'intervalo') return;
    if (s.est === 'saida') { if (s.t <= 0) { this.muda('jogo', 0); this.ev('apito', {}); } return; }
    if (s.est === 'jogo' && !s.ouro) { s.relogio = Math.max(0, s.relogio - dt); if (!s.relogio && s.b.quente < 0) return this.fimDoTempo(); }
    for (const p of this.js) { for (const k of ['stun', 'cdA', 'cdE', 'jan', 'inv', 'sem', 'trava', 'prov']) if (p[k] > 0) p[k] -= dt; if (p.mov && (p.mov.t += dt) >= p.mov.dur) p.mov = null; if (p.y > 0 || p.vy > 0) { p.vy -= GP * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = p.vy = 0; this.ev('pousou', { p }); } } }
    const vivo = s.est === 'jogo', leva = s.est === 'levando';
    for (const p of this.js) { if (p.st === 'caido') { p.vx *= .9; p.vz *= .9; p.x += p.vx * dt; p.z += p.vz * dt; if (p.stun <= 0) { p.st = 'indo'; if (leva) this.b.dono = p.i; } } else if (p.st === 'indo' || p.st === 'voltando') this.viaja(p, dt); else if (leva) { /* bola parada: dá para andar e se ajeitar, mais nada */ const e = this.sala.vagas[p.i].tipo === 'bot' ? this.pensa(p) : ent[p.i] || NADA; this.age(p, { ...NADA, x: e.x, z: e.z, zoa: e.zoa }, dt); } else if (!vivo) this.anda(p, 0, 0, 0, dt); else this.age(p, this.sala.vagas[p.i].tipo === 'bot' ? this.pensa(p) : ent[p.i] || NADA, dt); }
    for (const p of this.js) if (p.st !== 'campo' && p.st !== 'cem' || !vivo && !leva) p.zoa = 0;
    this.juntos();
    /* efeito: quem arremessou entorta um pouco a bola com o direcional */
    { const b = s.b, e = b.quente >= 0 && this.sala.vagas[b.quem]?.tipo !== 'bot' ? ent[b.quem] : null, v = hip(b.vx, b.vz) || 1; s.efeito = e ? (b.vx * e.z - b.vz * e.x) / v * this.bola.efeito : 0; }
    this.move(dt); if (s.est === 'jogo') { this.disputa(); this.tempoDeBola(dt); }
    if (leva) this.espera();
    if (s.est === 'ponto' && s.t <= 0) { if (s.ouro || !s.relogio && s.tempo >= REGRAS.tempos) this.acaba(); else if (!s.relogio) this.fecha(); else this.arma(); }
  }

  /* ---- queimou: o jogo e o relógio param até ele chegar nos Queimados com a bola na mão. De lá ele recomeça ---- */
  espera() {
    const s = this.s, p = this.js[s.leva], fora = this.js.some(q => q.st === 'caido' || q.st === 'indo' || q.st === 'voltando'); if (fora && s.t > 0) return;
    if (fora) for (const q of this.js) { const k = this.sent(q.time); if (q.st === 'caido' || q.st === 'indo') { q.st = 'cem'; q.x = k * 11.4; } else if (q.st === 'voltando') { q.st = 'campo'; q.x = -k * 6.5; } }
    for (const q of this.js) if (q.st === 'campo' && q.inv > 0) q.inv = 1.2; this.muda('jogo', 0); s.posse = { time: -1, t: 0 }; this.pega(p); p.trava = .35; this.ev('valendo', { p });
  }

  /* ---- fim de rodada, de tempo e de jogo ---- */
  ponto(time, motivo) { const s = this.s; s.pontos[time]++; s.venceu = time; s.b.quente = -1; this.muda('ponto', 3.2); this.ev('ponto', { time, motivo }); }
  fimDoTempo() { const a = this.vivos(0).length, b = this.vivos(1).length; this.solta(); if (a !== b) this.ponto(a > b ? 0 : 1, 'tempo'); else this.fecha(); }
  fecha() { const s = this.s; if (s.tempo < REGRAS.tempos) { this.muda('intervalo', 0); this.ev('intervalo', {}); } else this.acaba(); }
  acaba() { const s = this.s; if (s.pontos[0] === s.pontos[1] && !s.ouro) { s.ouro = true; this.arma(); this.ev('ouro', {}); return; } this.muda('fim', 0); this.ev('fim', {}); }
  segundoTempo() { this.s.tempo++; this.s.relogio = this.dur; for (const p of this.js) { p.uso *= .6; p.fol = 1; p.suor *= .5; p.cansado = false; } this.arma(); } /* água no intervalo; a sujeira fica */

  /* ---- pernas ---- */
  anda(p, dx, dz, vel, dt, olha) {
    const m = hip(dx, dz); if (m > 1) { dx /= m; dz /= m; } const k = Math.min(1, dt * 12); p.vx += (dx * vel - p.vx) * k; p.vz += (dz * vel - p.vz) * k; p.x += p.vx * dt; p.z += p.vz * dt;
    if (olha === undefined && hip(p.vx, p.vz) > .6) olha = Math.atan2(p.vx, p.vz); if (olha !== undefined) p.r += giro(p.r, olha) * Math.min(1, dt * 14); this.cerca(p, dt);
  }
  cerca(p, dt) { /* cada um no seu pedaço: campo de cá, ou a área dos Queimados, atrás do campo de lá */
    const k = this.sent(p.time), s = p.st === 'cem' ? k : -k; let lx = p.x * s, a = .3, b = X - .2; if (p.st === 'cem') { a = X + .3; b = FUNDO - .3; } else if (!this.js.some(q => q.time !== p.time && (q.st === 'cem' || q.st === 'indo'))) b = FUNDO - .3; /* área vazia: pode buscar a bola lá */
    if (lx < a) lx = Math.min(a, lx + 9 * dt); if (lx > b) lx = Math.max(b, lx - 9 * dt); p.x = lx * s; p.z = lim(p.z, -LIM + .3, LIM - .3);
  }
  viaja(p, dt) { /* dá a volta por fora da quadra, sem atrapalhar ninguém */
    const k = this.sent(p.time), vai = p.st === 'indo', fx = vai ? k * 11.4 : -k * 6.5, l = Math.sign(p.z) || 1, perto = Math.abs(p.x - fx) < .4, tx = Math.abs(p.z) < 5.6 && !perto ? p.x + Math.sign(fx - p.x) * .8 : fx, tz = perto ? (p.i % 4 - 1.5) * 2.2 : l * 5.75, dx = tx - p.x, dz = tz - p.z, m = hip(dx, dz) || 1, v = Math.min(9.4, m * 9);
    p.vx += (dx / m * v - p.vx) * .2; p.vz += (dz / m * v - p.vz) * .2; p.x += p.vx * dt; p.z += p.vz * dt; if (m > .1) p.r += giro(p.r, Math.atan2(p.vx, p.vz)) * .2;
    if (perto && Math.abs(p.z) < 5) { p.st = vai ? 'cem' : 'campo'; if (!vai) p.inv = 1.2; this.ev('chegou', { p }); }
  }
  juntos() { const l = this.js.filter(p => p.st === 'campo' || p.st === 'cem'); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], d = dist(a, b); if (d < .62 && d > 1e-4) { const k = (.62 - d) / 2 / d, x = (a.x - b.x) * k, z = (a.z - b.z) * k; a.x += x; a.z += z; b.x -= x; b.z -= z; this.cerca(a, DT); this.cerca(b, DT); } } }

  /* ---- o que cada botão faz ---- */
  age(p, e, dt) {
    const b = this.b, d = this.d[p.i], tem = b.dono === p.i, bot = this.sala.vagas[p.i].tipo === 'bot', n = this.niveis[p.time], B = (e.lanca ? 1 : 0) | (e.passa ? 2 : 0) | (e.esquiva ? 4 : 0) | (e.agarra ? 8 : 0) | (e.pula ? 16 : 0), novo = B & ~p.b, solto = p.b & ~B; p.b = B;
    let dx = e.x, dz = e.z, m = hip(dx, dz); const rato = !!(e.ax || e.az), ax = rato ? e.ax : dx, az = rato ? e.az : dz; let v = VEL * d.agil * (bot ? n.vel : 1) * this.perna(p); this.cansa(p, dt); p.abx = !!e.abaixa && p.y <= 0 && p.stun <= 0 && p.mov?.tipo !== 'mergulho';
    if (p.mov?.tipo === 'mergulho') { const t = p.mov.t / p.mov.dur; this.anda(p, p.mov.dx, p.mov.dz, 9.6 * (1.12 - t) * (.6 + d.ginga * .4) * (p.cansado ? .7 : 1), dt, Math.atan2(p.mov.dx, p.mov.dz)); return; }
    if (p.stun > 0) { p.zoa = 0; this.anda(p, 0, 0, 0, dt); return; }
    /* zoar: segurando, faz lero-lero onde estiver, virado para os rivais. Sem a bola, e qualquer outro botão interrompe */
    if (e.zoa && !tem && !novo && p.y <= 0 && !p.abx && !p.mov && p.jan <= 0) {
      const la = this.sent(p.time) * (p.st === 'cem' ? -1 : 1) * Math.PI / 2; if (!p.zoa) this.ev('zoou', { p }); p.zoa += dt; p.prov = 3; this.anda(p, dx, dz, v * .4, dt, la); return;
    } p.zoa = 0;
    if (novo & 16 && p.y <= 0 && !p.abx) { p.vy = PULO * (p.cansado ? .82 : 1); p.y = .001; this.gasta(p, .05); this.ev('pulo', { p }); } if (p.abx) v *= .42;
    if (tem) {
      if (novo & 1 && p.trava <= 0) p.carga = 0; if (p.carga >= 0) p.carga = Math.min(1, p.carga + dt / .8);
      if (novo & 4 && p.carga >= 0) { p.carga = -1; p.mov = { tipo: 'finta', t: 0, dur: .28 }; p.trava = .25; this.ev('finta', { p }); this.finta(p); }
      else if (solto & 1 && p.carga >= 0) { const f = p.carga; p.carga = -1; this.lanca(p, f, ax, az); }
      else if (novo & 2 && p.carga < 0) this.passa(p, ax, az); else if (novo & 4) this.mergulha(p, dx, dz);
      v *= p.carga >= 0 ? .5 : .86;
    } else { p.carga = -1; if (novo & 8 && p.cdA <= 0) { p.jan = .34 * d.mao * this.bola.agarra; p.cdA = .85; p.mov = { tipo: 'agarra', t: 0, dur: .42 }; this.ev('tentou', { p }); } if (novo & 4) this.mergulha(p, dx, dz); if (p.jan > 0) v *= .55; }
    /* sem a bola, encara quem está com ela; com a bola, encara para onde aponta */
    let olha; if (b.dono === p.i) { const q = this.js[this.mirar(p, ax, az)]; if (p.carga >= 0 && q) olha = Math.atan2(q.x - p.x, q.z - p.z); else if (rato) olha = Math.atan2(ax, az); else if (m < .1) olha = this.sent(p.time) * (p.st === 'cem' ? -1 : 1) * Math.PI / 2; } else if (m < .1 || b.quente >= 0 && b.quente !== p.time || this.dono && this.dono.time !== p.time) olha = Math.atan2(b.x - p.x, b.z - p.z);
    this.anda(p, dx, dz, v, dt, olha);
  }
  /* ---- cansaço: correr, pular e mergulhar gastam; parar devolve. Quanto mais jogo, menor o fôlego que dá para recuperar ---- */
  teto(p) { return 1 - Math.min(.5, p.uso / this.d[p.i].folego * .42); }
  perna(p) { return p.cansado ? .68 : .84 + .16 * Math.min(1, p.fol / .5); }
  gasta(p, q) { p.fol = Math.max(0, p.fol - q / this.d[p.i].folego); p.suor = Math.min(1, p.suor + q * .35); if (p.fol <= .02 && !p.cansado) { p.cansado = true; this.ev('cansou', { p }); } }
  suja(p, q) { p.suj = Math.min(1, p.suj + q * ({ castelinho: .5, praia: .7 }[this.sala.mapa] || 1)); }
  cansa(p, dt) { const f = Math.min(1.2, hip(p.vx, p.vz) / VEL); if (f > .5) { this.gasta(p, f * dt / 10); p.uso += f * dt / 130; this.suja(p, f * dt / 700); } else { p.fol = Math.min(this.teto(p), p.fol + dt / (p.abx ? 6 : 9) * (1 - f)); p.suor = Math.max(0, p.suor - dt / 160); if (p.fol > .32) p.cansado = false; } }
  mergulha(p, dx, dz) { if (p.y > 0 || p.cdE > 0 || p.mov?.tipo === 'arremesso') return; const m = hip(dx, dz); if (m < .2) { dx = 0; dz = p.z > 0 ? -1 : 1; } else { dx /= m; dz /= m; } p.carga = -1; p.jan = 0; p.cdE = p.cansado ? 1.6 : 1.15; this.gasta(p, .14); this.suja(p, .025); p.abx = false; p.mov = { tipo: 'mergulho', t: 0, dur: .44, dx, dz }; this.ev('mergulho', { p }); }
  imune(p) { return p.inv > 0 || p.mov?.tipo === 'mergulho' && p.mov.t < .32 * this.d[p.i].ginga; }

  /* quem está na direção apontada: a mira ajuda, mas não joga sozinha */
  mirar(p, dx, dz) { const r = hip(dx, dz) > .25 ? Math.atan2(dx, dz) : p.r; let m = -1, mv = 1.15; for (const q of this.alvos(p.time)) { const v = Math.abs(giro(r, Math.atan2(q.x - p.x, q.z - p.z))) + dist(p, q) * .03; if (v < mv) { mv = v; m = q.i; } } return m; }
  parceiro(p, dx, dz) { const r = hip(dx, dz) > .25 ? Math.atan2(dx, dz) : p.r; let m = null, mv = 9; for (const q of this.js) { if (q.time !== p.time || q === p || q.st !== 'campo' && q.st !== 'cem') continue; const v = Math.abs(giro(r, Math.atan2(q.x - p.x, q.z - p.z))) + dist(p, q) * .02; if (v < mv) { mv = v; m = q; } } return m; }
  solta() { const b = this.b, p = this.dono; if (p) { p.carga = -1; p.sem = .4; } b.dono = -1; b.para = -1; b.livre = 0; }
  lanca(p, f, dx, dz) {
    const b = this.b, d = this.d[p.i], bot = this.sala.vagas[p.i].tipo === 'bot', n = this.niveis[p.time], perf = f >= MIRA[0] && f <= MIRA[1], a = this.mirar(p, dx, dz), q = this.js[a], no_ar = p.y > .15, h = (bot ? [1.2, 1.2, .42, .42, .8][Math.floor(this.rnd() * 5)] : no_ar ? .75 : p.abx ? .42 : 1.16) + this.sino() * .1, v = (10.4 + 6.6 * f) * (no_ar ? 1.1 : 1) * (p.cansado ? .88 : 1) * d.forca * this.bola.vel * (perf ? 1.16 : 1);
    let ang, D = 9; const fogo = perf && this.poder(), vf = v * (fogo ? 1.12 : 1); if (q) { const T = dist(p, q) / vf, k = bot ? .75 : .55; const ax = q.x + q.vx * T * k, az = q.z + q.vz * T * k; ang = Math.atan2(ax - p.x, az - p.z); D = hip(ax - p.x, az - p.z); } else ang = hip(dx, dz) > .25 ? Math.atan2(dx, dz) : p.r;
    ang += this.sino() * (perf ? .012 : .055 + (f > MIRA[1] ? .035 : 0)) * (2.15 - d.mira) * (bot ? n.erro * (q?.prov > 0 ? 1.6 : 1) : 1); this.solta(); this.gasta(p, .03 + f * .04); const T = D / vf, y = (p.abx ? .6 : 1.1) + p.y, g = this.bola.g;
    Object.assign(b, { x: p.x + Math.sin(ang) * .45, z: p.z + Math.cos(ang) * .45, y, vx: Math.sin(ang) * vf, vz: Math.cos(ang) * vf, vy: (h - y) / T + g * T / 2, quente: p.time, quem: p.i, alt: h > 1 ? 1 : h < .62 ? -1 : 0, alvo: a, t: 0, cur: this.sino() * this.bola.curva, perf, fogo, id: b.id + 1 }); p.r = ang; p.mov = { tipo: 'arremesso', t: 0, dur: .4 }; this.s.posse = { time: -1, t: 0 }; this.ev('arremesso', { p, forca: f, perf, fogo });
  }
  passa(p, dx, dz) {
    const q = this.parceiro(p, dx, dz); if (!q) return; const b = this.b, T = .5 + dist(p, q) * .055, g = this.bola.g, tx = q.x + q.vx * .25, tz = q.z + q.vz * .25; this.solta();
    Object.assign(b, { x: p.x, z: p.z, y: 1.2 + p.y, vx: (tx - p.x) / T, vz: (tz - p.z) / T, vy: (1 - 1.2 - p.y) / T + g * T / 2, quente: -1, quem: p.i, para: q.i, cur: 0, perf: false, fogo: false, t: 0 }); p.r = Math.atan2(tx - p.x, tz - p.z); p.mov = { tipo: 'passe', t: 0, dur: .32 }; this.ev('passe', { p, q });
  }
  finta(p) { const q = this.js[this.mirar(p, 0, 0)]; if (q && this.sala.vagas[q.i].tipo === 'bot' && q.cdE <= 0 && this.rnd() < .55) this.mergulha(q, 0, this.rnd() < .5 ? -1 : 1); }
  pega(p) { const b = this.b, time = p.time; if (this.s.posse.time !== time) this.s.posse = { time, t: 0 }; b.dono = p.i; b.quente = -1; b.fogo = false; b.para = -1; b.livre = 0; p.jan = 0; p.carga = -1; p.trava = this.s.corrida ? .9 : .12; this.s.corrida = false; const n = this.niveis[time]; p.ia.t = this.acaso(.45, 1.3) * n.calma; p.ia.f = 0; p.ia.alvo = -1; this.ev('pegou', { p }); }
  tempoDeBola(dt) { const s = this.s, b = s.b; if (b.dono >= 0) { s.posse.t += dt; if (s.posse.t >= REGRAS.posse) { const p = this.dono, k = this.sent(p.time), r = this.alvos(p.time).sort((a, c) => dist(a, p) - dist(c, p))[0]; this.ev('demorou', { p }); this.solta(); if (r) { Object.assign(b, { x: r.x, z: r.z, y: 1 }); this.pega(r); } } } else if (b.quente < 0 && (b.livre += dt) > 7) { const r = this.js.filter(p => p.st === 'campo').sort((a, c) => dist(a, b) - dist(c, b))[0]; if (r) this.pega(r); } }

  /* ---- bola ---- */
  move(dt) {
    const b = this.b, p = this.dono;
    if (p) { const c = p.carga >= 0, f = c ? -.14 : .31, l = c ? .35 : 0, tx = p.x + Math.sin(p.r) * f + Math.cos(p.r) * l, tz = p.z + Math.cos(p.r) * f - Math.sin(p.r) * l, ty = p.y + (p.mov?.tipo === 'mergulho' ? .4 : (c ? 1.42 : .86) - (p.abx ? .3 : 0)); const k = .4; b.x += (tx - b.x) * k; b.y += (ty - b.y) * k; b.z += (tz - b.z) * k; b.vx = b.vy = b.vz = 0; return; }
    b.t += dt; const v = hip(b.vx, b.vz); if (b.quente >= 0 && v > 1) { const e = this.s.efeito || 0, a = b.cur + e; b.vx += -b.vz / v * a * dt; b.vz += b.vx / v * a * dt; }
    const n = Math.max(1, Math.ceil(hip(b.vx, b.vy, b.vz) * dt / .12)); for (let i = 0; i < n; i++) if (this.pedaco(dt / n)) break;
  }
  pedaco(dt) {
    const b = this.b, q = this.bola.quica; b.vy -= this.bola.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < R) { b.y = R; const f = -b.vy; if (f > 1.1) { b.vy = f * q; b.vx *= .84; b.vz *= .84; this.ev('quica', { f, x: b.x }); } else b.vy = 0; this.esfria(); }
    if (b.y <= R + .01) { const v = hip(b.vx, b.vz), nv = Math.max(0, v - (1 + v * .7 + (q < .3 ? 5 : 0)) * dt); if (v > 1e-4) { b.vx *= nv / v; b.vz *= nv / v; } }
    if (Math.abs(b.z) > LIM - R) { b.z = Math.sign(b.z) * (LIM - R); const f = Math.abs(b.vz); b.vz *= -(.3 + q * .5); if (f > 1.5) this.ev('parede', { f, x: b.x, z: b.z }); this.esfria(); }
    if (Math.abs(b.x) > FUNDO - R) { b.x = Math.sign(b.x) * (FUNDO - R); const f = Math.abs(b.vx); b.vx *= -(.2 + q * .45); if (f > 1.5) this.ev('rede', { f, x: b.x, z: b.z }); this.esfria(); }
    return b.quente >= 0 && this.s.est === 'jogo' && this.acertou();
  }
  esfria() { const b = this.b; if (b.quente < 0) return; b.quente = -1; b.livre = 0; this.ev('esfriou', {}); }
  acertou() {
    const b = this.b; if (b.y > 2.7) return false; for (const p of this.js) { if (p.time === b.quente || p.st !== 'campo') continue; const d = dist(p, b), im = this.imune(p); if (d > CORPO + R + (p.jan > 0 ? .16 : 0)) continue;
      /* por cima de quem abaixou, por baixo de quem pulou */
      const alto = p.jan > 0 ? 1.6 : p.mov?.tipo === 'mergulho' ? NO_CHAO : p.abx ? ABAIXADO : EM_PE, passou = b.y - R * .5 > p.y + alto || b.y + R * .5 < p.y; if (passou && !p.abx && p.y < .2) continue;
      if (im || passou) { if (p.ia.esq !== b.id) { p.ia.esq = b.id; if (p.inv <= 0) { p.n.esquivou++; this.ev('esquivou', { p }); } } continue; }
      if (p.jan > 0 && !b.fogo) { p.n.agarrou++; this.anima(p.time, .16, 1); this.ev('agarrou', { p, de: this.js[b.quem], perf: b.perf }); this.pega(p); p.stun = .1; return true; }
      this.queima(p); return true; } return false;
  }
  queima(p) {
    const b = this.b, q = this.js[b.quem], v = hip(b.vx, b.vz) || 1; p.vx = b.vx / v * 3.2; p.vz = b.vz / v * 3.2; p.st = 'caido'; p.stun = 1; p.mov = { tipo: 'queda', t: 0, dur: 1 }; p.carga = -1; p.jan = 0; p.abx = false; this.suja(p, .07); p.n.levou++; q.n.queimou++;
    b.quente = -1; b.livre = 0; b.vx *= .05; b.vz = b.vz * .05 + this.acaso(-.5, .5); b.vy = 3.4; const volta = q.st === 'cem' && this.sala.volta !== false; if (volta) { q.st = 'voltando'; q.mov = null; } this.ev('queimou', { p, por: q, perf: b.perf, fogo: b.fogo, volta });
    if (!this.vivos(p.time).length || this.s.ouro) this.ponto(q.time, this.s.ouro ? 'ouro' : 'todos'); else if (this.s.relogio) { this.s.leva = p.i; this.muda('levando', 9); this.anima(q.time, .26, 1.6); }
  }
  /* bola fria: é de quem chegar primeiro. Bola do próprio time que passou direto, o parceiro segura */
  disputa() {
    const b = this.b; if (b.dono >= 0) return; let m = null, md = .72; for (const p of this.js) { if (p.st !== 'campo' && p.st !== 'cem' || p.sem > 0 || p.stun > 0 || p.mov?.tipo === 'mergulho') continue; if (b.quente >= 0 && (b.quente !== p.time || b.t < .25 || b.quem === p.i)) continue; const d = dist(p, b), r = b.para === p.i ? 1 : .72; if (b.y - p.y > (b.para === p.i ? 1.75 : p.abx ? 1 : 1.5) || d > r) continue; if (d < md - .04 || b.para === p.i || d < md + .04 && this.rnd() < .5) { m = p; md = d; if (b.para === p.i) break; } } if (m) this.pega(m);
  }
  destino() { const b = this.b, g = this.bola.g; let t = .25; if (b.y > .6) { const h = b.y - .9; t = Math.min(1.3, (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * g * h))) / g); } return { x: lim(b.x + b.vx * t, -FUNDO + .4, FUNDO - .4), z: lim(b.z + b.vz * t, -LIM + .4, LIM - .4) }; }

  /* ================= BOTS: olham o jogo e devolvem uma entrada, igual a um controle ================= */
  pensa(p) {
    const b = this.b, n = this.niveis[p.time], d = this.d[p.i], ia = p.ia, k = this.sent(p.time), T = this.s.q * DT, meus = this.js.filter(q => q.time === p.time && q.st === p.st), dono = this.dono, e = { x: 0, z: 0, lanca: false, passa: false, agarra: false, esquiva: false, pula: false, abaixa: false, zoa: false }; let ax = p.x, az = p.z;
    if (dono === p) return this.comBola(p, e, n, k);
    const fila = meus.sort((a, c) => a.i - c.i).indexOf(p), raia = meus.length > 1 ? (fila / (meus.length - 1) - .5) * (p.st === 'cem' ? 7 : 7.6) : 0, ginga = Math.sin(T * 1.7 + ia.fase) * 1.1 * Math.max(.25, p.fol);
    if (ia.zoa > 0) { ia.zoa -= DT; if (this.s.est === 'levando' || dono && dono.time === p.time) { e.zoa = true; return e; } }
    /* vem bolada */
    if (b.quente >= 0 && b.quente !== p.time && p.st === 'campo') {
      if (ia.id !== b.id) { ia.id = b.id; const pa = n.agarra * d.mao * this.bola.agarra * (b.fogo ? 0 : b.perf ? .55 : 1), pe = n.esquiva * d.ginga * (b.perf ? .7 : 1), r = this.rnd(); ia.a = r < pa ? 'agarra' : r < pa + pe ? 'esquiva' : r < pa + pe + .2 ? 'passo' : ''; ia.lado = 0; }
      const rx = p.x - b.x, rz = p.z - b.z, v2 = b.vx * b.vx + b.vz * b.vz || 1, t = (rx * b.vx + rz * b.vz) / v2, cx = rx - b.vx * t, cz = rz - b.vz * t, perto = hip(cx, cz);
      if (t > -.07 && perto < .95 && ia.a && b.t > n.reage) { if (!ia.lado) { ia.lado = Math.sign(cz) || (this.rnd() < .5 ? 1 : -1); if (Math.abs(p.z) > 4.6) ia.lado = -Math.sign(p.z); } if (ia.a === 'agarra') { if (t < .15) e.agarra = !(p.b & 8); return e; } if (ia.a === 'esquiva' && b.alt > 0) { e.abaixa = t < .3; return e; } if (ia.a === 'esquiva' && b.alt < 0) { e.pula = t < .25 && !(p.b & 16); return e; } if (ia.a === 'esquiva' && t < .24 && p.cdE <= 0) { e.z = ia.lado; e.esquiva = !(p.b & 4); return e; } e.z = ia.lado; return e; }
      if (t > 0 && perto < 1.2) return e;
    }
    if (!dono) {
      if (b.para === p.i || b.quente < 0) { const a = this.destino(), s = p.st === 'cem' ? k : -k, lado = a.x * s, dá = p.st === 'cem' ? lado > X - .3 : lado > -.45 && (lado < X + .5 || !this.js.some(q => q.time !== p.time && q.st === 'cem')); const eu = meus.every(q => q === p || dist(p, a) <= dist(q, a) + (this.sala.vagas[q.i].tipo !== 'bot' && dist(q, a) < 3 ? -1.4 : 0)); if (b.para === p.i || dá && eu && b.para < 0) { e.x = (a.x - p.x) * 3; e.z = (a.z - p.z) * 3; return this.norma(e); } }
    }
    if (p.st === 'cem') { ax = k * (dono && dono.time === p.time ? 9.9 : 11.3); az = raia * .7 + b.z * .35 + ginga * .5; }
    else { let lx = 4.6; const q = dono || (b.quente >= 0 ? this.js[b.quem] : null); if (q && q.time !== p.time) lx = q.st === 'cem' || this.s.est === 'levando' ? 2 + (fila % 2) * .8 : this.js.some(o => o.time !== p.time && o.st === 'cem') ? 5 + (fila % 2) * .9 : 6.6 + (fila % 2) * .8; else if (q) lx = 3.6 + (fila % 2); ax = -k * lx; az = raia + ginga; }
    e.x = (ax - p.x) * 1.4; e.z = (az - p.z) * 1.4; if (hip(e.x, e.z) < .15) e.x = e.z = 0; return this.norma(e);
  }
  /* bot também é criança: depois de queimar, agarrar ou escapar, às vezes vai zoar na linha */
  anima(time, chance, t) { for (const q of this.js) if (q.time === time && this.sala.vagas[q.i].tipo === 'bot' && (q.st === 'campo' || q.st === 'cem') && this.rnd() < chance) q.ia.zoa = t + this.rnd(); }
  norma(e) { const m = hip(e.x, e.z); if (m > 1) { e.x /= m; e.z /= m; } return e; }
  comBola(p, e, n, k) {
    const ia = p.ia, cem = p.st === 'cem', al = this.alvos(p.time); ia.t -= DT; if (!al.length) return e;
    if (ia.alvo < 0 || !al.some(q => q.i === ia.alvo)) { let m = null, mv = 99; for (const q of al) { const v = dist(p, q) + this.rnd() * 5 - (q.stun > 0 || q.cdE > .3 ? 2.5 : 0) - (q.prov > 0 ? 7 : 0) + (q.inv > 0 ? 9 : 0); if (v < mv) { mv = v; m = q; } } ia.alvo = m.i; ia.f = this.rnd() < n.perfeita ? this.acaso(MIRA[0] + .02, MIRA[1] - .02) : this.acaso(.35, .78); ia.pas = this.rnd() < (cem ? .16 : .24) && this.s.posse.t < 5; }
    const q = this.js[ia.alvo], dx = q.x - p.x, dz = q.z - p.z, m = hip(dx, dz) || 1;
    if (p.carga >= 0) { e.x = dx / m; e.z = dz / m; e.lanca = p.carga < ia.f; return e; }
    if (ia.t > 0 || p.trava > 0) { const lx = cem ? k * 9.5 : -k * 1.1; e.x = (lx - p.x) * 1.5; e.z = lim(q.z * .5 - p.z, -1, 1) * .7; return this.norma(e); }
    if (ia.pas) { ia.pas = false; const a = this.js.filter(o => o.time === p.time && o !== p && (o.st === 'cem' || o.st === 'campo') && (cem || o.st === 'cem' || this.sala.vagas[o.i].tipo !== 'bot')); if (a.length) { const o = a[Math.floor(this.rnd() * a.length)], D = dist(o, p) || 1; e.x = (o.x - p.x) / D; e.z = (o.z - p.z) / D; e.passa = !(p.b & 2); return e; } }
    e.x = dx / m; e.z = dz / m; e.lanca = true; return e;
  }
}
