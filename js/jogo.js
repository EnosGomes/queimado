/* QUEIMADO: menus, câmera, placar e som. As regras e os bots moram em partida.js; a sala, em sala.js. */
import * as THREE from 'three';
import { TURMA, ATRIBUTOS, ROUPAS, CORES, BOLAS, NIVEIS } from './turma.js';
import { Partida, CAMPO, REGRAS, DT, MIRA } from './partida.js';
import { salaNova, gente, entra, saiDe, trocaTime, trocaCrianca, trocaRoupa, MAX_GENTE } from './sala.js';
import { MAPAS, Cenario } from './cenario.js';
import { Jogador, rosto } from './jogador.js';
import { caramelo } from './boneco.js';
import { teclas, dedo, rato, ACOES, NOME_ACAO, pads, virtuais, bruto, entradas, naQuadra, tudoJunto, nomeDisp, marca, legenda, temMapa, gravaMapa, apertado, repouso, avisa, treme } from './controles.js';
import { moedas, tem, temFogo, compra, ganha, vitrine, rende } from './loja.js';
import { abreSala, entraNaSala, podeConectar, desenhaQR } from './rede.js';
import { som } from './som.js';
import { formatoVideo, gravaVideo, salvaArquivo, podeCompartilhar, compartilha, guardaReplay, listaReplays, pegaReplay, apagaReplay, MAX_REPLAYS } from './replay.js';

const $ = i => document.getElementById(i), lerp = (a, b, t) => a + (b - a) * t, corDe = id => CORES.find(c => c.id === id);
const guarda = { le(k, p) { try { return JSON.parse(localStorage.getItem('queimado-' + k)) ?? p; } catch { return p; } }, poe(k, v) { try { localStorage.setItem('queimado-' + k, JSON.stringify(v)); } catch {} } };
const COR_J = ['#ffc93c', '#5fe0a8', '#ff9ad8', '#8fc4ff'];

/* ================= CENA ================= */
const rend = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance' });
/* celular e tablet têm toque; TV e computador não contam, mesmo que o ponteiro seja grosso */
const toque = matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0 && !/TV|Tizen|Web0S|webOS|BRAVIA|AFT[A-Z]|CrKey|Xbox|PlayStation/i.test(navigator.userAgent), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; let escala = Math.min(devicePixelRatio, toque ? 1.6 : 1.75);
rend.localClippingEnabled = true; rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.08;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 420); cena.fog = new THREE.Fog('#fff', 60, 190);
const sol = new THREE.DirectionalLight('#fff', 2), amb = new THREE.HemisphereLight('#fff', '#a77a55', 1.2);
sol.position.set(-20, 32, 18); sol.castShadow = true; sol.shadow.mapSize.setScalar(toque ? 1536 : 2048); Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 5, far: 90 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; cena.add(sol, amb);
/* de noite: dois postes na quadra. A terceira luz é da bola pegando fogo */
const postes = [-7.5, 7.5].map(x => { const l = new THREE.PointLight('#ffc46b', 0, 26, 1.6); l.position.set(x, 6.2, -4.4); cena.add(l); return l; }), brasa = new THREE.PointLight('#ff7a1a', 0, 7, 1.6); cena.add(brasa);
let escuro = guarda.le('escuro', false); const NOITE = { alto: '#0b1030', baixo: '#2b2f66', sol: '#a9bdff', forca: 1.15, ambiente: 1 }, NOITE_GINASIO = { alto: '#0d0820', baixo: '#1d1238', sol: '#ffe9c4', forca: 1.7, ambiente: .8 };
const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 a,b;varying vec3 v;void main(){vec3 d=normalize(v);gl_FragColor=vec4(mix(b,a,pow(clamp(d.y*1.9,0.,1.),.7)),1.);
  #include <colorspace_fragment>
  }` })); cena.add(ceu);
const ca = new THREE.Color(), cb = new THREE.Color();
function luz(t) { const N = cen.mapa.ambiente ? NOITE_GINASIO : { ...NOITE, ...cen.mapa.noite }, { inicio: i, fim: f } = escuro ? { inicio: N, fim: N } : cen.mapa.ceu; for (const p of postes) p.intensity = escuro && !cen.mapa.ambiente ? cen.mapa.noite?.poste ?? 95 : 0; const mix = (o, k) => o.copy(ca.set(i[k]).lerp(cb.set(f[k]), t)); mix(ceu.material.uniforms.a.value, 'alto'); mix(ceu.material.uniforms.b.value, 'baixo'); mix(sol.color, 'sol'); mix(cena.fog.color, 'baixo'); mix(amb.color, 'baixo').lerp(ca.set('#d8e4ff'), cen.mapa.ambiente ? .9 : .55); sol.intensity = lerp(i.forca, f.forca, t); amb.intensity = lerp(i.ambiente, f.ambiente, t); }

/* ================= SALA ================= */
const antiga = guarda.le('sala', null); let sala = salaNova();
if (antiga?.v === 1 && antiga.vagas?.length === 8 && MAPAS.some(m => m.id === antiga.mapa && tem('mapa', m)) && BOLAS.some(b => b.id === antiga.bola && tem('bola', b)) && NIVEIS[antiga.nivel] && antiga.cores?.every(corDe) && antiga.cores[0] !== antiga.cores[1] && new Set(antiga.vagas.map(v => v.crianca)).size === 8 && antiga.vagas.every(v => TURMA[v.crianca] && tem('crianca', TURMA[v.crianca]) && ROUPAS.some(r => r.id === v.roupa && tem('roupa', r)))) { sala = { ...sala, ...antiga }; sala.vagas.forEach((_, i) => saiDe(sala, i)); }
/* rede: a sala que este aparelho abriu. visita: quando ele entrou na sala de outro. remotas: a última entrada de cada jogador online */
let rede = null, visita = null, modo = 'offline', eventos = []; const remotas = new Map(), donos = new Map();
const souEu = d => !!d && (visita ? d === visita.eu : d[0] !== 'r'), meus = () => gente(sala).filter(v => souEu(v.dispositivo));
const salva = () => visita || guarda.poe('sala', sala), cores = () => sala.cores.map(corDe);
let cen = null, fase = 'menu', painel = null, partida = null, pausado = false, resto = 0, lento = 0, tremor = 0, bonecos = [], chaves = [], plateia = [], jogs = [], golpe = 0;
function carrega() { const m = MAPAS.find(q => q.id === sala.mapa); if (cen?.mapa === m) return; cen?.fim(); cen = new Cenario(m, cena); chaves = []; luz(0); corte = true; }
function mostra(id) { for (const s of document.querySelectorAll('body>section')) s.hidden = s.id !== id; document.body.classList.toggle('visita', !!visita); document.body.dataset.fase = fase; painel = id ? $(id) : null; }
/* só refaz o boneco que mudou */
function veste() { const c = cores(); sala.vagas.forEach((v, i) => { const k = [v.crianca, v.roupa, sala.cores[i >> 2], cen.mapa.pes].join(); if (chaves[i] === k) return; bonecos[i]?.fora(); const b = new Jogador(TURMA[v.crianca], v.roupa, c[i >> 2], cen.mapa.pes); b.v = 0; cena.add(b.g); bonecos[i] = b; chaves[i] = k; });
  plateia.forEach(b => b.fora()); const fora = TURMA.filter((d, i) => tem('crianca', d) && !sala.vagas.some(v => v.crianca === i)).slice(-cen.mapa.reserva.length); plateia = fora.map((d, i) => { const [x, z, r] = cen.mapa.reserva[i], b = new Jogador(d, 'uniforme', { camisa: d.camisa, escura: d.short, clara: '#fff4d6', short: d.short }, cen.mapa.pes); b.g.position.set(x, cen.mapa.id === 'rua27' ? .16 : 0, z); b.g.rotation.y = r; b.v = 0; b.lado = x < 0 ? 0 : 1; b.g.traverse(o => { o.castShadow = false; }); cena.add(b.g); return b; }); pintaTorcida(); }
const pintaTorcida = () => { const c = cores(), s = partida ? partida.sent(0) : 1; cen.pinta(s > 0 ? c[0] : c[1], s > 0 ? c[1] : c[0]); };
const cao = caramelo(); cena.add(cao);

/* ================= BOLA E MARCAS ================= */
const pele = id => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), B = BOLAS.find(b => b.id === id); g.fillStyle = B.cor; g.fillRect(0, 0, 256, 128); g.lineWidth = 5; g.lineCap = 'round';
  if (id === 'leite' || id === 'fogao') { g.fillStyle = '#d9432f'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(32 + i * 64, 64, 15, 0, 7); g.fill(); } g.strokeStyle = '#1f5fd0'; g.lineWidth = 7; for (const y of [26, 102]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    if (id === 'fogao') { /* marcas do fogo: plástico tostado, bolha e fuligem */ for (const [x, y, r] of [[40, 40, 34], [150, 88, 40], [214, 30, 26], [96, 108, 24], [250, 84, 26], [8, 84, 26]]) { const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, 'rgba(24,14,8,.95)'); q.addColorStop(.45, 'rgba(92,48,16,.8)'); q.addColorStop(.75, 'rgba(196,128,48,.5)'); q.addColorStop(1, 'rgba(226,170,90,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.fillStyle = '#f7e9cb'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 53 % 256, i * 37 % 128, 2.4, 0, 7); g.fill(); } } }
  else if (id === 'praia') { ['#d9432f', '#fffdf6', '#1f5fd0', '#fffdf6', '#ffc93c', '#fffdf6'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 256 / 6, 0, 43, 128); }); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 12); g.fillRect(0, 116, 256, 12); }
  else if (id === 'coco') { for (let i = 0; i < 260; i++) { g.strokeStyle = ['#54331b', '#8a5f38', '#7a5230', '#a07a4c'][i % 4]; g.lineWidth = 2; const x = i * 47 % 256, y = i * 31 % 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 18); g.stroke(); } g.fillStyle = '#2a170b'; for (const x of [112, 134, 123]) { g.beginPath(); g.arc(x, x === 123 ? 78 : 58, 7, 0, 7); g.fill(); } }
  else if (id === 'fogo') { g.fillStyle = '#3a0f08'; g.fillRect(0, 0, 256, 128); for (let i = 0; i < 26; i++) { const x = i * 61 % 256, y = i * 37 % 128, q = g.createRadialGradient(x, y, 1, x, y, 30); q.addColorStop(0, '#ffe36a'); q.addColorStop(.35, '#ff8a1a'); q.addColorStop(.7, 'rgba(217,50,20,.7)'); q.addColorStop(1, 'rgba(90,10,5,0)'); g.fillStyle = q; g.fillRect(x - 30, y - 30, 60, 60); } g.strokeStyle = '#1d0805'; g.lineWidth = 3; for (let i = 0; i < 18; i++) { const x = i * 53 % 256, y = i * 29 % 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 9); g.lineTo(x + 22, y - 4); g.stroke(); } }
  else if (id === 'volei') { g.fillStyle = '#1f5fd0'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, i % 2 ? 0 : 64, 32, 64); g.strokeStyle = '#fff6e2'; g.lineWidth = 4; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.stroke(); } g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke(); }
  else if (id === 'borracha') { g.fillStyle = '#ffc93c'; g.fillRect(0, 50, 256, 28); g.fillStyle = '#fff'; g.fillRect(0, 43, 256, 7); g.fillRect(0, 78, 256, 7); }
  else if (id === 'meia') { const t = ['#8f86a3', '#d8d2e2', '#e0342c', '#6d647f']; for (let i = 0; i < 150; i++) { g.strokeStyle = t[i % 9 === 0 ? 2 : i % 2 ? 0 : i % 3 ? 1 : 3]; g.lineWidth = 3; const x = i * 47 % 256, y = i * 31 % 128; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y + 14 * (i % 3 - 1), x + 38, y + 6); g.stroke(); } }
  else { g.strokeStyle = '#4a2410'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 43, 0); g.bezierCurveTo(i * 43 + 24, 40, i * 43 - 24, 88, i * 43, 128); g.stroke(); } g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke(); g.strokeStyle = '#f3dfc0'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(110 + i * 7, 56); g.lineTo(110 + i * 7, 72); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const peles = {}, bola = new THREE.Mesh(new THREE.SphereGeometry(CAMPO.R * 1.06, 22, 16), new THREE.MeshLambertMaterial({ emissive: '#ff5a10', emissiveIntensity: 0 })); bola.castShadow = true; cena.add(bola);
const vesteBola = () => { bola.material.map = peles[sala.bola] ||= pele(sala.bola); bola.material.needsUpdate = true; };
const rastro = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(CAMPO.R * (1.15 - i * .09), 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5 - i * .045, depthWrite: false })); m.visible = false; cena.add(m); return m; }); let trilha = [];
const plano = (g, c, o = .9) => { const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.visible = false; cena.add(m); return m; };
const sombra = plano(new THREE.RingGeometry(.16, .25, 24), '#2b1b3d', .7), aneis = Array.from({ length: 8 }, () => plano(new THREE.RingGeometry(.42, .54, 28), '#fff')), miras = Array.from({ length: 4 }, (_, i) => plano(new THREE.RingGeometry(.62, .76, 4), COR_J[i], 1));
const setas = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.17, .3, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: COR_J[i] })); m.visible = false; cena.add(m); return m; });
const po = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 0), new THREE.MeshLambertMaterial({ transparent: true })); m.visible = false; m.t = 0; cena.add(m); return m; }); let ip = 0;
function poeira(x, y, z, n = 5, tons = ['#e6d8bf'], f = 1, tam = 1) { for (let i = 0; i < n; i++) { const m = po[ip++ % 36]; m.t = .55; m.visible = true; m.scale.setScalar(tam); m.position.set(x, y, z); m.material.color.set(tons[i % tons.length]); m.v = [(Math.random() - .5) * 5 * f, (1 + Math.random() * 2.6) * f, (Math.random() - .5) * 5 * f]; } }

/* ================= MENU ================= */
const grupo = (id, itens, atual, faz) => { const pinta = v => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.id === String(v)); }; $(id).replaceChildren(...itens.map(([k, html]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.innerHTML = html; b.onclick = () => { som.liga(); som.nota(520, 700, .08, .1, 'triangle'); pinta(k); faz(k); salva(); }; return b; })); pinta(atual); };
const bolinha = b => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${b.cor}" stroke="#2b1b3d" stroke-width="2.5"/>${{ praia: '<path d="M20 4a16 16 0 0 1 14 8L20 20z" fill="#d9432f"/><path d="M36 20a16 16 0 0 1-8 14l-8-14z" fill="#1f5fd0"/><path d="M20 36a16 16 0 0 1-14-8l14-8z" fill="#ffc93c"/><path d="M4 20a16 16 0 0 1 8-14l8 14z" fill="#1f9a52"/>', coco: '<path d="M9 12l4 9M15 7l3 8M25 7l-3 8M31 12l-4 9M8 24l5 8M32 24l-5 8" stroke="#a07a4c" stroke-width="2"/><circle cx="15" cy="20" r="2.6" fill="#2a170b"/><circle cx="25" cy="20" r="2.6" fill="#2a170b"/><circle cx="20" cy="27" r="2.6" fill="#2a170b"/>', fogo: '<path d="M20 6c2 7 11 10 10 19a10 10 0 0 1-20 0c0-5 3-7 4-11 2 2 3 3 3 5 2-3 4-7 3-13z" fill="#ffc93c"/><path d="M20 19c1 4 5 5 4 10a4.500 4.500 0 0 1-9 0c0-4 4-5 5-10z" fill="#fff6e2"/>', fogao: '<path d="M6 11q14 6 28 0" stroke="#1f5fd0" stroke-width="3" fill="none"/><circle cx="20" cy="18" r="5" fill="#d9432f"/><path d="M5 25q5-6 10-2t9 1 11-2q0 7-7 12-8 4-15 0-6-4-8-9z" fill="#8a4c1c"/><path d="M11 28q5-4 9 0t9-1q-2 6-9 7-7 0-9-6z" fill="#1d1008"/>', leite: '<circle cx="20" cy="20" r="6" fill="#d9432f"/><path d="M6 11q14 6 28 0M6 29q14-6 28 0" stroke="#1f5fd0" stroke-width="3" fill="none"/>', volei: '<path d="M20 20Q8 18 6 11M20 20q8-8 5-16M20 20q3 10 14 9" stroke="#1f5fd0" stroke-width="4" fill="none"/>', borracha: '<path d="M4 17q16 7 32 0v7q-16 7-32 0z" fill="#ffc93c"/>', meia: '<path d="M7 12q14 10 27 2M5 22q14-8 30 2M10 32q10-9 22-4M16 5q-4 14 4 30" stroke="#6d647f" stroke-width="3" fill="none"/>', capotao: '<path d="M4 20h32M20 3q-9 17 0 34M9 8q8 12 0 24M31 8q-8 12 0 24" stroke="#4a2410" stroke-width="2.5" fill="none"/>' }[b.id]}</svg>`;
const fraseBola = () => { $('fraseBola').textContent = BOLAS.find(b => b.id === sala.bola).frase; vesteBola(); };
/* os Ajustes são refeitos a cada visita: o que foi comprado na loja já aparece */
function pintaAjustes() {
  grupo('mapas', MAPAS.filter(m => tem('mapa', m)).map(m => [m.id, `<b>${m.nome}</b><span>${m.frase}</span>`]), sala.mapa, k => { if (cen.mapa.id === k) return; sala.mapa = k; carregando(() => { carrega(); veste(); }, 700).then(() => { fase = 'menu'; mostra('menu'); $('mapas').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }); });
  grupo('bolas', BOLAS.filter(b => tem('bola', b)).map(b => [b.id, bolinha(b) + `<span>${b.curto || b.nome.replace('Bola de ', '').replace(/^./, c => c.toUpperCase())}</span>`]), sala.bola, k => { sala.bola = k; fraseBola(); });
  $('fogoBox').hidden = !temFogo(); if (!temFogo()) sala.poder = false; grupo('poderes', [['true', 'Ligado'], ['false', 'Desligado']], sala.poder, k => { sala.poder = k === 'true'; });
  grupo('niveis', Object.entries(NIVEIS).map(([k, n]) => [k, n.nome]), sala.nivel, k => { sala.nivel = k; });
  grupo('voltas', [['true', 'Volta pro jogo'], ['false', 'Fica lá']], sala.volta, k => { sala.volta = k === 'true'; }); fraseBola(); pintaMoedas();
}
const pintaMoedas = () => { for (const e of document.querySelectorAll('.moedas b')) e.textContent = moedas(); };
function zera() { largaVer(); fase = 'menu'; partida = null; replay = null; pausado = false; som.ambiente(false); $('jogando').hidden = true; carrega(); luz(0); veste(); }
/* 1. Offline ou Online */
function inicio(aviso = '') { fechaRede(); modo = 'offline'; sala.vagas.forEach((_, i) => saiDe(sala, i)); jogs = []; zera(); mostra('abertura'); pintaMoedas(); contaGuardados(); if (aviso) { mostra('online'); pintaOnline(aviso); } else $('jogaOff').focus({ preventScroll: true }); }
/* 2. Ajustes */
function ajustes() { zera(); mostra('menu'); pintaAjustes(); $('irControles').focus({ preventScroll: true }); }
/* 3. Controles: quem joga e com o quê */
function conexao() { zera(); if (!gente(sala).length) { jogs = []; chega(ultimo); } mostra('conexao'); pintaConexao(); if (modo === 'online') garanteRede(); ($('montar').disabled ? $('conexao').querySelector('.op') : $('montar')).focus({ preventScroll: true }); }

