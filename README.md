# Queimado

Jogo de queimado em 3D, 4 contra 4, para 1 a 4 jogadores no mesmo aparelho. Bots completam os times.
Dois mapas: Rua 27 e Castelinho.

## Publicar no GitHub Pages

1. Envie todos os arquivos desta pasta para a raiz do repositório (o `index.html` precisa ficar na raiz).
2. No GitHub: Settings > Pages > Source: "Deploy from a branch", branch `main`, pasta `/ (root)`, Save.
3. O endereço aparece na mesma página depois de um ou dois minutos.

## Rodar no computador

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia módulos em `file://`.
Na pasta do jogo, rode `python3 -m http.server 8000` e abra http://localhost:8000

## Controles

| | Queimar (segure) | Passar | Agarrar | Esquivar | Pular | Abaixar | Zoar |
|---|---|---|---|---|---|---|---|
| Controle | X (□) ou R2 | Y (△) | R1 | L1 | A (✕) | B (○) | L2 |
| Teclado | F | G | R | H | Espaço | C ou Shift | E |
| Teclado 2 | vírgula | ponto | M | ponto e vírgula | Enter | Shift direito | N |

O mouse joga junto com o Teclado 1. O cursor mira; o esquerdo queima (sem a bola, agarra), o direito passa (sem a bola, esquiva) e a rodinha pula.

No menu de pausa dá para mudar a câmera (eixo, inclinação e 4 zooms), o volume de efeitos e música, e trocar entre teclado e controle no meio da partida. V no teclado ou Select no controle troca o zoom.

A ajuda na tela liga e desliga no menu de pausa. No celular e no tablet ela começa desligada.

## Onde mexer

- `js/turma.js`: crianças, roupas, cores, bolas e dificuldade dos bots
- `js/partida.js`: regras, física e bots (sem desenho nem som)
- `js/sala.js`: configuração da partida em JSON, base do futuro modo online
- `js/controles.js`: controle, teclado e toque
- `js/som.js` e `js/musica.js`: efeitos e música, tocados na hora, sem arquivos de áudio
- `js/mapas/`: um arquivo por mapa; novos mapas entram na lista de `js/cenario.js`

Usa [three.js](https://threejs.org) 0.160 (licença MIT), já incluído em `js/lib`.
