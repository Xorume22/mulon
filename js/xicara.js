/* Mulon - Ato V: a xicara (desenho proprio, feita no codigo, nao baixa nada) e as quatro bebidas.
   sirva(p): 0 a 1 passa pelas quatro; cada uma cai em fio, enche, descansa e da lugar a proxima. */
import * as THREE from "three";

const BASE = 0.1, BOCA = 0.92, PAREDE = 0.03;                       // alturas do bojo e espessura da louca
const raio = (y) => 0.31 + 0.36 * (1 - Math.pow(1 - THREE.MathUtils.clamp((y - BASE) / (BOCA - BASE), 0, 1), 2.5));
const FUNDO = 0.17, CHEIA = 0.8;                                    // nivel da bebida

/* ---------- as bebidas: a superficie e uma textura desenhada ---------- */
/* desenho pesado em fatias de ~6 ms: a rolagem do ato anterior nao engasga */
const folga = () => { let t = performance.now(); return async () => { if (performance.now() - t > 6) { await new Promise((ok) => setTimeout(ok, 12)); t = performance.now(); } }; };
let N = 1024;
async function tela(pinta, semente) {
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d", { willReadFrequently: N < 1024 });   // sem placa de video, desenhar na memoria comum evita a travada do envio
  let s = semente; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.save(); g.scale(N / 1024, N / 1024); await pinta(g, rnd); g.restore();   // as pinturas sao pensadas em 1024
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
/* ruido macio, para nada sair com contorno de vetor */
function ruido(semente) {
  const h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7 + semente) * 43758.5453; return s - Math.floor(s); };
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
  return (x, y) => n(x, y) * 0.55 + n(x * 2.1 + 5, y * 2.1) * 0.3 + n(x * 4.3, y * 4.3 + 9) * 0.15;
}
/* roseta de barista: a espuma branca entra em ondas que se dobram em volta do risco final, e se mistura com o creme do cafe */
const pintaLatte = async (g) => {
  const T = 512, c = document.createElement("canvas"); c.width = c.height = T;
  const q = c.getContext("2d"), d = q.createImageData(T, T), n = ruido(3.7), L = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const respira = folga(), leite = [246, 232, 210], creme = [172, 112, 62], escuro = [112, 60, 25];
  for (let j = 0; j < T; j++) { if (j % 4 === 0) await respira(); for (let i = 0; i < T; i++) {
    let x = (i / T) * 2 - 1, y = (j / T) * 2 - 1; const r = Math.hypot(x, y);
    x += (n(x * 2.2 + 9, y * 2.2) - 0.5) * 0.12; y += (n(x * 2.2, y * 2.2 + 4) - 0.5) * 0.12;       // a mao nunca e exata
    const v = (y + 0.62) / 1.28, ax = Math.abs(x), larg = 0.56 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, v)), 0.72))), 0.62);
    const dentro = L(0.03, -0.03, ax - larg) * (v > 0 && v < 1 ? 1 : 0);
    const onda = Math.sin((y + 0.9 * Math.pow(ax, 0.8) - 0.55 * ax * ax) * 27 + 0.6);              // o risco puxa o meio para baixo: as folhas sobem para a beira
    let b = dentro * L(-0.5, 0.35, onda + 1.5 * L(0.8, 0.97, ax / (larg + 1e-3)) + (n(x * 5, y * 5 + 2) - 0.5) * 0.9);
    const hx = ax / 0.2, hy = (y + 0.56) / 0.17, cor = hx * hx + Math.pow(hy - 0.55 * Math.sqrt(hx), 2);   // coracao no alto
    b = Math.max(b, L(1.15, 0.85, cor));
    b *= 1 - 0.85 * L(0.016, 0.004, ax) * L(-0.5, -0.4, y) * L(0.74, 0.6, y);                         // o risco que puxa tudo
    b *= 0.93 + 0.12 * n(x * 22, y * 22);
    const m = n(x * 6, y * 6), beira = L(0.8, 1, r + (m - 0.5) * 0.1), k = (j * T + i) * 4;
    for (let z = 0; z < 3; z++) { const fundo = (creme[z] * (0.9 + 0.2 * m)) * (1 - beira) + escuro[z] * beira; d.data[k + z] = fundo * (1 - b) + leite[z] * b; }
    d.data[k + 3] = 255;
  } }
  q.putImageData(d, 0, 0); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, 1024, 1024);
  let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  bolhas(g, rnd, 420, 0.78, 0.985, "#e9cfa8", 2.2); bolhas(g, rnd, 260, 0, 0.8, "#f6e9d4", 1.1);
};const pintaCafe = (g, rnd) => {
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
/* verniz escuro com pintas claras e ferrugem, e o relevo de aneis do torno */
async function gres(leve) {
  const respira = folga();
  const T = leve ? 512 : 1024, faz = (fundo) => { const c = document.createElement("canvas"); c.width = c.height = T; const g = c.getContext("2d", { willReadFrequently: leve }); g.scale(T / 1024, T / 1024); g.fillStyle = fundo; g.fillRect(0, 0, 1024, 1024); return [c, g]; };
  const [c, g] = faz("#1b1a16"), [c2, g2] = faz("#808080"); let s = 41; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < (leve ? 0 : 90); i++) { const y = rnd() * 1024, h = 4 + rnd() * 26; g2.globalAlpha = 0.1 + rnd() * 0.12; g2.fillStyle = rnd() > 0.5 ? "#fff" : "#000"; g2.filter = "blur(3px)"; g2.fillRect(-9, y, 1042, h); await respira(); }
  g2.filter = "none";
  for (let i = 0; i < 2600; i++) { if (i % 40 === 0) await respira();
    const x = rnd() * 1024, y = rnd() * 1024, r = 0.5 + Math.pow(rnd(), 5) * 3.2, t = rnd();
    g.globalAlpha = 0.25 + rnd() * 0.5; g.fillStyle = t > 0.55 ? "#8b795e" : t > 0.2 ? "#5d3d26" : "#c4ae8b"; g.beginPath(); g.ellipse(x, y, r, r * (0.7 + rnd() * 0.5), rnd() * 3, 0, 6.283); g.fill();
    if (r > 1.4) { g2.globalAlpha = 0.5; g2.fillStyle = "#555"; g2.beginPath(); g2.arc(x, y, r, 0, 6.283); g2.fill(); }
  }
  const t = new THREE.CanvasTexture(c), t2 = new THREE.CanvasTexture(c2); t.colorSpace = THREE.SRGBColorSpace;
  for (const q of [t, t2]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.repeat.set(3, 1); q.anisotropy = 8; }
  return { cor: t, rel: leve ? null : t2 };
}
export async function xicara(renderer, celular) {
  N = celular ? 512 : 1024;
  /* o verniz (clearcoat) e a parte mais cara do material para placas de celular: la, louca comum com brilho parecido */
  const Louca = celular ? class extends THREE.MeshStandardMaterial {
    constructor({ clearcoat, clearcoatRoughness, ...o }) { super({ ...o, roughness: clearcoat > 0.7 ? Math.min(o.roughness ?? 0.4, 0.24) : o.roughness }); this.clearcoat = 0; }
  } : THREE.MeshPhysicalMaterial;
  const grupo = new THREE.Group();
  const { cor: pinta, rel } = await gres(celular);                               // gres: pintas de ferro e o verniz que nunca fica liso
  const esmalte = new Louca({ color: "#ffffff", map: pinta, roughness: 0.42, bumpMap: rel, bumpScale: 0.5, clearcoat: 0.85, clearcoatRoughness: 0.13, side: THREE.DoubleSide });
  const barro = new THREE.MeshStandardMaterial({ color: "#8d6a4c", roughness: 0.92, bumpMap: rel, bumpScale: 1.2 });
  const creme = new Louca({ color: "#efe9db", roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true, side: THREE.DoubleSide });
  const cobre = new THREE.MeshStandardMaterial({ color: "#d58a58", metalness: 1, roughness: 0.2 });
  const seg = celular ? 80 : 144;

  const fora = [[0.292, 0.07], [0.297, 0.073], [0.3, 0.082], [0.303, 0.09]];
  for (let i = 0; i <= 40; i++) { const y = BASE + ((BOCA - BASE) * i) / 40; fora.push([raio(y), y]); }
  const xic = new THREE.Group(); grupo.add(xic);
  fora.push([raio(BOCA) - 0.002, BOCA + 0.008], [raio(BOCA) - PAREDE * 0.5, BOCA + 0.0125], [raio(BOCA) - PAREDE + 0.002, BOCA + 0.008], [raio(BOCA) - PAREDE, BOCA]);   // beico arredondado
  xic.add(torno(fora, esmalte, seg));
  xic.add(torno([[0, 0.06], [0.2, 0.06], [0.212, 0.04], [0.222, 0.036], [0.268, 0.036], [0.279, 0.041], [0.288, 0.058], [0.2925, 0.071]], barro, seg));   // pe sem verniz: o barro aparece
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
  const borda = new THREE.Mesh(new THREE.TorusGeometry(raio(BOCA) - PAREDE / 2, PAREDE / 2 + 0.0012, 20, seg), cobre);   // filete de cobre, so em cima do beico
  borda.rotation.x = Math.PI / 2; borda.scale.z = 0.8; borda.position.y = BOCA + 0.003; xic.add(borda);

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

  const louca2 = new Louca({ color: "#ffffff", map: pinta, bumpMap: rel, bumpScale: 0.5, vertexColors: true, roughness: 0.52, clearcoat: 0.4, clearcoatRoughness: 0.28, side: THREE.DoubleSide });   // pires acetinado: nao vira espelho
  const perfil = new THREE.SplineCurve([[1.085, 0.152], [1.06, 0.142], [0.96, 0.108], [0.8, 0.078], [0.62, 0.058], [0.5, 0.05], [0.44, 0.049], [0.415, 0.052], [0.395, 0.051], [0.375, 0.04], [0.35, 0.0352], [0.25, 0.035], [0.0, 0.035]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(110);
  const pires = torno([[0, 0.012], [0.3, 0.012], [0.33, 0], [0.4, 0], [0.43, 0.012], [0.62, 0.03], [0.8, 0.052], [0.96, 0.084], [1.06, 0.122], [1.09, 0.138], [1.095, 0.146], [1.092, 0.152], ...perfil.map((q) => [Math.max(0, q.x), q.y])], louca2, seg);   // poco para a xicara, anel em volta e aba que sobe
  {                                                                 // debaixo da xicara quase nao chega luz
    const pos = pires.geometry.attributes.position, cor = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const r = Math.hypot(pos.getX(i), pos.getZ(i)), k = 0.22 + 0.78 * THREE.MathUtils.smoothstep(r, 0.27, 0.66); cor[i * 3] = cor[i * 3 + 1] = cor[i * 3 + 2] = k; }
    pires.geometry.setAttribute("color", new THREE.BufferAttribute(cor, 3));
  }
  grupo.add(pires);
  const fio = new THREE.Mesh(new THREE.TorusGeometry(1.0885, 0.0065, 12, seg), cobre);
  fio.rotation.x = Math.PI / 2; fio.position.y = 0.15; grupo.add(fio);

  /* sombra na pedra */
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 v; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 v; void main() { float d = length(v - vec2(0.12, -0.08)); gl_FragColor = vec4(0.13, 0.12, 0.08, 0.5 * (1.0 - smoothstep(0.6, 1.36, d)) + 0.25 * (1.0 - smoothstep(0.4, 1.1, d))); }",
  }));
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.004; sombra.renderOrder = -1; grupo.add(sombra);

  /* ---------- a bebida ---------- */
  const texturas = [];
  for (const [i, b] of BEBIDAS.entries()) { texturas.push(await tela(b.pinta, 17 + i * 31)); await new Promise((ok) => setTimeout(ok, 24)); }   // uma por vez: a rolagem nao trava
  const u = { uT: { value: 0 }, uOnda: { value: 0 }, uArte: { value: 1 } };
  const mBebida = new Louca({ map: texturas[0], roughness: 0.1, clearcoat: 0.6, clearcoatRoughness: 0.12, envMapIntensity: 0.22 });
  mBebida.onBeforeCompile = (sh) => {                               // aneis saindo de onde o fio cai
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position.xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vP; uniform float uT, uOnda, uArte;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        if (uArte < 1.0) {                                           // latte: primeiro o creme liso; o desenho nasce enquanto o leite cai
          vec2 qA = vMapUv * 2.0 - 1.0; float bA = length(qA), fA = qA.y + 0.07 * sin(qA.x * 7.0) + 0.04 * sin(qA.x * 17.0 + 2.0);
          vec3 cA = diffuse * vec3(0.43, 0.165, 0.05) * (0.94 + 0.06 * sin(qA.x * 9.0 + 3.0 * sin(qA.y * 5.0)));
          diffuseColor.rgb = mix(cA, diffuseColor.rgb, max(smoothstep(0.78, 0.9, bA), smoothstep(0.0, 0.22, fA - 1.25 + uArte * 2.5)));
        }`)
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
  const jorro = new THREE.Mesh(gFio, mFio); jorro.position.x = 0.1; jorro.userData.semSombra = true; disco.userData.semSombra = true; xic.add(jorro);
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
    jorro.position.y = baixo; jorro.scale.set(0.024, Math.max(0.01, alto - baixo), 0.024);
    u.uArte.value = i === 2 ? suave(k, 0.26, 0.6) : 1;
    u.uOnda.value = 0.012 + (b.aspero < 0.3 ? 0.2 : 0.5) * suave(k, 0.09, 0.14) * (1 - suave(k, 0.52, 0.8));
  };
  sirva(0);
  grupo.userData.altura = BOCA;
  return { grupo, tom: THREE.NeutralToneMapping, exposicao: 1.0, ambiente: 0.95, recorte: 0.22, reflexoProprio: [mBebida], sirva, texturas, anima: (t) => { u.uT.value = t; } };
}
