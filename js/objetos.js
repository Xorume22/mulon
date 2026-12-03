/* Mulon - os objetos do portfolio. Cada um vem do seu projeto, com os materiais de la:
   prato (Casa Cobre: luz assada no Blender), bolsa (desgaste por parte), banco (44 pecas, vista explodida)
   e Velura (aparelho, materiais do proprio GLB). Cada carregador devolve um grupo centrado e com tamanho
   parecido (raio ~1), o tone mapping que o objeto espera e o que da para animar nele. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const BASE = "assets/";
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let ktx = null;
/* a imagem e decodificada fora da linha principal (ImageBitmap): mandar para a placa deixa de travar a rolagem */
const bitLoader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" });
function tex(url, srgb) {
  return bitLoader.loadAsync(url).then((img) => {
    const t = new THREE.Texture(img);
    t.flipY = false; t.needsUpdate = true;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 4;
    return t;
  });
}

/* centra o modelo e o leva para raio ~1, com a base em y = 0 */
function normaliza(obj, raio = 1) {
  const box = new THREE.Box3().setFromObject(obj);
  const esf = box.getBoundingSphere(new THREE.Sphere());
  const k = raio / esf.radius;
  const g = new THREE.Group();
  obj.position.sub(new THREE.Vector3(esf.center.x, box.min.y, esf.center.z));
  g.add(obj);
  g.scale.setScalar(k);
  g.userData.altura = (box.max.y - box.min.y) * k;
  return g;
}

/* ---------- prato da Casa Cobre: camaroes empanados na panela de cobre ---------- */
export async function prato(renderer, celular) {
  const q = celular ? "-m" : "";
  const g = await gltf.loadAsync(BASE + `prato/heroi${q}.glb`);
  const cena = g.scene;
  const metal = (cor, r, ao, e) => new THREE.MeshStandardMaterial({ color: cor, metalness: 1, roughness: r, aoMap: ao, aoMapIntensity: 0.7, envMapIntensity: e, side: THREE.DoubleSide });
  const assado = (luz) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: luz, roughness: 0.5, envMapIntensity: 0.12, toneMapped: false });
  const tarefas = [];
  cena.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.name;
    if (/_cobre$/.test(n)) tarefas.push(tex(`${BASE}prato/${n}-ao.webp`, false).then((ao) => (o.material = metal(0xe0906a, 0.22, ao, 0.9))));
    else if (/_aco$/.test(n)) tarefas.push(tex(`${BASE}prato/${n}-ao.webp`, false).then((ao) => (o.material = metal(0xa9a7a4, 0.34, ao, 0.55))));
    else tarefas.push(tex(`${BASE}prato/${n}-cor${q}.webp`, true).then((t) => (o.material = assado(t))).catch(() => {}));
  });
  await Promise.all(tarefas);
  return { grupo: normaliza(cena, 1.05), tom: THREE.AgXToneMapping, exposicao: Math.pow(2, -0.5), olhar: 0.18, distancia: 3.1, elevacao: 0.62 };
}

