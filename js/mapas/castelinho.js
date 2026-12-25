/* CASTELINHO: o ginásio do bairro, com cara de castelo, arquibancada em três lados e placar luminoso. */
const passos = 7, sobe = .55, fundo = .95;
export default {
  id: 'castelinho', nome: 'Castelinho', frase: 'Ginásio cheio, placar aceso e tênis no pé.', pes: 'tenis', folha: 2560,
  tamanho: [50, 40], fundo: 'ginasio', corChao: '#2a2140',
  ceu: { inicio: { alto: '#1b1230', baixo: '#3a2656', sol: '#fff3df', forca: 2.5, ambiente: 1.5 }, fim: { alto: '#1b1230', baixo: '#3a2656', sol: '#fff3df', forca: 2.5, ambiente: 1.5 } },
  chao: [['piso', 0, 0, 50, 40], ['queimado', 0, 0, 27.6, 10.8]], pecas: [], rede: { cor: '#ffffff', mastro: '#ffc93c' },
  reserva: [[-4.6, -7.15, 0], [-3.2, -7.15, 0], [3.2, -7.15, 0], [4.6, -7.15, 0]], ambiente: true,
  constroi(m, { letreiro, placa, parede }) {
    /* cada parede é uma peça à parte: some inteira quando a câmera vai para trás dela */
    const norte = parede('norte'), lados = { '-1': parede('oeste'), 1: parede('leste') };
    const pedra = '#d9a066', pedra2 = '#c98d55', faixa = '#8e2f4c';
    /* arquibancadas */
    for (let i = 0; i < passos; i++) { const h = .7 + i * sobe, z = -8.7 - i * fundo; m.caixa(i % 2 ? '#7d6fa8' : '#8f80bb', 0, h / 2, z, 34, h, fundo); m.caixa('#ffc93c', 0, h + .01, z + fundo / 2 - .05, 34, .03, .08);
      if (i < 6) for (const s of [-1, 1]) { const x = s * (16.5 + i * fundo); m.caixa(i % 2 ? '#7d6fa8' : '#8f80bb', x, h / 2, -1, fundo, h, 14); m.caixa('#ffc93c', x - s * (fundo / 2 - .05), h + .01, -1, .08, .03, 14); } }
    for (const x of [-8.6, 8.6]) for (let i = 0; i < passos; i++) m.caixa('#fff1da', x, .7 + i * sobe + .015, -8.7 - i * fundo, 1.1, .04, fundo * .7);
    /* muralha com ameias, torres e janelas acesas */
    norte.caixa(pedra, 0, 4.2, -16.2, 44, 8.4, .8); norte.caixa(faixa, 0, 5, -15.78, 44, .5, .1); for (const s of [-1, 1]) { lados[s].caixa(pedra, s * 22.2, 4.2, -3, .8, 8.4, 27); lados[s].caixa(faixa, s * 21.78, 5, -3, .1, .5, 27); for (let i = 0; i < 10; i++) lados[s].caixa(pedra2, s * 22.2, 8.9, -15 + i * 2.6, .95, 1.1, 1.3); }
    for (let i = 0; i < 17; i++) norte.caixa(pedra2, -20.8 + i * 2.6, 8.9, -16.2, 1.3, 1.1, .95);
    for (let i = 0; i < 40; i++) norte.caixa(pedra2, ((i * 7.31) % 42) - 21, 1.2 + ((i * 3.7) % 6.6), -15.77, 1, .42, .06);
    for (const x of [-21.4, 21.4]) { norte.cil(pedra, x, 5.4, -15.4, 2.2, 10.8, 2.1, 0, 0, 16); norte.cil(faixa, x, 9.6, -15.4, 2.3, .5, 2.3, 0, 0, 16); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; norte.caixa(pedra2, x + Math.cos(a) * 2, 11.2, -15.4 + Math.sin(a) * 2, .9, 1, .9, -a); } }
    for (const x of [-16.4, -12.6, 12.6, 16.4]) { norte.caixa('#ffe9a8', x, 6.7, -15.75, 1, 1.5, .08); norte.cil('#ffe9a8', x, 7.45, -15.75, .5, .08, .5, Math.PI / 2, 0, 14); norte.caixa(faixa, x, 6.9, -15.7, .09, 2, .09); norte.caixa(faixa, x, 6.7, -15.7, 1, .09, .09); }
    /* refletores */
    for (const x of [-10.4, 10.4]) { norte.caixa('#4a4060', x, 9.2, -14.6, 3.4, .24, .24); for (let i = 0; i < 4; i++) { norte.caixa('#4a4060', x - 1.2 + i * .8, 8.95, -14.5, .66, .5, .3); norte.caixa('#fffbe6', x - 1.2 + i * .8, 8.9, -14.32, .54, .38, .06); } }
    /* placas em volta da quadra e bancos dos reservas */
    const nomes = ['PADARIA DO SEU ZÉ', 'RUA 27', 'SORVETE DO JUCA', 'QUEIMADO', 'MERCADINHO DA NINA', 'BICICLETARIA MOLA']; nomes.forEach((n, i) => placa(n, ['#ffc93c', '#1f5fd0', '#ee4f93', '#d9432f', '#1f9a52', '#7a3fc4'][i], -11.5 + i * 4.6, .45, -6.12, 4.5, .8));
    /* o lado de cá: duas fileiras baixas, de costas para a câmera */
    for (let i = 0; i < 2; i++) { m.caixa(i ? '#7d6fa8' : '#8f80bb', 0, .15, 8.6 + i * 1.1, 31, .3, 1.1); m.caixa('#ffc93c', 0, .31, 8.08 + i * 1.1, 31, .03, .08); }
    m.caixa('#fff1da', 0, .22, 6.2, 27.8, .44, .14); m.caixa(faixa, 0, .46, 6.2, 27.8, .06, .2);
    for (const x of [-3.9, 3.9]) { m.caixa('#4a4060', x, .42, -7.5, 4.2, .1, .5); m.caixa('#4a4060', x, .2, -7.5, 4, .4, .1); }
    letreiro('CASTELINHO', 0, 9.75, -15.7, 13, 2);
  },
  torcida: () => { const l = []; for (let i = 0; i < passos; i++) { const y = .7 + i * sobe; for (let j = 0; j < 42; j++) { const x = -16.4 + j * .8 + (i % 2) * .3; if (Math.abs(Math.abs(x) - 8.6) < .85 || (j * 13 + i * 29) % 11 < 2) continue; l.push([x, y, -8.8 - i * fundo, 0]); } if (i < 6) for (const s of [-1, 1]) for (let j = 0; j < 16; j++) if ((j * 7 + i * 5 + s) % 9 > 1) l.push([s * (16.6 + i * fundo), y, -7.4 + j * .82, -s * Math.PI / 2]); } for (let i = 0; i < 2; i++) for (let j = 0; j < 37; j++) if ((j * 5 + i * 3) % 7) l.push([-14.8 + j * .82 + i * .3, .3, 8.6 + i * 1.1, Math.PI]); return l; }
};