/* ================= MONTAR OS TIMES =================
   Cada aparelho tem o próprio cursor. A lista: a sua criança, a sua cor de time, os bots e o botão de começar. */
const cursor = {}; let ultimo = toque ? 'toque' : 'tm', visto = 0;
const jDe = d => jogs.indexOf(d), corJ = d => COR_J[Math.max(0, jDe(d))];
function lista(d) { const i = sala.vagas.findIndex(v => v.dispositivo === d); if (i < 0) return []; const t = i >> 2, l = [[i, 'crianca'], [i, 'roupa'], [i, 'time'], [t, 'cor']]; for (const k of [t, 1 - t]) for (let j = k * 4; j < k * 4 + 4; j++) if (sala.vagas[j].tipo === 'bot') l.push([j, 'crianca'], [j, 'roupa']); l.push([1 - t, 'cor'], [0, 'comecar']); return d[0] === 'r' ? l.slice(0, 3) : l; }
/* os dois teclados WASD usam as mesmas teclas: só um deles por vez */
const briga = d => d === 'tm' ? jDe('t1') >= 0 : d === 't1' && jDe('tm') >= 0;
function chega(d) { if (jDe(d) >= 0) return true; if (briga(d)) return false; const i = entra(sala, d); if (i < 0) return false; let k = 0; while (jogs[k]) k++; jogs[k] = d; cursor[d] = `${i}-crianca`; visto = i; som.nota(520, 880, .16, .18, 'triangle'); treme(d, .5, 120); saudacoes(); return true; }
function vaiEmbora(d) { const i = sala.vagas.findIndex(v => v.dispositivo === d); if (i >= 0) saiDe(sala, i); jogs[jDe(d)] = undefined; while (jogs.length && !jogs[jogs.length - 1]) jogs.pop(); delete cursor[d]; som.nota(500, 260, .14, .14, 'triangle'); saudacoes(); }
function montar() { largaVer(); som.liga(); fase = 'times'; partida = null; replay = null; pausado = false; som.ambiente(false); if (!gente(sala).length) return conexao(); carrega(); luz(0); veste(); $('jogando').hidden = true; mostra('times'); desenhaTimes(); $('comecar').focus({ preventScroll: true }); }
function muda(i, campo, s, d) {
  if (visita) { if (sala.vagas[i]?.dispositivo === visita.eu && campo !== 'cor') visita.linha.manda({ t: 'muda', i, campo, s }); return; }
  if (campo === 'crianca') { trocaCrianca(sala, i, s, d => tem('crianca', d)); visto = i; } else if (campo === 'roupa') { trocaRoupa(sala, i, s, r => tem('roupa', r)); visto = i; }
  else if (campo === 'cor') { let k = CORES.findIndex(c => c.id === sala.cores[i]); do k = (k + s + CORES.length) % CORES.length; while (CORES[k].id === sala.cores[1 - i]); sala.cores[i] = CORES[k].id; }
  else if (campo === 'time') { const quem = sala.vagas[i].dispositivo, j = trocaTime(sala, i); if (quem) cursor[quem] = `${j}-time`; visto = j; }
  som.nota(560, 720, .07, .12, 'triangle'); veste(); salva(); desenhaTimes(); if (campo !== 'cor' && campo !== 'time') pulo[i] = .5;
}
const pulo = [], fmt = r => ROUPAS.find(q => q.id === r).nome;
function desenhaTimes() {
  const c = cores(), foca = document.activeElement?.dataset?.k;
  [0, 1].forEach(t => { const L = $('lado' + t); L.style.setProperty('--c', c[t].camisa); L.innerHTML = `<header><h3>Time ${c[t].nome}</h3><div class="tintas" data-c="${t}-cor">${CORES.map((q, k) => `<button type="button" data-tinta="${t},${k}" data-k="tinta${t}${k}" aria-label="${q.nome}" aria-pressed="${q.id === sala.cores[t]}" ${q.id === sala.cores[1 - t] ? 'disabled' : ''}><i style="background:${q.camisa}"></i></button>`).join('')}</div></header>` + sala.vagas.slice(t * 4, t * 4 + 4).map((v, k) => { const i = t * 4 + k, d = TURMA[v.crianca], g = v.tipo !== 'bot', n = jDe(v.dispositivo), seta = (campo, s, o) => `<button type="button" data-m="${i},${campo},${s}" data-k="${i}${campo}${s}" aria-label="${o}">${s < 0 ? '‹' : '›'}</button>`;
    return `<div class="carta${g ? ' gente' : ''}" style="--j:${COR_J[n] || '#fff'}"><div class="quem">${rosto(d)}<span>${g ? nomeDisp(v.dispositivo) : 'Bot'}</span></div><div class="linha" data-c="${i}-crianca">${seta('crianca', -1, 'Criança anterior')}<span>${d.nome}</span>${seta('crianca', 1, 'Próxima criança')}</div><div class="linha menor" data-c="${i}-roupa">${seta('roupa', -1, 'Roupa anterior')}<span>${fmt(v.roupa)}</span>${seta('roupa', 1, 'Próxima roupa')}</div>${g ? `<div class="acoes" data-c="${i}-time"><button type="button" data-m="${i},time,1" data-k="${i}time">${t ? '‹ Time' : 'Time ›'}</button><button type="button" data-sai="${i}" data-k="${i}sai">Sair</button></div>` : ''}</div>`; }).join(''); });
  for (const d of jogs) { if (!d) continue; const e = document.querySelector(`[data-c="${cursor[d]}"]`) || (cursor[d] === '0-comecar' ? $('comecar') : null); if (cursor[d] !== '0-comecar') $('comecar').classList.toggle('cursor', jogs.some(q => q && cursor[q] === '0-comecar')); if (e) { e.classList.add('cursor'); e.style.setProperty('--jc', corJ(d)); e.dataset.j = 'J' + (jDe(d) + 1); } }
  if (foca) document.querySelector(`[data-k="${foca}"]`)?.focus({ preventScroll: true });
  const d = TURMA[sala.vagas[visto].crianca]; $('fNome').textContent = d.nome; $('fDom').textContent = d.dom; $('fBarras').innerHTML = ATRIBUTOS.map(([k, n]) => `<div>${n}<i><u style="width:${Math.round(Math.min(1, (d[k] - .8) / .46) * 100)}%"></u></i></div>`).join('');
  const n = gente(sala).length; $('quemEntra').textContent = visita ? 'Escolha a sua criança e a roupa. Quem criou a sala começa o jogo.' : n >= MAX_GENTE ? 'Quatro jogadores, sala cheia. Os bots completam os times.' : `${n} ${n === 1 ? 'jogador' : 'jogadores'}. Os bots completam os times. Para entrar mais gente, volte aos controles.`; sincroniza();
}
$('lados').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { const [i, c, s] = b.dataset.m.split(','); muda(+i, c, +s); } else if (visita) return; else if (b.dataset.tinta) { const [t, k] = b.dataset.tinta.split(',').map(Number); sala.cores[t] = CORES[k].id; som.nota(560, 720, .07, .12, 'triangle'); veste(); salva(); desenhaTimes(); } else if (b.dataset.sai) { const d = sala.vagas[+b.dataset.sai].dispositivo; vaiEmbora(d); despede(d); gente(sala).length ? desenhaTimes() : conexao(); } });
/* navegação do cursor de cada aparelho */
function comando(d, a) {
  if (visita) return visita.linha.manda({ t: 'cmd', a });
  if (jDe(d) < 0) { if (a === 'ok' && chega(d)) desenhaTimes(); return; } const l = lista(d), k = Math.max(0, l.findIndex(q => q.join('-') === cursor[d])), [i, campo] = l[k];
  if (a === 'sobe' || a === 'desce') { const n = l[(k + (a === 'desce' ? 1 : -1) + l.length) % l.length]; cursor[d] = n.join('-'); if (n[1] === 'crianca' || n[1] === 'roupa') visto = n[0]; som.nota(420, 460, .04, .07, 'triangle'); desenhaTimes(); document.querySelector('#times .cursor[data-j="J' + (jDe(d) + 1) + '"]')?.scrollIntoView({ block: 'nearest' }); }
  else if (a === 'sai') { if (d[0] !== 'r') conexao(); return; }
  else if (campo === 'comecar') { if (a === 'ok' && d[0] !== 'r') comeca(); } else if (a === 'esq') muda(i, campo, -1); else if (a === 'dir' || a === 'ok') muda(i, campo, 1);
}

/* ================= A PARTIDA ================= */
/* tela de carregando: monta a quadra com ela na frente, já com um quadro pronto por trás */
const DICAS = ['Bola baixa se pula. Bola alta se abaixa.', 'Solte na faixa amarela da barra e a bolada sai perfeita.', 'Segurou a força e apertou esquivar? É finta.', 'Quicou no chão, esfriou: não queima mais ninguém.', 'Dos Queimados você acerta o outro time pelas costas.', 'Agarrar na hora certa salva você e ainda rende a bola.', 'Cansou? Pare um pouco ou se abaixe para recuperar.', 'Dez segundos com a bola e ela troca de time.'];
let ocupado = false; const quadros = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 30)));
function carga(p, dica) { $('cargaBarra').style.transform = `scaleX(${p})`; $('cargaBola').style.transform = `translateX(${p * 100}%)`; if (dica) $('cargaDica').textContent = dica; }
async function carregando(faz, minimo) {
  fase = 'carga'; mostra(''); const C = $('carregando'), t = performance.now(); carga(0, DICAS[Math.random() * DICAS.length | 0]); C.hidden = false; await quadros(); carga(.35); await quadros(); faz(); carga(.7); await quadros(); rend.compile(cena, cam); carga(.9); await quadros(); const falta = minimo - (performance.now() - t); if (falta > 0) await new Promise(ok => setTimeout(ok, falta)); carga(1); await new Promise(ok => setTimeout(ok, 220)); C.hidden = true;
}
async function comeca() {
  if (ocupado || visita) return; largaVer(); ocupado = true; som.liga(); sala.semente = Math.random() * 1e9 | 0; manda({ t: 'comeca', sala, jogs }); if (!gente(sala).length) chega(ultimo); $('jogando').hidden = true; partida = null; replay = null; pausado = false; try { await carregando(() => { carrega(); veste(); }, 1300); } finally { ocupado = false; } inicia();
}
function inicia() {
  som.liga(); salva(); eventos = []; largaVer(); zeraFita(); replay = null; jaPassou = true; fr = 0; premio = 0; carrega(); partida = new Partida(sala, evento); fase = 'partida'; pausado = false; resto = lento = golpe = 0; trilha = []; ant = null; teclas.clear(); const c = cores(); veste(); vesteBola(); chamou = '';
  vestePlacar();
  enche(camadaUma); vistasK = 'x';
  aberto = null;   $('toque').hidden = !comToque(); pintaAjuda(); placar(); $('jogando').hidden = false; mostra(''); document.activeElement?.blur?.(); corte = true; som.ambiente(cen.mapa.ambiente); som.pressa(1); fala('Corre pra bola!');
}
let ajuda = guarda.le('ajuda', !toque);
const FAZ = ['queima (segure)', 'passa', 'agarra', 'esquiva', 'pula', 'abaixa', 'zoa (segure)'], comToque = () => visita ? toque : jDe('toque') >= 0;
function pintaAjuda() {
  $('ajudar').textContent = ajuda ? 'Desligar ajuda na tela' : 'Ligar ajuda na tela'; cabeK = ''; $('ajuda').classList.toggle('muitos', jogs.filter(Boolean).length > 2);
  $('ajuda').innerHTML = !ajuda ? '' : jogs.map((d, n) => { if (!souEu(d)) return ''; const q = visita ? (toque ? 'toque' : 'tm') : d, t = legenda(q, jDe('t2') < 0); return `<div style="--j:${COR_J[n]}"><b>J${n + 1} · ${nomeDisp(q)}</b>${t ? `<ul>${t.map((k, i) => `<li><kbd>${k}</kbd>${FAZ[i]}</li>`).join('')}</ul>${q === 'tm' ? '<p><b>Mouse:</b> aponta a mira. Esquerdo queima ou agarra, direito passa ou esquiva, rodinha pula.</p>' : ''}` : '<p>Segure Queimar e solte na faixa amarela. Bola alta, abaixe. Bola baixa, pule.</p>'}</div>`; }).join('');
}
function vestePlacar() { const c = cores(); [0, 1].forEach(t => { $('time' + t).style.background = c[t].camisa; $('time' + t).firstElementChild.textContent = c[t].nome; const v = $('vivos' + t); v.style.setProperty('--c', c[t].camisa); v.innerHTML = sala.vagas.slice(t * 4, t * 4 + 4).map(q => `<i>${rosto(TURMA[q.crianca])}</i>`).join(''); }); }
function placar() { [0, 1].forEach(t => { $('pts' + t).textContent = partida.s.pontos[t]; }); }
const lado = x => Math.max(-.8, Math.min(.8, x / 12)), nomeDe = p => TURMA[sala.vagas[p.i].crianca].nome, disp = p => sala.vagas[p.i].dispositivo, ladoDoTime = t => partida.sent(t) > 0 ? 0 : 1;
/* o que acontece vai também para quem joga online; as crianças viajam só pelo número */
const enxuga = d => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v && typeof v === 'object' ? { i: v.i } : v])), sente = (d, f, ms) => { if (!visita) return treme(d, f, ms); if (d === visita.eu) { navigator.vibrate?.(ms); pads().forEach(g => treme('c' + g.index, f, ms)); } };
function evento(e, d) {
  if (visita ? false : temVisita()) eventos.push([e, enxuga(d)]); marcaFita(e, d);
  const px = d.p ? lado(d.p.x) : 0;
  if (e === 'arremesso') { som.vento(); som.chiado(700 + d.forca * 700, .14, .25, px); if (d.perf) { som.nota(300, 900, .2, .14, 'sawtooth', px); if (d.fogo || disp(d.p)) fala(d.fogo ? 'Bola de fogo!' : 'Perfeita!', d.p.time, 800); } if (d.fogo) { som.chiado(500, .5, .5, px); som.chiado(1800, .35, .25, px, .05); poeira(d.p.x, 1.2, d.p.z, 10, ['#ffc93c', '#ff6a1a', '#d9432f']); } sente(disp(d.p), .3, 70); }
  else if (e === 'passe') som.toque(px); else if (e === 'pegou') som.toque(px); else if (e === 'quica') som.quica(d.f, lado(d.x)); else if (e === 'parede') som.quica(d.f * .8, lado(d.x)); else if (e === 'rede') som.chiado(2200, .12, .16, lado(d.x));
  else if (e === 'pulo') { if (disp(d.p)) som.pulo(); } else if (e === 'pousou') { som.chiado(260, .07, .12, px); poeira(d.p.x, .06, d.p.z, 2); }
  else if (e === 'cansou') { if (disp(d.p)) { for (const q of [0, .32, .64]) som.chiado(1100, .16, .16, px, q); fala(`${nomeDe(d.p)} cansou! Pare um pouco.`, d.p.time, 1400); sente(disp(d.p), .25, 200); } }
  else if (e === 'zoou') { d.p.i in berros || (berros[d.p.i] = 0); berros[d.p.i]++; }
  else if (e === 'mergulho') { som.chiado(420, .2, .2, px); poeira(d.p.x, .1, d.p.z, 3); } else if (e === 'finta') som.chiado(900, .08, .12, px);
  else if (e === 'agarrou') { som.agarrou(px); sente(disp(d.p), .6, 140); fala(`${nomeDe(d.p)} agarrou!`, d.p.time, 1300); cen.vibra(ladoDoTime(d.p.time), 1.4); som.sobe(.1); poeira(d.p.x, 1, d.p.z, 4, ['#fff6e2', '#ffc93c']); }
  else if (e === 'esquivou') { fala(`${nomeDe(d.p)} escapou!`, d.p.time, 1000); som.eita(); }
  else if (e === 'queimou') { som.bolada(1, px); som.cai(.7); sente(disp(d.p), 1, 320); sente(disp(d.por), .5, 120); tremor = d.perf ? .4 : .22; golpe = .07; poeira(d.p.x, .9, d.p.z, 12, ['#ffc93c', '#ff7a1a', '#d9432f', '#4a3a44'], 1.2); fala(d.volta ? `${nomeDe(d.por)} queimou ${nomeDe(d.p)} e voltou!` : `${nomeDe(d.por)} queimou ${nomeDe(d.p)}!`, d.por.time, 1700); cen.vibra(ladoDoTime(d.por.time), 1.8); som.sobe(.16); if (cen.mapa.ambiente) som.torcida(.45); else som.eita(); }
  else if (e === 'demorou') { fala('Prendeu a bola! Troca a posse.', 1 - d.p.time, 1600); som.apito(1); }
  else if (e === 'apito') som.apito(1); else if (e === 'rodada') { limpaFita(); if (d.n > 1 && partida && !partida.s.ouro) fala(`Rodada ${d.n}`); }
  else if (e === 'ouro') { fala('Bola de ouro: a primeira queimada decide!', null, 3200); som.apito(2); }
  else if (e === 'ponto') { placar(); jaPassou = d.motivo === 'tempo'; const c = cores()[d.time], n = $('pts' + d.time); n.classList.remove('pula'); void n.offsetWidth; n.classList.add('pula'); if (!calmo && d.motivo !== 'tempo') lento = .7; som.apito(2); som.torcida(1); som.sobe(.3, 3); cen.vibra(ladoDoTime(d.time), 3.4); setTimeout(() => { if (partida && fase === 'partida' && !replay) fala(d.motivo === 'tempo' ? `Acabou o tempo! Ponto do ${c.nome}, com mais gente em campo.` : d.motivo === 'ouro' ? `Queimada de ouro do ${c.nome}!` : `Queimou geral! Ponto do ${c.nome}!`, d.time, 2600); }, 500); }
  else if (e === 'valendo') { som.apito(1); fala(sala.volta !== false ? `Valendo! ${nomeDe(d.p)} tenta sair dos Queimados.` : `Valendo! A bola é de ${nomeDe(d.p)}.`, d.p.time, 1600); }
  else if (e === 'intervalo') { som.apito(2); solta(); $('intPlacar').innerHTML = numeros(); fase = 'intervalo'; mostra('intervalo'); $('segundo').focus(); }
  else if (e === 'fim') acaba();
}
const numeros = () => { const c = cores(), p = partida.s.pontos; return `<b style="background:${c[0].camisa}">${p[0]}</b><i>x</i><b style="background:${c[1].camisa}">${p[1]}</b>`; };
function acaba() {
  fechaLance(); $('fimReplays').hidden = !lances.length;
  const s = partida.s, c = cores(), g = s.pontos[0] > s.pontos[1] ? 0 : 1, nota = p => p.n.queimou * 3 + p.n.agarrou * 2 + p.n.esquivou - p.n.levou * .5, l = [...partida.js].sort((a, b) => nota(b) - nota(a)), h = meus(), venci = h.some(v => v.i >> 2 === g); fase = 'fim'; som.apito(3); solta(); venci || !h.length ? som.ganhou() : som.mae(); cen.vibra(ladoDoTime(g), 9e9);
  $('fimTitulo').textContent = `${c[g].nome} ganhou!`; $('fimTexto').textContent = `Craque do jogo: ${nomeDe(l[0])}. ${{ rua27: 'Quem perdeu busca a bola no quintal.', castelinho: 'O Castelinho veio abaixo.', campinho: 'Poeira para todo lado.', praia: 'Quem perdeu paga o coco.' }[sala.mapa]}`; $('fimPlacar').innerHTML = numeros();
  $('fimTabela').innerHTML = '<div class="topo"><span></span><span></span><span>Queimou</span><span>Agarrou</span><span>Levou</span></div>' + l.map((p, k) => { const n = jDe(disp(p)); return `<div class="${k ? '' : 'craque'}" style="--c:${c[p.time].camisa}">${rosto(TURMA[sala.vagas[p.i].crianca])}<span>${nomeDe(p)}${n >= 0 ? ` (J${n + 1})` : ''}</span><span>${p.n.queimou}</span><span>${p.n.agarrou}</span><span>${p.n.levou}</span></div>`; }).join(''); premio = h.length ? Math.max(...h.map(v => rende(partida.js[v.i], v.i >> 2 === g, sala.nivel))) + (h.length - 1) * 5 : 0; if (premio) ganha(premio); $('fimMoedas').hidden = !premio; pintaMoedas(); $('fimMoedas').querySelector('b').textContent = '+' + premio; $('fimMoedas').querySelector('span').textContent = `Você tem ${moedas()} moedas.`; mostra('fim'); (visita ? $('saiSala') : $('deNovo')).focus();
}
function pausa(v = !pausado, motivo = '') { if (replay?.modo === 'ver') return; if (v && !souEu(jogs[quemCam])) quemCam = Math.max(0, jogs.findIndex(souEu)); if (fase !== 'partida') return; if (v && replay) fimReplay(); pausado = v; if (!visita) manda({ t: 'pausa', v }); if (v) pintaPausa(); $('pausaTexto').textContent = motivo; mostra(v ? 'pausa' : ''); solta(); if (v) $('voltar').focus(); else document.activeElement?.blur?.(); }
let tFala; function fala(t, time = null, ms = 1800) { const f = $('fala'); f.textContent = t; f.style.background = time === null ? 'var(--sol)' : cores()[time].camisa; f.style.color = time === null ? 'var(--noite)' : '#fff'; f.className = ''; void f.offsetWidth; f.classList.add('entra'); clearTimeout(tFala); tFala = setTimeout(() => f.classList.remove('entra'), ms); }

