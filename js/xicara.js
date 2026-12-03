/* Mulon - Ato V: a xicara (desenho proprio, feita no codigo, nao baixa nada) e as quatro bebidas.
   sirva(p): 0 a 1 passa pelas quatro; cada uma cai em fio, enche, descansa e da lugar a proxima. */
import * as THREE from "three";

const BASE = 0.1, BOCA = 0.92, PAREDE = 0.04;                       // alturas do bojo e espessura da louca
const raio = (y) => 0.31 + 0.36 * (1 - Math.pow(1 - THREE.MathUtils.clamp((y - BASE) / (BOCA - BASE), 0, 1), 2.5));
const FUNDO = 0.17, CHEIA = 0.8;                                    // nivel da bebida

/* ---------- as bebidas: a superficie e uma textura desenhada ---------- */
let N = 1024;
function tela(pinta, semente) {
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d");
  let s = semente; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.save(); g.scale(N / 1024, N / 1024); pinta(g, rnd); g.restore();   // as pinturas sao pensadas em 1024
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function radial(g, paradas) {
  const r = g.createRadialGradient(512, 512, 0, 512, 512, 512);
  for (const [p, c] of paradas) r.addColorStop(p, c);
  g.fillStyle = r; g.fillRect(0, 0, 1024, 1024);
}
/* bolhas: anel claro com miolo quase transparente, mais juntas perto da borda */
function bolhas(g, rnd, n, r0, r1, cor, tam) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.283, d = (r0 + (r1 - r0) * Math.sqrt(rnd())) * 512, r = tam * (0.35 + rnd() * rnd() * 1.4);
    g.beginPath(); g.arc(512 + Math.cos(a) * d, 512 + Math.sin(a) * d, r, 0, 6.283);
    g.globalAlpha = 0.12 + rnd() * 0.3; g.fillStyle = cor; g.fill();
    g.globalAlpha = 0.4; g.lineWidth = 1; g.strokeStyle = cor; g.stroke();
  }
  g.globalAlpha = 1;
}
const pintaCha = (g, rnd) => { radial(g, [[0, "#5d0a20"], [0.6, "#7d1230"], [0.9, "#a82844"], [1, "#d2667a"]]); bolhas(g, rnd, 26, 0.9, 0.985, "#f0a9b4", 5); };
const pintaMatcha = (g, rnd) => {
  radial(g, [[0, "#9cb450"], [0.75, "#8ca845"], [0.95, "#78953a"], [1, "#62802c"]]);
  g.lineCap = "round";                                              // riscos do batedor
  for (let i = 0; i < 70; i++) {
    const r = (0.1 + rnd() * 0.8) * 512, a = rnd() * 6.283;
    g.globalAlpha = 0.05 + rnd() * 0.09; g.strokeStyle = rnd() > 0.5 ? "#cfe08d" : "#6f8c34"; g.lineWidth = 3 + rnd() * 12;
    g.beginPath(); g.arc(512, 512, r, a, a + 0.4 + rnd() * 1.5); g.stroke();
  }
  bolhas(g, rnd, 1500, 0, 0.97, "#dcebA6", 3.2);
};
const pintaLatte = (g, rnd) => {
  radial(g, [[0, "#b27a45"], [0.7, "#a56a37"], [0.93, "#8a5226"], [1, "#6d3c18"]]);
  const folha = (w, y0, y1, cor, alfa) => {                         // petala em V, uma dentro da outra
    g.globalAlpha = alfa; g.fillStyle = cor; g.beginPath(); g.moveTo(512, y1);
    g.bezierCurveTo(512 - w * 1.5, y0 + (y1 - y0) * 0.35, 512 - w * 0.9, y0 - 40, 512, y0 + 34);
    g.bezierCurveTo(512 + w * 0.9, y0 - 40, 512 + w * 1.5, y0 + (y1 - y0) * 0.35, 512, y1); g.fill();
  };
  g.filter = "blur(2px)";
  for (let i = 0; i < 7; i++) { const k = 1 - i / 7; folha(300 * k, 230 + i * 62, 850 - i * 8, i % 2 ? "#a86e3b" : "#f3e4cd", 1); }
  g.filter = "none"; g.globalAlpha = 1;
  bolhas(g, rnd, 700, 0.1, 0.97, "#f6e9d4", 2);
};
const pintaCafe = (g, rnd) => {
  radial(g, [[0, "#1c0b03"], [0.72, "#261004"], [0.9, "#3f1d09"], [0.965, "#7a431c"], [1, "#a5652f"]]);
  bolhas(g, rnd, 160, 0.86, 0.985, "#c98c50", 5); bolhas(g, rnd, 40, 0.1, 0.8, "#8a5226", 2.5);
};
export const BEBIDAS = [
  { nome: "Chá de hibisco", cor: "#8e1636", fio: "#8a1030", pinta: pintaCha, aspero: 0.1, luz: 0.8, espelho: 0.32 },
  { nome: "Matcha", cor: "#7f9a3b", fio: "#86a03f", pinta: pintaMatcha, aspero: 0.6, luz: 0.56, espelho: 0.85 },
  { nome: "Latte", cor: "#a0673a", fio: "#a56f42", pinta: pintaLatte, aspero: 0.45, luz: 0.8, espelho: 0.85 },
  { nome: "Café", cor: "#3a1a08", fio: "#2a1105", pinta: pintaCafe, aspero: 0.12, luz: 0.85, espelho: 0.22 },
];

