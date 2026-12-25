/* QUEIMADO: menus, câmera, placar e som. As regras e os bots moram em partida.js; a sala, em sala.js. */
import * as THREE from 'three';
import { TURMA, ATRIBUTOS, ROUPAS, CORES, BOLAS, NIVEIS } from './turma.js';
import { Partida, CAMPO, REGRAS, DT, MIRA } from './partida.js';
import { salaNova, gente, entra, saiDe, trocaTime, trocaCrianca, trocaRoupa, MAX_GENTE } from './sala.js';
import { MAPAS, Cenario } from './cenario.js';
import { Jogador, rosto } from './jogador.js';
import { caramelo } from './boneco.js';
import { teclas, dedo, rato, ACOES, NOME, pads, bruto, entradas, treme } from './controles.js';
import { som } from './som.js';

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
const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 a,b;varying vec3 v;void main(){vec3 d=normalize(v);gl_FragColor=vec4(mix(b,a,pow(clamp(d.y*1.9,0.,1.),.7)),1.);
  #include <colorspace_fragment>
  }` })); cena.add(ceu);
const ca = new THREE.Color(), cb = new THREE.Color();
function luz(t) { const { inicio: i, fim: f } = cen.mapa.ceu, mix = (o, k) => o.copy(ca.set(i[k]).lerp(cb.set(f[k]), t)); mix(ceu.material.uniforms.a.value, 'alto'); mix(ceu.material.uniforms.b.value, 'baixo'); mix(sol.color, 'sol'); mix(cena.fog.color, 'baixo'); mix(amb.color, 'baixo').lerp(ca.set('#d8e4ff'), cen.mapa.ambiente ? .9 : .55); sol.intensity = lerp(i.forca, f.forca, t); amb.intensity = lerp(i.ambiente, f.ambiente, t); }

/* ================= SALA ================= */
const antiga = guarda.le('sala', null); let sala = salaNova();
if (antiga?.v === 1 && antiga.vagas?.length === 8 && MAPAS.some(m => m.id === antiga.mapa) && BOLAS.some(b => b.id === antiga.bola) && NIVEIS[antiga.nivel] && antiga.cores?.every(corDe) && antiga.cores[0] !== antiga.cores[1] && new Set(antiga.vagas.map(v => v.crianca)).size === 8 && antiga.vagas.every(v => TURMA[v.crianca] && ROUPAS.some(r => r.id === v.roupa))) { sala = { ...sala, ...antiga }; sala.vagas.forEach((_, i) => saiDe(sala, i)); }
const salva = () => guarda.poe('sala', sala), cores = () => sala.cores.map(corDe);
let cen = null, fase = 'menu', painel = null, partida = null, pausado = false, resto = 0, lento = 0, tremor = 0, bonecos = [], chaves = [], plateia = [], jogs = [], golpe = 0;
function carrega() { const m = MAPAS.find(q => q.id === sala.mapa); if (cen?.mapa === m) return; cen?.fim(); cen = new Cenario(m, cena); chaves = []; luz(0); corte = true; }
function mostra(id) { for (const s of ['menu', 'times', 'pausa', 'camera', 'sons', 'aparelhos', 'intervalo', 'fim']) $(s).hidden = s !== id; document.body.dataset.fase = fase; painel = id ? $(id) : null; }
/* só refaz o boneco que mudou */
function veste() { const c = cores(); sala.vagas.forEach((v, i) => { const k = [v.crianca, v.roupa, sala.cores[i >> 2], cen.mapa.pes].join(); if (chaves[i] === k) return; bonecos[i]?.fora(); const b = new Jogador(TURMA[v.crianca], v.roupa, c[i >> 2], cen.mapa.pes); b.v = 0; cena.add(b.g); bonecos[i] = b; chaves[i] = k; });
  plateia.forEach(b => b.fora()); const fora = TURMA.filter((_, i) => !sala.vagas.some(v => v.crianca === i)); plateia = fora.map((d, i) => { const [x, z, r] = cen.mapa.reserva[i], b = new Jogador(d, 'uniforme', { camisa: d.camisa, escura: d.short, clara: '#fff4d6', short: d.short }, cen.mapa.pes); b.g.position.set(x, cen.mapa.id === 'rua27' ? .16 : 0, z); b.g.rotation.y = r; b.v = 0; b.lado = x < 0 ? 0 : 1; b.g.traverse(o => { o.castShadow = false; }); cena.add(b.g); return b; }); pintaTorcida(); }
const pintaTorcida = () => { const c = cores(), s = partida ? partida.sent(0) : 1; cen.pinta(s > 0 ? c[0] : c[1], s > 0 ? c[1] : c[0]); };
const cao = caramelo(); cena.add(cao);

/* ================= BOLA E MARCAS ================= */
const pele = id => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), B = BOLAS.find(b => b.id === id); g.fillStyle = B.cor; g.fillRect(0, 0, 256, 128); g.lineWidth = 5; g.lineCap = 'round';
  if (id === 'leite' || id === 'fogao') { g.fillStyle = '#d9432f'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(32 + i * 64, 64, 15, 0, 7); g.fill(); } g.strokeStyle = '#1f5fd0'; g.lineWidth = 7; for (const y of [26, 102]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
    if (id === 'fogao') { /* marcas do fogo: plástico tostado, bolha e fuligem */ for (const [x, y, r] of [[40, 40, 34], [150, 88, 40], [214, 30, 26], [96, 108, 24], [250, 84, 26], [8, 84, 26]]) { const q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, 'rgba(24,14,8,.95)'); q.addColorStop(.45, 'rgba(92,48,16,.8)'); q.addColorStop(.75, 'rgba(196,128,48,.5)'); q.addColorStop(1, 'rgba(226,170,90,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.fillStyle = '#f7e9cb'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i * 53 % 256, i * 37 % 128, 2.4, 0, 7); g.fill(); } } }
  else if (id === 'volei') { g.fillStyle = '#1f5fd0'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, i % 2 ? 0 : 64, 32, 64); g.strokeStyle = '#fff6e2'; g.lineWidth = 4; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.stroke(); } g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke(); }
  else if (id === 'borracha') { g.fillStyle = '#ffc93c'; g.fillRect(0, 50, 256, 28); g.fillStyle = '#fff'; g.fillRect(0, 43, 256, 7); g.fillRect(0, 78, 256, 7); }
  else if (id === 'meia') { const t = ['#8f86a3', '#d8d2e2', '#e0342c', '#6d647f']; for (let i = 0; i < 150; i++) { g.strokeStyle = t[i % 9 === 0 ? 2 : i % 2 ? 0 : i % 3 ? 1 : 3]; g.lineWidth = 3; const x = i * 47 % 256, y = i * 31 % 128; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y + 14 * (i % 3 - 1), x + 38, y + 6); g.stroke(); } }
  else { g.strokeStyle = '#4a2410'; g.lineWidth = 4; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 43, 0); g.bezierCurveTo(i * 43 + 24, 40, i * 43 - 24, 88, i * 43, 128); g.stroke(); } g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke(); g.strokeStyle = '#f3dfc0'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(110 + i * 7, 56); g.lineTo(110 + i * 7, 72); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const peles = {}, bola = new THREE.Mesh(new THREE.SphereGeometry(CAMPO.R * 1.12, 22, 16), new THREE.MeshLambertMaterial()); bola.castShadow = true; cena.add(bola);
const vesteBola = () => { bola.material.map = peles[sala.bola] ||= pele(sala.bola); bola.material.needsUpdate = true; };
const rastro = Array.from({ length: 10 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(CAMPO.R * (1.15 - i * .09), 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5 - i * .045, depthWrite: false })); m.visible = false; cena.add(m); return m; }); let trilha = [];
const plano = (g, c, o = .9) => { const m = new THREE.Mesh(g.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.visible = false; cena.add(m); return m; };
const sombra = plano(new THREE.RingGeometry(.16, .25, 24), '#2b1b3d', .7), aneis = Array.from({ length: 8 }, () => plano(new THREE.RingGeometry(.42, .54, 28), '#fff')), miras = Array.from({ length: 4 }, (_, i) => plano(new THREE.RingGeometry(.62, .76, 4), COR_J[i], 1));
const setas = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(.17, .3, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: COR_J[i] })); m.visible = false; cena.add(m); return m; });
const po = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 0), new THREE.MeshLambertMaterial({ transparent: true })); m.visible = false; m.t = 0; cena.add(m); return m; }); let ip = 0;
function poeira(x, y, z, n = 5, tons = ['#e6d8bf'], f = 1, tam = 1) { for (let i = 0; i < n; i++) { const m = po[ip++ % 36]; m.t = .55; m.visible = true; m.scale.setScalar(tam); m.position.set(x, y, z); m.material.color.set(tons[i % tons.length]); m.v = [(Math.random() - .5) * 5 * f, (1 + Math.random() * 2.6) * f, (Math.random() - .5) * 5 * f]; } }

/* ================= MENU ================= */
const grupo = (id, itens, atual, faz) => { const pinta = v => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.id === String(v)); }; $(id).replaceChildren(...itens.map(([k, html]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.innerHTML = html; b.onclick = () => { som.liga(); som.nota(520, 700, .08, .1, 'triangle'); pinta(k); faz(k); salva(); }; return b; })); pinta(atual); };
const bolinha = b => `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="${b.cor}" stroke="#2b1b3d" stroke-width="2.5"/>${{ fogao: '<path d="M6 11q14 6 28 0" stroke="#1f5fd0" stroke-width="3" fill="none"/><circle cx="20" cy="18" r="5" fill="#d9432f"/><path d="M5 25q5-6 10-2t9 1 11-2q0 7-7 12-8 4-15 0-6-4-8-9z" fill="#8a4c1c"/><path d="M11 28q5-4 9 0t9-1q-2 6-9 7-7 0-9-6z" fill="#1d1008"/>', leite: '<circle cx="20" cy="20" r="6" fill="#d9432f"/><path d="M6 11q14 6 28 0M6 29q14-6 28 0" stroke="#1f5fd0" stroke-width="3" fill="none"/>', volei: '<path d="M20 20Q8 18 6 11M20 20q8-8 5-16M20 20q3 10 14 9" stroke="#1f5fd0" stroke-width="4" fill="none"/>', borracha: '<path d="M4 17q16 7 32 0v7q-16 7-32 0z" fill="#ffc93c"/>', meia: '<path d="M7 12q14 10 27 2M5 22q14-8 30 2M10 32q10-9 22-4M16 5q-4 14 4 30" stroke="#6d647f" stroke-width="3" fill="none"/>', capotao: '<path d="M4 20h32M20 3q-9 17 0 34M9 8q8 12 0 24M31 8q-8 12 0 24" stroke="#4a2410" stroke-width="2.5" fill="none"/>' }[b.id]}</svg>`;
grupo('mapas', MAPAS.map(m => [m.id, `<b>${m.nome}</b><span>${m.frase}</span>`]), sala.mapa, k => { if (cen.mapa.id === k) return; sala.mapa = k; carregando(() => { carrega(); veste(); }, 700).then(() => { fase = 'menu'; mostra('menu'); $('mapas').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }); });
const fraseBola = () => { $('fraseBola').textContent = BOLAS.find(b => b.id === sala.bola).frase; vesteBola(); };
grupo('bolas', BOLAS.map(b => [b.id, bolinha(b) + `<span>${b.curto || b.nome.replace('Bola de ', '').replace(/^./, c => c.toUpperCase())}</span>`]), sala.bola, k => { sala.bola = k; fraseBola(); });
grupo('niveis', Object.entries(NIVEIS).map(([k, n]) => [k, n.nome]), sala.nivel, k => { sala.nivel = k; });
grupo('voltas', [['true', 'Volta pro jogo'], ['false', 'Fica lá']], sala.volta, k => { sala.volta = k === 'true'; });
function menu() { fase = 'menu'; partida = null; pausado = false; som.ambiente(false); sala.vagas.forEach((_, i) => saiDe(sala, i)); jogs = []; carrega(); luz(0); veste(); $('jogando').hidden = true; mostra('menu'); $('montar').focus({ preventScroll: true }); }

/* ================= MONTAR OS TIMES =================
   Cada aparelho tem o próprio cursor. A lista: a sua criança, a sua cor de time, os bots e o botão de começar. */
const cursor = {}; let ultimo = toque ? 'toque' : 't1', visto = 0;
const jDe = d => jogs.indexOf(d), corJ = d => COR_J[Math.max(0, jDe(d))];
function lista(d) { const i = sala.vagas.findIndex(v => v.dispositivo === d); if (i < 0) return []; const t = i >> 2, l = [[i, 'crianca'], [i, 'roupa'], [i, 'time'], [t, 'cor']]; for (const k of [t, 1 - t]) for (let j = k * 4; j < k * 4 + 4; j++) if (sala.vagas[j].tipo === 'bot') l.push([j, 'crianca'], [j, 'roupa']); l.push([1 - t, 'cor'], [0, 'comecar']); return l; }
function chega(d) { if (jDe(d) >= 0) return true; const i = entra(sala, d); if (i < 0) return false; let k = 0; while (jogs[k]) k++; jogs[k] = d; cursor[d] = `${i}-crianca`; visto = i; som.nota(520, 880, .16, .18, 'triangle'); treme(d, .5, 120); return true; }
function vaiEmbora(d) { const i = sala.vagas.findIndex(v => v.dispositivo === d); if (i >= 0) saiDe(sala, i); jogs[jDe(d)] = undefined; while (jogs.length && !jogs[jogs.length - 1]) jogs.pop(); delete cursor[d]; som.nota(500, 260, .14, .14, 'triangle'); }
function montar(d) { som.liga(); fase = 'times'; partida = null; pausado = false; som.ambiente(false); if (!gente(sala).length) { jogs = []; chega(d); } carrega(); luz(0); veste(); $('jogando').hidden = true; mostra('times'); desenhaTimes(); $('comecar').focus({ preventScroll: true }); }
function muda(i, campo, s, d) {
  if (campo === 'crianca') { trocaCrianca(sala, i, s); visto = i; } else if (campo === 'roupa') { trocaRoupa(sala, i, s); visto = i; }
  else if (campo === 'cor') { let k = CORES.findIndex(c => c.id === sala.cores[i]); do k = (k + s + CORES.length) % CORES.length; while (CORES[k].id === sala.cores[1 - i]); sala.cores[i] = CORES[k].id; }
  else if (campo === 'time') { const quem = sala.vagas[i].dispositivo, j = trocaTime(sala, i); if (quem) cursor[quem] = `${j}-time`; visto = j; }
  som.nota(560, 720, .07, .12, 'triangle'); veste(); salva(); desenhaTimes(); if (campo !== 'cor' && campo !== 'time') pulo[i] = .5;
}
const pulo = [], fmt = r => ROUPAS.find(q => q.id === r).nome;
function desenhaTimes() {
  const c = cores(), foca = document.activeElement?.dataset?.k;
  [0, 1].forEach(t => { const L = $('lado' + t); L.style.setProperty('--c', c[t].camisa); L.innerHTML = `<header><h3>Time ${c[t].nome}</h3><div class="tintas" data-c="${t}-cor">${CORES.map((q, k) => `<button type="button" data-tinta="${t},${k}" data-k="tinta${t}${k}" aria-label="${q.nome}" aria-pressed="${q.id === sala.cores[t]}" ${q.id === sala.cores[1 - t] ? 'disabled' : ''}><i style="background:${q.camisa}"></i></button>`).join('')}</div></header>` + sala.vagas.slice(t * 4, t * 4 + 4).map((v, k) => { const i = t * 4 + k, d = TURMA[v.crianca], g = v.tipo !== 'bot', n = jDe(v.dispositivo), seta = (campo, s, o) => `<button type="button" data-m="${i},${campo},${s}" data-k="${i}${campo}${s}" aria-label="${o}">${s < 0 ? '‹' : '›'}</button>`;
    return `<div class="carta${g ? ' gente' : ''}" style="--j:${COR_J[n] || '#fff'}"><div class="quem">${rosto(d)}<span>${g ? NOME[v.dispositivo] : 'Bot'}</span></div><div class="linha" data-c="${i}-crianca">${seta('crianca', -1, 'Criança anterior')}<span>${d.nome}</span>${seta('crianca', 1, 'Próxima criança')}</div><div class="linha menor" data-c="${i}-roupa">${seta('roupa', -1, 'Roupa anterior')}<span>${fmt(v.roupa)}</span>${seta('roupa', 1, 'Próxima roupa')}</div>${g ? `<div class="acoes" data-c="${i}-time"><button type="button" data-m="${i},time,1" data-k="${i}time">${t ? '‹ Time' : 'Time ›'}</button><button type="button" data-sai="${i}" data-k="${i}sai">Sair</button></div>` : ''}</div>`; }).join(''); });
  for (const d of jogs) { if (!d) continue; const e = document.querySelector(`[data-c="${cursor[d]}"]`) || (cursor[d] === '0-comecar' ? $('comecar') : null); if (cursor[d] !== '0-comecar') $('comecar').classList.toggle('cursor', jogs.some(q => q && cursor[q] === '0-comecar')); if (e) { e.classList.add('cursor'); e.style.setProperty('--jc', corJ(d)); e.dataset.j = 'J' + (jDe(d) + 1); } }
  if (foca) document.querySelector(`[data-k="${foca}"]`)?.focus({ preventScroll: true });
  const d = TURMA[sala.vagas[visto].crianca]; $('fNome').textContent = d.nome; $('fDom').textContent = d.dom; $('fBarras').innerHTML = ATRIBUTOS.map(([k, n]) => `<div>${n}<i><u style="width:${Math.round((d[k] - .8) / .46 * 100)}%"></u></i></div>`).join('');
  const n = gente(sala).length; $('quemEntra').textContent = n >= MAX_GENTE ? 'Quatro jogadores, sala cheia. Os bots completam os times.' : `${n || 'Nenhum'} ${n === 1 ? 'jogador' : n ? 'jogadores' : 'jogador ainda'}. Para entrar: ${toque ? 'A no controle.' : 'A no controle, F no teclado ou vírgula no teclado 2.'}`;
}
$('lados').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { const [i, c, s] = b.dataset.m.split(','); muda(+i, c, +s); } else if (b.dataset.tinta) { const [t, k] = b.dataset.tinta.split(',').map(Number); sala.cores[t] = CORES[k].id; som.nota(560, 720, .07, .12, 'triangle'); veste(); salva(); desenhaTimes(); } else if (b.dataset.sai) { vaiEmbora(sala.vagas[+b.dataset.sai].dispositivo); desenhaTimes(); } });
/* navegação do cursor de cada aparelho */
function comando(d, a) {
  if (jDe(d) < 0) { if (a === 'ok' && chega(d)) desenhaTimes(); return; } const l = lista(d), k = Math.max(0, l.findIndex(q => q.join('-') === cursor[d])), [i, campo] = l[k];
  if (a === 'sobe' || a === 'desce') { const n = l[(k + (a === 'desce' ? 1 : -1) + l.length) % l.length]; cursor[d] = n.join('-'); if (n[1] === 'crianca' || n[1] === 'roupa') visto = n[0]; som.nota(420, 460, .04, .07, 'triangle'); desenhaTimes(); document.querySelector('#times .cursor[data-j="J' + (jDe(d) + 1) + '"]')?.scrollIntoView({ block: 'nearest' }); }
  else if (campo === 'comecar') { if (a === 'ok') comeca(); } else if (a === 'esq') muda(i, campo, -1); else if (a === 'dir' || a === 'ok') muda(i, campo, 1);
  if (a === 'sai') { vaiEmbora(d); desenhaTimes(); if (!gente(sala).length) menu(); }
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
  if (ocupado) return; ocupado = true; som.liga(); if (!gente(sala).length) chega(ultimo); $('jogando').hidden = true; partida = null; pausado = false; try { await carregando(() => { carrega(); veste(); }, 1300); } finally { ocupado = false; } inicia();
}
function inicia() {
  som.liga(); if (!gente(sala).length) chega(ultimo); sala.semente = Math.random() * 1e9 | 0; salva(); carrega(); partida = new Partida(sala, evento); fase = 'partida'; pausado = false; resto = lento = golpe = 0; trilha = []; ant = null; teclas.clear(); const c = cores(); veste(); vesteBola(); chamou = '';
  [0, 1].forEach(t => { $('time' + t).style.background = c[t].camisa; $('time' + t).firstElementChild.textContent = c[t].nome; const v = $('vivos' + t); v.style.setProperty('--c', c[t].camisa); v.innerHTML = sala.vagas.slice(t * 4, t * 4 + 4).map(q => `<i>${rosto(TURMA[q.crianca])}</i>`).join(''); });
  $('nomes').replaceChildren(...sala.vagas.map((v, i) => { const b = document.createElement('b'), n = jDe(v.dispositivo); b.textContent = (n >= 0 ? `J${n + 1} ` : '') + TURMA[v.crianca].nome; b.style.background = c[i >> 2].camisa; if (n >= 0) { b.className = 'eu'; b.style.setProperty('--j', COR_J[n]); } return b; }));
  $('zoas').replaceChildren(...sala.vagas.map((_, i) => { const b = document.createElement('b'); b.hidden = true; b.style.setProperty('--c', c[i >> 2].camisa); return b; }));
  $('folegos').replaceChildren(...jogs.map(() => { const d = document.createElement('div'); d.innerHTML = '<i></i>'; d.hidden = true; return d; })); $('dicas').replaceChildren(...jogs.map(() => { const d = document.createElement('b'); d.hidden = true; return d; }));
  $('cargas').replaceChildren(...jogs.map(() => { const d = document.createElement('div'); d.innerHTML = '<u></u><i></i>'; d.hidden = true; return d; }));
  aberto = null;   $('toque').hidden = jDe('toque') < 0; pintaAjuda(); placar(); $('jogando').hidden = false; mostra(''); document.activeElement?.blur?.(); corte = true; som.ambiente(cen.mapa.ambiente); som.pressa(1); fala('Corre pra bola!');
}
let ajuda = guarda.le('ajuda', !toque);
const TECLA = { c: ['X □ R2', 'Y △', 'R1', 'L1', 'A ✕', 'B ○', 'L2'], t1: ['F ou J', 'G ou K', 'R ou I', 'H ou L', 'Espaço', 'C ou Shift', 'E ou U'], t1d: ['F', 'G', 'R', 'H', 'Espaço', 'C', 'E'], t2: [', ou 1', '. ou 2', 'M ou 4', '; ou 3', 'Enter ou 0', 'Shift ou 5', 'N ou 6'] }, FAZ = ['queima (segure)', 'passa', 'agarra', 'esquiva', 'pula', 'abaixa', 'zoa (segure)'];
function pintaAjuda() {
  $('ajudar').textContent = ajuda ? 'Desligar ajuda na tela' : 'Ligar ajuda na tela'; cabeK = ''; $('ajuda').classList.toggle('muitos', jogs.filter(Boolean).length > 2);
  $('ajuda').innerHTML = !ajuda ? '' : jogs.map((d, n) => { if (!d) return ''; const t = d === 'toque' ? null : TECLA[d[0] === 'c' ? 'c' : d === 't1' && jDe('t2') >= 0 ? 't1d' : d]; return `<div style="--j:${COR_J[n]}"><b>J${n + 1} · ${NOME[d]}</b>${t ? `<ul>${t.map((k, i) => `<li><kbd>${k}</kbd>${FAZ[i]}</li>`).join('')}</ul>${d === 't1' ? '<p><b>Mouse:</b> aponta a mira. Esquerdo queima ou agarra, direito passa ou esquiva, rodinha pula.</p>' : ''}` : '<p>Segure Queimar e solte na faixa amarela. Bola alta, abaixe. Bola baixa, pule.</p>'}</div>`; }).join('');
}
function placar() { [0, 1].forEach(t => { $('pts' + t).textContent = partida.s.pontos[t]; }); }
const lado = x => Math.max(-.8, Math.min(.8, x / 12)), nomeDe = p => TURMA[sala.vagas[p.i].crianca].nome, disp = p => sala.vagas[p.i].dispositivo, ladoDoTime = t => partida.sent(t) > 0 ? 0 : 1;
function evento(e, d) {
  const px = d.p ? lado(d.p.x) : 0;
  if (e === 'arremesso') { som.vento(); som.chiado(700 + d.forca * 700, .14, .25, px); if (d.perf) { som.nota(300, 900, .2, .14, 'sawtooth', px); if (disp(d.p)) fala('Perfeita!', d.p.time, 700); } treme(disp(d.p), .3, 70); }
  else if (e === 'passe') som.toque(px); else if (e === 'pegou') som.toque(px); else if (e === 'quica') som.quica(d.f, lado(d.x)); else if (e === 'parede') som.quica(d.f * .8, lado(d.x)); else if (e === 'rede') som.chiado(2200, .12, .16, lado(d.x));
  else if (e === 'pulo') { if (disp(d.p)) som.pulo(); } else if (e === 'pousou') { som.chiado(260, .07, .12, px); poeira(d.p.x, .06, d.p.z, 2); }
  else if (e === 'cansou') { if (disp(d.p)) { for (const q of [0, .32, .64]) som.chiado(1100, .16, .16, px, q); fala(`${nomeDe(d.p)} cansou! Pare um pouco.`, d.p.time, 1400); treme(disp(d.p), .25, 200); } }
  else if (e === 'zoou') { d.p.i in berros || (berros[d.p.i] = 0); berros[d.p.i]++; }
  else if (e === 'mergulho') { som.chiado(420, .2, .2, px); poeira(d.p.x, .1, d.p.z, 3); } else if (e === 'finta') som.chiado(900, .08, .12, px);
  else if (e === 'agarrou') { som.agarrou(px); treme(disp(d.p), .6, 140); fala(`${nomeDe(d.p)} agarrou!`, d.p.time, 1300); cen.vibra(ladoDoTime(d.p.time), 1.4); som.sobe(.1); poeira(d.p.x, 1, d.p.z, 4, ['#fff6e2', '#ffc93c']); }
  else if (e === 'esquivou') { fala(`${nomeDe(d.p)} escapou!`, d.p.time, 1000); som.eita(); }
  else if (e === 'queimou') { som.bolada(1, px); som.cai(.7); treme(disp(d.p), 1, 320); treme(disp(d.por), .5, 120); tremor = d.perf ? .4 : .22; golpe = .07; poeira(d.p.x, .9, d.p.z, 12, ['#ffc93c', '#ff7a1a', '#d9432f', '#4a3a44'], 1.2); fala(d.volta ? `${nomeDe(d.por)} queimou ${nomeDe(d.p)} e voltou!` : `${nomeDe(d.por)} queimou ${nomeDe(d.p)}!`, d.por.time, 1700); cen.vibra(ladoDoTime(d.por.time), 1.8); som.sobe(.16); if (cen.mapa.ambiente) som.torcida(.45); else som.eita(); }
  else if (e === 'demorou') { fala('Prendeu a bola! Troca a posse.', 1 - d.p.time, 1600); som.apito(1); }
  else if (e === 'apito') som.apito(1); else if (e === 'rodada') { if (d.n > 1 && partida && !partida.s.ouro) fala(`Rodada ${d.n}`); }
  else if (e === 'ouro') { fala('Bola de ouro: a primeira queimada decide!', null, 3200); som.apito(2); }
  else if (e === 'ponto') { placar(); const c = cores()[d.time], n = $('pts' + d.time); n.classList.remove('pula'); void n.offsetWidth; n.classList.add('pula'); if (!calmo && d.motivo !== 'tempo') lento = .7; som.apito(2); som.torcida(1); som.sobe(.3, 3); cen.vibra(ladoDoTime(d.time), 3.4); setTimeout(() => { if (partida && fase === 'partida') fala(d.motivo === 'tempo' ? `Acabou o tempo! Ponto do ${c.nome}, com mais gente em campo.` : d.motivo === 'ouro' ? `Queimada de ouro do ${c.nome}!` : `Queimou geral! Ponto do ${c.nome}!`, d.time, 2600); }, 500); }
  else if (e === 'valendo') { som.apito(1); fala(sala.volta !== false ? `Valendo! ${nomeDe(d.p)} tenta sair dos Queimados.` : `Valendo! A bola é de ${nomeDe(d.p)}.`, d.p.time, 1600); }
  else if (e === 'intervalo') { som.apito(2); solta(); $('intPlacar').innerHTML = numeros(); fase = 'intervalo'; mostra('intervalo'); $('segundo').focus(); }
  else if (e === 'fim') acaba();
}
const numeros = () => { const c = cores(), p = partida.s.pontos; return `<b style="background:${c[0].camisa}">${p[0]}</b><i>x</i><b style="background:${c[1].camisa}">${p[1]}</b>`; };
function acaba() {
  const s = partida.s, c = cores(), g = s.pontos[0] > s.pontos[1] ? 0 : 1, nota = p => p.n.queimou * 3 + p.n.agarrou * 2 + p.n.esquivou - p.n.levou * .5, l = [...partida.js].sort((a, b) => nota(b) - nota(a)), h = gente(sala), venci = h.some(v => v.i >> 2 === g); fase = 'fim'; som.apito(3); solta(); venci || !h.length ? som.ganhou() : som.mae(); cen.vibra(ladoDoTime(g), 9e9);
  $('fimTitulo').textContent = `${c[g].nome} ganhou!`; $('fimTexto').textContent = `Craque do jogo: ${nomeDe(l[0])}. ${sala.mapa === 'rua27' ? 'Quem perdeu busca a bola no quintal.' : 'O Castelinho veio abaixo.'}`; $('fimPlacar').innerHTML = numeros();
  $('fimTabela').innerHTML = '<div class="topo"><span></span><span></span><span>Queimou</span><span>Agarrou</span><span>Levou</span></div>' + l.map((p, k) => { const n = jDe(disp(p)); return `<div class="${k ? '' : 'craque'}" style="--c:${c[p.time].camisa}">${rosto(TURMA[sala.vagas[p.i].crianca])}<span>${nomeDe(p)}${n >= 0 ? ` (J${n + 1})` : ''}</span><span>${p.n.queimou}</span><span>${p.n.agarrou}</span><span>${p.n.levou}</span></div>`; }).join(''); mostra('fim'); $('deNovo').focus();
}
function pausa(v = !pausado, motivo = '') { if (fase !== 'partida') return; pausado = v; $('pausaTexto').textContent = motivo; mostra(v ? 'pausa' : ''); solta(); if (v) $('voltar').focus(); else document.activeElement?.blur?.(); }
let tFala; function fala(t, time = null, ms = 1800) { const f = $('fala'); f.textContent = t; f.style.background = time === null ? 'var(--sol)' : cores()[time].camisa; f.style.color = time === null ? 'var(--noite)' : '#fff'; f.className = ''; void f.offsetWidth; f.classList.add('entra'); clearTimeout(tFala); tFala = setTimeout(() => f.classList.remove('entra'), ms); }

/* ================= ENTRADAS ================= */
const jogando = () => fase === 'partida' && !pausado; let esq = null;
function solta() { teclas.clear(); rato.acoes = {}; dedo.x = dedo.y = 0; for (const a of ACOES) dedo[a] = false; esq = null; $('alavanca').firstElementChild.style.transform = ''; }
const NAV = { KeyW: ['t1', 'sobe'], KeyS: ['t1', 'desce'], KeyA: ['t1', 'esq'], KeyD: ['t1', 'dir'], KeyF: ['t1', 'ok'], KeyH: ['t1', 'sai'], ArrowUp: ['t2', 'sobe'], ArrowDown: ['t2', 'desce'], ArrowLeft: ['t2', 'esq'], ArrowRight: ['t2', 'dir'], Comma: ['t2', 'ok'], Numpad1: ['t2', 'ok'], Slash: ['t2', 'sai'], IntlRo: ['t2', 'sai'], Numpad3: ['t2', 'sai'] };
addEventListener('keydown', e => {
  if (e.code === 'Escape') { if (painel && SUB.includes(painel.id)) { e.preventDefault(); volta(); } else if (fase === 'partida') { e.preventDefault(); pausa(); } else if (fase === 'times') menu(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (fase === 'times' && NAV[e.code]) { e.preventDefault(); let [d, a] = NAV[e.code]; if (d === 't2' && jDe('t2') < 0 && a !== 'ok') d = 't1'; comando(d, a); return; }
  if (!jogando()) return; if (e.code === 'KeyV' && !e.repeat) proximoZoom(); if (/^(Arrow|Space|Enter|Slash|Comma|Period|Numpad|Tab)/.test(e.code)) e.preventDefault(); teclas.add(e.code);
});
addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => { solta(); if (jogando() && !pads().length) pausa(true); });
addEventListener('gamepaddisconnected', e => { const d = 'c' + e.gamepad.index; if (jDe(d) < 0) return; if (jogando()) pausa(true, `O controle do J${jDe(d) + 1} desconectou. Ligue de novo ou escolha outro em Controles.`); });
const tela = $('toque'); tela.addEventListener('pointerdown', e => { if (!jogando() || e.target.closest('button') || e.clientX > innerWidth * .55 || esq) return; esq = { id: e.pointerId, x: e.clientX, y: e.clientY }; const a = $('alavanca'); a.style.left = e.clientX + 'px'; a.style.top = e.clientY + 'px'; }); tela.style.pointerEvents = 'auto'; tela.style.touchAction = 'none';
addEventListener('pointermove', e => { if (esq?.id !== e.pointerId) return; let x = (e.clientX - esq.x) / 46, y = (e.clientY - esq.y) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } dedo.x = x; dedo.y = y; $('alavanca').firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; });
const botao = { bLanca: 'lanca', bPassa: 'passa', bAgarra: 'agarra', bEsquiva: 'esquiva', bPula: 'pula', bAbaixa: 'abaixa', bZoa: 'zoa' }, dedos = {}; for (const id in botao) $(id).addEventListener('pointerdown', e => { e.preventDefault(); dedo[botao[id]] = true; dedos[e.pointerId] = botao[id]; });
const larga = e => { if (esq?.id === e.pointerId) { esq = null; dedo.x = dedo.y = 0; $('alavanca').firstElementChild.style.transform = ''; } const k = dedos[e.pointerId]; if (k) { dedo[k] = false; delete dedos[e.pointerId]; } }; addEventListener('pointerup', larga); addEventListener('pointercancel', larga); addEventListener('contextmenu', e => { if (jogando()) e.preventDefault(); });
/* mouse, junto com o teclado: o cursor mira. Esquerdo queima (sem a bola, agarra), direito passa (sem a bola, esquiva), rodinha pula.
   A ação é decidida ao apertar e vale até soltar, senão agarrar já emendaria num arremesso */
let cx = 0, cy = 0, tRato = -9; const raio = new THREE.Raycaster(), chao3 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ponto3 = new THREE.Vector3(), doRato = () => sala.vagas.findIndex(v => v.dispositivo === 't1');
addEventListener('mousemove', e => { if (Math.abs(e.clientX - cx) + Math.abs(e.clientY - cy) < 2) return; cx = e.clientX; cy = e.clientY; tRato = tt; });
addEventListener('mousedown', e => { if (!jogando() || doRato() < 0 || e.target.closest?.('button')) return; e.preventDefault(); cx = e.clientX; cy = e.clientY; tRato = tt; const tem = partida.b.dono === doRato(), a = [tem ? 'lanca' : 'agarra', 'pula', tem ? 'passa' : 'esquiva'][e.button]; if (a) rato.acoes[e.button] = a; miraRato(); });
addEventListener('mouseup', e => { if (rato.acoes[e.button]) tRato = tt; delete rato.acoes[e.button]; });
function miraRato() { const i = doRato(); rato.ativo = i >= 0 && tt - tRato < 2.5; if (i < 0 || !partida) return; raio.setFromCamera({ x: cx / innerWidth * 2 - 1, y: 1 - cy / innerHeight * 2 }, cam); if (!raio.ray.intersectPlane(chao3, ponto3)) { rato.ativo = false; return; } const p = partida.js[i], x = ponto3.x - p.x, z = ponto3.z - p.z, m = Math.hypot(x, z); if (m < .3) { rato.ativo = false; return; } rato.ax = x / m; rato.az = z / m; if (Object.keys(rato.acoes).length) { tRato = tt; rato.ativo = true; } }
/* controles nos menus: cada um com o próprio cursor na tela dos times; nas outras, o foco é de todos */
const gA = {}, gR = {};
function leControles(dt) {
  for (const g of pads()) { const d = 'c' + g.index, e = bruto(d); if (!e) continue; const n = { esq: e.x < -.6, dir: e.x > .6, sobe: e.y < -.6, desce: e.y > .6, ok: !!g.buttons[0]?.pressed, sai: !!g.buttons[1]?.pressed, start: !!g.buttons[9]?.pressed, sel: !!g.buttons[8]?.pressed }, a = gA[d] || n; gA[d] = n; gR[d] ||= {};
    const novo = k => { if (!n[k]) { gR[d][k] = 0; return false; } if (!a[k]) { gR[d][k] = .38; return true; } if (/esq|dir|sobe|desce/.test(k) && (gR[d][k] -= dt) <= 0) { gR[d][k] = .13; return true; } return false; };
    if (jogando()) { if (novo('sel') && jDe(d) >= 0) proximoZoom(); if (novo('start')) pausa(true); continue; }
    if (fase === 'times') { for (const k of ['sobe', 'desce', 'esq', 'dir', 'ok', 'sai']) if (novo(k)) comando(d, k); if (novo('start') && fase === 'times') jDe(d) < 0 ? comando(d, 'ok') : comeca(); continue; }
    if (!painel) continue; const l = [...painel.querySelectorAll('button:not(:disabled),summary,input')].filter(q => q.offsetParent || getComputedStyle(q).position === 'fixed'), i = l.indexOf(document.activeElement), faixa = l[i]?.type === 'range' ? l[i] : null; let j = i; if (faixa) for (const [k, v] of [['esq', -1], ['dir', 1]]) if (novo(k)) { v > 0 ? faixa.stepUp() : faixa.stepDown(); faixa.dispatchEvent(new Event('input', { bubbles: true })); } if (novo('desce') || !faixa && novo('dir')) j = (i + 1) % l.length; if (novo('sobe') || !faixa && novo('esq')) j = (i - 1 + l.length) % l.length; if (j !== i) { painel.querySelector('.joga')?.classList.remove('joga'); l[j]?.focus(); l[j]?.classList.add('joga'); }
    if (novo('ok') && i >= 0) { ultimo = d; const el = document.activeElement; el.click(); break; } if (novo('sai') && SUB.includes(painel.id)) { volta(); break; } if (novo('start') && pausado) pausa(false); }
}

/* ================= A CADA QUADRO ================= */
const v3 = new THREE.Vector3(), pos = new THREE.Vector3(0, 16, 18), alvo = new THREE.Vector3(), olho = new THREE.Vector3(); let tt = 0, corte = true, ant = null, chamou = '', aberto = null;
const emPe = () => innerWidth < innerHeight * .8, RAD = Math.PI / 180;
/* câmera do jogador: eixo e inclinação em graus (incl nula = automática) e um dos 4 zooms */
const ZOOMS = [['Quadra toda', 1], ['Perto', .74], ['Mais perto', .54], ['No lance', .4]], visao = { eixo: 0, incl: null, zoom: 0, ...guarda.le('camera', {}) }; if (!ZOOMS[visao.zoom]) visao.zoom = 0;
const inclina = () => visao.incl ?? (emPe() ? 58 : 44), base = () => { if (!emPe() || !partida) return 0; const h = gente(sala)[0]; return -90 * partida.sent(h ? h.i >> 2 : 0); }, giro = () => (base() + visao.eixo) * RAD;
const copia = () => ({ j: partida.js.map(p => [p.x, p.z, p.y]), b: [partida.b.x, partida.b.y, partida.b.z] });
function passo(dt) {
  if (fase !== 'partida' || !partida) return; if (golpe > 0) { golpe -= dt; if (!calmo) return; } let k = 1; if (lento > 0) { lento -= dt; k = .3; } resto = Math.min(.1, resto + dt * k); const e = entradas(sala, giro());
  while (resto >= DT && fase === 'partida') { resto -= DT; ant = copia(); partida.passo(e); } const b = partida.b;
  if (b.quente >= 0) { trilha.unshift([b.x, b.y, b.z]); trilha.length = Math.min(trilha.length, 20); } else trilha.length = Math.max(0, trilha.length - 2); luz(((partida.s.tempo - 1) + 1 - partida.s.relogio / partida.dur) / 2);
}
function desenhaPartida(dt) {
  const P = partida, s = P.s, b = P.b, c = cores(), f = fase === 'partida' ? resto / DT : 1, A = ant || copia();
  P.js.forEach((p, i) => {
    const q = bonecos[i], x = lerp(A.j[i][0], p.x, f), z = lerp(A.j[i][1], p.z, f); q.g.position.set(x, lerp(A.j[i][2], p.y, f), z); q.g.rotation.y = p.r; q.v = Math.hypot(p.vx, p.vz); const vence = s.est === 'ponto' || fase === 'fim'; q.pose = vence && p.st !== 'caido' && !p.mov ? (p.time === s.venceu ? 'festa' : 'pe') : p.y > .05 ? 'pulo' : p.abx ? 'agacha' : 'pe';
    if (fase === 'partida' && p.suor > .45 && Math.random() < dt * (p.cansado ? 5 : 1.6) * p.suor) poeira(x, 1.6 + p.y, z, 1, ['#bfe8ff'], .45, .38); if (s.est === 'saida') q.pose = p.i % 2 ? 'pe' : 'furtivo'; q.mexe(dt * (lento > 0 ? .3 : 1), p, b.dono === i);
    const a = aneis[i], cem = p.st !== 'campo'; a.visible = fase === 'partida' && p.st !== 'caido'; a.position.set(x, .02, z); a.material.color.set(c[p.time].camisa); a.material.opacity = cem ? .35 : p.inv > 0 ? .4 + Math.sin(tt * 30) * .4 : .95;
  });
  jogs.forEach((d, n) => { const v = d ? sala.vagas.findIndex(q => q.dispositivo === d) : -1, m = setas[n], a = miras[n]; m.visible = v >= 0 && fase === 'partida'; a.visible = false; if (v < 0) return; const p = P.js[v], g = bonecos[v].g.position; m.position.set(g.x, g.y + 2.15 + Math.sin(tt * 5) * .06, g.z); m.rotation.y = tt * 2; if (fase === 'partida' && b.dono === v) { const e = ultEnt[v] || {}, q = P.js[P.mirar(p, (e.ax || e.az ? e.ax : e.x) || 0, (e.ax || e.az ? e.az : e.z) || 0)]; if (q) { a.visible = true; a.position.set(q.x, .03, q.z); a.rotation.y = tt * 3; a.scale.setScalar(p.carga >= 0 ? 1.35 - p.carga * .4 : 1); } } });
  const bx = lerp(A.b[0], b.x, f), by = lerp(A.b[1], b.y, f), bz = lerp(A.b[2], b.z, f), dx = bx - bola.position.x, dz = bz - bola.position.z, d = Math.hypot(dx, dz); if (d > 1e-4 && d < 2 && b.dono < 0) { v3.set(dz / d, 0, -dx / d); bola.rotateOnWorldAxis(v3, d / CAMPO.R * .7); } bola.position.set(bx, by, bz); sombra.visible = by > .35; sombra.position.set(bx, .025, bz); sombra.scale.setScalar(1 + by * .25);
  rastro.forEach((m, i) => { const t = trilha[i * 2 + 1]; m.visible = !!t; if (t) { m.position.set(...t); m.scale.setScalar(b.perf ? 1.35 : 1); m.material.color.set(b.perf ? (i % 2 ? '#ffc93c' : '#ff6a1a') : c[P.js[b.quem]?.time || 0].camisa); } });
}
let ultEnt = [];
const lugar = i => { const t = i >> 2, k = i % 4; return t ? 1.15 + k * 1.12 : -1.15 - (3 - k) * 1.12; };
function desenhaMenu(dt) {
  [...aneis, ...rastro, ...miras, ...setas, sombra].forEach(m => { m.visible = false; }); const times = fase === 'times';
  bonecos.forEach((b, i) => { if (times) { b.g.position.set(lugar(i), 0, 1); pulo[i] = Math.max(0, (pulo[i] || 0) - dt); b.pose = pulo[i] > 0 || sala.vagas[i].tipo !== 'bot' ? 'festa' : 'pe'; b.g.rotation.y = pulo[i] > 0 ? (1 - pulo[i] / .5) * Math.PI * 2 : 0; } else { const t = i >> 2, k = i % 4; b.g.position.set((t ? 1 : -1) * (1.5 + (k % 2) * 1.5), 0, (k - 1.5) * 1.35 + .6); b.g.rotation.y = (t ? -1 : 1) * .75; b.pose = k === 1 ? 'festa' : 'pe'; } b.v = 0; b.mexe(dt); });
  bola.position.set(0, .22 + Math.abs(Math.sin(tt * 3)) * .9, times ? 1.1 : 1.6); bola.rotation.y += dt * 2; bola.rotation.x += dt;
}
function desenha(dt) {
  tt += dt; const vale = partida && ['partida', 'intervalo', 'fim'].includes(fase); if (vale) desenhaPartida(dt); else desenhaMenu(dt); cen.anima(dt, calmo);
  plateia.forEach(b => { b.v = 0; b.pose = cen.festa[b.lado] > 0 ? 'festa' : 'pe'; b.mexe(dt); b.g.rotation.y = Math.atan2(bola.position.x - b.g.position.x, bola.position.z - b.g.position.z) * .8; }); const c = cen.mapa.cachorro; cao.visible = !!c; if (c) { cao.position.set(c[0], .16, c[1]); cao.rabo.rotation.z = Math.sin(tt * 9) * .5; }
  for (const m of po) if (m.t > 0) { m.t -= dt; m.v[1] -= 7 * dt; m.position.x += m.v[0] * dt; m.position.y = Math.max(.05, m.position.y + m.v[1] * dt); m.position.z += m.v[2] * dt; m.material.opacity = Math.min(1, m.t * 2.4); m.visible = m.t > 0; }
  if (partida) { const s = Math.ceil(partida.s.relogio); cen.placar(cores(), partida.s.pontos, partida.s.ouro ? 'OURO' : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); } else cen.placar(cores(), [0, 0], '5:00');
  camera(dt, vale); rend.render(cena, cam);
}
/* recua a câmera até a quadra inteira caber: ninguém some da tela, nem quem está nos Queimados */
var cabeK = '', cabeD = 24, cabeY = 0; const cantos = []; for (const x of [-CAMPO.FUNDO - .2, CAMPO.FUNDO + .2]) for (const z of [-6.2, 6.2]) for (const y of [0, 1.9]) cantos.push([x, y, z]);
/* com a ajuda ligada, a quadra sobe para os cartões não taparem ninguém */
const chaoTela = () => { const a = $('ajuda'); return a.childElementCount && $('toque').hidden ? Math.max(-.97, Math.min(-.5, -1 + (a.offsetHeight + 18) / innerHeight * 2)) : -.97; };
function cabe(dir, look, topo, base) { const k = [innerWidth, innerHeight, base, dir.x.toFixed(3), dir.y.toFixed(3), dir.z.toFixed(3)].join(); if (k === cabeK) return cabeD; cabeK = k; cam.clearViewOffset(); cam.fov = 34; cam.updateProjectionMatrix(); for (let d = 14; d < 90; d += .5) { cam.position.copy(dir).multiplyScalar(d).add(look); cam.lookAt(look); cam.updateMatrixWorld(); if (cantos.every(p => { v3.set(...p).project(cam); return Math.abs(v3.x) < .975 && v3.y < topo && v3.y > base; })) { cabeD = d; const ys = cantos.map(p => v3.set(...p).project(cam).y); cabeY = ((Math.max(...ys) + Math.min(...ys)) - (topo + base)) / 2; break; } } return cabeD; }
function camera(dt, vale) {
  const W = innerWidth, H = innerHeight; cam.aspect = W / H; let ox = 0, oy = 0, fov = 34;
  if (vale) {
    const a = giro(), I = inclina() * RAD, dir = new THREE.Vector3(Math.sin(a) * Math.cos(I), Math.sin(I), Math.cos(a) * Math.cos(I)), chao = emPe() && !$('toque').hidden ? -.56 : chaoTela(), cheio = cabe(dir, alvo.set(0, 0, 0), .8, chao), z = ZOOMS[visao.zoom][1]; let d = cheio; oy = -cabeY * H / 2; cen.abre(a, I);
    if (z < 1) { /* de perto, segue o jogador e a bola; com mais gente no aparelho, abre o bastante para ninguém sumir */
      const g = gente(sala).map(v => partida.js[v.i]), b = partida.b, n = g.length || 1; let fx = 0, fz = 0; for (const p of g) { fx += p.x / n; fz += p.z / n; } const w = g.length > 1 ? .25 : g.length ? .45 : 1; fx = lerp(fx, b.x, w); fz = lerp(fz, b.z, w); fx = Math.max(-CAMPO.FUNDO * (1.1 - z), Math.min(CAMPO.FUNDO * (1.1 - z), fx)); fz = Math.max(-3.2, Math.min(3.2, fz)); alvo.set(fx, .6, fz); d = cheio * z; const T = Math.tan(17 * RAD);
      if (g.length > 1) for (const p of g) { const x = p.x - fx, y = p.z - fz, R = Math.abs(x * Math.cos(a) - y * Math.sin(a)) + 1.2, D = Math.abs(x * Math.sin(a) + y * Math.cos(a)); d = Math.max(d, R / (T * cam.aspect * .92) + D * .6, D * Math.sin(I) / (T * .6)); } d = Math.min(d, cheio); oy = (.8 + chao) / 2 * H / 2; }
    pos.copy(dir).multiplyScalar(d).add(alvo); if (partida.s.est === 'ponto' && !calmo && !pausado) pos.multiplyScalar(.94); if (tremor > 0) { tremor -= dt; if (!calmo) { alvo.y += Math.sin(tt * 60) * tremor * .3; alvo.x += Math.cos(tt * 47) * tremor * .25; } } }
  else { cabeK = ''; cen.abre(0, .4); const r = painel === $('menu') || painel === $('times') ? painel.getBoundingClientRect() : null, l = r && r.height > H * .9 && r.width < W * .8, fx = l ? 1 - r.width / W : 1, fy = r && !l ? Math.max(.22, 1 - r.height / H) : 1; ox = l ? -r.width / 2 : 0; oy = r && !l ? (1 - fy) * H / 2 : 0; const T = Math.tan(fov * Math.PI / 360), times = fase === 'times', larg = times ? 10.8 : 8.6, alt = times ? 2.5 : 4.4, d = Math.max(larg / (2 * T * cam.aspect * fx), alt / (2 * T * fy)); alvo.set(0, times ? .95 : .8, times ? 1 : 0); pos.set(times ? 0 : Math.sin(tt * .2) * d * .16, times ? 1 + d * .16 : 1 + d * .42, d * (times ? .98 : .9) + (times ? 1 : 0)); }
  if (corte) { cam.position.copy(pos); olho.copy(alvo); corte = false; } else { const k = 1 - Math.exp(-6 * dt); cam.position.lerp(pos, k); olho.lerp(alvo, k); }
  cam.fov = fov; if (ox || oy) cam.setViewOffset(W, H, ox, oy, W, H); else cam.clearViewOffset(); cam.lookAt(olho); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const naTela = (x, y, z) => { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
const LERO = ['Lero lero lero!', 'E não me pegaaa!', 'Nhe nhe nhe nhe!', 'Errou, errou!', 'Lerooo lero!'], berros = {}; let cantou = -9;
/* o balão de quem está zoando; a cantoria é uma de cada vez para não virar bagunça */
function zoeira() {
  partida.js.forEach((p, i) => { const b = $('zoas').children[i]; if (!b) return; b.hidden = !(p.zoa > 0); if (b.hidden) return; const t = LERO[((berros[i] || 0) + i + Math.floor(p.zoa / 1.7)) % LERO.length]; if (b.textContent !== t) b.textContent = t; const g = bonecos[i].g.position, [x, y] = naTela(g.x, 2.75, g.z); b.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) rotate(${Math.sin(tt * 9 + i) * 4}deg)`; if (tt - cantou > 1.75 || tt < cantou) { cantou = tt; som.zoa(lado(p.x), 1 + (i % 4) * .09); cen.vibra(ladoDoTime(p.time), .7); } });
}
function letreiros() {
  if (fase !== 'partida') return; const P = partida, S = P.s, s = Math.ceil(S.relogio); $('relogio').textContent = S.ouro ? 'Ouro' : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('relogio').classList.toggle('pouco', s <= 20 || S.ouro); som.pressa(s <= 30 || S.ouro ? 1.14 : 1); $('jogando').classList.toggle('rato', rato.ativo); $('tempoN').textContent = S.ouro ? 'primeira decide' : S.est === 'levando' ? 'bola parada' : S.tempo + 'º tempo';
  zoeira(); P.js.forEach((p, i) => { const n = $('nomes').children[i], g = bonecos[i].g.position, eu = n.classList.contains('eu'), [x, y] = naTela(g.x, g.y + (eu ? 2.4 : 1.9), g.z); n.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; n.classList.toggle('cem', !eu && p.st !== 'campo'); $('vivos' + p.time).children[i % 4].classList.toggle('fora', p.st !== 'campo' && p.st !== 'voltando'); });
  jogs.forEach((d, n) => { const c = $('cargas').children[n], i = d ? sala.vagas.findIndex(q => q.dispositivo === d) : -1, p = P.js[i]; if (!c) return; c.hidden = !p || p.carga < 0; if (c.hidden) return; const [x, y] = naTela(p.x, 0, p.z); c.style.transform = `translate(${x}px,${y + 12}px) translate(-50%,0)`; c.lastElementChild.style.width = p.carga * 100 + '%'; c.className = p.carga > MIRA[1] ? 'passou' : p.carga >= MIRA[0] ? 'boa' : ''; });
  jogs.forEach((d, n) => { const c = $('folegos').children[n], o = $('dicas').children[n], i = d ? sala.vagas.findIndex(q => q.dispositivo === d) : -1, p = P.js[i]; if (!c) return; c.hidden = !p || p.fol > .97 || p.st === 'caido'; if (!c.hidden) { const [x, y] = naTela(p.x, 0, p.z); c.style.transform = `translate(${x}px,${y + (p.carga >= 0 ? 28 : 12)}px) translate(-50%,0)`; c.firstElementChild.style.width = p.fol * 100 + '%'; c.className = p.cansado ? 'cansado' : ''; }
    const b = P.b, v = ajuda && p && p.st === 'campo' && b.quente >= 0 && b.quente !== p.time && b.alvo === i; o.hidden = !v; if (v) { o.textContent = b.alt > 0 ? 'Abaixa!' : b.alt < 0 ? 'Pula!' : 'Agarra!'; const [x, y] = naTela(p.x, 3.1, p.z); o.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; } });
  const f = REGRAS.posse - S.posse.t, q = P.dono, o = $('posse'); o.hidden = !q || f > 4 || S.est !== 'jogo'; if (!o.hidden) { const [x, y] = naTela(q.x, 2.9, q.z), t = Math.ceil(f); o.textContent = t; o.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; if (chamou !== t) { chamou = t; som.conta(t); } }
  const i = sala.vagas.findIndex(v => v.dispositivo === 'toque'); if (i >= 0) { const m = P.b.dono === i; if (m !== aberto) { aberto = m; $('toque').classList.toggle('tem', m); } }
}
function tamanho() { rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); corte = true; cabeK = ''; } addEventListener('resize', tamanho);
let antes = 0, media = 16, nq = 0; function quadro(t) { if (!window.__parado) requestAnimationFrame(quadro); const bruto = t - antes; antes = t; const dt = Math.min(.05, bruto / 1000); leControles(dt); if (pausado && painel === $('camera')) { tt += dt; camera(dt, true); rend.render(cena, cam); letreiros(); } else if (!pausado && fase !== 'carga') { if (partida && fase === 'partida') miraRato(); if (partida) ultEnt = entradas(sala, giro()); passo(dt); desenha(dt); letreiros(); } if (bruto < 200) media += (bruto - media) * .04; if (++nq > 90 && media > 27 && escala > .8) { escala = Math.max(.8, escala * .85); rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); nq = 0; } }

