/* PRAIA: quadra riscada na areia, mar no fundo, coqueiro, barraca e jangada. Vem da loja. */
function coqueiro(m, x, z, h, inclina) {
  let px = x, y = 0; for (let i = 0; i < 9; i++) { const k = i / 8, nx = x + inclina * k * k * 1.7; m.cil(i % 2 ? '#8f6a45' : '#a57d54', (px + nx) / 2, y + h / 18, z, .23 - k * .08, h / 8.4, .2 - k * .08, 0, 0, 8); px = nx; y += h / 9; }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; for (let j = 0; j < 5; j++) { const r = .45 + j * .55, q = y + .45 - (j * j) * .1; m.caixa(j % 2 ? '#3f8f45' : '#4ea552', px + Math.cos(a) * r, q, z + Math.sin(a) * r, .68, .05, .62 - j * .1, -a, 0, -.12 - j * .16); } } for (let i = 0; i < 4; i++) m.bola('#5b8a35', px + Math.cos(i * 1.6) * .3, y - .05, z + Math.sin(i * 1.6) * .3, .2);
}
function guardaSol(m, x, z, c1, c2) { m.cil('#fff1da', x, 1.1, z, .05, 2.2, .05, 0, 0, 6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; m.caixa(i % 2 ? c1 : c2, x + Math.cos(a) * .62, 2.15, z + Math.sin(a) * .62, 1.24, .06, .98, -a, 0, -.28); } m.bola('#ffc93c', x, 2.42, z, .1); m.caixa(c1, x + 1.1, .3, z + .3, .7, .08, 1.5); m.caixa(c1, x + 1.1, .62, z - .5, .7, .75, .08, 0, -.4); }
export default {
  id: 'praia', nome: 'Praia do Futuro', preco: 350, frase: 'Areia fofa, coqueiro, jangada e mar no fundo.', pes: 'descalco', folha: 2560,
  tamanho: [72, 56], fundo: 'praia', corChao: '#efd59a', risco: '#1f5fd0', escrito: 'rgba(31,95,208,.42)',
  ceu: { inicio: { alto: '#2f9be0', baixo: '#d6f1fa', sol: '#fff0cf', forca: 2.7, ambiente: 1.45 }, fim: { alto: '#45307c', baixo: '#ffa06a', sol: '#ff9e66', forca: 1.8, ambiente: 1.25 } },
  /* areia clara reflete muito: à noite pede menos luz */
  noite: { forca: .6, ambiente: .62, poste: 30 },
  chao: [['areia', 0, 0, 72, 56], ['mar', 0, -21.4, 72, 13.2], ['queimado', 0, 0, 27.6, 10.8]], pecas: [['caixotes', 12.6, -10, 15, {}], ['banco', -3, -9.6, 0, {}]],
  constroi(m, { placa }) {
    for (const [x, z, h, i] of [[-19, -10.6, 6.2, 1], [-16.6, -12.2, 7.2, -.7], [18, -11.4, 6.8, -1], [21.4, -9.6, 5.8, .8], [27, -3, 6.4, -1], [-26, -2, 6.6, 1], [-22, 12, 6, 1], [23, 13, 6.4, -1]]) coqueiro(m, x, z, h, i);
    guardaSol(m, -11.6, -10.6, '#d9432f', '#fff1da'); guardaSol(m, -7.4, -11.4, '#1f5fd0', '#ffd23f'); guardaSol(m, 15.6, -9.8, '#1f9a52', '#fff1da'); guardaSol(m, -20, 4, '#ee4f93', '#fff1da');
    /* barraca de palha */
    for (const x of [3.4, 9.4]) for (const z of [-13.2, -9.8]) m.cil('#8f6a45', x, 1.3, z, .1, 2.6, .09, 0, 0, 7); m.caixa('#c99a52', 6.4, .55, -9.9, 6.1, 1.1, .5); m.caixa('#fff1da', 6.4, 1.13, -9.9, 6.4, .08, .8); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.caixa(i % 2 ? '#d9b56a' : '#c79f54', 6.4, 2.75 + i * .3, -11.5 + s * (2.1 - i * .55), 7.4 - i * .3, .14, .8, 0, s * .5); m.caixa('#b8904a', 6.4, 3.9, -11.5, 6.4, .16, .5); for (let i = 0; i < 5; i++) m.bola('#5b8a35', 4.4 + i * .7, 1.33, -9.85, .17); placa('BARRACA DA ZEFA', '#d9432f', 6.4, 2.2, -9.62, 4.6, .8);
    /* jangadas */
    for (const [x, z, c] of [[-2, -17.6, '#fff1da'], [24, -19, '#ffc93c'], [-26, -20, '#ee8a5a']]) { for (let i = 0; i < 5; i++) m.cil('#b98a55', x, .16, z - .7 + i * .35, .17, 5, .15, 0, Math.PI / 2, 7); m.cil('#8f6a45', x - .4, 2.6, z, .07, 5, .05, 0, 0, 6); for (let i = 0; i < 9; i++) m.caixa(c, x + .1 + (9 - i) * .16, .9 + i * .44, z, (9 - i) * .34 + .16, .46, .05); }
    for (let i = 0; i < 9; i++) m.caixa(['#d9432f', '#1f5fd0', '#ffc93c'][i % 3], -14 + i * 3.4, .04, 8.6 + (i % 2) * 1.2, 1, .05, 2, i * .3); },
  rede: { cor: '#ffffff', mastro: '#d9b56a' }, reserva: [[-4.6, -7.4, 0], [1.4, -7.5, 0], [4.6, -7.3, 0], [-8, -7.4, 0]], cachorro: [0, -7.3], ambiente: false,
  torcida: () => { const l = []; for (let i = 0; i < 24; i++) { const x = -12.4 + i * 1.07; if ([-4.6, 1.4, 4.6, -8, 0].every(q => Math.abs(q - x) > .6)) l.push([x, 0, -8 + Math.cos(i * 5) * .3, 0]); } return l; }
};