/* em que bebida e em que nivel estamos (0 a 1 da rolagem do ato). Conta pura: o texto da pagina usa sem esperar o 3D */
const passo = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function servico(p) {
  const n = BEBIDAS.length, x = Math.min(n - 1e-4, Math.max(0, p) * n), i = Math.floor(x), k = x - i;
  return { i, k, bebida: BEBIDAS[i], nivel: passo(k, 0.1, 0.55) * (1 - (i === n - 1 ? 0 : passo(k, 0.84, 1))) };
}

/* ---------- a louca ---------- */
function torno(pontos, material, seg = 128) {
  return new THREE.Mesh(new THREE.LatheGeometry(pontos.map(([x, y]) => new THREE.Vector2(x, y)), seg), material);
}
export async function xicara(renderer, celular) {
  N = celular ? 512 : 1024;
  /* o verniz (clearcoat) e a parte mais cara do material para placas de celular: la, louca comum com brilho parecido */
  const Louca = celular ? class extends THREE.MeshStandardMaterial {
    constructor({ clearcoat, clearcoatRoughness, ...o }) { super({ ...o, roughness: clearcoat > 0.7 ? Math.min(o.roughness ?? 0.4, 0.24) : o.roughness }); this.clearcoat = 0; }
  } : THREE.MeshPhysicalMaterial;
  const grupo = new THREE.Group();
  const esmalte = new Louca({ color: "#15140f", roughness: 0.46, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const creme = new Louca({ color: "#efe9db", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true, side: THREE.DoubleSide });
  const cobre = new THREE.MeshStandardMaterial({ color: "#d58a58", metalness: 1, roughness: 0.2 });
  const seg = celular ? 80 : 144;

  const fora = [[0, 0.06], [0.2, 0.06], [0.215, 0.035], [0.275, 0.035], [0.29, 0.06], [0.295, 0.085]];
  for (let i = 0; i <= 40; i++) { const y = BASE + ((BOCA - BASE) * i) / 40; fora.push([raio(y), y]); }
  const xic = new THREE.Group(); grupo.add(xic);
  xic.add(torno(fora, esmalte, seg));
  const dentro = [];
  for (let i = 0; i <= 40; i++) { const y = BOCA - ((BOCA - FUNDO) * i) / 40; dentro.push([raio(y) - PAREDE, y]); }
  const rf = raio(FUNDO) - PAREDE;
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; dentro.push([rf * Math.cos(a), FUNDO - 0.035 * Math.sin(a)]); }
  const miolo = torno(dentro, creme, seg);
  {                                                                 // a luz cai no fundo da xicara: escurece por vertice
    const pos = miolo.geometry.attributes.position, cor = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const k = 0.42 + 0.58 * Math.pow(THREE.MathUtils.clamp((pos.getY(i) - 0.12) / (BOCA - 0.12), 0, 1), 0.8); cor[i * 3] = k; cor[i * 3 + 1] = k * 0.985; cor[i * 3 + 2] = k * 0.96; }
    miolo.geometry.setAttribute("color", new THREE.BufferAttribute(cor, 3));
  }
  xic.add(miolo);
  const borda = new THREE.Mesh(new THREE.TorusGeometry(raio(BOCA) - PAREDE / 2, PAREDE / 2 + 0.003, 16, seg), cobre);
  borda.rotation.x = Math.PI / 2; borda.position.y = BOCA; xic.add(borda);

  const v = (x, y) => new THREE.Vector3(x, y, 0);                   // alca: as pontas chegam de frente e morrem dentro da parede
  const naParede = (y, d) => {                                      // ponto a d da parede, na direcao da normal dela
    const inc = (raio(y + 0.01) - raio(y - 0.01)) / 0.02, c = Math.hypot(1, inc);
    return v(raio(y) + d / c, y - (d * inc) / c);
  };
  const y1 = 0.79, y0 = 0.4, curva = new THREE.CatmullRomCurve3([naParede(y1, -0.028), naParede(y1, 0.1), v(0.98, 0.7), v(0.96, 0.49), naParede(y0, 0.13), naParede(y0, -0.03)], false, "centripetal");
  const gAlca = new THREE.TubeGeometry(curva, 120, 0.046, 24);
  {                                                                 // colarinho: a alca engrossa onde nasce da louca
    const pos = gAlca.attributes.position, uv = gAlca.attributes.uv, c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const t = uv.getX(i), fim = Math.min(t, 1 - t), k = 1 + 0.95 * Math.exp(-Math.pow(fim / 0.065, 2));
      curva.getPointAt(t, c); q.fromBufferAttribute(pos, i).sub(c).multiplyScalar(k).add(c); pos.setXYZ(i, q.x, q.y, q.z);
    }
    gAlca.computeVertexNormals();
  }
  const alca = new THREE.Mesh(gAlca, esmalte);
  alca.scale.z = 1.45; xic.add(alca);

  const louca2 = new Louca({ color: "#15140f", roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.35, side: THREE.DoubleSide });   // pires acetinado: nao vira espelho
  const pires = torno([[0, 0.012], [0.3, 0.012], [0.33, 0], [0.4, 0], [0.43, 0.012], [0.8, 0.05], [1.06, 0.115], [1.075, 0.125], [1.06, 0.136], [0.8, 0.075], [0.45, 0.04], [0.34, 0.034], [0, 0.034]], louca2, seg);
  grupo.add(pires);
  const fio = new THREE.Mesh(new THREE.TorusGeometry(1.066, 0.011, 10, seg), cobre);
  fio.rotation.x = Math.PI / 2; fio.position.y = 0.127; grupo.add(fio);

  /* sombra na pedra */
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 v; void main() { float d = length(v - vec2(0.12, -0.08)); gl_FragColor = vec4(0.13, 0.12, 0.08, 0.5 * (1.0 - smoothstep(0.6, 1.36, d)) + 0.25 * (1.0 - smoothstep(0.4, 1.1, d))); }",
  }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.004; sombra.renderOrder = -1; grupo.add(sombra);

  /* ---------- a bebida ---------- */
  const texturas = [];
  for (const [i, b] of BEBIDAS.entries()) { texturas.push(tela(b.pinta, 17 + i * 31)); await new Promise((ok) => setTimeout(ok, 24)); }   // uma por vez: a rolagem nao trava
  const u = { uT: { value: 0 }, uOnda: { value: 0 } };
  const mBebida = new Louca({ map: texturas[0], roughness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.22 });
  mBebida.onBeforeCompile = (sh) => {                               // aneis saindo de onde o fio cai
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position.xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vP; uniform float uT, uOnda;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec2 dP = vP - vec2(0.1, 0.0); float rP = length(dP) + 1e-4;
        float anel = sin(rP * 48.0 - uT * 10.0) * exp(-rP * 2.6) * uOnda;
        normal = normalize(normal + mat3(viewMatrix) * vec3(dP.x / rP * anel, 0.0, dP.y / rP * anel));`);
  };
  const disco = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), mBebida);
  xic.add(disco);
  const mFio = new Louca({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
  const gFio = new THREE.CylinderGeometry(1, 0.72, 1, 24, 40, true); gFio.translate(0, 0.5, 0);
  mFio.onBeforeCompile = (sh) => {                                  // o fio engrossa e afina enquanto desce
    sh.uniforms.uT = u.uT;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat yF = position.y * 9.0 + uT * 7.0; transformed.xz *= 1.0 + 0.16 * sin(yF) + 0.08 * sin(yF * 2.3); transformed.x += 0.22 * sin(position.y * 5.0 + uT * 3.0) * position.y;");
  };
  const jorro = new THREE.Mesh(gFio, mFio); jorro.position.x = 0.1; xic.add(jorro);
  xic.position.y = 0.0;

  const ALTO = 4.5, suave = THREE.MathUtils.smoothstep;
  let atual = -1;
  const sirva = (p) => {
    const { i, k, nivel, bebida: b } = servico(p);
    if (i !== atual) {
      atual = i; mBebida.map = texturas[i]; mBebida.color.setScalar(b.luz); mBebida.envMapIntensity = b.espelho; mBebida.roughness = b.aspero; mBebida.clearcoat = b.aspero > 0.3 ? 0.15 : 0.6; mFio.color.set(b.fio);
    }
    const y = FUNDO + (CHEIA - FUNDO) * nivel;
    disco.visible = nivel > 0.002;
    disco.position.y = y; disco.scale.setScalar(raio(y) - PAREDE + 0.004);
    const baixo = y + (ALTO - y) * (1 - suave(k, 0.0, 0.1)), alto = ALTO - (ALTO - y) * suave(k, 0.5, 0.6);   // a ponta desce; no fim, o rabo do fio cai
    jorro.visible = k < 0.6 && alto - baixo > 0.01;
    jorro.position.y = baixo; jorro.scale.set(0.034, Math.max(0.01, alto - baixo), 0.034);
    u.uOnda.value = 0.012 + 0.5 * suave(k, 0.09, 0.14) * (1 - suave(k, 0.52, 0.8));
  };
  sirva(0);
  grupo.userData.altura = BOCA;
  return { grupo, tom: THREE.NeutralToneMapping, exposicao: 1.0, ambiente: 0.95, reflexoProprio: [mBebida], sirva, texturas, anima: (t) => { u.uT.value = t; } };
}