/* ================= BOTÕES ================= */
$('montar').addEventListener('pointerdown', () => { ultimo = toque ? 'toque' : 't1'; });
$('montar').onclick = () => montar(ultimo); $('voltarMenu').onclick = menu; $('comecar').onclick = comeca;
$('pausar').onclick = () => pausa(true); $('voltar').onclick = () => pausa(false); $('reiniciar').onclick = $('deNovo').onclick = comeca; $('sair').onclick = $('trocar').onclick = () => montar(ultimo); $('fimMenu').onclick = menu;
$('segundo').onclick = () => { fase = 'partida'; ant = null; partida.segundoTempo(); pintaTorcida(); corte = true; cabeK = ''; mostra(''); document.activeElement?.blur?.(); fala('Trocou de lado!'); };
/* ajuda na tela: sempre ligada em computador e TV; no celular e no tablet começa desligada */
$('ajudar').onclick = () => { ajuda = !ajuda; guarda.poe('ajuda', ajuda); pintaAjuda(); };

/* ================= CÂMERA, SOM E CONTROLES, DENTRO DO JOGO ================= */
const SUB = ['camera', 'sons', 'aparelhos']; let deOnde = 'pausa';
function abre(id) { deOnde = painel?.id === 'menu' ? 'menu' : 'pausa'; som.liga(); mostra(id); ({ camera: pintaCamera, sons: pintaSons, aparelhos: pintaAparelhos })[id](); $(id).querySelector('input,button').focus({ preventScroll: true }); }
function volta() { const de = painel.id; mostra(deOnde); (document.querySelector(`#${deOnde} [data-abre=${de}]`) || $('voltar')).focus({ preventScroll: true }); }
for (const b of document.querySelectorAll('[data-abre]')) b.onclick = () => abre(b.dataset.abre); for (const b of document.querySelectorAll('[data-volta]')) b.onclick = volta;

