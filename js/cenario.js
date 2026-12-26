/* CENÁRIO: monta o mapa, a torcida e as redes do fundo. A física não sabe de nada disto. */
import * as THREE from 'three';
import { Molde, PECAS, pintarChao, semear, sorte } from './pecas.js';
import { CAMPO } from './partida.js';
import rua from './mapas/rua-27.js';
import castelinho from './mapas/castelinho.js';
import campinho from './mapas/campinho.js';
import praia from './mapas/praia.js';
/* mapa novo: copie um dos arquivos, mude as peças e ponha aqui */
export const MAPAS = [rua, castelinho, campinho, praia];

const texto = (t, cor, fundo, w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w / h * 128); c.height = 128; const g = c.getContext('2d'); if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, c.width, 128); } let f = 98; do { g.font = `900 ${f}px "Londrina Solid",Impact,sans-serif`; f -= 4; } while (g.measureText(t).width > c.width - 24 && f > 20); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (!fundo) { g.lineWidth = 16; g.strokeStyle = '#3a1630'; g.strokeText(t, c.width / 2, 70); } g.fillStyle = cor; g.fillText(t, c.width / 2, 70); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };

export class Cenario {
  constructor(mapa, cena) {
    semear(1234); this.mapa = mapa; const G = this.grupo = new THREE.Group(); cena.add(G); const m = new Molde(), mt = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), nada = () => {};
    for (const [nome, x, z, giro = 0, op = {}] of mapa.pecas) { m.m.makeRotationY(giro * Math.PI / 180).setPosition(x, 0, z); PECAS[nome](m, op, { solta: nada, bloco: nada, esconde: nada, copa: f => f(m), porta: p => { if (p.ripas) return; m.caixa(p.cor, p.x, p.h / 2, p.z, p.w, p.h, .1); for (const y of [.55, 1.55]) m.caixa('#6f3f24', p.x, y, p.z + .05, p.w * .66, .75, .04); } }); }
    const paredes = this.paredes = {}, parede = n => (paredes[n] = { m: new Molde(), g: new THREE.Group() }).m;
    m.m.identity(); const liso = (t, x, y, z, w, h, transp) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !!transp })); p.position.set(x, y, z); (z < -15 && paredes.norte ? paredes.norte.g : G).add(p); return p; };
    mapa.constroi?.(m, { parede, letreiro: (t, x, y, z, w, h) => { paredes.norte.m.caixa('#8e2f4c', x, y, z - .15, w + .5, h + .3, .2); liso(texto(t, '#ffc93c', '', w, h), x, y, z, w, h, true); }, placa: (t, cor, x, y, z, w, h) => { m.caixa('#40305c', x, y, z - .08, w + .04, h, .12); liso(texto(t, '#fff', cor, w - .08, h), x, y, z, w - .08, h); } });
    if (mapa.fundo === 'cidade') this.cidade(m); this.redes(m); G.add(m.malha(mt)); for (const n in paredes) { paredes[n].g.add(paredes[n].m.malha(mt)); G.add(paredes[n].g); }
    const [W, D] = mapa.tamanho, ch = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: pintarChao(mapa) })); ch.rotation.x = -Math.PI / 2; ch.receiveShadow = true; G.add(ch);
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: mapa.corChao })); lg.rotation.x = -Math.PI / 2; lg.position.y = -.05; G.add(lg);
    /* o que fica entre a câmera e a quadra é cortado: casa e parede não tapam o jogo */
    this.corte = [new THREE.Plane(), new THREE.Plane(), new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.9)]; G.traverse(o => { if (o.material && o !== ch && o !== lg) { o.material.clippingPlanes = this.corte; o.material.clipIntersection = true; } });
    this.corteP = [new THREE.Plane(), new THREE.Plane(new THREE.Vector3(0, -1, 0), .15)]; /* só na tela dividida: a torcida que ficaria na frente da câmera */
    this.gente(mapa.torcida()); for (const k of [this.corpo, this.pernas, this.cabeca, this.cabelo, this.bracos]) { k.material.clippingPlanes = this.corteP; k.material.clipIntersection = true; } if (mapa.fundo === 'ginasio') this.placarLuz(liso);
  }
  cidade(m) { const [W, D] = this.mapa.tamanho, cores = ['#e8788a', '#f0b63c', '#3f9fb5', '#f3ead6', '#8fbf6a', '#e06a3a', '#7d8fd0'], fila = (x, z, w, r) => { m.m.makeRotationY(r).setPosition(x, 0, z); m.caixa('#d9b792', 0, 1.1, 0, w, 2.2, .3); m.caixa('#9c6f52', 0, 2.24, 0, w, .12, .45); }; fila(0, -D / 2, W, 0); m.m.identity();
    for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, r = (i % 2 ? 9 : 21) + sorte() * 5, ex = Math.cos(a), ez = Math.sin(a), f = Math.min((W / 2 + r) / Math.abs(ex || 1e-6), (D / 2 + r) / Math.abs(ez || 1e-6)), x = ex * f, z = ez * f; if (z > 6) continue; /* a câmera mora desse lado */
      if (i % 3) { const h = 3 + sorte() * 4, w = 5 + sorte() * 3; m.caixa(cores[i % 7], x, h / 2, z, w, h, 6); m.caixa('#b9532f', x, h + .2, z, w + .6, .4, 6.6); for (const s of [-1, 1]) m.caixa('#4a5b66', x + s * w / 4, h * .6, z + 3.02, 1, 1.1, .06); } else { const s = 2 + sorte() * 1.6; m.cil('#6f4a30', x, 1.5, z, .3, 3.4, .2, 0, 0, 6); m.bola(['#4b8f40', '#5a9c46', '#3f7d3a'][i % 3], x, 3.6 + s * .4, z, s, s * .85, s); } } }
  redes(m) { const { cor, mastro } = this.mapa.rede, H = 2.3, L = CAMPO.LIM + .05, X = CAMPO.FUNDO + .08, p = []; for (const s of [-1, 1]) { for (const z of [-L, L]) m.cil(mastro, s * X, H / 2, z, .07, H, .06, 0, 0, 8); m.caixa(mastro, s * X, H, 0, .06, .06, L * 2); for (let i = 0; i <= 40; i++) { const z = -L + i / 40 * L * 2; p.push(s * X, 0, z, s * X, H, z); } for (let j = 1; j < 8; j++) p.push(s * X, j / 8 * H, -L, s * X, j / 8 * H, L); }
    this.rede = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), new THREE.LineBasicMaterial({ color: cor, transparent: true, opacity: .55 })); this.grupo.add(this.rede); }
  /* ---- torcida: uma multidão em cinco malhas ---- */
  gente(l) {
    this.povo = l.map(([x, y, z, r]) => ({ x, y, z, f: sorte() * 6.28, v: .8 + sorte() * .5, a: .75 + sorte() * .5, meu: sorte() < .6, r })); const n = l.length, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(1, 1, 1), y1 = new THREE.Vector3(0, 1, 0), cr = new THREE.Color();
    const cria = (g, cor) => { const k = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), n); this.povo.forEach((p, i) => { q.setFromAxisAngle(y1, p.r); k.setMatrixAt(i, M.compose(e.clone().set(p.x, p.y, p.z), q, new THREE.Vector3(1, 1, 1))); k.setColorAt(i, cr.set(cor(i))); }); k.frustumCulled = false; this.grupo.add(k); return k; };
    const pele = ['#b97a50', '#8a5a3c', '#e8b48c', '#c98a5e', '#5f3b28', '#f0c8a4'], cab = ['#2a1a14', '#18100c', '#5a3a22', '#c9702e', '#3a2218'], T = (g, y, z = 0, x = 0) => g.translate(x, y, z);
    this.corpo = cria(T(new THREE.CapsuleGeometry(.2, .34, 3, 8), .52), () => '#fff'); this.pernas = cria(T(new THREE.BoxGeometry(.3, .36, .24), .18), i => ['#28407a', '#33302c', '#6b4a34', '#4a4060'][i % 4]); this.cabeca = cria(T(new THREE.IcosahedronGeometry(.21, 1), 1.12), i => pele[i * 7 % 6]); this.cabelo = cria(T(new THREE.IcosahedronGeometry(.225, 1).scale(1, .85, 1), 1.19, -.05), i => cab[i * 5 % 5]);
    const b = new THREE.BoxGeometry(.09, .46, .09), b2 = b.clone(); b.rotateZ(.35).translate(-.3, .98, 0); b2.rotateZ(-.35).translate(.3, .98, 0); const j = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const u = b.toNonIndexed().attributes[k].array, v = b2.toNonIndexed().attributes[k].array, w = new Float32Array(u.length * 2); w.set(u); w.set(v, u.length); j.setAttribute(k, new THREE.BufferAttribute(w, 3)); } this.bracos = cria(j, i => pele[i * 7 % 6]);
    this.bandeiras = []; if (this.mapa.fundo === 'ginasio') for (const [x, z] of [[-14, -11], [-5.6, -13.4], [5.6, -13.4], [14, -11]]) { const g = new THREE.Group(), pau = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 3.4, 6).translate(0, 1.7, 0), new THREE.MeshLambertMaterial({ color: '#fff1da' })), pano = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.3, 8, 1).translate(1, 2.7, 0), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })); g.add(pau, pano); g.position.set(x, .7 + (-8.7 - z) / .95 * .55 + .5, z); this.grupo.add(g); this.bandeiras.push({ g, pano, x }); }
    this.festa = [0, 0]; this.t = 0;
  }
  /* esq e dir: as cores dos times de cada lado da quadra */
  pinta(esq, dir) { const c = new THREE.Color(), soltas = ['#ffd23f', '#f4f0e4', '#4ab3e0', '#ff7aa2', '#5fae4a', '#f07d1f', '#8f80bb']; this.povo.forEach((p, i) => { p.lado = p.x < 0 ? 0 : 1; this.corpo.setColorAt(i, c.set(p.meu ? (p.lado ? dir : esq).camisa : soltas[i % 7])); }); this.corpo.instanceColor.needsUpdate = true; for (const b of this.bandeiras) b.pano.material.color.set((b.x < 0 ? esq : dir).camisa); }
  /* a: eixo da câmera; incl: inclinação. Some só o que passa da linha de visão até a beira da quadra */
  abre(a, incl, perto = null) {
    /* perto: na tela dividida a câmera fica atrás do jogador; some todo o cenário que estiver entre os dois, medido na direção da câmera */
    if (perto !== null) { this.visto = ''; const hx = Math.sin(a), hz = Math.cos(a); for (const c of [this.corte[0], this.corte[1], this.corteP[0]]) { c.normal.set(-hx, 0, -hz); c.constant = perto; } this.corte[2].constant = .15; const P = this.paredes; if (P.norte) { P.norte.g.visible = hz > -.2; P.leste.g.visible = hx < .3; P.oeste.g.visible = hx > -.3; } if (!this.inteira) { this.inteira = true; for (const p of this.povo) p.some = false; } for (const b of this.bandeiras) b.g.visible = b.g.position.x * hx + b.g.position.z * hz < perto; return; }
    const k = a.toFixed(3) + incl.toFixed(3); if (k === this.visto) return; this.visto = k; this.inteira = false; this.corte[2].constant = 1.9; this.corteP[0].constant = 1e6; const hx = Math.sin(a), hz = Math.cos(a), E = Math.abs(hx) * 14.3 + Math.abs(hz) * 6.7, r = Math.tan(Math.min(1.42, incl + .14)); this.corte[0].normal.set(-hx, 0, -hz); this.corte[0].constant = E; const n = Math.hypot(r, 1); this.corte[1].normal.set(hx * r / n, -1 / n, hz * r / n); this.corte[1].constant = -E * r / n;
    const P = this.paredes; if (P.norte) { P.norte.g.visible = hz > -.2; P.leste.g.visible = hx < .3; P.oeste.g.visible = hx > -.3; }
    for (const p of this.povo) { const d = p.x * hx + p.z * hz - E; p.some = d > 0 && p.y + 1.4 > d * r && p.y > .5; } for (const b of this.bandeiras) { const d = b.g.position.x * hx + b.g.position.z * hz - E; b.g.visible = !(d > 0 && b.g.position.y + 3 > d * r); }
  }
  vibra(lado, t = 2) { if (lado === 2) this.festa = [t, t]; else this.festa[lado] = Math.max(this.festa[lado], t); }
  anima(dt, calmo) {
    this.t += dt; this.festa = this.festa.map(v => Math.max(0, v - dt)); const L = [this.corpo, this.pernas, this.cabeca, this.cabelo, this.bracos].map(k => k.instanceMatrix.array), t = this.t;
    this.povo.forEach((p, i) => { const f = Math.min(1, this.festa[p.lado || 0]), s = calmo ? 0 : f > 0 ? Math.abs(Math.sin(t * 8 * p.v + p.f)) * .3 * f : Math.abs(Math.sin(t * 1.6 * p.v + p.f)) * .03, y = p.some ? -60 : p.y + s, k = i * 16 + 13; for (let j = 0; j < 4; j++) L[j][k] = y; L[4][k] = f > .1 && p.a > .85 ? y : -60; }); for (const k of [this.corpo, this.pernas, this.cabeca, this.cabelo, this.bracos]) k.instanceMatrix.needsUpdate = true;
    for (const b of this.bandeiras) { b.g.rotation.z = Math.sin(t * 2 + b.x) * .28; const a = b.pano.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 3 - t * 7) * .12 * a.getX(i)); a.needsUpdate = true; }
  }
  placarLuz(liso) { const c = document.createElement('canvas'); c.width = 512; c.height = 176; this.lousa = c; this.lousaT = new THREE.CanvasTexture(c); this.lousaT.colorSpace = THREE.SRGBColorSpace; liso(this.lousaT, 0, 7.05, -15.6, 8.2, 2.8); }
  placar(cores, pontos, relogio) { if (!this.lousa) return; const k = pontos + relogio + cores.map(c => c.id); if (k === this.ultimo) return; this.ultimo = k; const g = this.lousa.getContext('2d'); g.fillStyle = '#160f26'; g.fillRect(0, 0, 512, 176); g.strokeStyle = '#ffc93c'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 168); g.textAlign = 'center'; g.textBaseline = 'middle'; cores.forEach((c, i) => { g.fillStyle = c.camisa; g.fillRect(i ? 356 : 20, 20, 136, 136); g.fillStyle = '#fff'; g.font = '900 122px "Londrina Solid",Impact,sans-serif'; g.fillText(pontos[i], i ? 424 : 88, 96); }); g.fillStyle = '#ffc93c'; g.font = '900 72px "Londrina Solid",Impact,sans-serif'; g.fillText(relogio, 256, 94); this.lousaT.needsUpdate = true; }
  fim() { this.grupo.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); this.grupo.removeFromParent(); }
}
