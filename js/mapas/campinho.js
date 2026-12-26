/* CAMPINHO: o terrão atrás das casas, com trave de pau e mato em volta. Vem da loja. */
export default {
  id: 'campinho', nome: 'Campinho do Zé', preco: 200, frase: 'Terra batida, trave de pau e poeira no pé.', pes: 'descalco', folha: 2560,
  tamanho: [64, 46], fundo: 'cidade', corChao: '#a9713f', risco: 'rgba(255,248,230,.92)', escrito: 'rgba(255,248,230,.5)',
  ceu: { inicio: { alto: '#58a8dc', baixo: '#ffe0a0', sol: '#ffe6b8', forca: 2.7, ambiente: 1.3 }, fim: { alto: '#3a2f6c', baixo: '#f08a5a', sol: '#ff9a62', forca: 1.7, ambiente: 1.2 } },
  chao: [['grama', -24, -12, 24, 12], ['grama', 22, -13, 26, 11], ['grama', -20, 14, 26, 10], ['grama', 20, 14, 26, 10], ['terrao', 0, 0, 40, 13.4], ['queimado', 0, 0, 27.6, 10.8]],
  pecas: [
    ['cerca', -20, -9.4, 0, { w: 14 }], ['cerca', 21, -9.4, 0, { w: 14 }], ['mangueira', -14, -12.6, 0, {}], ['casa', -25, -14.6, 0, { w: 9, d: 6.6, cor: '#8fbf6a', faixa: '#fff1da', telhado: true }], ['casa', 4, -14.4, 0, { w: 9.6, d: 6.6, cor: '#f0b63c', faixa: '#7a3b8e', telhado: true }], ['casa', 24, -14.6, 0, { w: 9, d: 6.6, cor: '#e8788a', faixa: '#2f6fae' }],
    ['varal', 13.4, -11, 0, {}], ['poco', -5.6, -10.6, 0, {}], ['tambor', -2.4, -9.2, 0, {}], ['tambor', -1.4, -9.6, 0, {}], ['galinheiro', 17.6, -12.6, 0, {}], ['feno', 10, -9.6, 20, {}], ['carroca', -20.6, 2.4, 70, {}], ['caixotes', 18.6, -4.2, 20, {}], ['tijolos', 19, 4, 60, {}], ['goiabeira', -21, 13, 0, {}], ['goiabeira', 22, 13, 0, {}], ['moita', -12, 11, 0, {}], ['moita', 13, 10.6, 0, {}], ['moita', 9, -11.8, 0, {}], ['bandeirinhas', -17, 0, 0, { vao: 15 }], ['bandeirinhas', 17, 0, 0, { vao: 15 }]
  ],
  /* traves de pau encostadas atrás das redes, de quando ali é futebol */
  constroi(m) { for (const s of [-1, 1]) { for (const z of [-2.2, 2.2]) m.cil('#d9c29a', s * 15.6, 1.1, z, .09, 2.2, .08, 0, 0, 7); m.cil('#d9c29a', s * 15.6, 2.2, 0, .08, 4.6, .08, Math.PI / 2, 0, 7); } for (let i = 0; i < 16; i++) { const x = -15 + i * 2; m.cil('#2c2a33', x, .16, -6.55, .42, .32, .42, 0, 0, 12); m.cil('#4a4654', x, .33, -6.55, .24, .02, .24, 0, 0, 10); } m.caixa('#8a5a2c', 0, .3, 7, 26, .12, .4); for (let i = 0; i < 9; i++) m.caixa('#6f4623', -12 + i * 3, .14, 7, .16, .28, .34); },
  rede: { cor: '#f0dcb4', mastro: '#8a6238' }, reserva: [[-4.2, -7.7, 0], [2.6, -7.8, 0], [6.6, -7.6, 0], [-7.8, -7.7, 0]], cachorro: [0, -7.6], ambiente: false,
  torcida: () => { const l = []; for (let i = 0; i < 26; i++) { const x = -12.6 + i; if ([-4.2, 2.6, 6.6, -7.8, 0].every(q => Math.abs(q - x) > .55)) l.push([x + Math.sin(i * 7) * .2, 0, -8.1 + Math.cos(i * 5) * .3, 0]); } return l; }
};