const guardaCamera = () => guarda.poe('camera', visao);
function pintaCamera() { $('eixo').value = visao.eixo; $('eixoV').textContent = visao.eixo + '°'; $('incl').value = inclina(); $('inclV').textContent = Math.round(inclina()) + '°'; for (const b of $('zooms').children) b.setAttribute('aria-pressed', +b.dataset.z === visao.zoom); }
$('zooms').innerHTML = ZOOMS.map(([n], i) => `<button type="button" data-z="${i}">${n}</button>`).join(''); $('zooms').onclick = e => { const b = e.target.closest('button'); if (!b) return; visao.zoom = +b.dataset.z; guardaCamera(); pintaCamera(); };
$('eixo').oninput = () => { visao.eixo = +$('eixo').value; guardaCamera(); pintaCamera(); }; $('incl').oninput = () => { visao.incl = +$('incl').value; guardaCamera(); pintaCamera(); };
$('camPadrao').onclick = () => { Object.assign(visao, { eixo: 0, incl: null, zoom: 0 }); guardaCamera(); pintaCamera(); };
function proximoZoom() { visao.zoom = (visao.zoom + 1) % 4; guardaCamera(); fala('Câmera: ' + ZOOMS[visao.zoom][0].toLowerCase(), null, 1000); }

const antigoMudo = guarda.le('mudo', false), sons = { efeitos: 80, musica: 50, comEfeitos: !antigoMudo, comMusica: !antigoMudo, ...guarda.le('sons', {}) };
function pintaSons() { for (const [k, c] of [['efeitos', 'comEfeitos'], ['musica', 'comMusica']]) { $(k).value = sons[k]; $(k + 'V').textContent = sons[k] + '%'; const b = $(c); b.textContent = sons[c] ? 'Ligado' : 'Desligado'; b.setAttribute('aria-pressed', sons[c]); $(k).closest('.ajuste').classList.toggle('off', !sons[c]); } $('tudo').textContent = sons.comEfeitos || sons.comMusica ? 'Desligar os dois' : 'Ligar os dois'; }
function mudaSom(m) { Object.assign(sons, m); guarda.poe('sons', sons); som.ajusta(sons); pintaSons(); } som.ajusta(sons);
$('efeitos').oninput = () => mudaSom({ efeitos: +$('efeitos').value, comEfeitos: true }); $('efeitos').onchange = () => som.bolada(.6); $('musica').oninput = () => mudaSom({ musica: +$('musica').value, comMusica: true });
$('comEfeitos').onclick = () => { mudaSom({ comEfeitos: !sons.comEfeitos }); if (sons.comEfeitos) som.bolada(.6); }; $('comMusica').onclick = () => mudaSom({ comMusica: !sons.comMusica }); $('tudo').onclick = () => { const v = !(sons.comEfeitos || sons.comMusica); mudaSom({ comEfeitos: v, comMusica: v }); };

