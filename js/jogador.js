/* JOGADOR: o boneco da turma com a roupa escolhida, na cor do time, e os golpes do queimado. */
import * as THREE from 'three';
import { Boneco, ESF, mat, parte, pivo } from './boneco.js';
const CIL = new THREE.CylinderGeometry(1, 1, 1, 16), CX = new THREE.BoxGeometry(1, 1, 1), SAIA = new THREE.CylinderGeometry(.55, 1, 1, 16, 1, true), panos = {};
const numero = n => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.font = '900 50px "Londrina Solid",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(30,15,40,.75)'; g.strokeText(n, 32, 35); g.fillStyle = '#fff'; g.fillText(n, 32, 35); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const nums = {}, matNum = n => nums[n] ||= new THREE.MeshBasicMaterial({ map: numero(n), transparent: true }), matPano = c => panos[c] ||= new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), QUAD = new THREE.PlaneGeometry(.25, .25);
const MOLHA = new THREE.MeshLambertMaterial({ color: '#1c1a2c', transparent: true, opacity: .26, depthWrite: false }), CORADO = new THREE.MeshLambertMaterial({ color: '#e0503c', transparent: true, opacity: .55, depthWrite: false }), GOTA = new THREE.MeshLambertMaterial({ color: '#d6f1ff', emissive: '#4a7f96' });
const suave = t => t * t * (3 - 2 * t), F = (t, a, b) => suave(Math.max(0, Math.min(1, (t - a) / (b - a))));