/* ================= ENTRADAS ================= */
const jogando = () => fase === 'partida' && !pausado && replay?.modo !== 'ver'; let esq = null;
function solta() { teclas.clear(); rato.acoes = {}; dedo.x = dedo.y = 0; for (const a of ACOES) dedo[a] = false; esq = null; $('alavanca').firstElementChild.style.transform = ''; }
const NAV = { KeyW: ['w', 'sobe'], KeyS: ['w', 'desce'], KeyA: ['w', 'esq'], KeyD: ['w', 'dir'], KeyF: ['w', 'ok'], KeyH: ['w', 'sai'], ArrowUp: ['t2', 'sobe'], ArrowDown: ['t2', 'desce'], ArrowLeft: ['t2', 'esq'], ArrowRight: ['t2', 'dir'], Comma: ['t2', 'ok'], Numpad1: ['t2', 'ok'], Slash: ['t2', 'sai'], IntlRo: ['t2', 'sai'], Numpad3: ['t2', 'sai'] };
addEventListener('keydown', e => {
  if (painel?.id === 'reprodutor') return teclaVer(e);
  if (replay && !pausado && e.code !== 'Escape') { e.preventDefault(); if (!e.repeat) fimReplay(); return; }
  if (e.code === 'Escape') { e.preventDefault(); if (fase === 'partida' && (!painel || painel.id === 'pausa')) pausa(); else voltar(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (fase === 'times' && NAV[e.code]) { let [d, a] = NAV[e.code]; const W = jDe('tm') >= 0 ? 'tm' : 't1'; d = d === 'w' || d === 't2' && jDe('t2') < 0 ? W : d; if (visita || jDe(d) >= 0) { e.preventDefault(); comando(d, a); } return; }
  if (painel?.id === 'online' && /^(Digit|Numpad)\d$/.test(e.code)) { digita(e.code.slice(-1)); return; } if (painel?.id === 'online' && e.code === 'Backspace') { digita('<'); return; }
  if (!jogando()) { const dir = { ArrowUp: 'sobe', ArrowDown: 'desce', ArrowLeft: 'esq', ArrowRight: 'dir' }[e.code]; if (painel && dir && !(document.activeElement?.type === 'range' && /esq|dir/.test(dir))) { e.preventDefault(); navega(dir); } return; }
  if (e.code === 'KeyV' && !e.repeat) proximoZoom(jDe('tm') >= 0 ? 'tm' : 't1'); if (e.code === 'KeyB' && !e.repeat && jDe('t2') >= 0) proximoZoom('t2'); if (/^(Arrow|Space|Enter|Slash|Comma|Period|Numpad|Tab)/.test(e.code)) e.preventDefault(); teclas.add(e.code);
});
addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => { solta(); if (jogando() && !pads().length && !virtuais.size && modo === 'offline' && !visita) pausa(true); });
addEventListener('gamepaddisconnected', e => { const d = 'c' + e.gamepad.index; if (jDe(d) < 0) return; if (jogando()) pausa(true, `O controle do J${jDe(d) + 1} desconectou. Ligue de novo ou escolha outro em Controles.`); });
const tela = $('toque'); tela.addEventListener('pointerdown', e => { if (!jogando() || e.target.closest('button') || e.clientX > innerWidth * .55 || esq) return; esq = { id: e.pointerId, x: e.clientX, y: e.clientY }; const a = $('alavanca'); a.style.left = e.clientX + 'px'; a.style.top = e.clientY + 'px'; }); tela.style.pointerEvents = 'auto'; tela.style.touchAction = 'none';
addEventListener('pointermove', e => { if (esq?.id !== e.pointerId) return; let x = (e.clientX - esq.x) / 46, y = (e.clientY - esq.y) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } dedo.x = x; dedo.y = y; $('alavanca').firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; });
const botao = { bLanca: 'lanca', bPassa: 'passa', bAgarra: 'agarra', bEsquiva: 'esquiva', bPula: 'pula', bAbaixa: 'abaixa', bZoa: 'zoa' }, dedos = {}; for (const id in botao) $(id).addEventListener('pointerdown', e => { e.preventDefault(); dedo[botao[id]] = true; dedos[e.pointerId] = botao[id]; });
const larga = e => { if (esq?.id === e.pointerId) { esq = null; dedo.x = dedo.y = 0; $('alavanca').firstElementChild.style.transform = ''; } const k = dedos[e.pointerId]; if (k) { dedo[k] = false; delete dedos[e.pointerId]; } }; addEventListener('pointerup', larga); addEventListener('pointercancel', larga); addEventListener('contextmenu', e => { if (jogando()) e.preventDefault(); });
/* mouse, junto com o teclado: o cursor mira. Esquerdo queima (sem a bola, agarra), direito passa (sem a bola, esquiva), rodinha pula.
   A ação é decidida ao apertar e vale até soltar, senão agarrar já emendaria num arremesso */
let cx = 0, cy = 0, tRato = -9; const raio = new THREE.Raycaster(), chao3 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ponto3 = new THREE.Vector3(), doRato = () => visita && toque ? -1 : sala.vagas.findIndex(v => v.dispositivo === (visita ? visita.eu : 'tm'));
addEventListener('mousemove', e => { if (Math.abs(e.clientX - cx) + Math.abs(e.clientY - cy) < 2) return; cx = e.clientX; cy = e.clientY; tRato = tt; });
addEventListener('mousedown', e => { if (replay?.modo === 'ver') return; if (replay && !pausado) { fimReplay(); return; } if (!jogando() || doRato() < 0 || e.target.closest?.('button')) return; e.preventDefault(); cx = e.clientX; cy = e.clientY; tRato = tt; const tem = partida.b.dono === doRato(), a = [tem ? 'lanca' : 'agarra', 'pula', tem ? 'passa' : 'esquiva'][e.button]; if (a) rato.acoes[e.button] = a; miraRato(); });
addEventListener('mouseup', e => { if (rato.acoes[e.button]) tRato = tt; delete rato.acoes[e.button]; });
function miraRato() { const i = doRato(); rato.ativo = i >= 0 && tt - tRato < 2.5; if (i < 0 || !partida) return; const V = dividida() && vistas.find(q => q.i === i), T = V ? V.r : { x: 0, y: 0, w: innerWidth, h: innerHeight }, lim = v => Math.max(-1, Math.min(1, v)); raio.setFromCamera({ x: lim((cx - T.x) / T.w * 2 - 1), y: lim(1 - (cy - T.y) / T.h * 2) }, V ? V.cam : cam); if (!raio.ray.intersectPlane(chao3, ponto3)) { rato.ativo = false; return; } const p = partida.js[i], x = ponto3.x - p.x, z = ponto3.z - p.z, m = Math.hypot(x, z); if (m < .3) { rato.ativo = false; return; } rato.ax = x / m; rato.az = z / m; if (Object.keys(rato.acoes).length) { tRato = tt; rato.ativo = true; } }
/* anda pelos botões da tela na direção pedida: escolhe o mais perto naquele rumo. Sem nenhum, rola a lista */
const focaveis = () => [...painel.querySelectorAll('button:not(:disabled),input,a[href]')].filter(q => { const r = q.getBoundingClientRect(); return r.width && !q.closest('[inert]') && getComputedStyle(q).visibility !== 'hidden'; });
function navega(dir) {
  const l = focaveis(); if (!l.length) return; const at = l.includes(document.activeElement) ? document.activeElement : null; if (!at) { poeFoco(l.find(q => q.classList.contains('forte')) || l[0]); return; }
  const a = at.getBoundingClientRect(), [dx, dy] = { sobe: [0, -1], desce: [0, 1], esq: [-1, 0], dir: [1, 0] }[dir]; let m = null, mv = 1e9;
  for (const q of l) { if (q === at) continue; const b = q.getBoundingClientRect(), fx = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : Math.max(0, b.left - a.right, a.left - b.right), fy = dy ? (dy > 0 ? b.top - a.bottom : a.top - b.bottom) : Math.max(0, b.top - a.bottom, a.top - b.bottom), frente = dx ? fx : fy, lado = dx ? fy : fx; if (frente < -3) continue; const c = Math.abs((dx ? b.top + b.height / 2 - a.top - a.height / 2 : b.left + b.width / 2 - a.left - a.width / 2)), v = Math.max(0, frente) + lado * 3 + c * .3; if (v < mv) { mv = v; m = q; } }
  const rola = painel.querySelector('.rola'); if (rola && dy && (!m || !rola.contains(m) && rola.scrollTop + rola.clientHeight < rola.scrollHeight - 4 && dy > 0)) { rola.scrollBy({ top: dy * rola.clientHeight * .5, behavior: calmo ? 'auto' : 'smooth' }); if (!m) return; if (dy > 0) return; } if (m?.type === 'radio') { if (dy) m = painel.querySelector('[type=radio]:checked') || m; else if (at.type === 'radio') m.click(); } if (m) poeFoco(m);
}
function poeFoco(q) { document.querySelector('.joga')?.classList.remove('joga'); q.focus({ preventScroll: true }); q.classList.add('joga'); q.scrollIntoView({ block: 'nearest' }); som.nota(420, 460, .04, .06, 'triangle'); }
/* todo controle, de verdade ou do celular, comanda qualquer tela. Na de times cada um tem o próprio cursor; nas outras, o foco é de todos */
const gA = {}, gR = {};
function leControles(dt) {
  if (mapa) return passoMapear();
  for (const d of [...pads().map(g => 'c' + g.index), ...virtuais.keys()]) { const e = bruto(d); if (!e) continue; const n = { esq: e.x < -.6, dir: e.x > .6, sobe: e.y < -.6, desce: e.y > .6, ok: !!e.pula, sai: !!e.abaixa, start: !!e.pausa, sel: !!e.zoom }, a = gA[d] || n; gA[d] = n; const R = gR[d] ||= {};
    const novo = k => { if (!n[k]) { R[k] = 0; return false; } if (!a[k]) { R[k] = .38; return true; } if (/esq|dir|sobe|desce/.test(k) && (R[k] -= dt) <= 0) { R[k] = .13; return true; } return false; };
    if (painel?.id === 'reprodutor') controleVer(d, e); else if (replay && !pausado) { if (['ok', 'sai', 'start', 'sel'].some(novo)) { fimReplay(); break; } continue; }
    if (jogando()) { if (novo('sel') && (visita || jDe(d) >= 0)) proximoZoom(d); if (novo('start')) { quemCam = Math.max(0, jDe(d)); pausa(true); } continue; }
    if (fase === 'times') { for (const k of ['sobe', 'desce', 'esq', 'dir', 'ok', 'sai']) if (novo(k)) comando(d, k); if (novo('start') && fase === 'times') visita ? 0 : jDe(d) < 0 ? comando(d, 'ok') : comeca(); continue; }
    if (!painel) continue; if (painel.id === 'conexao' && jDe(d) < 0) { if (novo('ok') || novo('start')) { if (chega(d)) pintaConexao(); } continue; }
    const faixa = document.activeElement?.type === 'range' ? document.activeElement : null; for (const k of ['esq', 'dir', 'sobe', 'desce']) if (novo(k)) { if (faixa && /esq|dir/.test(k)) { k === 'dir' ? faixa.stepUp(+faixa.dataset.p || 1) : faixa.stepDown(+faixa.dataset.p || 1); faixa.dispatchEvent(new Event('input', { bubbles: true })); } else navega(k); }
    if (novo('ok')) { ultimo = d; const q = document.activeElement; if (focaveis().includes(q)) q.click(); else navega('desce'); break; } if (novo('sai')) { voltar(); break; } if (novo('start')) { if (pausado) pausa(false); else if (painel.id === 'conexao' && !$('montar').disabled) montar(); break; }
  }
}

/* ================= A CADA QUADRO ================= */
const v3 = new THREE.Vector3(), pos = new THREE.Vector3(0, 16, 18), alvo = new THREE.Vector3(), olho = new THREE.Vector3(); let tt = 0, corte = true, ant = null, chamou = '', aberto = null, fr = 0, premio = 0;
const emPe = () => innerWidth < innerHeight * .8, RAD = Math.PI / 180;
/* câmera: quatro zooms, cada um com distância (m), giro e inclinação (graus). Com uma tela só há uma câmera, que mostra a quadra;
   na tela dividida cada J tem a sua, atrás da criança. Distância nula é a automática: a que faz a quadra caber na tela */