/* ---------- bolsa: duas cores (gasta e restaurada) e o desgaste de cada parte ---------- */
const GRUPOS_BOLSA = ["alcas", "vivo", "ziper", "corpo", "metais"];
function grupoDaPeca(n) {
  if (/^(alca|passador|costura_alca)/.test(n)) return "alcas";
  if (/^vivo/.test(n)) return "vivo";
  if (/^(ziper|puxador)/.test(n)) return "ziper";
  if (/^(argola|pe_|mosquetao)/.test(n)) return "metais";
  return "corpo";
}
/* grao do couro: celulas pequenas e irregulares, num azulejo que se repete (feito no codigo, nao baixa nada) */
function graoDeCouro() {
  const N = 256, C = 26, c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d"), d = g.createImageData(N, N);
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const px = Array.from({ length: C * C }, () => [rnd(), rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * C, v = (y / N) * C, i = Math.floor(u), j = Math.floor(v);
    let a = 9, b = 9;
    for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) {
      const q = px[((j + m + C) % C) * C + ((i + n + C) % C)], r = Math.hypot(i + n + q[0] - u, j + m + q[1] - v);
      if (r < a) { b = a; a = r; } else if (r < b) b = r;
    }
    const k = (y * N + x) * 4, h = 255 * Math.min(1, (b - a) * 2.6);      // vinco escuro entre as celulas
    d.data[k] = d.data[k + 1] = d.data[k + 2] = h; d.data[k + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(21, 21); t.anisotropy = 8;
  return t;
}
export async function bolsa(renderer, celular, fraca = false) {
  const r = celular ? 1024 : 2048;
  const [g, nova, gasta, asp] = await Promise.all([
    gltf.loadAsync(BASE + "bolsa/bolsa.glb"),
    tex(`${BASE}bolsa/cor-restaurada-${r}.webp`, true),
    tex(`${BASE}bolsa/cor-gasta-${r}.webp`, true),
    tex(`${BASE}bolsa/aspereza-${r}.webp`, false),
  ]);
  const desgaste = {};
  for (const k of GRUPOS_BOLSA) desgaste[k] = { value: 0 };
  const uFrente = { value: 99 };   // x da frente da restauracao: a direita dela, a bolsa ainda esta gasta
  const grao = fraca ? null : graoDeCouro();
  const cache = new Map();
  const material = (grupo, metal) => {
    const chave = grupo + metal;
    if (cache.has(chave)) return cache.get(chave);
    const m = new THREE.MeshStandardMaterial({ map: nova, metalness: metal ? 1 : 0, roughness: 1, envMapIntensity: metal ? 1.4 : 0.7, bumpMap: metal || fraca ? null : grao, bumpScale: 0.26 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tGasta: { value: gasta }, tAsp: { value: asp }, uGasto: desgaste[grupo], uMetal: { value: metal ? 1 : 0 }, uFrente });
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vX;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvX = (modelMatrix * vec4(transformed, 1.0)).x;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D tGasta; uniform sampler2D tAsp; uniform float uGasto, uMetal, uFrente; varying float vX;")
        .replace("#include <map_fragment>", `vec4 cGasta = texture2D(tGasta, vMapUv);
          cGasta.rgb = mix(cGasta.rgb, vec3(dot(cGasta.rgb, vec3(0.3, 0.6, 0.1))), 0.35) * 0.72;          // couro velho: mais cinza e escuro
          float dFrente = vX - uFrente + (texture2D(tAsp, vMapUv).g - 0.5) * 0.1;                           // a borda segue as manchas
          float gasto = max(uGasto, smoothstep(-0.03, 0.03, dFrente));
          diffuseColor *= mix(texture2D(map, vMapUv), cGasta, gasto);`)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += (vec3(1.0, 0.45, 0.18) * exp(-dFrente * dFrente * 9000.0) + vec3(0.35, 0.11, 0.03) * exp(-dFrente * dFrente * 350.0));")
        .replace("#include <roughnessmap_fragment>", "vec2 mAsp = texture2D(tAsp, vMapUv).rg; float roughnessFactor = mix(mAsp.r, mAsp.g, gasto); if (uMetal < 0.5) roughnessFactor = max(roughnessFactor, 0.58);")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = uMetal * mix(1.0, 0.55, gasto);");
    };
    m.customProgramCacheKey = () => "mulon-bolsa-v2-" + chave;
    cache.set(chave, m);
    return m;
  };
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.material = material(grupoDaPeca(o.name), /^(argola|pe_|mosquetao|ziper_dentes)/.test(o.name) || o.name === "puxador" ? 1 : 0);
  });
  /* 0 = restaurada, 1 = gasta; cada parte se restaura numa faixa do progresso, em ordem */
  const restaura = (p) => GRUPOS_BOLSA.forEach((k, i) => (desgaste[k].value = 1 - THREE.MathUtils.smoothstep(p, i * 0.16, i * 0.16 + 0.36)));
  restaura(1);
  return { grupo: normaliza(g.scene, 1.0), tom: THREE.NeutralToneMapping, exposicao: 1.0, olhar: 0.4, distancia: 3.0, elevacao: 0.35, restaura, frente: (x) => (uFrente.value = x), texturas: [gasta, asp] };
}