export class Jogador extends Boneco {
  constructor(d, roupa, cor, pes) {
    const colete = roupa === 'colete'; super({ ...d, faixa: null, camisa: colete ? d.camisa : cor.camisa, short: roupa === 'jardineira' ? '#3b5f9a' : colete ? d.short : cor.short }); this.g.scale.setScalar(1.16);
    const q = this.q, manga = this.br.map(b => b.children[0]), antebraco = this.br.map(b => b.children[1]), P = (...a) => parte(q, ...a); let num = true;
    if (roupa === 'uniforme') { for (const m of manga) parte(m.parent, CIL, cor.clara, m.position.x, -.115, 0, .068, .03, .068); P(CIL, cor.clara, 0, .43, 0, .1, .04, .09); }
    else if (roupa === 'regata') { for (const m of manga) { m.material = mat(d.pele); m.scale.set(.052, .05, .052); } for (const s of [-1, 1]) P(CX, cor.clara, s * .178, .2, 0, .025, .3, .1); }
    else if (roupa === 'listrada') for (const y of [.1, .22, .34]) P(CIL, cor.clara, 0, y, 0, .19, .055, .155);
    else if (roupa === 'jardineira') { P(CX, '#3b5f9a', 0, .22, .135, .23, .22, .05); for (const s of [-1, 1]) { P(CX, '#3b5f9a', s * .1, .36, .1, .05, .14, .07, -.5); P(CX, '#3b5f9a', s * .1, .27, -.135, .05, .32, .04); P(ESF, '#ffc93c', s * .095, .31, .168, .02, .02, .012); } num = false; }
    else if (colete) { P(CIL, cor.camisa, 0, .22, 0, .2, .27, .167); P(CIL, cor.clara, 0, .1, 0, .204, .035, .171); }
    else if (roupa === 'heroi') { const pano = new THREE.PlaneGeometry(.46, .62, 4, 5).translate(0, -.31, 0); const m = this.capa = new THREE.Mesh(pano, matPano(cor.escura === cor.camisa ? cor.clara : cor.escura)); m.position.set(0, .4, -.15); m.castShadow = true; q.add(m); P(CIL, cor.clara, 0, .42, 0, .12, .05, .11); P(ESF, '#ffc93c', 0, .25, .15, .07, .07, .015); num = false; }
    else if (roupa === 'saia') { const m = parte(q, SAIA, cor.camisa, 0, -.04, 0, .31, .24, .29); m.material = matPano(cor.camisa); const b = parte(q, SAIA, cor.clara, 0, -.145, 0, .325, .04, .305); b.material = matPano(cor.clara); }
    else if (roupa === 'moletom') { for (const m of antebraco) { m.material = mat(cor.camisa); m.scale.set(.06, .13, .06); } P(ESF, cor.escura, 0, .42, -.12, .16, .11, .1); P(CX, cor.escura, 0, .12, .14, .2, .1, .04); num = false; }
    for (const p of this.pe) { const [, pe, sola] = p.j.children; if (pes === 'tenis') { pe.material = mat('#ffffff'); pe.scale.set(.07, .058, .115); sola.material = mat(cor.escura); sola.scale.set(.074, .03, .12); parte(p.j, CIL, cor.clara, 0, -.23, 0, .056, .05, .056); } else sola.visible = false; }
    /* lero-lero: dedos abertos do lado da cara e a língua de fora */
    this.dedos = this.br.map((b, i) => { const s = i ? 1 : -1, g = pivo(b, s * .03, -.34, 0); for (const a of [-.75, -.25, .25, .75]) parte(g, ESF, d.pele, Math.sin(a) * .085, -Math.cos(a) * .085, 0, .021, .055, .021, 0, a); g.visible = false; return g; });
    this.lingua = pivo(this.cab, 0, .115, .222); parte(this.lingua, ESF, '#ff6f91', 0, -.03, .012, .036, .055, .02); this.lingua.visible = false;
    /* cada criança suja a própria roupa: os materiais dela são só dela */
    this.tintas = []; const meus = new Map(), pes_ = this.pe.map(p => p.j.children[1]), tinge = (m, tipo) => { const k = m.material.uuid + tipo; if (!meus.has(k)) { const c = m.material.clone(); meus.set(k, c); this.tintas.push({ c, base: c.color.clone(), tipo }); } m.material = meus.get(k); };
    const rosto_ = new Set(this.cab.children), corpo = []; this.g.traverse(o => { if (o.isMesh) corpo.push(o); }); for (const o of corpo) { const ehPele = o.material === mat(d.pele); if (pes_.includes(o)) tinge(o, 'pe'); else if (ehPele) tinge(o, 'pele'); else if (!rosto_.has(o)) tinge(o, 'roupa'); }
    this.terra = new THREE.Color(pes === 'tenis' ? '#8b7a66' : '#5a4029'); const lama = mat(pes === 'tenis' ? '#7c6a58' : '#4c3421'), mancha = (pai, m, x, y, z, a, b, c) => { const e = new THREE.Mesh(ESF, m); e.position.set(x, y, z); e.t = [a, b, c]; e.visible = false; pai.add(e); return e; }, fz = x => .163 * Math.sqrt(1 - (x / .2) ** 2);
    this.manchas = [[q, .08, .16, fz(.08), .06, .045], [q, -.07, .3, -fz(.07), .07, .05], [this.pe[1].j, 0, -.02, .05, .035, .04], [this.cab, .14, .13, .186, .045, .03], [q, -.1, .28, fz(.1), .045, .06], [q, .06, .02, -.155, .08, .05], [this.pe[0].j, 0, -.02, .05, .04, .035], [q, .02, .36, fz(.02), .035, .03], [this.cab, -.12, .33, .19, .04, .025], [q, .1, .14, -fz(.1), .06, .07]].map(([p, x, y, z, a, b]) => mancha(p, lama, x, y, z, a, b, .016));
    this.molhado = [mancha(q, MOLHA, 0, .3, .13, .1, .11, .045), mancha(q, MOLHA, 0, .27, -.13, .11, .14, .045)]; this.corado = [-1, 1].map(s => mancha(this.cab, CORADO, s * .15, .155, .178, .045, .032, .016)); this.gotas = [[-.19, .3, .14], [.2, .25, .13], [.13, .1, .2], [-.1, .09, .21], [0, .345, .2]].map(([x, y, z]) => mancha(this.cab, GOTA, x, y, z, .018, .028, .014)); this.sujo = '';
    if (num) { const n = new THREE.Mesh(QUAD, matNum(d.num)); n.position.set(0, .25, colete ? -.185 : -.172); n.rotation.y = Math.PI; q.add(n); }
  }
  /* suj e suor de 0 a 1. Só repinta quando muda o bastante para se ver */
  suja(suj, suor) {
    const k = Math.round(suj * 25) + '|' + Math.round(suor * 20); if (k === this.sujo) return; this.sujo = k; const q = { roupa: .46, pele: .26, pe: .75 };
    for (const t of this.tintas) { t.c.color.copy(t.base).lerp(this.terra, suj * q[t.tipo]); if (t.tipo === 'roupa') t.c.color.multiplyScalar(1 - suor * .16); }
    const mede = (l, v) => l.forEach((m, i) => { const f = Math.max(0, Math.min(1, v * (l.length + 1.5) - i)); m.visible = f > .05; m.scale.set(m.t[0] * f, m.t[1] * f, m.t[2]); }); mede(this.manchas, suj); mede(this.molhado, suor * 1.2 - .2); mede(this.corado, suor * 1.6 - .3); mede(this.gotas, suor * 1.3 - .3);
  }
  fora() { for (const t of this.tintas) t.c.dispose(); this.capa?.geometry.dispose(); this.g.removeFromParent(); }
  mexe(dt, p, tem) {
    this.anda(dt); const q = this.q, [p0, p1] = this.pe, [b0, b1] = this.br, k = Math.min(1, dt * 14); q.rotation.z += -q.rotation.z * k; q.position.x += -q.position.x * k; q.position.z += -q.position.z * k;
    if (this.capa) { const a = this.capa.geometry.attributes.position, v = Math.min(1, this.v / 5); this.capa.rotation.x = .12 + v * .75; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(this.t * 1.6 + a.getY(i) * 7) * -.05 * (.3 + v) * -a.getY(i) * 2); a.needsUpdate = true; }
    if (!p) { this.suja(0, 0); return; } this.suja(p.suj, p.suor);
    if (p.cansado && this.v < 1.2 && !p.mov && !p.abx && !tem) { /* mãos no joelho, puxando ar */ const r = Math.sin(this.t * 3.2) * .07; q.rotation.x = .62 + r; q.position.y = .5; this.cab.rotation.x = -.3 - r * 2; b0.rotation.x = b1.rotation.x = -1.05; b0.rotation.z = b1.rotation.z = 0; p0.rotation.x = p1.rotation.x = -.75; p0.j.rotation.x = p1.j.rotation.x = .55; }
    const zoa = p.zoa > 0 && !p.mov; this.lingua.visible = zoa; for (const g of this.dedos) g.visible = zoa;
    if (zoa) { const r = p.zoa * 9, w = Math.sin(r); q.position.y = .54 + Math.abs(w) * .07; q.position.x = Math.sin(r / 2) * .07; q.rotation.z = Math.sin(r / 2) * .16; q.rotation.x = .16; this.cab.rotation.x = -.12; b0.rotation.x = b1.rotation.x = -2.7; b0.rotation.z = -.16; b1.rotation.z = .16; this.dedos[0].rotation.set(0, 0, Math.sin(r * 1.6) * .5); this.dedos[1].rotation.set(0, 0, -Math.sin(r * 1.6) * .5); this.lingua.rotation.z = Math.sin(r * 2) * .5; p0.rotation.x = -.25 - w * .35; p1.rotation.x = -.25 + w * .35; p0.j.rotation.x = .4 + w * .4; p1.j.rotation.x = .4 - w * .4; }
    const m = p.mov, t = m ? Math.min(1, m.t / m.dur) : 0, s = Math.sin(t * Math.PI);
    if (tem && !m) { if (p.carga >= 0) { b1.rotation.x = -3.3 - p.carga * .5; b1.rotation.z = .35; b0.rotation.x = -1.5; b0.rotation.z = -.1; q.rotation.y = -.35 - p.carga * .25; q.rotation.x = -.12 - p.carga * .1; if (p.carga >= 1) q.position.x = Math.sin(this.t * 40) * .012; } else { b0.rotation.x = b1.rotation.x = -1.05; b0.rotation.z = .25; b1.rotation.z = -.25; } }
    if (!m) return;
    if (m.tipo === 'arremesso') { b1.rotation.x = -3.7 + F(t, 0, .4) * 3.2; b1.rotation.z = -.2 * s; b0.rotation.x = .9 * s; q.rotation.y = -.5 + F(t, 0, .45) * 1.1 - F(t, .6, 1) * .6; q.rotation.x = .42 * s; p0.rotation.x = -.8 * s; p1.rotation.x = .9 * s; p1.j.rotation.x = .5 * s; }
    else if (m.tipo === 'finta') { b1.rotation.x = -3.5 + s * 1.3; q.rotation.y = -.5 + s * .7; q.rotation.x = .2 * s; }
    else if (m.tipo === 'passe') { b0.rotation.x = b1.rotation.x = -1 - F(t, 0, .4) * 1.7 + F(t, .6, 1); q.rotation.x = -.15 * s; }
    else if (m.tipo === 'agarra') { b0.rotation.x = b1.rotation.x = -1.55; b0.rotation.z = .3 - s * .7; b1.rotation.z = -.3 + s * .7; q.position.y = .48; q.rotation.x = .12; p0.rotation.x = -.55; p1.rotation.x = .3; p0.j.rotation.x = .7; p1.j.rotation.x = .5; }
    else if (m.tipo === 'mergulho') { const v = F(t, 0, .25) * (1 - F(t, .78, 1)); q.position.y = .56 - v * .3; q.rotation.x = v * 1.35 + F(t, .3, .85) * 4.9 * (t < .98 ? 1 : 0); b0.rotation.x = b1.rotation.x = -2.7 * v; p0.rotation.x = p1.rotation.x = -1.2 * F(t, .3, .6) * v; p0.j.rotation.x = p1.j.rotation.x = 1.8 * F(t, .3, .6) * v; }
    else if (m.tipo === 'queda') { const v = F(t, 0, .18) * (1 - F(t, .75, 1)); q.position.y = .56 - v * .4 + Math.sin(Math.min(1, t * 4) * Math.PI) * .22; q.rotation.x = -1.45 * v; b0.rotation.x = b1.rotation.x = -.6 - v; b0.rotation.z = -1.4 * v; b1.rotation.z = 1.4 * v; p0.rotation.x = -.6 * v; p1.rotation.x = -.25 * v; }
  }
}
/* a carinha dos menus e do placar */
export const rosto = d => { const h = d.cabelo, x = { coques: `<circle cx="9" cy="9" r="6" fill="${h}"/><circle cx="31" cy="9" r="6" fill="${h}"/>`, tranca: `<path d="M7 20v14M33 20v14" stroke="${h}" stroke-width="6" stroke-linecap="round"/>`, black: `<circle cx="20" cy="16" r="16" fill="${h}"/>` }[d.estilo] || '', topo = d.estilo === 'bone' ? `<path d="M7 18a13 13 0 0 1 26 0h5v3H7z" fill="${d.extra}"/>` : `<path d="M6 20a14 14 0 0 1 28 0c-4-5-8-6-14-6s-10 1-14 6z" fill="${h}"/>`; return `<svg viewBox="0 0 40 40" aria-hidden="true">${x}<circle cx="20" cy="22" r="13" fill="${d.pele}"/>${topo}<circle cx="15" cy="23" r="2" fill="#1d1412"/><circle cx="25" cy="23" r="2" fill="#1d1412"/><path d="M15 28q5 4 10 0" stroke="#7c2f2a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`; };
