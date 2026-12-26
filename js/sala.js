/* SALA: tudo que define uma partida, em JSON puro. É o que o modo online manda para os outros aparelhos.
   vagas: 0 a 3 são o time 0, 4 a 7 o time 1.
   tipo: 'local' (dispositivo deste aparelho), 'bot' ou 'remoto' (as entradas chegam pela rede; dispositivo r1, r2 ou r3). */
import { TURMA, ROUPAS } from './turma.js';
export const MAX_GENTE = 4;
export function salaNova(p = {}) {
  const ordem = [0, 1, 2, 3, 6, 7, 8, 9], r = ['uniforme', 'regata', 'heroi', 'listrada', 'colete', 'uniforme', 'moletom', 'saia'];
  return { v: 1, mapa: 'rua27', bola: 'volei', nivel: 'normal', volta: true, poder: false, minutos: 5, semente: 1, cores: ['vermelho', 'azul'], vagas: ordem.map((c, i) => ({ tipo: 'bot', dispositivo: null, crianca: c, roupa: r[i] })), ...p };
}
export const gente = s => s.vagas.map((v, i) => ({ ...v, i })).filter(v => v.tipo !== 'bot');
export function entra(s, dispositivo) { if (gente(s).length >= MAX_GENTE || s.vagas.some(v => v.dispositivo === dispositivo)) return -1; const i = s.vagas.findIndex(v => v.tipo === 'bot'); s.vagas[i].tipo = dispositivo[0] === 'r' ? 'remoto' : 'local'; s.vagas[i].dispositivo = dispositivo; return i; }
export function saiDe(s, i) { s.vagas[i].tipo = 'bot'; s.vagas[i].dispositivo = null; }
export function trocaTime(s, i) { const o = i < 4 ? 4 : 0; let j = -1; for (let k = 0; k < 4; k++) if (s.vagas[o + k].tipo === 'bot') { j = o + k; break; } if (j < 0) return i; [s.vagas[i], s.vagas[j]] = [s.vagas[j], s.vagas[i]]; return j; }
/* ninguém repete criança: se a próxima já está em campo ou ainda não foi comprada, pula para a seguinte livre */
export function trocaCrianca(s, i, d, pode = () => true) { let c = s.vagas[i].crianca; do c = (c + d + TURMA.length) % TURMA.length; while (s.vagas.some((v, k) => k !== i && v.crianca === c) || !pode(TURMA[c])); s.vagas[i].crianca = c; }
export function trocaRoupa(s, i, d, pode = () => true) { const l = ROUPAS.filter(pode), n = l.length, k = l.findIndex(r => r.id === s.vagas[i].roupa); s.vagas[i].roupa = l[(k + d + n) % n].id; }