/* ---------- banco de academia: 44 pecas, cada grupo sai numa direcao na vista explodida ---------- */
const EXPLODE = [
  [/^(Estofado|Base_estofado|Vivo)/, [0.05, 0.4, 0.0], [0, 0, 0.12], 0.15],
  [/^Longarina/, [0.0, 0.17, 0.0], [0, 0, 0], 0.1],
  [/(Perna_frente|Pe_frente|Solda_perna_f|Parafuso_f)/, [-0.1, -0.02, 0.34], [0, 0.25, 0], 0.04],
  [/(Perna_tras|Pe_tras|Solda_perna_t|Parafuso_t)/, [0.26, -0.02, 0.3], [0, -0.25, 0], 0.08],
  [/(Travessa|Solda_travessa)/, [0.05, -0.03, 0.52], [0, 0, 0], 0.06],
  [/(Coluna|Tampa_coluna|Suporte|Escora|Chapa|Pino|Solda_suporte|Braco|Solda_braco)/, [-0.34, 0.1, -0.06], [0, 0, -0.1], 0.1],
  [/(Eixo_alto|Rolo_alto|Tampa_rolo_alto)/, [-0.44, 0.36, 0.0], [0, 0, 0.2], 0.18],
  [/(Eixo_baixo|Rolo_baixo|Tampa_rolo_baixo)/, [-0.56, -0.02, 0.26], [0, 0, -0.2], 0.12],
];
/* montagem (Ato IV): ordem de oficina. [pecas, quando comeca (0 a 1), para onde o grupo sai] */
const OFICINA = [
  [/^Longarina/, 0.0, [0, 0.3, 0]],
  [/(Perna_frente|Pe_frente|Solda_perna_f|Parafuso_f)/, 0.08, [-0.16, -0.22, 0.36]],
  [/(Perna_tras|Pe_tras|Solda_perna_t|Parafuso_t)/, 0.18, [0.36, -0.14, 0.2]],
  [/(Travessa|Solda_travessa)/, 0.3, [0.14, -0.2, 0.62]],
  [/(Coluna|Tampa_coluna|Suporte|Escora|Chapa|Pino|Solda_suporte|Braco|Solda_braco)/, 0.4, [-0.4, 0.14, -0.1]],
  [/(Eixo_baixo|Rolo_baixo|Tampa_rolo_baixo)/, 0.54, [-0.52, -0.2, 0.24]],
  [/(Eixo_alto|Rolo_alto|Tampa_rolo_alto)/, 0.62, [-0.36, 0.46, 0]],
  [/(Estofado|estofado)/, 0.74, [0.14, 0.56, 0]],
];
/* cada peca ainda se solta do seu grupo: [pecas, deslocamento (z segue o lado _d/_e), atraso dentro do grupo] */
const SOLTA = [
  [/sapata/, [0, -0.15, 0.06], 0.05], [/^Parafuso/, [0, 0.07, 0.17], 0.08], [/^Solda/, [0, 0.05, 0], 0.03],
  [/^Tampa_rolo/, [0, 0, 0.36], 0.08], [/^Rolo/, [0, 0, 0.19], 0.04], [/^Tampa_coluna/, [0, 0.17, 0], 0.07],
  [/^Pino_manopla/, [-0.28, 0, 0], 0.08], [/^Pino/, [-0.16, 0, 0], 0.06], [/^Chapa/, [0, 0, 0.17], 0.05],
  [/^Escora/, [0.12, -0.12, 0], 0.03], [/^Braco/, [-0.12, -0.06, 0], 0.03], [/^Pe_/, [0, -0.1, 0], 0.02],
  [/^Base_estofado/, [0, -0.1, 0], 0], [/^Vivo/, [0, 0.13, 0], 0.07], [/^Estofado/, [0, 0, 0], 0.03],
];
export async function banco(renderer, celular, cores = {}) {
  if (!ktx) ktx = new KTX2Loader().setTranscoderPath("js/vendor/three/basis/").detectSupport(renderer);
  const [g, base, orm] = await Promise.all([gltf.loadAsync(BASE + "banco/banco.glb"), ktx.loadAsync(BASE + "banco/tex/base_novo.ktx2"), ktx.loadAsync(BASE + "banco/tex/orm_novo.ktx2")]);
  /* a textura "novo" e clara (0,64 em linear): a cor da pintura vem por cima, como no site (estrutura e estofado) */
  const novo = (hex) => new THREE.MeshStandardMaterial({ map: base, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, color: new THREE.Color(hex).multiplyScalar(1 / 0.64) });
  const mats = { frame: novo(cores.estrutura || "#b9bfc4"), pad: novo(cores.estofado || "#1c1d1f"), outro: novo("#a3a3a3") };
  mats.outro.color.setRGB(1, 1, 1);
  const cena = g.scene;
  cena.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name;
    o.material = n === "Quadro" ? mats.frame : n === "Estofado" || n === "Rolo" ? mats.pad : mats.outro;
  });
  const pecas = cena.children.map((o) => {
    const e = EXPLODE.find((x) => x[0].test(o.name));
    const [off, rot, atraso] = e ? [e[1], e[2], e[3]] : [[0, 0.1, 0], [0, 0, 0], 0.1];
    return { o, casa: o.position.clone(), r0: o.rotation.clone(), off: new THREE.Vector3(...off), rot, atraso };
  });
  /* 0 = montado, 1 = explodido; cada grupo sai com um pequeno atraso */
  const explode = (p) => {
    for (const q of pecas) {
      const k = THREE.MathUtils.smoothstep(p, q.atraso, q.atraso + 0.7);
      q.o.position.copy(q.casa).addScaledVector(q.off, k);
      q.o.rotation.set(q.r0.x + q.rot[0] * k, q.r0.y + q.rot[1] * k, q.r0.z + q.rot[2] * k);
    }
  };
  const DURA = 0.17;
  const oficina = cena.children.map((o, i) => {
    const g = OFICINA.find((x) => x[0].test(o.name)), s = SOLTA.find((x) => x[0].test(o.name)) || [0, [0, 0, 0], 0];
    const lado = /_e$/.test(o.name) ? 1 : /_d$/.test(o.name) ? -1 : 1, t = (j) => Math.sin(i * 12.9898 + j * 78.233);   // giro proprio de cada peca
    return { o, casa: o.position.clone(), r0: o.rotation.clone(), t0: Math.min(g[1] + s[2], 1 - DURA),
      off: new THREE.Vector3(g[2][0] + s[1][0], g[2][1] + s[1][1], g[2][2] + s[1][2] * lado), gira: [t(1) * 0.28, t(2) * 0.28, t(3) * 0.22] };
  });
  /* 0 = tudo solto, 1 = montado; devolve quantas pecas ja estao no lugar */
  const monta = (p) => {
    let prontas = 0;
    for (const q of oficina) {
      const x = THREE.MathUtils.clamp((p - q.t0) / DURA, 0, 1), k = 1 - x * x * (3 - 2 * x);
      if (x === 1) prontas++;
      q.o.position.copy(q.casa).addScaledVector(q.off, k);
      q.o.rotation.set(q.r0.x + q.gira[0] * k, q.r0.y + q.gira[1] * k, q.r0.z + q.gira[2] * k);
    }
    return prontas;
  };
  return { grupo: normaliza(cena, 1.0), tom: THREE.NeutralToneMapping, exposicao: 1.0, olhar: 0.3, distancia: 3.0, elevacao: 0.45, explode, monta, total: oficina.length };
}

/* ---------- Velura: o aparelho com as duas cabecas (materiais do GLB) ---------- */
export async function velura(renderer, celular) {
  const g = await gltf.loadAsync(BASE + `velura/velura${celular ? "-m" : ""}.glb`);
  const cena = g.scene;
  const soltas = [];
  cena.traverse((o) => { if (/^Cube/.test(o.name)) soltas.push(o); }); // peca solta do arquivo de trabalho
  soltas.forEach((o) => o.parent && o.parent.remove(o));
  cena.traverse((o) => {
    if (o.isMesh && o.material) {
      o.material = o.material.clone();
      if (o.material.envMapIntensity !== undefined) o.material.envMapIntensity = 0.9;
    }
  });
  const grupo = normaliza(cena, 1.0);
  return { grupo, tom: THREE.ACESFilmicToneMapping, exposicao: 1.05, olhar: 0.45, distancia: 4.6, elevacao: 0.22 };
}

export const CARREGA = { prato, bolsa, banco, velura };