const ZOOM = { perto: 'Perto', padrao: 'Padrão', longe: 'Longe', aerea: 'Aérea' }, COR_GERAL = '#fff6e2';
const PADRAO_UMA = { perto: { d: null, f: .5, r: 0, a: null }, padrao: { d: null, f: 1, r: 0, a: null }, longe: { d: null, f: 1.2, r: 0, a: null }, aerea: { d: null, f: 1, r: 0, a: 78 } }, PADRAO_ATRAS = { perto: { d: 4.6, r: 0, a: 12 }, padrao: { d: 7.5, r: 0, a: 20 }, longe: { d: 12, r: 0, a: 30 }, aerea: { d: 20, r: 0, a: 62 } };
const LIMITE = { uma: { d: [8, 80], r: [-180, 180], a: [20, 86] }, atras: { d: [3, 30], r: [-60, 60], a: [5, 85] } };
const cameras = { uma: {}, js: [{}, {}, {}, {}], ...guarda.le('cameras', {}) }; if (!Array.isArray(cameras.js) || cameras.js.length !== 4) cameras.js = [{}, {}, {}, {}]; let telaDividida = guarda.le('dividida', false), quemCam = 0;
const podeDividir = () => !visita && meus().length > 1, dividida = () => telaDividida && !!partida && fase === 'partida' && !replay && podeDividir();
const pessoaCam = n => { const q = n === null ? cameras.uma : cameras.js[n] ||= {}; if (!Object.hasOwn(ZOOM, q.zoom || '')) q.zoom = 'padrao'; if (!q.ajustes || typeof q.ajustes !== 'object') q.ajustes = {}; return q; };
function ajusteDe(n) { const q = pessoaCam(n), P = (n === null ? PADRAO_UMA : PADRAO_ATRAS)[q.zoom], L = LIMITE[n === null ? 'uma' : 'atras'], v = q.ajustes[q.zoom] ||= { ...P }; for (const k in L) if (!(v[k] === null && P[k] === null) && (!Number.isFinite(v[k]) || v[k] < L[k][0] || v[k] > L[k][1])) v[k] = P[k]; return v; }
const inclina = () => ajusteDe(null).a ?? (emPe() ? 58 : 44), base = () => { if (!emPe() || !partida) return 0; const h = meus()[0]; return -90 * partida.sent(h ? h.i >> 2 : 0); }, giro = () => (base() + ajusteDe(null).r) * RAD;
/* o rumo "de trás" de cada criança: para o campo rival, ou para o próprio campo quando ela está nos Queimados */
const atrasDe = p => partida.sent(p.time) * (p.st === 'cem' || p.st === 'indo' ? 1 : -1) * Math.PI / 2;
const giroVaga = i => { const V = vistas.find(q => q.i === i); return dividida() && V ? atrasDe(partida.js[i]) + ajusteDe(V.n).r * RAD : giro(); };
const copia = () => ({ j: partida.js.map(p => [p.x, p.z, p.y]), b: [partida.b.x, partida.b.y, partida.b.z] });
function passo(dt) {
  if (fase !== 'partida' || !partida) return; if (replay) return replay.modo === 'ver' ? passaVer(dt) : passaReplay(dt); if (visita) return passoVisita(); if (golpe > 0) { golpe -= dt; if (!calmo) return; } let k = 1; if (lento > 0) { lento -= dt; k = .3; } resto = Math.min(.1, resto + dt * k); const e = entradas(sala, giroVaga, remotas);
  while (resto >= DT && fase === 'partida') { resto -= DT; ant = copia(); partida.passo(e); grava(); } fr = resto / DT; if (hora_do_replay()) return comecaReplay(); const b = partida.b;
  if (b.quente >= 0) { trilha.unshift([b.x, b.y, b.z]); trilha.length = Math.min(trilha.length, 20); } else trilha.length = Math.max(0, trilha.length - 2); luz(((partida.s.tempo - 1) + 1 - partida.s.relogio / partida.dur) / 2);
}
function poseDe(q, p, s) { q.v = Math.hypot(p.vx, p.vz); const vence = s.est === 'ponto' || fase === 'fim'; q.pose = s.est === 'saida' ? (p.i % 2 ? 'pe' : 'furtivo') : vence && p.st !== 'caido' && !p.mov ? (p.time === s.venceu ? 'festa' : 'pe') : p.y > .05 ? 'pulo' : p.abx ? 'agacha' : 'pe'; }
function desenhaPartida(dt) {
  const P = partida, s = P.s, b = P.b, c = cores(), f = fase === 'partida' ? fr : 1, A = ant || copia();
  const bx = lerp(A.b[0], b.x, f), by = lerp(A.b[1], b.y, f), bz = lerp(A.b[2], b.z, f), dx = bx - bola.position.x, dz = bz - bola.position.z, dd = Math.hypot(dx, dz); if (dd > 1e-4 && dd < 2 && b.dono < 0) { v3.set(dz / dd, 0, -dx / dd); bola.rotateOnWorldAxis(v3, dd / CAMPO.R * .7); } bola.position.set(bx, by, bz);
  const ver = replay?.modo === 'ver'; if (ver) animaVer(); P.js.forEach((p, i) => {
    const q = bonecos[i], x = lerp(A.j[i][0], p.x, f), z = lerp(A.j[i][1], p.z, f); q.g.position.set(x, lerp(A.j[i][2], p.y, f), z); q.g.rotation.y = p.r; if (!ver) poseDe(q, p, s);
    if (fase === 'partida' && !ver && p.suor > .45 && Math.random() < dt * (p.cansado ? 5 : 1.6) * p.suor) poeira(x, 1.6 + p.y, z, 1, ['#bfe8ff'], .45, .38); if (!ver) q.mexe(dt * (replay ? replay.vel : lento > 0 ? .3 : 1), p, b.dono === i, bola.position, CAMPO.R * 1.06);
    const a = aneis[i], cem = p.st !== 'campo'; a.visible = fase === 'partida' && p.st !== 'caido'; a.position.set(x, .02, z); a.material.color.set(c[p.time].camisa); a.material.opacity = cem ? .35 : p.inv > 0 ? .4 + Math.sin(tt * 30) * .4 : .95;
  });
  jogs.forEach((d, n) => { const v = d ? sala.vagas.findIndex(q => q.dispositivo === d) : -1, m = setas[n], a = miras[n]; m.visible = v >= 0 && fase === 'partida' && !replay; a.visible = false; if (v < 0 || replay || !souEu(d)) return; const p = P.js[v], g = bonecos[v].g.position; m.position.set(g.x, g.y + 2.15 + Math.sin(tt * 5) * .06, g.z); m.rotation.y = tt * 2; if (fase === 'partida' && b.dono === v) { const e = ultEnt[v] || {}, q = P.js[P.mirar(p, (e.ax || e.az ? e.ax : e.x) || 0, (e.ax || e.az ? e.az : e.z) || 0)]; if (q) { a.visible = true; a.position.set(q.x, .03, q.z); a.rotation.y = tt * 3; a.scale.setScalar(p.carga >= 0 ? 1.35 - p.carga * .4 : 1); } } });
  sombra.visible = by > .35; sombra.position.set(bx, .025, bz); sombra.scale.setScalar(1 + by * .25);
  rastro.forEach((m, i) => { const t = trilha[i * 2 + 1]; m.visible = !!t; if (t) { m.position.set(...t); m.scale.setScalar(b.fogo ? 1.9 : b.perf ? 1.35 : 1); m.material.color.set(b.perf ? (i % 2 ? '#ffc93c' : '#ff6a1a') : c[P.js[b.quem]?.time || 0].camisa); } });
  brasa.intensity = b.fogo ? 26 + Math.sin(tt * 40) * 8 : 0; brasa.position.set(bx, by + .3, bz); bola.material.emissiveIntensity = b.fogo ? 1.2 : 0; if (b.fogo && !(ver && replay.anda <= 0) && Math.random() < .8) poeira(bx, by, bz, 2, ['#ffc93c', '#ff6a1a', '#4a3a44'], .5, .8);
}
let ultEnt = [];
const lugar = i => { const t = i >> 2, k = i % 4; return t ? 1.15 + k * 1.12 : -1.15 - (3 - k) * 1.12; };
function desenhaMenu(dt) {
  [...aneis, ...rastro, ...miras, ...setas, sombra].forEach(m => { m.visible = false; }); brasa.intensity = 0; bola.material.emissiveIntensity = 0; const times = fase === 'times';
  bonecos.forEach((b, i) => { if (times) { b.g.position.set(lugar(i), 0, 1); pulo[i] = Math.max(0, (pulo[i] || 0) - dt); b.pose = pulo[i] > 0 || sala.vagas[i].tipo !== 'bot' ? 'festa' : 'pe'; b.g.rotation.y = pulo[i] > 0 ? (1 - pulo[i] / .5) * Math.PI * 2 : 0; } else { const t = i >> 2, k = i % 4; b.g.position.set((t ? 1 : -1) * (1.5 + (k % 2) * 1.5), 0, (k - 1.5) * 1.35 + .6); b.g.rotation.y = (t ? -1 : 1) * .75; b.pose = k === 1 ? 'festa' : 'pe'; } b.v = 0; b.mexe(dt); });
  bola.position.set(0, .22 + Math.abs(Math.sin(tt * 3)) * .9, times ? 1.1 : 1.6); bola.rotation.y += dt * 2; bola.rotation.x += dt;
}
function desenha(dt) {
  tt += dt; const dc = dt; if (replay?.modo === 'ver') dt *= Math.abs(replay.anda); /* parado, a rua inteira para junto */ const vale = partida && ['partida', 'intervalo', 'fim'].includes(fase); if (vale) desenhaPartida(dt); else desenhaMenu(dt); cen.anima(dt, calmo);
  plateia.forEach(b => { b.v = 0; b.pose = cen.festa[b.lado] > 0 ? 'festa' : 'pe'; b.mexe(dt); b.g.rotation.y = Math.atan2(bola.position.x - b.g.position.x, bola.position.z - b.g.position.z) * .8; }); const c = cen.mapa.cachorro; cao.visible = !!c; if (c) { cao.position.set(c[0], .16, c[1]); cao.rabo.rotation.z = Math.sin(tt * 9) * .5; }
  for (const m of po) if (m.t > 0) { m.t -= dt; m.v[1] -= 7 * dt; m.position.x += m.v[0] * dt; m.position.y = Math.max(.05, m.position.y + m.v[1] * dt); m.position.z += m.v[2] * dt; m.material.opacity = Math.min(1, m.t * 2.4); m.visible = m.t > 0; }
  if (partida) { const s = Math.ceil(partida.s.relogio); cen.placar(cores(), partida.s.pontos, partida.s.ouro ? 'OURO' : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); } else cen.placar(cores(), [0, 0], '5:00');
  filma(dc, vale);
}
/* recua a câmera até a quadra inteira caber: ninguém some da tela, nem quem está nos Queimados */
var cabeK = '', cabeD = 24, cabeY = 0; const cantos = []; for (const x of [-CAMPO.FUNDO - .2, CAMPO.FUNDO + .2]) for (const z of [-6.2, 6.2]) for (const y of [0, 1.9]) cantos.push([x, y, z]);
/* com a ajuda ligada, a quadra sobe para os cartões não taparem ninguém */
const chaoTela = () => { const a = $('ajuda'); return a.childElementCount && $('toque').hidden ? Math.max(-.97, Math.min(-.5, -1 + (a.offsetHeight + 18) / innerHeight * 2)) : -.97; };
function cabe(dir, look, topo, base) { const k = [innerWidth, innerHeight, base, dir.x.toFixed(3), dir.y.toFixed(3), dir.z.toFixed(3)].join(); if (k === cabeK) return cabeD; cabeK = k; cam.clearViewOffset(); cam.fov = 34; cam.updateProjectionMatrix(); for (let d = 14; d < 90; d += .5) { cam.position.copy(dir).multiplyScalar(d).add(look); cam.lookAt(look); cam.updateMatrixWorld(); if (cantos.every(p => { v3.set(...p).project(cam); return Math.abs(v3.x) < .975 && v3.y < topo && v3.y > base; })) { cabeD = d; const ys = cantos.map(p => v3.set(...p).project(cam).y); cabeY = ((Math.max(...ys) + Math.min(...ys)) - (topo + base)) / 2; break; } } return cabeD; }
function camera(dt, vale) {
  if (replay && vale) return cameraReplay(dt);
  const W = innerWidth, H = innerHeight; cam.aspect = W / H; let ox = 0, oy = 0, fov = 34;
  if (vale) {
    const a = giro(), I = inclina() * RAD, dir = new THREE.Vector3(Math.sin(a) * Math.cos(I), Math.sin(I), Math.cos(a) * Math.cos(I)), chao = emPe() && !$('toque').hidden ? -.56 : chaoTela(), cheio = cabe(dir, alvo.set(0, 0, 0), .8, chao), J = ajusteDe(null), z = J.d ? J.d / cheio : PADRAO_UMA[cameras.uma.zoom].f; let d = cheio * z; oy = -cabeY * H / 2; cen.abre(a, I);
    if (z < .97) { /* de perto, segue o jogador e a bola; com mais gente no aparelho, abre o bastante para ninguém sumir */
      const g = meus().map(v => partida.js[v.i]), b = partida.b, n = g.length || 1; let fx = 0, fz = 0; for (const p of g) { fx += p.x / n; fz += p.z / n; } const w = g.length > 1 ? .25 : g.length ? .45 : 1; fx = lerp(fx, b.x, w); fz = lerp(fz, b.z, w); fx = Math.max(-CAMPO.FUNDO * (1.1 - z), Math.min(CAMPO.FUNDO * (1.1 - z), fx)); fz = Math.max(-3.2, Math.min(3.2, fz)); alvo.set(fx, .6, fz); d = cheio * z; const T = Math.tan(17 * RAD);
      if (g.length > 1) for (const p of g) { const x = p.x - fx, y = p.z - fz, R = Math.abs(x * Math.cos(a) - y * Math.sin(a)) + 1.2, D = Math.abs(x * Math.sin(a) + y * Math.cos(a)); d = Math.max(d, R / (T * cam.aspect * .92) + D * .6, D * Math.sin(I) / (T * .6)); } d = Math.min(d, cheio); oy = (.8 + chao) / 2 * H / 2; }
    pos.copy(dir).multiplyScalar(d).add(alvo); if (partida.s.est === 'ponto' && !calmo && !pausado) pos.multiplyScalar(.94); if (tremor > 0) { tremor -= dt; if (!calmo) { alvo.y += Math.sin(tt * 60) * tremor * .3; alvo.x += Math.cos(tt * 47) * tremor * .25; } } }
  else { cabeK = ''; cen.abre(0, .4); const r = painel === $('menu') || painel === $('abertura') || painel === $('times') ? painel.getBoundingClientRect() : null, l = r && r.height > H * .9 && r.width < W * .8, fx = l ? 1 - r.width / W : 1, fy = r && !l ? Math.max(.22, 1 - r.height / H) : 1; ox = l ? -r.width / 2 : 0; oy = r && !l ? (1 - fy) * H / 2 : 0; const T = Math.tan(fov * Math.PI / 360), times = fase === 'times', larg = times ? 10.8 : 8.6, alt = times ? 2.5 : 4.4, d = Math.max(larg / (2 * T * cam.aspect * fx), alt / (2 * T * fy)); alvo.set(0, times ? .95 : .8, times ? 1 : 0); pos.set(times ? 0 : Math.sin(tt * .2) * d * .16, times ? 1 + d * .16 : 1 + d * .42, d * (times ? .98 : .9) + (times ? 1 : 0)); }
  if (corte) { cam.position.copy(pos); olho.copy(alvo); corte = false; } else { const k = 1 - Math.exp(-6 * dt); cam.position.lerp(pos, k); olho.lerp(alvo, k); }
  cam.fov = fov; if (ox || oy) cam.setViewOffset(W, H, ox, oy, W, H); else cam.clearViewOffset(); cam.lookAt(olho); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/* ================= TELA DIVIDIDA =================
   Cada vista tem retângulo, câmera e camada de letreiros próprios. Com 3 jogadores, o quarto canto mostra a quadra toda. */
let vistas = [], vistasK = '';
const camadaUma = { nomes: $('nomes'), cargas: $('cargas'), folegos: $('folegos'), dicas: $('dicas'), zoas: $('zoas'), posse: $('posse') };
const filho = (tag, html, pai) => { const e = document.createElement(tag); if (html) e.innerHTML = html; pai?.append(e); return e; };
/* enche uma camada com as etiquetas; n é o jogador dono da vista, ou nulo para todos */
function enche(L, n = null) {
  const c = cores(); L.nomes.replaceChildren(...sala.vagas.map((v, i) => { const b = filho('b'), k = jDe(v.dispositivo); b.textContent = (k >= 0 ? `J${k + 1} ` : '') + TURMA[v.crianca].nome; b.style.background = c[i >> 2].camisa; if (k >= 0) { b.className = 'eu'; b.style.setProperty('--j', COR_J[k]); } return b; }));
  L.zoas.replaceChildren(...sala.vagas.map((_, i) => { const b = filho('b'); b.hidden = true; b.style.setProperty('--c', c[i >> 2].camisa); return b; }));
  for (const [k, tag, html] of [['cargas', 'div', '<u></u><i></i>'], ['folegos', 'div', '<i></i>'], ['dicas', 'b', '']]) L[k].replaceChildren(...jogs.map(() => { const e = filho(tag, html); e.hidden = true; return e; })); L.dono = n;
}
function retangulos(n) { const W = innerWidth, H = innerHeight, w = W / 2, h = H / 2; return n === 2 ? (W < H ? [[0, 0, W, h], [0, h, W, h]] : [[0, 0, w, H], [w, 0, w, H]]) : [[0, 0, w, h], [w, 0, w, h], [0, h, w, h], [w, h, w, h]]; }
function montaVistas() {
  const liga = dividida(), k = liga ? [innerWidth, innerHeight, jogs, sala.vagas.map(v => v.dispositivo), ajuda].join('|') : ''; if (k === vistasK) return; vistasK = k; corte = true; cabeK = ''; $('jogando').classList.toggle('dividida', liga); $('telas').hidden = !liga; $('telas').replaceChildren(); if (!liga) { vistas = []; return; }
  const l = jogs.map((d, n) => ({ d, n, i: sala.vagas.findIndex(v => v.dispositivo === d) })).filter(q => souEu(q.d) && q.i >= 0), R = retangulos(l.length); if (l.length === 3) l.push({ n: null, i: -1 }); $('jogando').classList.toggle('quatro', l.length > 2);
  vistas = l.map((q, k) => { const [x, y, w, h] = R[k], e = filho('div', '', $('telas')); e.className = 'vista'; e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;--j:${q.n === null ? COR_GERAL : COR_J[q.n]}`; const L = {}; for (const c of ['nomes', 'cargas', 'folegos', 'dicas', 'zoas']) { L[c] = filho('div', '', e); L[c].className = c; } L.posse = filho('b', '', e); L.posse.className = 'posse'; enche(L, q.n);
    const p = filho('span', '', e); p.className = 'placa'; p.textContent = q.n === null ? 'Quadra toda' : `J${q.n + 1} ${TURMA[sala.vagas[q.i].crianca].nome}`;
    if (q.n !== null) { L.seta = filho('div', '<svg viewBox="0 0 46 46"><path d="M23 4l17 19H29v18H17V23H6z"/></svg>', e); L.seta.className = 'ondeBola'; const t = ajuda && legenda(q.d, jDe('t2') < 0); if (t) { const a = filho('div', t.map((k, i) => `<span><kbd>${k}</kbd>${FAZ[i].replace(' (segure)', '')}</span>`).join(''), e); a.className = 'teclas'; L.sobe = a.offsetHeight ? Math.min(h * .13, a.offsetHeight + 8) : 0; } }
    return { ...q, r: { x, y, w, h }, L, cam: new THREE.PerspectiveCamera(50, w / h, .1, 420), foco: new THREE.Vector3(), a: null }; });
}
const v9 = new THREE.Vector3(), curto = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function miraVista(V, dt) {
  const C = V.cam, T = V.r; if (V.n === null) { if (V.a === null) { V.a = 0; C.fov = 34; C.updateProjectionMatrix(); for (let d = 14; d < 120; d += .5) { C.position.set(0, d * .7, d * .714); C.lookAt(0, 0, 0); C.updateMatrixWorld(); if (cantos.every(p => { v9.set(...p).project(C); return Math.abs(v9.x) < .96 && Math.abs(v9.y) < .94; })) break; } } cen.abre(0, .77); return; }
  const p = partida.js[V.i], g = bonecos[V.i].g.position, J = ajusteDe(V.n), quer = atrasDe(p); v9.set(g.x, 1.3 + g.y * .4, g.z);
  if (V.a === null) { V.a = quer; V.foco.copy(v9); V.d = J.d; V.incl = J.a; V.gi = J.r; } V.a += curto(V.a, quer) * (1 - Math.exp(-3.2 * dt)); V.foco.lerp(v9, 1 - Math.exp(-11 * dt)); { const k = 1 - Math.exp(-12 * dt); V.d += (J.d - V.d) * k; V.incl += (J.a - V.incl) * k; V.gi += (J.r - V.gi) * k; }
  const a = V.a + V.gi * RAD, I = V.incl * RAD, hx = Math.sin(a), hz = Math.cos(a), longe = 9 - 7 * Math.min(1, V.incl / 60); C.fov = T.w < T.h ? 60 : 50; C.position.set(V.foco.x + hx * Math.cos(I) * V.d, Math.max(.3, V.foco.y + Math.sin(I) * V.d), V.foco.z + hz * Math.cos(I) * V.d); if (tremor > 0 && !calmo) C.position.y += Math.sin(tt * 60) * tremor * .15;
  C.lookAt(V.foco.x - hx * longe, V.foco.y - .3, V.foco.z - hz * longe); /* a imagem sobe um pouco para as teclas não taparem os pés */ if (V.L.sobe) C.setViewOffset(T.w, T.h, 0, V.L.sobe, T.w, T.h); C.updateProjectionMatrix(); C.updateMatrixWorld(); cen.abre(a, I, V.foco.x * hx + V.foco.z * hz + 1);
}
/* põe as câmeras no lugar e desenha: a tela inteira de uma vez, ou uma vista por jogador com a mesma sombra */
function filma(dt, vale) {
  montaVistas(); if (!vistas.length) { camera(dt, vale); /* no reprodutor, some quem está perto demais da lente e taparia a jogada */ const some = replay?.modo === 'ver' ? bonecos.flatMap((q, i) => i !== replay.vit && i !== replay.por && Math.hypot(q.g.position.x - cam.position.x, q.g.position.z - cam.position.z) < Math.max(3.4, replay.d * .55) ? [q.g, aneis[i]] : []).filter(o => o.visible) : []; for (const o of some) o.visible = false; rend.render(cena, cam); for (const o of some) o.visible = true; return; } if (tremor > 0) tremor -= dt; rend.setScissorTest(true); rend.shadowMap.autoUpdate = false; rend.shadowMap.needsUpdate = true;
  for (const V of vistas) { miraVista(V, dt); const { x, y, w, h } = V.r, b = innerHeight - y - h; rend.setViewport(x, b, w, h); rend.setScissor(x, b, w, h); /* quem passar colado na lente não tapa a tela */ const some = V.n === null ? [] : bonecos.filter((q, i) => i !== V.i && Math.hypot(q.g.position.x - V.cam.position.x, q.g.position.y + 1 - V.cam.position.y, q.g.position.z - V.cam.position.z) < Math.min(2.4, V.d * .5)); for (const q of some) q.g.visible = false; rend.render(cena, V.cam); for (const q of some) q.g.visible = true; }
  rend.setScissorTest(false); rend.setViewport(0, 0, innerWidth, innerHeight); rend.shadowMap.autoUpdate = true;
}
/* ponto do mundo para a tela da vista (ou a tela toda). Nulo se está atrás da câmera */
const naTela = (x, y, z, V) => { v3.set(x, y, z).project(V ? V.cam : cam); const w = V ? V.r.w : innerWidth, h = V ? V.r.h : innerHeight; return v3.z > 1 ? null : [(v3.x + 1) / 2 * w, (1 - v3.y) / 2 * h]; };
const cola = (e, q, resto) => { if (q) e.style.transform = `translate(${q[0]}px,${q[1]}px) ${resto}`; else e.hidden = true; };

const LERO = ['Lero lero lero!', 'E não me pegaaa!', 'Nhe nhe nhe nhe!', 'Errou, errou!', 'Lerooo lero!'], berros = {}; let cantou = -9;
/* a cantoria de quem está zoando é uma de cada vez, para não virar bagunça */
function zoeira() { partida.js.forEach((p, i) => { if (p.zoa > 0 && (tt - cantou > 1.75 || tt < cantou)) { cantou = tt; som.zoa(lado(p.x), 1 + (i % 4) * .09); cen.vibra(ladoDoTime(p.time), .7); } }); }
/* as etiquetas que andam junto com as crianças, numa vista */
function rotula(L, V) {
  const P = partida, S = P.s, b = P.b;
  P.js.forEach((p, i) => { const n = L.nomes.children[i], g = bonecos[i].g.position, eu = n.classList.contains('eu'), z = L.zoas.children[i]; n.hidden = false; cola(n, V && V.i === i ? null : naTela(g.x, g.y + (eu && !V ? 2.4 : 1.95), g.z, V), 'translate(-50%,-100%)'); n.classList.toggle('cem', !eu && p.st !== 'campo');
    z.hidden = !(p.zoa > 0); if (!z.hidden) { const t = LERO[((berros[i] || 0) + i + Math.floor(p.zoa / 1.7)) % LERO.length]; if (z.textContent !== t) z.textContent = t; cola(z, naTela(g.x, 2.75, g.z, V), `translate(-50%,-100%) rotate(${Math.sin(tt * 9 + i) * 4}deg)`); } });
  jogs.forEach((d, n) => {
    const c = L.cargas.children[n], f = L.folegos.children[n], o = L.dicas.children[n], i = d ? sala.vagas.findIndex(q => q.dispositivo === d) : -1, p = P.js[i]; if (!c) return; c.hidden = f.hidden = o.hidden = true; if (!p || V && L.dono !== n) return; const g = bonecos[i].g.position;
    if (p.carga >= 0) { c.hidden = false; cola(c, naTela(g.x, 0, g.z, V), 'translate(-50%,12px)'); c.lastElementChild.style.width = p.carga * 100 + '%'; c.className = p.carga > MIRA[1] ? 'passou' : p.carga >= MIRA[0] ? 'boa' : ''; }
    if (p.fol <= .97 && p.st !== 'caido') { f.hidden = false; cola(f, naTela(g.x, 0, g.z, V), `translate(-50%,${p.carga >= 0 ? 28 : 12}px)`); f.firstElementChild.style.width = p.fol * 100 + '%'; f.className = p.cansado ? 'cansado' : ''; }
    if (ajuda && souEu(d) && p.st === 'campo' && b.quente >= 0 && b.quente !== p.time && b.alvo === i) { o.hidden = false; o.textContent = b.alt > 0 ? 'Abaixa!' : b.alt < 0 ? 'Pula!' : 'Agarra!'; cola(o, naTela(g.x, V ? 2.3 : 3.1, g.z, V), 'translate(-50%,-100%)'); }
  });
  const f = REGRAS.posse - S.posse.t, q = P.dono, o = L.posse; o.hidden = !q || f > 4 || S.est !== 'jogo'; if (!o.hidden) { const t = Math.ceil(f); o.textContent = t; cola(o, naTela(q.x, 2.9, q.z, V), 'translate(-50%,-100%)'); if (chamou !== t) { chamou = t; som.conta(t); } }
  /* bola fora da vista: a seta na beira mostra o rumo, e pisca em vermelho quando vem em cima de você */
  if (L.seta) { v3.copy(bola.position).project(V.cam); const fora = v3.z > 1 || Math.abs(v3.x) > .98 || Math.abs(v3.y) > .98; L.seta.hidden = !fora || b.dono === V.i; if (!L.seta.hidden) { v9.copy(bola.position).applyMatrix4(V.cam.matrixWorldInverse); let x = v9.x, y = v9.z > 0 ? -Math.abs(v9.z) : v9.y; const m = Math.hypot(x, y) || 1; x /= m; y /= m; const W = V.r.w / 2, H = V.r.h / 2, k = Math.min((W - 38) / Math.max(.001, Math.abs(x)), (H - 62) / Math.max(.001, Math.abs(y))); L.seta.style.transform = `translate(${W + x * k}px,${H - y * k}px) rotate(${Math.atan2(x, y)}rad)`; L.seta.classList.toggle('perigo', b.quente >= 0 && b.quente !== P.js[V.i].time); } }
}
function letreiros() {
  if (fase !== 'partida') return; const P = partida, S = P.s, ver = replay?.modo === 'ver', s = Math.ceil(S.relogio); $('relogio').textContent = S.ouro ? 'Ouro' : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('relogio').classList.toggle('pouco', s <= 20 || S.ouro); if (ver) { $('tempoN').textContent = S.ouro ? 'bola de ouro' : S.tempo + 'º tempo'; [0, 1].forEach(t => { const n = String(S.pontos[t]); if ($('pts' + t).textContent !== n) $('pts' + t).textContent = n; }); return; } som.pressa(s <= 30 || S.ouro ? 1.14 : 1); $('jogando').classList.toggle('rato', rato.ativo); $('tempoN').textContent = S.ouro ? 'primeira decide' : S.est === 'levando' ? 'bola parada' : S.tempo + 'º tempo';
  zoeira(); P.js.forEach((p, i) => $('vivos' + p.time).children[i % 4].classList.toggle('fora', p.st !== 'campo' && p.st !== 'voltando')); if (vistas.length) for (const V of vistas) rotula(V.L, V); else rotula(camadaUma);
  const i = visita ? sala.vagas.findIndex(v => v.dispositivo === visita.eu) : sala.vagas.findIndex(v => v.dispositivo === 'toque'); if (i >= 0) { const m = P.b.dono === i; if (m !== aberto) { aberto = m; $('toque').classList.toggle('tem', m); } }
}
function tamanho() { rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); corte = true; cabeK = ''; } addEventListener('resize', () => { tamanho(); camSuja = true; });
let antes = 0, media = 16, nq = 0; function quadro(t) { if (!window.__parado) requestAnimationFrame(quadro); const bruto = t - antes; antes = t; const dt = Math.min(replay?.video ? .15 : .05, bruto / 1000); /* gravando, o tempo é o de verdade mesmo em aparelho lento */ leControles(dt); if (pausado && painel === $('camera')) { tt += dt; filma(dt, true); letreiros(); if (camSuja) pintaCamera(); } else if ((!pausado || visita) && fase !== 'carga') { if (partida && fase === 'partida' && !replay) miraRato(); if (partida) ultEnt = visita ? minhaEntrada() : entradas(sala, giroVaga, remotas); passo(dt); desenha(dt); replay?.video?.quadro(); letreiros(); pintaVer(dt); transmite(); } if (bruto < 200) media += (bruto - media) * .04; if (++nq > 90 && media > 27 && escala > .8) { escala = Math.max(.8, escala * .85); rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); nq = 0; } }

/* ================= BOTÕES ================= */
for (const id of ['jogaOff', 'jogaOn', 'irControles']) $(id).addEventListener('pointerdown', e => { ultimo = e.pointerType === 'touch' ? 'toque' : 'tm'; });
$('jogaOff').onclick = () => { som.liga(); modo = 'offline'; ajustes(); }; $('jogaOn').onclick = () => { som.liga(); mostra('online'); pintaOnline(); $('onCria').focus({ preventScroll: true }); };
$('irControles').onclick = () => { som.liga(); conexao(); }; $('montar').onclick = montar; $('voltarMenu').onclick = () => visita ? inicio() : conexao(); $('comecar').onclick = comeca;
$('pausar').onclick = () => pausa(true); $('voltar').onclick = () => pausa(false); $('reiniciar').onclick = $('deNovo').onclick = comeca; $('sair').onclick = () => visita ? inicio() : montar(); $('trocar').onclick = montar; $('fimMenu').onclick = ajustes; $('saiSala').onclick = () => inicio();
$('segundo').onclick = () => { if (visita) return; partida.segundoTempo(); manda({ t: 'segundo', f: partida.resumo() }); voltaDoIntervalo(); };
function voltaDoIntervalo() { largaVer(); fase = 'partida'; ant = null; limpaFita(); pintaTorcida(); corte = true; cabeK = ''; mostra(''); document.activeElement?.blur?.(); fala('Trocou de lado!'); }
/* ajuda na tela: sempre ligada em computador e TV; no celular e no tablet começa desligada */
$('ajudar').onclick = () => { ajuda = !ajuda; guarda.poe('ajuda', ajuda); pintaAjuda(); };

/* ================= CÂMERA, SOM E CONTROLES, DENTRO DO JOGO ================= */
const SUB = ['camera', 'sons', 'aparelhos', 'loja', 'comoJoga', 'replays']; let deOnde = 'pausa';
function abre(id) { deOnde = painel?.id || 'pausa'; som.liga(); mostra(id); ({ camera: pintaCamera, sons: pintaSons, aparelhos: pintaAparelhos, loja: pintaLoja, comoJoga: pintaBotoes, replays: pintaReplays })[id](); if (fase === 'fim') document.body.dataset.fase = 'fim'; ($(id).querySelector('[type=radio]:checked,input:not([type=radio]),.rola button:not(:disabled)') || $(id).querySelector('button')).focus({ preventScroll: true }); }
function volta() { const de = painel.id; mostra(deOnde); if (deOnde === 'menu') pintaAjustes(); pintaMoedas(); (document.querySelector(`#${deOnde} [data-abre=${de}]`) || $('voltar')).focus({ preventScroll: true }); }
/* o "voltar" de qualquer tela, venha do botão, do Esc ou do controle */
function voltar() { const id = painel?.id; if (mapa) return fechaMapear(); if (id === 'reprodutor') return saiVer(); if (SUB.includes(id)) return volta(); if (id === 'menu') return modo === 'online' ? (mostra('online'), pintaOnline()) : inicio(); if (id === 'conexao') return ajustes(); if (id === 'online') return inicio(); if (id === 'times') return visita ? inicio() : conexao(); if (id === 'pausa') pausa(false); }
for (const b of document.querySelectorAll('[data-abre]')) b.onclick = () => abre(b.dataset.abre); for (const b of document.querySelectorAll('[data-volta]')) b.onclick = voltar;

/* ---- modo claro e escuro: muda as telas e também a hora do jogo ---- */
function pintaTema() { document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro'; for (const b of document.querySelectorAll('.tema')) b.textContent = escuro ? 'Modo claro' : 'Modo escuro'; if (cen) { luz(partida ? (partida.s.tempo - partida.s.relogio / partida.dur) / 2 : 0); if (pausado) desenha(0); } }
for (const b of document.querySelectorAll('.tema')) b.onclick = () => { escuro = !escuro; guarda.poe('escuro', escuro); som.liga(); som.nota(escuro ? 500 : 600, escuro ? 380 : 820, .14, .12, 'triangle'); pintaTema(); };

/* ---- como se joga: a tabela mostra os botões de cada tipo de aparelho ---- */
function pintaBotoes() { const l = [['Teclado', legenda('tm', false)], ['Teclado setas', legenda('t2')], ['Xbox', ['X ou RT', 'Y', 'RB', 'LB', 'A', 'B', 'LT']], ['PlayStation', ['□ ou R2', '△', 'R1', 'L1', '✕', '○', 'L2']], ['Nintendo', ['Y ou ZR', 'X', 'R', 'L', 'B', 'A', 'ZL']]]; $('tabelaBotoes').innerHTML = `<table><thead><tr><th></th>${l.map(q => `<th scope="col">${q[0]}</th>`).join('')}</tr></thead><tbody>${ACOES.map((a, i) => `<tr><th scope="row">${NOME_ACAO[a].replace(/ \(.*/, '')}</th>${l.map(q => `<td>${q[1][i]}</td>`).join('')}</tr>`).join('')}</tbody></table>`; }

/* ---- loja ---- */
const camiseta = r => { const c = { cangaceiro: ['#8a5a2c', '#e8c06a'], quimono: ['#f7f2e6', '#e0342c'], dourado: ['#ffc21f', '#fff3b8'] }[r.id]; return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 5l7 4 7-4 10 7-5 8-4-2v17H12V18l-4 2-5-8z" fill="${c[0]}" stroke="#2b1b3d" stroke-width="2" stroke-linejoin="round"/>${r.id === 'cangaceiro' ? `<path d="M13 12l14 18M27 12L13 30" stroke="${c[1]}" stroke-width="3"/>` : r.id === 'quimono' ? `<path d="M14 7l6 10 6-10M12 25h16v4H12z" fill="${c[1]}" stroke="#2b1b3d" stroke-width="1.5"/>` : `<path d="M20 13l2.5 5 5.500.8-4 3.900 1 5.500-5-2.700-5 2.700 1-5.500-4-3.900 5.500-.8z" fill="${c[1]}"/>`}</svg>`; };
const quadrinho = m => ({ campinho: '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#58a8dc" d="M2 6h36v14H2z"/><circle cx="30" cy="12" r="4" fill="#ffe0a0"/><path fill="#86a552" d="M2 18h36v5H2z"/><path fill="#b5673c" d="M2 22h36v13H2z"/><path d="M9 30V17h22v13" stroke="#f0dcb4" stroke-width="2.4" fill="none"/></svg>', praia: '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#7fd0f0" d="M2 6h36v12H2z"/><path fill="#2fa3b8" d="M2 17h36v8H2z"/><path fill="#efd59a" d="M2 24q18-4 36 1v10H2z"/><path d="M28 30q3-10-1-18" stroke="#8f6a45" stroke-width="2.6" fill="none"/><path d="M27 12q-8-4-11 3M27 12q7-5 11 2M27 12q-3-6-8-5" stroke="#3f8f45" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' })[m.id] || '';
function pintaLoja(aviso = '') {
  pintaMoedas(); $('lojaAviso').textContent = aviso || 'Toda partida até o fim rende moedas.'; const foca = document.activeElement?.dataset?.compra;
  $('vitrine').innerHTML = vitrine(MAPAS).map(([t, nome, l]) => `<h3>${nome}</h3><div class="prateleira">${[...l].sort((a, b) => !!b.fogo - !!a.fogo).map(o => { const ja = tem(t, o), falta = o.preco - moedas(); return `<article class="item${o.fogo ? ' fogo' : ''}">${t === 'bola' ? bolinha(o) : t === 'crianca' ? rosto(o) : t === 'roupa' ? camiseta(o) : quadrinho(o)}<b>${o.nome}</b><p>${o.fogo ? 'Vem com o poder de fogo, que você liga em qualquer bola nos Ajustes. Bolada perfeita ninguém agarra.' : o.frase || o.dom || 'Na cor do seu time.'}</p><button type="button" data-compra="${t}:${o.id || o.nome}" ${ja || falta > 0 ? 'disabled' : ''}>${ja ? 'Já é sua' : falta > 0 ? `${o.preco}, faltam ${falta}` : `Comprar por ${o.preco}`}</button></article>`; }).join('')}</div>`).join('');
  if (foca) (document.querySelector(`[data-compra="${foca}"]:not(:disabled)`) || $('loja').querySelector('.rola button:not(:disabled),[data-volta]')).focus({ preventScroll: true });
}
$('vitrine').onclick = e => { const b = e.target.closest('[data-compra]'); if (!b) return; const [t, id] = b.dataset.compra.split(':'), o = vitrine(MAPAS).find(v => v[0] === t)[2].find(q => (q.id || q.nome) === id); if (!compra(t, o)) return; som.nota(660, 990, .12, .2, 'triangle'); som.nota(990, 1320, .22, .2, 'triangle', 0, .12); pintaLoja({ bola: `${o.nome} comprada! ${o.fogo ? 'O poder de fogo também está nos Ajustes.' : 'Já está nos Ajustes.'}`, mapa: `${o.nome} liberado! Já está nos Ajustes.`, crianca: `${o.nome} entrou para a turma! Escolha na tela dos times.`, roupa: `${o.nome}: comprada! Vista na tela dos times.` }[t]); };

/* ---- replay: a fita guarda os últimos 10 segundos em fotos. Cada queimada vira uma jogada, e as 5 últimas ficam para rever.
   No ponto, a jogada passa sozinha, de perto e em câmera lenta (modo 'auto'). No reprodutor (modo 'ver') a pessoa comanda ---- */
let fita = [], marcas = [], espera = null, lances = [], replay = null, jaPassou = true, conta = 0, comReplay = guarda.le('replay', true); const VELS = [.25, .5, 1, 2], hzFita = () => visita ? 20 : 30;
function grava() { if (++conta % 2) return; guardaFoto(partida.resumo()); }
function guardaFoto(f) { const hz = hzFita(); fita.push(f); if (fita.length > hz * 10) { fita.shift(); for (const m of marcas) m.k--; marcas = marcas.filter(m => m.k >= 0); if (espera) espera.bate--; } if (espera && fita.length - 1 >= espera.bate + hz * 1.15) fechaLance(); }
const COM_SOM = ['arremesso', 'passe', 'pegou', 'quica', 'parede', 'rede', 'pousou', 'mergulho', 'finta', 'agarrou', 'queimou'];
function marcaFita(e, d) { if (replay || !partida || !COM_SOM.includes(e)) return; if (e === 'queimou') fechaLance(); marcas.push({ e, k: fita.length, d: enxuga(d) }); if (e === 'queimou') espera = { bate: fita.length, vit: d.p.i, por: d.por?.i ?? d.p.i, titulo: d.por ? `${nomeDe(d.por)} queimou ${nomeDe(d.p)}` : `${nomeDe(d.p)} queimou` }; }
function fechaLance() { const q = espera, hz = hzFita(); espera = null; if (!q) return; const bate = Math.min(q.bate, fita.length - 2); if (bate < hz * .7) return; const t = marcas.findLast(m => m.e === 'arremesso' && m.k <= bate), folga = Math.round(hz * 1.15); lances.push({ ...q, bate, hz, f: fita.slice(), marcas: marcas.map(m => ({ ...m })), de: Math.max(0, (t && bate - t.k < hz * 3 ? t.k : bate) - folga), ate: Math.min(fita.length - 2, bate + folga), quando: Date.now() }); if (lances.length > 5) lances.shift(); }
/* rodada nova: a jogada que estava no fim ainda fica guardada */
function limpaFita() { if (replay) return; fechaLance(); fita = []; marcas = []; }
function zeraFita() { fita = []; marcas = []; espera = null; lances = []; }
function hora_do_replay() { const s = partida.s; if (jaPassou || s.est !== 'ponto' || s.t > 1.9) return false; jaPassou = true; fechaLance(); const l = lances.at(-1); if (!l || l.visto) return false; l.visto = true; return comReplay; }
const velLenta = R => { const longe = (R.bate - R.k) / R.hz; return longe < .3 && longe > -.4 ? .24 : .72; };
function comecaReplay() { const l = lances.at(-1); if (!l) return; const fant = new Partida(sala); fant.poe(l.f[l.de]); replay = { ...l, modo: 'auto', k: l.de, real: partida, vel: .7, tt }; partida = fant; ant = null; trilha = []; fr = 0; corte = true; $('jogando').classList.add('repetindo'); $('seloReplay').hidden = false; solta(); }
function passaReplay(dt) {
  const R = replay, antes = R.k; R.vel = velLenta(R); R.k += dt * R.hz * R.vel; if (R.k >= R.ate) return fimReplay(); const k = Math.floor(R.k); if (k !== R.q) { R.q = k; partida.poe(R.f[k]); ant = copia(); partida.poe(R.f[k + 1]); const b = partida.b; if (b.quente >= 0) { trilha.unshift([b.x, b.y, b.z], [b.x, b.y, b.z]); trilha.length = Math.min(20, trilha.length); } else trilha.length = Math.max(0, trilha.length - 4); }
  fr = R.k - k; ecoa(R, antes);
}
/* os sons e a poeira da jogada, de novo e na hora certa */
function ecoa(R, antes) { for (const { e, k, d } of R.marcas) if (k > antes && k <= R.k) { const p = partida.js[d.p?.i], px = p ? lado(p.x) : lado(d.x || 0);
  if (e === 'arremesso') { som.vento(); som.chiado(700 + (d.forca || 0) * 700, .14, .25, px); if (d.perf) som.nota(300, 900, .2, .14, 'sawtooth', px); if (d.fogo) som.chiado(500, .5, .5, px); } else if (e === 'passe' || e === 'pegou') som.toque(px); else if (e === 'quica') som.quica(d.f, px); else if (e === 'parede') som.quica(d.f * .8, px); else if (e === 'rede') som.chiado(2200, .12, .16, px);
  else if (e === 'pousou') { som.chiado(260, .07, .12, px); if (p) poeira(p.x, .06, p.z, 2); } else if (e === 'mergulho') { som.chiado(420, .2, .2, px); if (p) poeira(p.x, .1, p.z, 3); } else if (e === 'finta') som.chiado(900, .08, .12, px); else if (e === 'agarrou') { som.agarrou(px); if (p) poeira(p.x, 1, p.z, 4, ['#fff6e2', '#ffc93c']); }
  else if (e === 'queimou') { som.bolada(1, px); som.cai(.7); if (p) poeira(p.x, .9, p.z, 14, ['#ffc93c', '#ff7a1a', '#d9432f', '#4a3a44'], 1.1); } } }
function fimReplay() { if (!replay || replay.modo === 'ver') return; partida = replay.real; replay = null; ant = null; trilha = []; fr = 1; corte = true; $('jogando').classList.remove('repetindo'); $('seloReplay').hidden = true; if (!visita) partida.s.t = Math.min(partida.s.t, .5); }
function cameraReplay(dt) {
  if (replay.modo === 'ver') return cameraVer(dt);
  const R = replay, v = partida.js[R.vit], q = partida.js[R.por] || v, m = Math.max(0, Math.min(1, (R.k - R.de) / (R.bate - R.de || 1))), W = innerWidth, H = innerHeight, lado = Math.sign(v.x - q.x) || 1, perto = lerp(.5, 1, m), a = .25 * lado + (tt - R.tt) * .16 * lado; cen.abre(0, .3); cam.aspect = W / H; const d = Math.max(4.6, Math.hypot(v.x - q.x, v.z - q.z) * (1 - m) * .62 + 5) * (W < H ? 1.7 : 1); alvo.set(lerp(q.x, v.x, perto), .95, lerp(q.z, v.z, perto)); pos.set(alvo.x + Math.sin(a) * d, 1.5 + d * .2, alvo.z + Math.cos(a) * d);
  if (corte) { cam.position.copy(pos); olho.copy(alvo); corte = false; } else { const k = 1 - Math.exp(-5 * dt); cam.position.lerp(pos, k); olho.lerp(alvo, k); } cabeK = ''; cam.fov = 36; cam.clearViewOffset(); cam.lookAt(olho); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/* no reprodutor e no vídeo: a bola e quem vai levar a bolada cabem sempre na tela; depois da bolada, fica em quem levou. Arrastar gira e afasta */
function cameraVer(dt) {
  const R = replay, v = partida.js[R.vit], b = bola.position, W = innerWidth, H = innerHeight, fora = Math.max(0, Math.min(1, (R.k - R.bate) / R.hz * 2.5)), bx = lerp(b.x, v.x, fora), bz = lerp(b.z, v.z, fora), D = Math.min(15, Math.hypot(bx - v.x, bz - v.z)), a = .25 * R.lado + R.giro, d = R.d = Math.max(6.2, Math.min(23, (D / 2 + 1.8) / (Math.tan(18 * RAD) * W / H))) * R.zoom; cen.abre(a, .3); cam.aspect = W / H;
  alvo.set((bx + v.x) / 2, .95, (bz + v.z) / 2); pos.set(alvo.x + Math.sin(a) * d, Math.max(.35, 1.4 + d * (.24 + R.inc)), alvo.z + Math.cos(a) * d); if (corte) { cam.position.copy(pos); olho.copy(alvo); corte = false; } else { const k = 1 - Math.exp(-6 * dt); cam.position.lerp(pos, k); olho.lerp(alvo, k); } cabeK = ''; cam.fov = 36; cam.clearViewOffset(); cam.lookAt(olho); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function pintaPausa() { pintaTela(); $('verReplay').disabled = !lances.length || !!visita; $('autoReplay').textContent = comReplay ? 'Replay: ligado' : 'Replay: desligado'; $('autoReplay').setAttribute('aria-pressed', comReplay); }
$('autoReplay').onclick = () => { comReplay = !comReplay; guarda.poe('replay', comReplay); pintaPausa(); };
$('seloReplay').onclick = () => fimReplay(); $('jogando').addEventListener('pointerdown', () => fimReplay());

/* ================= REPRODUTOR =================
   Tudo que aparece sai só do ponto da fita (k): voltar ao mesmo ponto mostra a mesma cena. O jogo de verdade fica guardado e volta igual. */
function abreVer(l) {
  if (replay || !l) return; som.liga(); solta(); const F = l.F || l.f.map(f => JSON.parse(f)), era = { fase, pausado, painel: painel?.id || '', partida, sala, escuro, placar: $('jogando').hidden, foco: document.activeElement };
  if (l.cena) { sala = l.sala; escuro = !!l.cena.escuro; carrega(); veste(); vesteBola(); vestePlacar(); }
  /* em que ponto do passo cada criança estava, em cada foto */
  const passos = [F[0].js.map((_, i) => i * 1.7)]; for (let k = 1; k < F.length; k++) passos.push(F[k].js.map((p, i) => { const v = Math.hypot(p.vx, p.vz); return passos[k - 1][i] + (v > .2 ? 4 + v * 1.75 : 2) / l.hz; }));
  const b = F[l.bate].js; replay = { ...l, f: null, F, passos, modo: 'ver', k: l.de, fim: F.length - 1.001, vel: 1, anda: 0, toca: true, segura: 0, giro: 0, inc: 0, zoom: 1, lado: Math.sign(b[l.vit].x - b[l.por].x) || 1, era, video: null, quieto: 0 };
  partida = new Partida(sala); fase = 'partida'; pausado = false; $('jogando').hidden = false; $('jogando').classList.add('repetindo'); $('seloReplay').hidden = true; $('fala').classList.remove('entra'); aviso(''); $('rpCaixa').hidden = true; travaVer(false); $('rpTitulo').textContent = l.titulo; $('rpVideo').hidden = !formatoVideo(); $('rpGuarda').hidden = !!l.cena; $('rpGuarda').disabled = !!l.guardado; $('rpGuarda').textContent = l.guardado ? 'Guardado' : 'Guardar no jogo';
  vaiPara(l.de); luz((partida.s.tempo - partida.s.relogio / partida.dur) / 2); mostra('reprodutor'); $('rpToca').focus({ preventScroll: true });
}
/* fecha e põe tudo de volta. forca: o jogo vai mudar de tela sozinho */
function saiVer(forca = false) {
  const R = replay; if (R?.modo !== 'ver') return; if (!forca && R.video) return R.video.cancela(); if (!forca && !$('rpCaixa').hidden) return fechaCaixa(); const { era } = R; replay = null; R.video?.cancela(); largaPulo();
  partida = era.partida; fase = era.fase; pausado = era.pausado; ant = null; trilha = []; fr = 1; corte = true; limpaPo(); $('jogando').classList.remove('repetindo'); $('jogando').hidden = era.placar;
  if (R.cena) { sala = era.sala; escuro = era.escuro; carrega(); veste(); vesteBola(); } luz(partida ? (partida.s.tempo - partida.s.relogio / partida.dur) / 2 : 0); if (partida) placar(); if (forca) return;
  mostra(era.painel); if (era.painel === 'replays') pintaReplays(); if (pausado) { desenha(0); letreiros(); } (era.foco?.isConnected && era.foco.offsetParent ? era.foco : painel?.querySelector('.forte,button'))?.focus({ preventScroll: true });
}
const largaVer = () => saiVer(true), limpaPo = () => { for (const m of po) { m.t = 0; m.visible = false; } };
function poeEm(k) { const R = replay, i = Math.floor(k); R.k = k; partida.s = R.F[i]; ant = copia(); partida.s = R.F[i + 1]; fr = k - i; trilha = []; for (let j = i; j >= 0 && j > i - 10 && R.F[j].b.quente >= 0; j--) { const b = R.F[j].b; trilha.push([b.x, b.y, b.z], [b.x, b.y, b.z]); } }
/* pulo no tempo: sem som, sem poeira sobrando e com a câmera já no lugar */
function vaiPara(k) { limpaPo(); corte = true; poeEm(Math.max(0, Math.min(replay.fim, k))); }
function passaVer(dt) {
  const R = replay, antes = R.k, v = R.anda = R.segura ? R.segura * 2 : !R.toca ? 0 : R.video ? R.video.vel || velLenta(R) : R.vel; if (!v) return poeEm(R.k); const fim = R.video ? R.ate : R.fim;
  poeEm(Math.max(0, Math.min(fim, R.k + dt * R.hz * v))); if (v > 0 && !R.segura) ecoa(R, antes); if (v > 0 && R.k >= fim) { if (R.video) R.video.termina(); if (!R.segura) R.toca = false; }
}
/* refaz os últimos 10 passos do corpo de cada um: braços e pernas ficam iguais, venha o tempo de onde vier */
function animaVer() {
  const R = replay, i = Math.floor(R.k), j0 = Math.max(0, i - 10), onde = [bola.position.x, bola.position.y, bola.position.z];
  bonecos.forEach((q, n) => { q.t = R.passos[j0][n]; q.golpe = 0; });
  const um = (s, dt) => { bola.position.set(s.b.x, s.b.y, s.b.z); s.js.forEach((p, n) => { const q = bonecos[n]; q.g.position.set(p.x, p.y, p.z); q.g.rotation.y = p.r; poseDe(q, p, s); q.mexe(dt, p, s.b.dono === n, bola.position, CAMPO.R * 1.06); }); };
  um(R.F[j0], .5); bonecos.forEach((q, n) => { q.t = R.passos[j0][n]; }); for (let j = j0 + 1; j <= i; j++) um(R.F[j], 1 / R.hz); um(R.F[i + 1], (R.k - i) / R.hz); bola.position.set(...onde);
}
const controla = {
  toca() { const R = replay; if (!R.toca && R.k >= R.fim - .02) vaiPara(0); R.toca = !R.toca; },
  /* tocando, 1 segundo; pausado, 1 quadro */
  pula(l) { const R = replay; vaiPara(R.toca ? R.k + l * R.hz : Math.round(R.k) + l); }, segura(l) { replay.segura = l; if (!l) corte = false; }, vel(v) { replay.vel = v; },
  outraVel(d) { replay.vel = VELS[Math.max(0, Math.min(3, VELS.indexOf(replay.vel) + d))]; }, comeco() { vaiPara(0); replay.toca = true; }, linha(p) { replay.toca = false; vaiPara(p * replay.fim); }
};
/* toque curto pula, segurar passa sem parar: serve para botão, tecla e controle */
const pulo1 = { l: 0, t: 0 };
function apertaPulo(l) { if (pulo1.l) return; pulo1.l = l; pulo1.t = setTimeout(() => { pulo1.t = 0; if (podeVer()) controla.segura(l); }, 350); }
function soltaPulo() { const l = pulo1.l; if (!l) return; pulo1.l = 0; const curto = pulo1.t; clearTimeout(pulo1.t); pulo1.t = 0; if (replay?.modo !== 'ver') return; if (!curto) controla.segura(0); else if (podeVer()) controla.pula(l); }
function largaPulo() { clearTimeout(pulo1.t); pulo1.l = pulo1.t = 0; if (replay) replay.segura = 0; }
const podeVer = () => replay?.modo === 'ver' && !replay.video && $('rpCaixa').hidden;
const relogioDe = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function pintaVer(dt) {
  const R = replay; if (R?.modo !== 'ver') return; const anda = R.toca && !R.segura, S = $('reprodutor'); R.quieto = R.toca && podeVer() ? R.quieto + dt : 0; S.classList.toggle('some', R.quieto > 3);
  if (R.video) { $('rpBarra').firstElementChild.style.width = Math.max(0, Math.min(1, (R.k - R.de) / (R.ate - R.de))) * 100 + '%'; return; }
  $('rpLinha').value = Math.round(R.k / R.fim * 1000); $('rpLinha').style.setProperty('--p', R.k / R.fim * 100 + '%'); $('rpLance').style.left = `calc(10px + (100% - 20px) * ${R.bate / R.fim})`; const tx = `${relogioDe(R.k / R.hz + .02)} de ${relogioDe(R.fim / R.hz)}`; if ($('rpTempo').textContent !== tx) { $('rpTempo').textContent = tx; $('rpLinha').setAttribute('aria-valuetext', tx); }
  if (R.tocava !== anda) { R.tocava = anda; $('rpToca').setAttribute('aria-label', anda ? 'Pausar' : 'Tocar'); $('rpToca').querySelector('path').setAttribute('d', anda ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'); } for (const b of $('rpVels').children) b.setAttribute('aria-pressed', +b.dataset.v === R.vel);
}
$('rpVels').append(...VELS.map(v => { const b = filho('button', String(v).replace('.', ',') + 'x'); b.type = 'button'; b.dataset.v = v; b.onclick = () => controla.vel(v); return b; }));
$('rpToca').onclick = () => controla.toca(); $('rpComeco').onclick = () => controla.comeco(); $('rpSai').onclick = () => saiVer(); $('rpLinha').oninput = e => controla.linha(e.target.value / 1000);
/* detail 0: o clique veio do teclado ou do controle */
for (const [id, l] of [['rpVolta', -1], ['rpAvanca', 1]]) { const b = $(id); b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); apertaPulo(l); }; b.onpointerup = b.onpointercancel = soltaPulo; b.onclick = e => { if (e.detail === 0) controla.pula(l); }; }
/* arrastar na cena gira a câmera; um toque curto toca ou pausa */
{ const S = $('reprodutor'), dedosV = new Map(); let andou = 0, abriu = false; const acorda = () => { if (replay) replay.quieto = 0; }; S.addEventListener('pointermove', e => { const a = dedosV.get(e.pointerId); if (e.pointerType === 'mouse' || a) acorda(); if (!a || !replay) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; if (dedosV.size === 2) { const o = [...dedosV].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y); zoomVer(d0 / Math.max(20, d1)); } else giraVer(-dx * .008, dy * .004); andou += Math.abs(dx) + Math.abs(dy); a.x = e.clientX; a.y = e.clientY; });
  S.addEventListener('pointerdown', e => { abriu = S.classList.contains('some'); acorda(); if (e.target !== S || !podeVer()) return; S.setPointerCapture?.(e.pointerId); if (!dedosV.size) andou = 0; else andou = 99; dedosV.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  /* com os botões escondidos no celular, o primeiro toque só mostra */
  const solto = e => { if (!dedosV.delete(e.pointerId) || dedosV.size || e.type !== 'pointerup') return; if (andou < 8 && podeVer() && !(abriu && e.pointerType === 'touch')) controla.toca(); }; S.addEventListener('pointerup', solto); S.addEventListener('pointercancel', solto); S.addEventListener('wheel', e => { acorda(); zoomVer(1 + Math.sign(e.deltaY) * .1); }, { passive: true }); }
function giraVer(g, i) { const R = replay; R.giro += g; R.inc = Math.max(-.22, Math.min(1.1, R.inc + i)); } function zoomVer(k) { const R = replay; if (R) R.zoom = Math.max(.6, Math.min(2.4, R.zoom * k)); }
function teclaVer(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const R = replay; if (!R) return; R.quieto = 0; if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) saiVer(); return; } if (R.video) return;
  const seta = { ArrowLeft: 'esq', ArrowRight: 'dir', ArrowUp: 'sobe', ArrowDown: 'desce' }[e.code]; if (!podeVer()) { if (seta) { e.preventDefault(); navega(seta); } return; } const b = document.activeElement?.closest?.('#reprodutor button');
  if (seta === 'esq' || seta === 'dir') apertaPulo(seta === 'dir' ? 1 : -1); else if (seta) { if (!e.repeat) controla.outraVel(seta === 'sobe' ? 1 : -1); } else if (e.code === 'Space' && (!b || b.id === 'rpToca')) { if (!e.repeat) controla.toca(); } else if (e.code === 'Home') controla.comeco(); else return; e.preventDefault();
}
addEventListener('keyup', e => { if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') soltaPulo(); if (e.code === 'Space' && painel?.id === 'reprodutor' && document.activeElement?.id === 'rpToca') e.preventDefault(); }); addEventListener('blur', soltaPulo);
/* controle: LB e RB voltam e avançam, LT e RT mudam a velocidade, Y vai ao começo, alavanca direita gira. O resto anda pelos botões, como nos menus */
const antesV = {};
function controleVer(d, e) {
  const a = antesV[d] || {}, n = { v: !!e.esquiva, f: !!e.agarra, menos: !!e.zoa, mais: !!e.lanca, c: !!e.passa }; antesV[d] = n; if (Object.values(n).some(Boolean) || e.x || e.y || e.pula) replay.quieto = 0;
  if (a.v && !n.v || a.f && !n.f) soltaPulo(); if (!podeVer() || a.v === undefined) return; if (n.v && !a.v) apertaPulo(-1); if (n.f && !a.f) apertaPulo(1); if (n.menos && !a.menos) controla.outraVel(-1); if (n.mais && !a.mais) controla.outraVel(1); if (n.c && !a.c) controla.comeco();
  if (d[0] === 'c') { const g = pads().find(q => q.index === +d[1]), x = g?.axes[2] || 0, y = g?.axes[3] || 0; if (Math.hypot(x, y) > .25 && g.axes.length >= 4) { giraVer(-x * .035, y * .015); replay.quieto = 0; } }
}
let tAviso; function aviso(t) { $('rpAviso').textContent = t; clearTimeout(tAviso); if (t) tAviso = setTimeout(() => { $('rpAviso').textContent = ''; }, 4500); }
const travaVer = v => { $('rpCima').inert = $('rpBaixo').inert = v; };

/* ---- salvar o vídeo ---- */
let arquivo = null;
function caixa(t, p, botoes) { travaVer(true); $('rpCaixa').hidden = false; $('rpCaixaT').textContent = t; $('rpCaixaP').textContent = p; $('rpBarra').hidden = botoes; $('rpBaixa').hidden = $('rpManda').hidden = !botoes; $('rpManda').hidden ||= !arquivo || !podeCompartilhar(arquivo); $('rpFecha').textContent = botoes ? 'Fechar' : 'Cancelar'; (botoes ? $('rpBaixa') : $('rpFecha')).focus({ preventScroll: true }); }
function fechaCaixa() { arquivo = null; $('rpCaixa').hidden = true; travaVer(false); $('rpVideo').focus({ preventScroll: true }); }
function enfeite(titulo) { return (c, L, A) => { const n = Math.round(Math.min(L, A) / 22), m = Math.round(n * .9); c.textBaseline = 'middle'; const faixa = (t, x, cor, fundo, letra) => { c.font = `900 ${n}px "Londrina Solid", sans-serif`; const w = c.measureText(t).width + n; x = x < 0 ? L - m - w : x; c.fillStyle = fundo; c.fillRect(x, A - m - n * 1.6, w, n * 1.6); c.fillStyle = cor; c.fillText(t, x + n / 2, A - m - n * .78, L - m * 2); }; faixa(titulo, m, '#fff', '#d9432f'); if (L > A) faixa('Queimado', -1, '#2b1b3d', '#ffc93c'); }; }
$('rpVideo').onclick = async () => {
  const R = replay; if (!podeVer()) return; if (!podeConectar()) return aviso('Aqui dentro do Claude não dá para baixar. No site do jogo, o vídeo é salvo no aparelho.'); const era = { k: R.k, giro: R.giro }; largaPulo(); vaiPara(R.de); desenha(0); const V = gravaVideo({ tela: $('tela'), som: som.gravacao(), enfeita: enfeite(R.titulo) }); if (!V) { vaiPara(era.k); R.toca = false; return aviso('Este navegador não conseguiu gravar o vídeo.'); }
  /* em 1x, usa a câmera lenta de sempre; nas outras, a velocidade que a pessoa escolheu */
  V.vel = R.vel === 1 ? 0 : R.vel; arquivo = null; R.video = V; R.toca = true; caixa('Gravando o vídeo', 'Não saia desta tela.', false); const f = await V.pronto; if (replay !== R) return; R.video = null; R.toca = false; vaiPara(era.k);
  if (!f) { fechaCaixa(); return aviso('O vídeo não foi salvo.'); } arquivo = f; caixa('Vídeo pronto', f.name.endsWith('webm') ? 'Alguns aplicativos podem não abrir este vídeo.' : 'Salve no aparelho ou mande para os amigos.', true);
};
$('rpBaixa').onclick = () => { if (arquivo) { salvaArquivo(arquivo); $('rpCaixaP').textContent = 'O vídeo foi para os downloads.'; } }; $('rpManda').onclick = () => { if (arquivo) compartilha(arquivo); }; $('rpFecha').onclick = () => replay?.video ? replay.video.cancela() : fechaCaixa();

/* ---- guardar no jogo e a lista ---- */
const cenaDe = () => ({ mapa: sala.mapa, bola: sala.bola, cores: [...sala.cores], escuro, turma: sala.vagas.map(v => [TURMA[v.crianca].nome, v.roupa]) });
/* monta a sala de uma jogada guardada; nulo se falta algum pedaço */
function salaDe(c) { const v = c?.turma?.map(([n, r]) => ({ tipo: 'bot', dispositivo: null, crianca: TURMA.findIndex(d => d.nome === n), roupa: r })); return v?.length === 8 && v.every(q => q.crianca >= 0 && ROUPAS.some(r => r.id === q.roupa)) && MAPAS.some(m => m.id === c.mapa) && BOLAS.some(b => b.id === c.bola) && c.cores?.every(corDe) ? salaNova({ mapa: c.mapa, bola: c.bola, cores: c.cores, vagas: v }) : null; }
$('rpGuarda').onclick = async () => { const R = replay, b = $('rpGuarda'), l = lances.find(q => q.quando === R.quando && q.bate === R.bate); if (!l) return; b.disabled = true; const { visto, guardado, ...so } = l, r = await guardaReplay(so, cenaDe()); if (r === 'ok') { l.guardado = true; } if (replay !== R) return; if (r === 'ok') { b.textContent = 'Guardado'; if (document.activeElement === document.body) $('rpToca').focus(); } else b.disabled = false; aviso({ ok: 'Guardado em Meus replays, no menu inicial.', cheio: `Você já tem ${MAX_REPLAYS} replays. Apague um em Meus replays para guardar outro.`, erro: 'Este navegador não está guardando. Salve o vídeo.' }[r]); };
let guardados = [], apagando = '';
async function pintaReplays() {
  const daPartida = !!partida, L = $('replaysL'), foca = document.activeElement?.dataset?.r; if (!daPartida) guardados = await listaReplays(); if (painel?.id !== 'replays') return; const l = daPartida ? [...lances].reverse() : guardados; $('tRe').textContent = daPartida ? 'Ver replay' : 'Meus replays'; $('replaysTexto').textContent = daPartida ? 'As últimas jogadas desta partida, da mais nova para a mais velha.' : l.length ? 'Ficam só neste navegador. Para não perder, abra e salve o vídeo.' : 'Você ainda não guardou nenhum. Abra um replay na pausa ou no fim da partida e toque em Guardar no jogo.';
  L.replaceChildren(...l.map((r, i) => { const e = filho('div'), w = filho('p', '', e); e.className = 'jogada'; filho('b', '', w).textContent = r.titulo; const seg = Math.round(r.segundos || r.f.length / r.hz); filho('span', '', w).textContent = daPartida ? `${seg} segundos` : r.abre ? `${MAPAS.find(m => m.id === r.cena?.mapa)?.nome || ''}, ${new Date(r.quando).toLocaleDateString('pt-BR')}` : 'Feito em uma versão antiga do jogo.';
    const bt = (t, k, f) => { const b = filho('button', t, e); b.type = 'button'; b.dataset.r = k; b.onclick = f; return b; }; if (daPartida) bt('Ver', 'v' + i, () => abreVer(r)); else { if (r.abre) bt('Ver', 'v' + r.id, () => abreGuardado(r)); bt(apagando === r.id ? 'Apagar mesmo?' : 'Apagar', 'a' + r.id, async () => { if (apagando !== r.id) { apagando = r.id; return pintaReplays(); } apagando = ''; await apagaReplay(r.id); await pintaReplays(); contaGuardados(); if (!L.contains(document.activeElement)) (L.querySelector('button') || $('replays').querySelector('[data-volta]')).focus(); }); } return e; }));
  if (foca) [...L.querySelectorAll('button')].find(b => b.dataset.r === foca)?.focus({ preventScroll: true }); else if (document.activeElement === document.body || !painel.contains(document.activeElement) || document.activeElement.matches('[data-volta]')) (L.querySelector('button') || $('replays').querySelector('[data-volta]')).focus({ preventScroll: true });
}
async function abreGuardado(item) { const s = salaDe(item.cena), l = s && await pegaReplay(item); if (!l) { $('replaysTexto').textContent = 'Este replay não abre mais nesta versão do jogo.'; return; } if (painel?.id !== 'replays' || replay || partida) return; const novo = cen.mapa.id !== s.mapa; if (novo) { const de = deOnde, S0 = sala; await carregando(() => { sala = s; carrega(); sala = S0; }, 500); fase = 'menu'; mostra('replays'); deOnde = de; } abreVer({ ...l, sala: s }); }
const contaGuardados = async () => { $('meusReplays').hidden = !(await listaReplays()).length; };
$('rever').onclick = () => abreVer(lances.at(-1));

/* ---- tela de controles ---- */
const ICONE = { tm: '<path d="M3 12h22v12H3zM7 16h1M11 16h1M15 16h1M19 16h1M8 20h11"/><rect x="28" y="12" width="9" height="13" rx="4.5"/><path d="M32.500 12v4"/>', t1: '<path d="M4 12h32v14H4zM9 17h1M14 17h1M19 17h1M24 17h1M29 17h1M11 22h18"/>', t2: '<path d="M15 9h10v9H15zM4 20h10v9H4zM15 20h10v9H15zM26 20h10v9H26zM20 12v3M20 23v3M8 24.500h3M30 24.500h3"/>', c: '<path d="M12 12h16c6 0 9 6 9 12 0 5-5 6-8 2l-2-3H13l-2 3c-3 4-8 3-8-2 0-6 3-12 9-12zM12 15v6M9 18h6"/><circle cx="27" cy="16" r="1"/><circle cx="30" cy="19" r="1"/>', v: '<rect x="12" y="4" width="16" height="32" rx="3"/><path d="M18 32h4M16 18h4M18 16v4"/><circle cx="24" cy="18" r="1"/>', toque: '<path d="M16 22V9a3 3 0 0 1 6 0v9l8 2c3 1 3 3 3 6l-2 9H18l-7-9c-1-3 2-5 5-2z"/>' };
let conexaoVista = '', estadoRede = '';
const linkDe = pag => { const u = new URL(pag, location.href); u.search = `?sala=${rede.codigo}` + (new URLSearchParams(location.search).has('canal') ? '&canal=1' : ''); u.hash = ''; return u.href; };
function pintaConexao() {
  const foca = document.activeElement?.dataset?.k, cheio = gente(sala).length >= MAX_GENTE, P = pads(); conexaoVista = P.map(g => g.index + g.id).join() + [...virtuais.keys()] + jogs + estadoRede;
  $('lugares').innerHTML = [0, 1, 2, 3].map(n => { const d = jogs[n]; return `<div class="lugar ${d ? 'ok' : 'vazio'}" style="--j:${COR_J[n]}"><b>J${n + 1}</b><span>${d ? nomeDisp(d) : 'Vazio (entra um bot)'}</span></div>`; }).join('');
  const op = (d, nome, sub, ic, extra = '') => { const n = jDe(d); return `<div><button type="button" class="op" data-d="${d}" data-k="op${d}" aria-pressed="${n >= 0}" style="--j:${COR_J[n] || 'transparent'}" ${n < 0 && (cheio || briga(d)) ? 'disabled' : ''}><svg viewBox="0 0 40 40" aria-hidden="true">${ICONE[ic]}</svg><span>${nome}<small>${sub}</small></span>${n >= 0 ? `<i>J${n + 1}</i>` : ''}</button>${extra}</div>`; };
  $('opcoesC').innerHTML = (toque || jDe('toque') >= 0 ? op('toque', 'Toque na tela', 'Neste aparelho', 'toque') : '') + op('tm', 'Teclado e mouse', briga('tm') ? 'As teclas WASD já estão em uso' : 'Só um jogador: WASD anda, mouse mira', 'tm') + op('t1', 'Teclado WASD', briga('t1') ? 'As teclas WASD já estão em uso' : 'Sem mouse', 't1') + op('t2', 'Teclado setas', 'Para o segundo jogador', 't2') + P.map(g => { const d = 'c' + g.index; return op(d, nomeDisp(d), jDe(d) < 0 ? `Aperte ${legenda(d)[4]} nele para entrar` : temMapa(d) ? 'Botões do seu jeito' : 'Conectado', 'c', `<button type="button" class="conf" data-conf="${d}" data-k="conf${d}">Configurar</button>`); }).join('') + (P.length ? '' : `<div><p class="miudo">Tem controle de Xbox, PlayStation, Nintendo ou genérico? Ligue por cabo ou Bluetooth e aperte um botão que ele aparece aqui.</p></div>`) + [...virtuais.keys()].map(d => op(d, nomeDisp(d), 'Conectado pelo QR code', 'v')).join('');
  $('montar').disabled = !gente(sala).length; $('conexaoN').textContent = gente(sala).length ? `${gente(sala).length} de 4 jogadores. Toque no aparelho para entrar ou sair.` : 'Escolha pelo menos um aparelho.'; if (foca) document.querySelector(`#conexao [data-k="${foca}"]:not(:disabled)`)?.focus({ preventScroll: true }); pintaTela(); pintaQR(); sincroniza();
}
$('opcoesC').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.conf) return abreMapear(b.dataset.conf); const d = b.dataset.d; som.liga(); if (jDe(d) >= 0) vaiEmbora(d); else chega(d); pintaConexao(); };
let qrFeito = '';
function pintaQR() {
  const Q = $('qrBox'); if (!podeConectar()) { Q.innerHTML = `<svg class="fone" viewBox="0 0 40 40" aria-hidden="true">${ICONE.v}</svg><h3>Celular como controle</h3><p>Aqui dentro do Claude os aparelhos não podem se conectar. No site do jogo, como o GitHub Pages, o QR code aparece neste lugar.</p>`; qrFeito = ''; return; }
  const k = estadoRede + (rede?.codigo || '') + modo; if (k === qrFeito) return; qrFeito = k; const foca = document.activeElement?.id === 'ligaRede';
  if (rede) { const L = linkDe('controle.html'), J = linkDe('index.html'); Q.innerHTML = `<h3>Celular como controle</h3><div class="qr"></div><p>Aponte a câmera do celular para o código. Ele vira um controle.</p>${modo === 'online' ? `<h3>Código da sala</h3><b class="cod">${rede.codigo}</b><p>Seus amigos entram em Online, "Entrar numa sala", ou por este link:</p><a href="${J}" target="_blank" rel="noopener">${J}</a>` : ''}`; desenhaQR(Q.querySelector('.qr'), L).catch(() => { Q.querySelector('.qr').textContent = L; }); }
  else { Q.innerHTML = `<svg class="fone" viewBox="0 0 40 40" aria-hidden="true">${ICONE.v}</svg><h3>Celular como controle</h3><p>${{ abrindo: 'Abrindo a conexão...', erro: 'Não consegui abrir a conexão. Confira a internet e tente de novo.' }[estadoRede] || 'Sem controle? Use a câmera do celular e jogue por ele.'}</p>${estadoRede === 'abrindo' ? '' : `<button id="ligaRede" type="button">${estadoRede === 'erro' ? 'Tentar de novo' : 'Mostrar QR code'}</button>`}`; $('ligaRede') && ($('ligaRede').onclick = garanteRede); if (foca) $('ligaRede')?.focus(); }
}
setInterval(() => { if (painel === $('conexao') && conexaoVista !== pads().map(g => g.index + g.id).join() + [...virtuais.keys()] + jogs + estadoRede) pintaConexao(); }, 300);

/* ---- configurar controle: serve para qualquer um, até o mais genérico ---- */
let mapa = null; const PEDE = [...ACOES, 'pausa', 'zoom'];
function abreMapear(d) { mapa = { d, i: 0, m: {}, z: repouso(d), solto: false }; mostra('mapear'); $('mapearQual').textContent = `${nomeDisp(d)}`; pintaMapear(); $('mapearPula').focus(); }
function pintaMapear() { $('mapearAcao').textContent = NOME_ACAO[PEDE[mapa.i]]; $('mapearPontos').innerHTML = PEDE.map((_, i) => `<i class="${i < mapa.i ? 'ja' : ''}"></i>`).join(''); }
function avancaMapear() { if (++mapa.i < PEDE.length) return pintaMapear(); gravaMapa(mapa.d, Object.keys(mapa.m).length ? mapa.m : null); som.nota(660, 990, .2, .2, 'triangle'); fechaMapear(); }
function fechaMapear() { const d = mapa.d; mapa = null; for (const k in gA) delete gA[k]; mostra('conexao'); pintaConexao(); document.querySelector(`[data-k="conf${d}"]`)?.focus(); }
function passoMapear() { const a = apertado(mapa.d, mapa.z); if (!a) { mapa.solto = true; return; } if (!mapa.solto) return; mapa.solto = false; if (Object.values(mapa.m).some(q => JSON.stringify(q) === JSON.stringify(a))) { $('mapearQual').textContent = 'Esse botão já foi usado. Aperte outro.'; return; } mapa.m[PEDE[mapa.i]] = a; $('mapearQual').textContent = nomeDisp(mapa.d); som.nota(520, 700, .08, .15, 'triangle'); avancaMapear(); }
$('mapearPula').onclick = () => avancaMapear(); $('mapearSai').onclick = () => fechaMapear(); $('mapearPadrao').onclick = () => { gravaMapa(mapa.d, null); fechaMapear(); };

/* ================= REDE: celular como controle e jogo online =================
   Quem cria a sala roda a partida. Os outros mandam os botões e recebem o estado do jogo 20 vezes por segundo. */
const temVisita = () => !!rede && [...donos.values()].some(d => d[0] === 'r'), manda = m => { if (rede) for (const [id, d] of donos) if (d[0] === 'r') rede.manda(id, m); };
const livreDe = l => l.find(d => ![...donos.values()].includes(d));
function saudacoes() { if (rede) for (const [id, d] of donos) if (d[0] === 'v') { const n = jDe(d); rede.manda(id, { t: 'ola', j: n >= 0 ? n + 1 : 0, cor: COR_J[n] || '#fff6e2' }); } }
function sincroniza() { if (temVisita() && !visita) manda({ t: 'sala', sala, jogs, cursor, visto, fase }); }
function despede(d) { if (d?.[0] !== 'r') return; for (const [id, q] of donos) if (q === d) { rede?.expulsa(id); donos.delete(id); remotas.delete(d); } }
avisa.treme = (d, ms) => { if (rede) for (const [id, q] of donos) if (q === d) rede.manda(id, { t: 'treme', ms }); };
async function garanteRede() {
  if (rede || estadoRede === 'abrindo' || !podeConectar()) return; estadoRede = 'abrindo'; pintaQR();
  try { const R = await abreSala({ entrou, chegou, saiu }); if (estadoRede !== 'abrindo') return R.fecha(); rede = R; estadoRede = 'aberta'; } catch (e) { console.warn('rede', e); estadoRede = 'erro'; } if (painel === $('conexao')) pintaConexao();
}
function fechaRede() { rede?.fecha(); rede = null; estadoRede = ''; donos.clear(); remotas.clear(); virtuais.clear(); if (visita) { const l = visita.linha; visita = null; l?.fecha(); sala = { ...salaNova(), ...(guarda.le('sala', null) || {}) }; sala.vagas.forEach((_, i) => saiDe(sala, i)); } }
function repinta() { if (painel === $('conexao')) pintaConexao(); else if (fase === 'times') { veste(); desenhaTimes(); } else if (painel === $('aparelhos')) pintaAparelhos(); }
function entrou(id, dados) {
  const lobby = painel === $('conexao') || fase === 'times';
  if (dados.tipo === 'controle') { const d = livreDe(['v1', 'v2', 'v3', 'v4']); if (!d) return rede.manda(id, { t: 'nao', por: 'Já tem 4 celulares ligados neste jogo.' }); donos.set(id, d); virtuais.set(d, { e: { x: 0, y: 0 } }); if (lobby) chega(d); saudacoes(); repinta(); if (pausado && jDe(d) >= 0) $('pausaTexto').textContent = 'O celular voltou. Pode continuar.'; return; }
  if (modo !== 'online') return rede.manda(id, { t: 'nao', por: 'Este código é de um jogo offline.' }); if (!lobby) return rede.manda(id, { t: 'nao', por: 'A partida já começou. Tente de novo quando ela acabar.' }); const d = livreDe(['r1', 'r2', 'r3']); if (!d || !chega(d)) return rede.manda(id, { t: 'nao', por: 'A sala está cheia.' }); donos.set(id, d); rede.manda(id, { t: 'ola', eu: d }); repinta(); sincroniza();
}
const limpa = e => { const n = v => Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0, r = { x: n(e?.x), y: n(e?.y), z: n(e?.z) }; if (e?.ax || e?.az) { r.ax = n(e.ax); r.az = n(e.az); } for (const a of [...ACOES, 'pausa', 'zoom']) r[a] = !!e?.[a]; return r; };
function chegou(id, m) { const d = donos.get(id); if (!d || !m) return; if (m.t === 'e') { if (d[0] === 'v') virtuais.get(d).e = limpa(m.e); else remotas.set(d, limpa(m.e)); } else if (d[0] === 'v') saudacoes(); else if (fase === 'times' && m.t === 'cmd' && ['sobe', 'desce', 'esq', 'dir', 'ok'].includes(m.a)) comando(d, m.a); else if (fase === 'times' && m.t === 'muda' && sala.vagas[m.i]?.dispositivo === d && ['crianca', 'roupa', 'time'].includes(m.campo)) muda(m.i, m.campo, m.s < 0 ? -1 : 1); }
function saiu(id) {
  const d = donos.get(id); if (!d) return; donos.delete(id); virtuais.delete(d); remotas.delete(d); const n = jDe(d); if (n < 0) return repinta();
  if (partida && ['partida', 'intervalo'].includes(fase)) { if (d[0] === 'v') { if (fase === 'partida') pausa(true, `O celular do J${n + 1} desconectou. Aponte para o QR code de novo ou escolha outro aparelho.`); } else { const i = sala.vagas.findIndex(v => v.dispositivo === d); fala(`J${n + 1} saiu. Um bot entrou no lugar.`, i >> 2, 2600); saiDe(sala, i); jogs[n] = undefined; enche(camadaUma); vistasK = 'x'; } } else { vaiEmbora(d); if (fase === 'times' && !gente(sala).length) conexao(); else repinta(); }
}
/* só manda quando há alguém online do outro lado */
let tEnvio = 0; function transmite() { if (visita || !temVisita() || !partida || replay || performance.now() - tEnvio < 48) return; tEnvio = performance.now(); const m = { t: 'f', f: partida.resumo(), ev: eventos }; eventos = []; if (m.ev.length) manda(m); else for (const [id, d] of donos) if (d[0] === 'r') rede.manda(id, m, true); }

/* ---- do lado de quem entrou ---- */
let codigo = ''; $('onTeclado').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '<', 0, 'Entrar'].map(k => `<button type="button" data-n="${k}" ${k === 'Entrar' ? 'class="forte"' : k === '<' ? 'aria-label="Apagar"' : ''}>${k === '<' ? '⌫' : k}</button>`).join(''); $('onTeclado').onclick = e => { const b = e.target.closest('button'); if (b) digita(b.dataset.n); };
function digita(k) { if (k === 'Entrar') return entraSala(); codigo = k === '<' ? codigo.slice(0, -1) : (codigo + k).slice(0, 5); $('onCodigo').textContent = codigo.padEnd(5, '·'); som.nota(480, 560, .05, .1, 'triangle'); if (codigo.length === 5) $('onTeclado').lastElementChild.focus({ preventScroll: true }); }
function pintaOnline(aviso = '') { $('onCodigo').textContent = codigo.padEnd(5, '·'); const da = podeConectar(); for (const b of $('onPortas').querySelectorAll('button')) b.disabled = !da; $('onAviso').textContent = aviso || (da ? '' : 'Aqui dentro do Claude os aparelhos não podem se conectar. O online funciona no site do jogo, como o GitHub Pages.'); }
$('onCria').onclick = () => { modo = 'online'; ajustes(); };
async function entraSala() {
  if (codigo.length < 5 || visita || ocupado) { if (codigo.length < 5) pintaOnline('O código tem 5 números.'); return; } ocupado = true; pintaOnline('Procurando a sala...'); const v = { eu: '', linha: null };
  try { v.linha = await entraNaSala(codigo, { tipo: 'jogador' }, { chegou: m => recebe(v, m), caiu: () => { if (visita === v) inicio('A sala fechou ou a conexão caiu.'); } }); v.linha.manda({ t: 'oi' }); } catch (e) { console.warn('rede', e); pintaOnline('Não achei essa sala. Confira o código e se ela ainda está aberta.'); } ocupado = false;
}
let tF = 0, passoF = 50, tE = 0, ultE = '';
function recebe(v, m) {
  if (m.t === 'sala' || m.t === 'comeca') largaVer(); if (m.t === 'nao') { v.linha?.fecha(); visita = null; return pintaOnline(m.por); } if (m.t === 'ola') { v.eu = m.eu; visita = v; pintaOnline(`Você entrou! Esperando quem criou a sala montar os times.`); return; } if (!visita) return;
  if (m.t === 'sala') { const mudouMapa = sala.mapa !== m.sala.mapa; sala = m.sala; jogs = m.jogs.map(x => x || undefined); for (const k in cursor) delete cursor[k]; Object.assign(cursor, m.cursor); visto = m.visto; if (mudouMapa) carrega(); if (m.fase === 'times') { const novo = fase !== 'times'; fase = 'times'; partida = null; replay = null; pausado = false; $('jogando').hidden = true; som.ambiente(false); luz(0); veste(); vesteBola(); if (novo) mostra('times'); desenhaTimes(); } else { zera(); mostra('online'); pintaOnline('Você está na sala. Esperando quem criou montar os times.'); } }
  else if (m.t === 'comeca') { sala = m.sala; jogs = m.jogs.map(x => x || undefined); partida = null; pausado = false; $('jogando').hidden = true; carregando(() => { carrega(); veste(); }, 600).then(() => { if (visita) inicia(); }); }
  else if (m.t === 'f' && partida) { const P = replay ? replay.real || replay.era.partida : partida, t = performance.now(); if (!P) return; if (!replay) { ant = copia(); passoF = lerp(passoF, Math.max(16, Math.min(200, t - tF)), .15); } tF = t; P.poe(m.f); if (!replay && fase === 'partida') guardaFoto(m.f); for (const [e, d] of m.ev) { for (const k in d) if (d[k] && typeof d[k] === 'object') d[k] = P.js[d[k].i]; evento(e, d); } }
  else if (m.t === 'segundo' && partida) { if (replay) fimReplay(); partida.poe(m.f); voltaDoIntervalo(); } else if (m.t === 'pausa') { if (fase === 'partida') fala(m.v ? 'Quem criou a sala pausou o jogo.' : 'Valendo!', null, m.v ? 9e6 : 900); }
}
const minhaEntrada = () => { const l = []; const i = sala.vagas.findIndex(v => v.dispositivo === visita.eu); if (i >= 0) l[i] = jogando() ? naQuadra(tudoJunto(), giro(), true) : naQuadra(null); return l; };
function passoVisita() { const t = performance.now(), e = minhaEntrada().find(Boolean), k = JSON.stringify(ACOES.map(a => e?.[a])); if (e && (k !== ultE || t - tE > 33)) { ultE = k; tE = t; visita.linha.manda({ t: 'e', e }); } fr = Math.min(1, (t - tF) / passoF); const b = partida.b; if (b.quente >= 0) { trilha.unshift([bola.position.x, bola.position.y, bola.position.z]); trilha.length = Math.min(20, trilha.length); } else trilha.length = Math.max(0, trilha.length - 2); luz(((partida.s.tempo - 1) + 1 - partida.s.relogio / partida.dur) / 2); if (hora_do_replay()) comecaReplay(); }

const guardaCamera = () => guarda.poe('cameras', cameras), donoCam = () => dividida() ? quemCam : null; let camSuja = false;
$('zooms').insertAdjacentHTML('beforeend', Object.entries(ZOOM).map(([k, n]) => `<label><input type="radio" name="zoom" value="${k}"><span>${n}</span></label>`).join(''));
/* a distância automática, em metros, é a que está valendo na tela */
function metros(n) { const v = ajusteDe(n); if (v.d) return v.d; const a = giro(), I = inclina() * RAD; return cabe(new THREE.Vector3(Math.sin(a) * Math.cos(I), Math.sin(I), Math.cos(a) * Math.cos(I)), new THREE.Vector3(), .8, emPe() && !$('toque').hidden ? -.56 : chaoTela()) * PADRAO_UMA[cameras.uma.zoom].f; }
function pintaCamera() {
  camSuja = false; const n = donoCam(), v = ajusteDe(n), L = LIMITE[n === null ? 'uma' : 'atras'], V = vistas.find(q => q.n === n); $('camera').classList.toggle('esq', !!V && V.r.x > 0); $('deQuem').hidden = n === null;
  $('deQuem').innerHTML = n === null ? '' : jogs.map((d, k) => souEu(d) ? `<button type="button" data-n="${k}" aria-pressed="${k === n}" style="--j:${COR_J[k]}">J${k + 1}</button>` : '').join('');
  for (const r of document.querySelectorAll('[name=zoom]')) r.checked = r.value === pessoaCam(n).zoom; const vale = { D: metros(n), R: v.r, A: n === null ? inclina() : v.a }; for (const [k, q] of [['D', 'd'], ['R', 'r'], ['A', 'a']]) { const e = $('cam' + k); e.min = L[q][0]; e.max = L[q][1]; e.value = vale[k]; } $('camDV').textContent = vale.D.toFixed(1).replace('.', ',') + ' m'; $('camRV').textContent = Math.round(v.r) + '°'; $('camAV').textContent = Math.round(vale.A) + '°';
}
for (const [k, q] of [['D', 'd'], ['R', 'r'], ['A', 'a']]) $('cam' + k).oninput = () => { ajusteDe(donoCam())[q] = +$('cam' + k).value; guardaCamera(); pintaCamera(); };
$('zooms').onchange = e => { pessoaCam(donoCam()).zoom = e.target.value; guardaCamera(); pintaCamera(); };
$('deQuem').onclick = e => { const b = e.target.closest('button'); if (!b) return; quemCam = +b.dataset.n; pintaCamera(); $('deQuem').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); };
$('camPadrao').onclick = () => { const n = donoCam(), q = pessoaCam(n); delete q.ajustes[q.zoom]; guardaCamera(); pintaCamera(); };
$('abreCam').onclick = () => { pausa(true); if (pausado) abre('camera'); };
/* atalho no meio do jogo: só o zoom, em ciclo */
function proximoZoom(d) { const n = dividida() ? Math.max(0, jDe(d)) : null, q = pessoaCam(n), l = Object.keys(ZOOM); q.zoom = l[(l.indexOf(q.zoom) + 1) % 4]; guardaCamera(); fala(`Câmera${n === null ? '' : ` do J${n + 1}`}: ${ZOOM[q.zoom]}`, null, 1000); }

/* ---- uma tela só ou dividida ---- */
function mudaTela(v) { telaDividida = v; guarda.poe('dividida', v); if (pausado) { montaVistas(); pintaAjuda(); desenha(0); letreiros(); } pintaTela(); }
function pintaTela() { const da = podeDividir(); $('dividir').disabled = !da; $('dividir').textContent = !da ? 'Tela dividida: precisa de 2 jogadores aqui' : telaDividida ? 'Tela dividida: ligada' : 'Tela dividida: desligada'; $('dividir').setAttribute('aria-pressed', da && telaDividida); $('telaBox').hidden = !da; if (da && !$('telaModo').childElementCount) { $('telaModo').innerHTML = '<button type="button" data-v="">Uma tela só</button><button type="button" data-v="1">Tela dividida</button>'; } for (const b of $('telaModo').children) b.setAttribute('aria-pressed', !!b.dataset.v === telaDividida); }
$('dividir').onclick = () => mudaTela(!telaDividida); $('telaModo').onclick = e => { const b = e.target.closest('button'); if (b) { som.nota(520, 700, .08, .1, 'triangle'); mudaTela(!!b.dataset.v); } };

const antigoMudo = guarda.le('mudo', false), sons = { efeitos: 80, musica: 50, comEfeitos: !antigoMudo, comMusica: !antigoMudo, ...guarda.le('sons', {}) };
function pintaSons() { for (const [k, c] of [['efeitos', 'comEfeitos'], ['musica', 'comMusica']]) { $(k).value = sons[k]; $(k + 'V').textContent = sons[k] + '%'; const b = $(c); b.textContent = sons[c] ? 'Ligado' : 'Desligado'; b.setAttribute('aria-pressed', sons[c]); $(k).closest('.ajuste').classList.toggle('off', !sons[c]); } $('tudo').textContent = sons.comEfeitos || sons.comMusica ? 'Desligar os dois' : 'Ligar os dois'; }
function mudaSom(m) { Object.assign(sons, m); guarda.poe('sons', sons); som.ajusta(sons); pintaSons(); } som.ajusta(sons);
$('efeitos').oninput = () => mudaSom({ efeitos: +$('efeitos').value, comEfeitos: true }); $('efeitos').onchange = () => som.bolada(.6); $('musica').oninput = () => mudaSom({ musica: +$('musica').value, comMusica: true });
$('comEfeitos').onclick = () => { mudaSom({ comEfeitos: !sons.comEfeitos }); if (sons.comEfeitos) som.bolada(.6); }; $('comMusica').onclick = () => mudaSom({ comMusica: !sons.comMusica }); $('tudo').onclick = () => { const v = !(sons.comEfeitos || sons.comMusica); mudaSom({ comEfeitos: v, comMusica: v }); };

/* trocar de aparelho no meio da partida. Se outro jogador já usa o escolhido, os dois trocam entre si */
let padsVistos = ''; const opcoes = n => { const l = ['tm', 't1', 't2', ...pads().map(g => 'c' + g.index), ...virtuais.keys()].filter(d => !(/^t[m1]$/.test(d) && jogs[n] !== d && !/^t[m1]$/.test(jogs[n]) && briga(d))); if (toque || navigator.maxTouchPoints > 0) l.push('toque'); if (!l.includes(jogs[n])) l.push(jogs[n]); return l; };
function pintaAparelhos() {
  padsVistos = pads().map(g => g.index).join(); const foca = document.activeElement?.dataset?.k, on = d => d[0] === 'v' ? virtuais.has(d) : d[0] !== 'c' || pads().some(g => g.index === +d[1]);
  $('aparelhosL').innerHTML = jogs.map((d, n) => { if (!d || d[0] === 'r') return ''; const c = TURMA[sala.vagas.find(v => v.dispositivo === d).crianca]; return `<div class="aparelho" style="--j:${COR_J[n]}">${rosto(c)}<b>J${n + 1} ${c.nome}</b><button type="button" data-n="${n}" data-s="-1" data-k="a${n}-" aria-label="Aparelho anterior do J${n + 1}">‹</button><span>${nomeDisp(d)}${on(d) ? '' : ' (desligado)'}</span><button type="button" data-n="${n}" data-s="1" data-k="a${n}+" aria-label="Próximo aparelho do J${n + 1}">›</button></div>`; }).join('');
  const q = pads().length; $('aparelhosN').textContent = q ? `${q} ${q === 1 ? 'controle ligado' : 'controles ligados'}.` : 'Nenhum controle encontrado. Ligue um e aperte qualquer botão nele.'; if (foca) $('aparelhosL').querySelector(`[data-k="${foca}"]`)?.focus();
}
function trocaAparelho(n, novo) { const velho = jogs[n], m = jDe(novo), i = sala.vagas.findIndex(v => v.dispositivo === velho), k = m >= 0 ? sala.vagas.findIndex(v => v.dispositivo === novo) : -1; if (novo === velho) return; sala.vagas[i].dispositivo = novo; jogs[n] = novo; cursor[novo] = `${i}-crianca`; if (m >= 0) { sala.vagas[k].dispositivo = velho; jogs[m] = velho; cursor[velho] = `${k}-crianca`; } else delete cursor[velho]; solta(); aberto = null; $('toque').hidden = jDe('toque') < 0; $('pausaTexto').textContent = ''; ultimo = jogs.find(Boolean); pintaAjuda(); pintaAparelhos(); saudacoes(); som.nota(520, 880, .14, .16, 'triangle'); treme(novo, .5, 150); }
$('aparelhosL').onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n, l = opcoes(n); trocaAparelho(n, l[(l.indexOf(jogs[n]) + +b.dataset.s + l.length) % l.length]); };
setInterval(() => { if (painel === $('aparelhos') && pads().map(g => g.index).join() !== padsVistos) pintaAparelhos(); }, 400);

try { await Promise.race([document.fonts.load('900 50px "Londrina Solid"'), new Promise(r => setTimeout(r, 1500))]); } catch {}
carga(.75, DICAS[Math.random() * DICAS.length | 0]); await quadros(); pintaTema(); tamanho(); carrega(); vesteBola(); pintaTema(); inicio(); carga(.92); await quadros(); desenha(0); carga(1); await new Promise(ok => setTimeout(ok, 220)); $('carregando').hidden = true; requestAnimationFrame(quadro);
/* link de convite: ?sala=12345 já entra */
{ const c = new URLSearchParams(location.search).get('sala'); if (/^\d{5}$/.test(c || '')) { codigo = c; mostra('online'); pintaOnline(); if (podeConectar()) entraSala(); } }
window.__queimado = { get partida() { return partida; }, get fase() { return fase; }, get sala() { return sala; }, get jogs() { return jogs; }, get replay() { return replay; }, get visita() { return visita; }, get lances() { return lances; }, get painel() { return painel?.id; }, get vistas() { return vistas; }, cameras, naTela, rato, miraRato, get rede() { return rede; }, bonecos, bola, cam, cena, rend, passo, desenha, letreiros, evento };
