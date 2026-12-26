/* TURMA: quem joga, o que veste, com que bola e em que cor. Só dados, nenhum desenho.
   forca: velocidade da bola. mira: acerto. agil: corrida. mao: tempo para agarrar. ginga: esquiva. folego: quanto demora a cansar. 1 é o normal. */
export const TURMA = [
  { nome: 'Caju', pele: '#b97a50', cabelo: '#2a1a14', camisa: '#ff6a2b', short: '#28407a', estilo: 'curto', num: 7, dom: 'Bom em tudo, não falha na hora H.', forca: 1, mira: 1.03, agil: 1.02, mao: 1.04, ginga: 1.02, folego: 1.05 },
  { nome: 'Bia', pele: '#8a5a3c', cabelo: '#2a1a14', camisa: '#ffd23f', short: '#3f6fd8', estilo: 'coques', num: 10, dom: 'Agarra até bolada de adulto.', forca: .95, mira: 1, agil: .99, mao: 1.24, ginga: 1, folego: 1 },
  { nome: 'Juca', pele: '#e8b48c', cabelo: '#c9702e', camisa: '#3fae6a', short: '#6b4a34', estilo: 'bone', extra: '#e34a3a', num: 11, dom: 'Pé de vento: difícil de acertar.', forca: .93, mira: .97, agil: 1.14, mao: .94, ginga: 1.08, folego: 0.9 },
  { nome: 'Nina', pele: '#c98a5e', cabelo: '#3a2218', camisa: '#ff7aa2', short: '#7a4fc0', estilo: 'tranca', num: 9, dom: 'Olho vivo: a bola dela não desvia.', forca: .98, mira: 1.24, agil: 1, mao: 1, ginga: .98, folego: 1.02 },
  { nome: 'Tonho', pele: '#5f3b28', cabelo: '#18100c', camisa: '#f4f0e4', short: '#e34a3a', estilo: 'black', num: 4, dom: 'Fôlego de sobra e mão firme.', forca: 1.07, mira: 1, agil: .97, mao: 1.13, ginga: .93, folego: 1.25 },
  { nome: 'Dudu', pele: '#f0c8a4', cabelo: '#5a3a22', camisa: '#4ab3e0', short: '#2f4a6a', estilo: 'cuia', num: 3, dom: 'Mergulha mais longe que todos.', forca: .95, mira: .98, agil: 1.02, mao: 1, ginga: 1.24, folego: 1 },
  { nome: 'Tuca', pele: '#b97a50', cabelo: '#4a2c1c', camisa: '#f07d1f', short: '#2f6b4a', estilo: 'cuia', num: 8, dom: 'Joga em todo canto da quadra.', forca: 1.04, mira: 1.04, agil: 1.02, mao: .98, ginga: 1.02, folego: 1.08 },
  { nome: 'Firula', pele: '#e8b48c', cabelo: '#8a4a22', camisa: '#c94fb0', short: '#33305c', estilo: 'bone', extra: '#ffc93c', num: 17, dom: 'Ginga de sobra, braço de menos.', forca: .9, mira: .99, agil: 1.07, mao: .98, ginga: 1.2, folego: 0.92 },
  { nome: 'Trovão', pele: '#5f3b28', cabelo: '#18100c', camisa: '#2f6fae', short: '#e0a02c', estilo: 'black', num: 99, dom: 'A bolada mais forte da rua.', forca: 1.2, mira: .93, agil: 1.01, mao: .94, ginga: .95, folego: 0.86 },
  { nome: 'Mola', pele: '#8a5a3c', cabelo: '#2a1a14', camisa: '#5fae4a', short: '#7a3b8e', estilo: 'coques', num: 21, dom: 'Escapa e já responde.', forca: 1.02, mira: .98, agil: 1.07, mao: .96, ginga: 1.12, folego: 1.04 },
  { nome: 'Bico', pele: '#f0c8a4', cabelo: '#c9702e', camisa: '#d9432f', short: '#40405a', estilo: 'curto', num: 13, dom: 'Mira no pé e queima.', forca: 1.05, mira: 1.16, agil: .97, mao: .97, ginga: .97, folego: 0.95 },
  { nome: 'Régua', pele: '#c98a5e', cabelo: '#3a2218', camisa: '#8fcfd6', short: '#6b4a34', estilo: 'tranca', num: 5, dom: 'Acerta lá dos Queimados.', forca: 1.07, mira: 1.18, agil: .93, mao: 1.03, ginga: .95, folego: 1.1 },
  /* os quatro da loja */
  { nome: 'Faísca', preco: 180, pele: '#e8b48c', cabelo: '#ff7a1a', camisa: '#2c2a33', short: '#d9432f', estilo: 'moicano', num: 66, dom: 'Braço rápido e pavio curto.', forca: 1.15, mira: 1.06, agil: 1.06, mao: .96, ginga: 1, folego: .95 },
  { nome: 'Zefa', preco: 180, pele: '#5f3b28', cabelo: '#2a1a14', camisa: '#7a4fc0', short: '#ffc93c', estilo: 'cacheado', num: 12, dom: 'Muralha: segura e não cansa.', forca: 1.02, mira: 1.02, agil: 1, mao: 1.25, ginga: 1, folego: 1.25 },
  { nome: 'Pipoca', preco: 220, pele: '#c98a5e', cabelo: '#3a2218', camisa: '#4ab3e0', short: '#fff4d6', estilo: 'rabo', num: 20, dom: 'Pula, rola e some da frente.', forca: .98, mira: 1, agil: 1.15, mao: 1, ginga: 1.25, folego: 1.08 },
  { nome: 'Cabeção', preco: 260, pele: '#f0c8a4', cabelo: '#4a2c1c', camisa: '#5fae4a', short: '#40405a', estilo: 'oculos', num: 1, dom: 'Calcula tudo: mira de laboratório.', forca: 1.08, mira: 1.26, agil: .97, mao: 1.12, ginga: 1, folego: 1 }
];
export const ATRIBUTOS = [['forca', 'Força'], ['mira', 'Mira'], ['agil', 'Corrida'], ['mao', 'Agarrar'], ['ginga', 'Esquiva'], ['folego', 'Fôlego']];

