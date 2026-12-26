/* LOJA: moedas e o que já foi comprado, guardados neste navegador. Item novo: ponha um "preco" na bola, criança, roupa ou mapa e ele aparece aqui sozinho. */
import { TURMA, ROUPAS, BOLAS } from './turma.js';
const CHAVE = 'queimado-loja', cofre = { moedas: 60, itens: [] };
try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g && g.moedas >= 0 && Array.isArray(g.itens)) Object.assign(cofre, g); } catch {}
const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(cofre)); } catch {} };
export const moedas = () => cofre.moedas;
export const chave = (tipo, o) => `${tipo}:${o.id || o.nome}`;
export const tem = (tipo, o) => !o.preco || cofre.itens.includes(chave(tipo, o));
export const temFogo = () => tem('bola', BOLAS.find(b => b.fogo));
export function compra(tipo, o) { if (tem(tipo, o) || cofre.moedas < o.preco) return false; cofre.moedas -= o.preco; cofre.itens.push(chave(tipo, o)); guarda(); return true; }
export function ganha(n) { cofre.moedas += n; guarda(); }
export const vitrine = mapas => [['bola', 'Bolas', BOLAS], ['crianca', 'Personagens', TURMA], ['roupa', 'Roupas', ROUPAS], ['mapa', 'Mapas', mapas]].map(([t, n, l]) => [t, n, l.filter(o => o.preco)]);
/* quanto rende uma partida: jogar já vale, ganhar vale mais, e cada jogada boa soma */
export function rende(jogador, ganhou, nivel) { const n = jogador.n, base = 30 + (ganhou ? 25 : 0) + n.queimou * 3 + n.agarrou * 2 + n.esquivou; return Math.round(base * ({ facil: .8, dificil: 1.3 }[nivel] || 1)); }
