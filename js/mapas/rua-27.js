/* RUA 27 para o queimado: a mesma rua do Esconde-Esconde, alargada para caber 4 contra 4.
   Medidas em metros, centro em 0,0. A quadra ocupa x de -12.2 a 12.2 e z de -6 a 6. */
export default {
  id: 'rua27', nome: 'Rua 27', frase: 'Asfalto raiz, giz no chão e pé descalço.', pes: 'descalco', folha: 3072,
  tamanho: [64, 46], fundo: 'cidade', corChao: '#b98a5c',
  ceu: { inicio: { alto: '#4f9bd6', baixo: '#ffd08a', sol: '#ffd9a0', forca: 2.6, ambiente: 1.3 }, fim: { alto: '#2c2f6c', baixo: '#e9775f', sol: '#ff8a5c', forca: 1.7, ambiente: 1.2 } },
  chao: [['grama', -20, 14, 20, 9], ['grama', 20, 14.5, 20, 8], ['asfalto', 0, 0, 64, 12], ['queimado', 0, 0, 24.4, 10.8], ['amarelinha', 17, 2.6, 5.6, 1.6]],
  pecas: [
    ['calcadaAlta', 0, -7.2, 0, { w: 62.4, d: 2.4, h: .16 }], ['calcadaAlta', 0, 7.2, 180, { w: 62.4, d: 2.4, h: .16 }], ['mureta', 0, 8.65, 0, { w: 62.4, cor: '#e8b36a' }],
    ['casa', -23.5, -12.2, 0, { w: 9, d: 6.6, cor: '#e06a3a', faixa: '#fff1da', telhado: true }], ['casa', -13, -12.2, 0, { w: 8.6, d: 6.6, cor: '#f3ead6', faixa: '#2f6fae' }],
    ['muro', -8, -11.4, 90, { w: 5, cor: '#cf9a86' }], ['mangueira', -4.4, -14.4, 0, {}], ['monteAreia', -.6, -11.4, 0, {}], ['tijolos', -6, -10.2, 90, {}],
    ['venda', 6.4, -12.2, 0, { w: 8, d: 6.6 }], ['casa', 15.6, -12.2, 0, { w: 8.6, d: 6.6, cor: '#7d8fd0', faixa: '#ffe08a', telhado: true }], ['casa', 25.4, -12.2, 0, { w: 9, d: 6.6, cor: '#e8788a', faixa: '#fff1da' }],
    ['goiabeira', 10.9, -16, 0, {}], ['poste', -9.6, -8.1, 0, {}], ['orelhao', 11.6, -8.2, 0, {}], ['banco', 1.2, -8.1, 0, {}], ['carrinho', -12.4, -8, 0, {}],
    ['kombi', 19, -4.2, 0, { cor: '#d9553f' }], ['fusca', -18.4, 3.9, 0, { cor: '#4aa3df' }], ['fusca', 25, 4, 180, { cor: '#f2c230' }], ['caixotes', -15.6, -4.6, 20, {}],
    ['postinho', -26, -7, 0, {}], ['postinho', 24, -7, 0, {}], ['bandeirinhas', -15.2, 0, 0, { vao: 15 }], ['bandeirinhas', 15.2, 0, 0, { vao: 15 }],
    ['goiabeira', -21, 14, 0, {}], ['goiabeira', 22, 14, 0, {}], ['moita', -14, 11, 0, {}], ['moita', 15, 11, 0, {}]
  ],
  rede: { cor: '#e8dcc0', mastro: '#a87a4b' },
  /* quem ficou de fora assiste da calçada: [x, z, giro] */
  reserva: [[-3.6, -7.1, 0], [3.2, -7, 0], [6.4, -7.2, 0], [-6.6, -7, 0]], cachorro: [4.9, -7], ambiente: false,
  torcida: () => { const l = []; for (let i = 0; i < 22; i++) { const x = -11.4 + i * 1.08; if (Math.abs(x - 1.2) > 1.3 && Math.abs(x + 9.6) > .5) l.push([x + Math.sin(i * 7) * .25, .16, -7.75 + Math.cos(i * 5) * .15, 0]); } return l; }
};