/* trocar de aparelho no meio da partida. Se outro jogador já usa o escolhido, os dois trocam entre si */
let padsVistos = ''; const opcoes = n => { const l = ['t1', 't2', ...pads().map(g => 'c' + g.index)]; if (toque || navigator.maxTouchPoints > 0) l.push('toque'); if (!l.includes(jogs[n])) l.push(jogs[n]); return l; };
function pintaAparelhos() {
  padsVistos = pads().map(g => g.index).join(); const foca = document.activeElement?.dataset?.k, on = d => d[0] !== 'c' || pads().some(g => g.index === +d[1]);
  $('aparelhosL').innerHTML = jogs.map((d, n) => { if (!d) return ''; const c = TURMA[sala.vagas.find(v => v.dispositivo === d).crianca]; return `<div class="aparelho" style="--j:${COR_J[n]}">${rosto(c)}<b>J${n + 1} ${c.nome}</b><button type="button" data-n="${n}" data-s="-1" data-k="a${n}-" aria-label="Aparelho anterior do J${n + 1}">‹</button><span>${NOME[d]}${on(d) ? '' : ' (desligado)'}</span><button type="button" data-n="${n}" data-s="1" data-k="a${n}+" aria-label="Próximo aparelho do J${n + 1}">›</button></div>`; }).join('');
  const q = pads().length; $('aparelhosN').textContent = q ? `${q} ${q === 1 ? 'controle ligado' : 'controles ligados'}.` : 'Nenhum controle encontrado. Ligue um e aperte qualquer botão nele.'; if (foca) $('aparelhosL').querySelector(`[data-k="${foca}"]`)?.focus();
}
function trocaAparelho(n, novo) { const velho = jogs[n], m = jDe(novo), i = sala.vagas.findIndex(v => v.dispositivo === velho), k = m >= 0 ? sala.vagas.findIndex(v => v.dispositivo === novo) : -1; if (novo === velho) return; sala.vagas[i].dispositivo = novo; jogs[n] = novo; cursor[novo] = `${i}-crianca`; if (m >= 0) { sala.vagas[k].dispositivo = velho; jogs[m] = velho; cursor[velho] = `${k}-crianca`; } else delete cursor[velho]; solta(); aberto = null; $('toque').hidden = jDe('toque') < 0; $('pausaTexto').textContent = ''; ultimo = jogs.find(Boolean); pintaAjuda(); pintaAparelhos(); som.nota(520, 880, .14, .16, 'triangle'); treme(novo, .5, 150); }
$('aparelhosL').onclick = e => { const b = e.target.closest('button'); if (!b) return; const n = +b.dataset.n, l = opcoes(n); trocaAparelho(n, l[(l.indexOf(jogs[n]) + +b.dataset.s + l.length) % l.length]); };
setInterval(() => { if (painel === $('aparelhos') && pads().map(g => g.index).join() !== padsVistos) pintaAparelhos(); }, 400);

try { await Promise.race([document.fonts.load('900 50px "Londrina Solid"'), new Promise(r => setTimeout(r, 1500))]); } catch {}
carga(.75, DICAS[Math.random() * DICAS.length | 0]); await quadros(); tamanho(); carrega(); fraseBola(); menu(); carga(.92); await quadros(); desenha(0); carga(1); await new Promise(ok => setTimeout(ok, 220)); $('carregando').hidden = true; requestAnimationFrame(quadro);
window.__queimado = { get partida() { return partida; }, get fase() { return fase; }, get sala() { return sala; }, cam, cena, rend, passo, desenha, letreiros, evento };
