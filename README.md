# Queimado

Jogo de queimado em 3D, 4 contra 4, offline (1 a 4 jogadores no mesmo aparelho) ou online. Bots completam os times.
Mapas: Rua 27 e Castelinho, mais o Campinho do Zé e a Praia do Futuro na loja.

## Publicar no GitHub Pages

1. Envie todos os arquivos desta pasta para a raiz do repositório (o `index.html` precisa ficar na raiz).
2. No GitHub: Settings > Pages > Source: "Deploy from a branch", branch `main`, pasta `/ (root)`, Save.
3. O endereço aparece na mesma página depois de um ou dois minutos.

## Rodar no computador

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia módulos em `file://`.
Na pasta do jogo, rode `python3 -m http.server 8000` e abra http://localhost:8000

## Celular como controle e modo online

Funcionam no site publicado, sem servidor próprio: os aparelhos se ligam direto um no outro (WebRTC) e o servidor público gratuito do [PeerJS](https://peerjs.com) só apresenta os dois lados.
Todos precisam de internet. Redes muito fechadas, como as de escola ou empresa, podem bloquear a conexão.

- **Controle:** na tela "Como cada um vai jogar?", toque em "Mostrar QR code" e aponte a câmera do celular. Ele abre `controle.html`.
- **Online:** quem cria a sala passa o código de 5 números ou o link. A partida roda no aparelho de quem criou.
- Para testar tudo num computador só, sem internet, abra o jogo com `?canal=1` em duas janelas.

## Controles

| | Queimar (segure) | Passar | Agarrar | Esquivar | Pular | Abaixar | Zoar |
|---|---|---|---|---|---|---|---|
| Xbox | X ou RT | Y | RB | LB | A | B | LT |
| PlayStation | □ ou R2 | △ | R1 | L1 | ✕ | ○ | L2 |
| Nintendo | Y ou ZR | X | R | L | B | A | ZL |
| Teclado | F | G | R | H | Espaço | C ou Shift | E |
| Teclado setas | vírgula | ponto | M | ponto e vírgula | Enter | Shift direito | N |

Mouse: o cursor mira; o esquerdo queima (sem a bola, agarra), o direito passa (sem a bola, esquiva) e a rodinha pula.
Nos menus, o botão de pular confirma e o de abaixar volta. Controle genérico com botões trocados: use "Configurar" na tela de controles.

## Onde mexer

- `js/turma.js`: crianças, roupas, cores, bolas e dificuldade. Quem tem `preco` vai para a loja
- `js/loja.js`: moedas e quanto cada partida rende
- `js/partida.js`: regras, física e bots (sem desenho nem som)
- `js/sala.js`: configuração da partida em JSON
- `js/rede.js` e `controle.html`: conexão entre aparelhos e o controle do celular
- `js/controles.js`: controles, teclado, mouse e toque
- `js/replay.js`: gravar o vídeo do replay e guardar jogadas no navegador. A fita, a câmera e os botões do reprodutor ficam em `js/jogo.js`
- `js/som.js` e `js/musica.js`: efeitos e música, tocados na hora, sem arquivos de áudio
- `js/mapas/`: um arquivo por mapa; novos mapas entram na lista de `js/cenario.js`

As moedas e compras ficam salvas no navegador de cada aparelho.

Bibliotecas incluídas em `js/lib`, todas com licença MIT: three.js 0.160, PeerJS 1.5.4 e qrcode-generator 1.4.4.

## Tela dividida e câmera

- Com 2, 3 ou 4 jogadores no mesmo aparelho, escolha "Tela dividida" em "Como cada um vai jogar?" ou no menu de pausa. Com 3, o quarto canto mostra a quadra toda.
- Cada jogador tem a própria câmera. O botão de câmera ao lado do pausar abre o painel: Perto, Padrão, Longe e Aérea, com distância, giro e inclinação. Tudo fica guardado no aparelho.
- Atalho de zoom: V (teclado WASD), B (teclado setas) ou Select (controle).

## Replay

- No ponto, a jogada passa sozinha em câmera lenta. Dá para desligar na pausa.
- **Ver replay**, na pausa, mostra as últimas 5 queimadas. No fim da partida há **Rever a última jogada**. Quem está de visita em uma sala online só abre no fim.
- No reprodutor: linha do tempo, voltar e avançar (um toque anda 1 segundo, segurar passa sem parar e, pausado, anda um quadro), 0,25x, 0,5x, 1x e 2x. Arrastar a cena gira a câmera; a rodinha ou dois dedos aproximam.

| | Tocar | Voltar e avançar | Velocidade | Do começo | Sair |
|---|---|---|---|---|---|
| Teclado | Espaço | ← → | ↑ ↓ | Home | Esc |
| Controle | A no botão | LB e RB | LT e RT | Y | B |

- **Salvar vídeo** grava a jogada em tempo real, com som, em MP4 ou WebM, conforme o navegador. Em 1x sai com a câmera lenta de sempre; nas outras, na velocidade escolhida.
- **Guardar no jogo** põe a jogada em **Meus replays**, no menu inicial: até 20, só naquele navegador. Se o formato das fotos mudar, some 1 em `FORMATO`, em `js/replay.js`.