export const ROUPAS = [
  { id: 'uniforme', nome: 'Uniforme' }, { id: 'regata', nome: 'Regata' }, { id: 'listrada', nome: 'Listrada' }, { id: 'jardineira', nome: 'Jardineira' },
  { id: 'colete', nome: 'Colete' }, { id: 'heroi', nome: 'Capa de herói' }, { id: 'saia', nome: 'Saia rodada' }, { id: 'moletom', nome: 'Moletom' },
  { id: 'cangaceiro', nome: 'Cangaceiro', preco: 150 }, { id: 'quimono', nome: 'Quimono', preco: 120 }, { id: 'dourado', nome: 'Craque de ouro', preco: 300 }
];
export const CORES = [
  { id: 'vermelho', nome: 'Vermelho', camisa: '#e0342c', escura: '#8f1d1a', clara: '#ffd9cf', short: '#ffffff' },
  { id: 'azul', nome: 'Azul', camisa: '#1f5fd0', escura: '#182a57', clara: '#cfe2ff', short: '#182a57' },
  { id: 'verde', nome: 'Verde', camisa: '#1f9a52', escura: '#115031', clara: '#ffe27a', short: '#ffffff' },
  { id: 'laranja', nome: 'Laranja', camisa: '#f0761a', escura: '#8a3c08', clara: '#fff1da', short: '#33302c' },
  { id: 'roxo', nome: 'Roxo', camisa: '#7a3fc4', escura: '#40206c', clara: '#ffd23f', short: '#40206c' },
  { id: 'rosa', nome: 'Rosa', camisa: '#ee4f93', escura: '#8f2354', clara: '#fff1f6', short: '#ffffff' },
  { id: 'preto', nome: 'Preto', camisa: '#2c2a33', escura: '#121116', clara: '#ffffff', short: '#2c2a33' }
];
/* vel: velocidade. agarra: tamanho da janela para segurar. quica: quanto pula. curva: quanto o vento leva. g: peso. efeito: quanto obedece ao direcional no ar */
export const BOLAS = [
  { id: 'leite', nome: 'Dente de leite', frase: 'Leve: faz curva e o vento leva.', vel: .94, agarra: 1.12, quica: .72, curva: 2.4, g: 7.5, efeito: 9, cor: '#fffdf6' },
  { id: 'fogao', nome: 'Dente de leite no fogão', curto: 'Leite no fogão', frase: 'A bola raiz: passada no fogo até endurecer. Voa reta e arde.', vel: 1.1, agarra: .92, quica: .66, curva: .5, g: 8.4, efeito: 5, cor: '#f3e2bd' },
  { id: 'volei', nome: 'Bola de vôlei', frase: 'Equilibrada, boa para começar.', vel: 1, agarra: 1, quica: .62, curva: .5, g: 9, efeito: 6, cor: '#ffd23f' },
  { id: 'borracha', nome: 'Bola de borracha', frase: 'Quica muito e volta da parede.', vel: 1.04, agarra: .9, quica: .88, curva: .8, g: 9, efeito: 6, cor: '#e0342c' },
  { id: 'meia', nome: 'Bola de meia', frase: 'Não quica. Fácil de agarrar.', vel: .86, agarra: 1.3, quica: .16, curva: .3, g: 10, efeito: 3, cor: '#b9b2c6' },
  { id: 'capotao', nome: 'Capotão', frase: 'Pesada, rápida e ruim de segurar.', vel: 1.14, agarra: .8, quica: .4, curva: .15, g: 10, efeito: 2, cor: '#8a4a22' },
  { id: 'praia', nome: 'Bola de praia', preco: 90, frase: 'Enorme de leve: flutua e engana todo mundo.', vel: .84, agarra: 1.18, quica: .8, curva: 3.4, g: 6, efeito: 13, cor: '#fffdf6' },
  { id: 'coco', nome: 'Coco seco', preco: 160, frase: 'Pesado e torto: quica para onde quer.', vel: 1.12, agarra: .78, quica: .5, curva: 1.2, g: 11, efeito: 2, cor: '#6b4427' },
  { id: 'fogo', nome: 'Bola de fogo', preco: 400, fogo: true, frase: 'Bolada perfeita pega fogo: ninguém agarra, só esquivando.', vel: 1.08, agarra: .9, quica: .6, curva: .4, g: 8.6, efeito: 6, cor: '#ff6a1a' }
];
export const NIVEIS = {
  facil:   { nome: 'Fácil',   vel: .86, agarra: .12, esquiva: .26, reage: .34, perfeita: .08, calma: 1.5, erro: 1.9 },
  normal:  { nome: 'Normal',  vel: .95, agarra: .2,  esquiva: .38, reage: .24, perfeita: .2,  calma: 1,   erro: 1.2 },
  dificil: { nome: 'Difícil', vel: 1.02, agarra: .26, esquiva: .44, reage: .15, perfeita: .42, calma: .65, erro: .8 }
};
