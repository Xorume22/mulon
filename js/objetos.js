/* Mulon - os objetos do portfolio. Cada um vem do seu projeto, com os materiais de la:
   prato (Casa Cobre: luz assada no Blender), bolsa (desgaste por parte), banco (73 pecas que se montam)
   e Velura (aparelho, materiais do proprio GLB). Cada carregador devolve um grupo centrado e com tamanho
   parecido (raio ~1), o tone mapping que o objeto espera e o que da para animar nele. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const BASE = "assets/";
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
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

/* relevo miudo que se repete (grao, martelado, casca de laranja): desenhado no codigo, nao baixa nada.
   celulas por azulejo e a altura de cada ponto a partir das duas sementes mais proximas (a, b) */
const prontos = new Map();
function relevo(nome, C, altura, vezes = 1, N = 256, semente = 11) {
  if (prontos.has(nome)) return prontos.get(nome);
  const c = document.createElement("canvas"); c.width = c.height = N;
  const g = c.getContext("2d"), d = g.createImageData(N, N);
  let s = semente; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const px = Array.from({ length: C * C }, () => [rnd(), rnd(), rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * C, v = (y / N) * C, i = Math.floor(u), j = Math.floor(v);
    let a = 9, b = 9, h = 0;
    for (let m = -1; m <= 1; m++) for (let n = -1; n <= 1; n++) {
      const q = px[((j + m + C) % C) * C + ((i + n + C) % C)], r = Math.hypot(i + n + q[0] - u, j + m + q[1] - v);
      if (r < a) { b = a; a = r; h = q[2]; } else if (r < b) b = r;
    }
    const k = (y * N + x) * 4;
    d.data[k] = d.data[k + 1] = d.data[k + 2] = 255 * Math.min(1, Math.max(0, altura(a, b, h))); d.data[k + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(vezes, vezes); t.anisotropy = 8;
  prontos.set(nome, t);
  return t;
}
const couro = (nome, vezes, C = 26) => relevo(nome, C, (a, b) => (b - a) * 2.6, vezes);        // vinco escuro entre as celulas
/* cada batida do martelo e uma bacia rasa. Vira mapa de normais: ao contrario do bump, fica igual em qualquer tamanho de tela (e nos quadros do celular) */
function martelado() {
  const t = relevo("martelo", 7, (a) => a * a * 0.9, 1, 512, 23), c = t.image, N = c.width, g = c.getContext("2d");
  if (t.userData.normal) return t;
  const h = g.getImageData(0, 0, N, N).data, d = g.createImageData(N, N), H = (x, y) => h[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = (H(x - 2, y) - H(x + 2, y)) * 11, b = (H(x, y + 2) - H(x, y - 2)) * 11, m = Math.hypot(a, b, 1), k = (y * N + x) * 4;
    d.data[k] = (a / m * 0.5 + 0.5) * 255; d.data[k + 1] = (b / m * 0.5 + 0.5) * 255; d.data[k + 2] = (1 / m * 0.5 + 0.5) * 255; d.data[k + 3] = 255;
  }
  g.putImageData(d, 0, 0); t.needsUpdate = true; t.userData.normal = true;
  return t;
}
const pintura = () => relevo("po", 40, (a) => 1 - a * a * 1.4, 1, 256, 5);                     // pintura a po: casca de laranja

/* compensado: veios compridos e tortos, claros e escuros */
function madeira() {
  if (prontos.has("madeira")) return prontos.get("madeira");
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  let s = 19; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#a07a4e"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 210; i++) {
    const y = rnd() * 256, a = 2 + rnd() * 5, f = (1 + Math.floor(rnd() * 2)) * Math.PI * 2 / 512, d = rnd() * 6.28;
    g.globalAlpha = 0.08 + rnd() * 0.24; g.strokeStyle = rnd() > 0.42 ? "#6b4524" : "#c9a373"; g.lineWidth = 0.6 + rnd() * rnd() * 5;
    g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + a * Math.sin(x * f + d)); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.25, 0.5); t.anisotropy = 8;
  prontos.set("madeira", t); return t;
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
  /* comida: a cor e a luz vem assadas do Blender; ao vivo fica so o brilho, que anda com a camera (molho e limao molhados, empanado quase seco) */
  const assado = (luz, normal, rugoso, brilho) => celular ? new THREE.MeshBasicMaterial({ map: luz, toneMapped: false, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: luz, normalMap: normal, roughness: rugoso, envMapIntensity: brilho, toneMapped: false, side: THREE.DoubleSide });
  const COMIDA = { comida_arroz: ["arroz", 0.3, 0.32, true], comida_camaroes: ["camaroes", 0.5, 0.3, true], comida_extras: ["extras", 0.26, 0.4, false] }, molhados = [];
  const tarefas = [];
  cena.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.name;
    if (/_casco$/.test(n)) o.material = new THREE.MeshStandardMaterial({ color: 0xec8f62, metalness: 1, roughness: 0.2, normalMap: o.geometry.attributes.uv ? martelado() : null, normalScale: new THREE.Vector2(0.75, 0.75), side: THREE.DoubleSide });
    else if (/_alca$/.test(n)) o.material = new THREE.MeshStandardMaterial({ color: 0xd9a561, metalness: 1, roughness: 0.3 });       // latao fundido
    else if (/_aco$/.test(n)) tarefas.push(tex(`${BASE}prato/${n}-ao.webp`, false).then((ao) => (o.material = metal(0xa9a7a4, 0.34, ao, 0.55))));
    else if (COMIDA[n]) {
      const [arq, rugoso, brilho, relevo] = COMIDA[n];
      tarefas.push(Promise.all([tex(`${BASE}prato/cor-${arq}${q}.webp`, true), relevo && !celular ? tex(`${BASE}prato/nor-${arq}.webp`, false) : null]).then(([c, r]) => molhados.push(o.material = assado(c, r, rugoso, brilho))));
    }
  });
  await Promise.all(tarefas);
  return { grupo: normaliza(cena, 1.05), reflexoProprio: molhados, tom: THREE.AgXToneMapping, exposicao: Math.pow(2, -0.5), olhar: 0.18, distancia: 3.1, elevacao: 0.62 };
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
export async function bolsa(renderer, celular, fraca = false) {
  const r = celular ? 1024 : 2048;
  const [g, nova, gasta, asp] = await Promise.all([
    gltf.loadAsync(BASE + `bolsa/bolsa${celular ? "-m" : ""}.glb`),
    tex(`${BASE}bolsa/cor-restaurada-${r}.webp`, true),
    tex(`${BASE}bolsa/cor-gasta-${r}.webp`, true),
    tex(`${BASE}bolsa/aspereza-${r}.webp`, false),
  ]);
  const desgaste = {};
  for (const k of GRUPOS_BOLSA) desgaste[k] = { value: 0 };
  const uFrente = { value: 99 };   // x da frente da restauracao: a direita dela, a bolsa ainda esta gasta
  const grao = fraca ? null : couro("bolsa", 21);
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
        .replace("#include <roughnessmap_fragment>", "vec2 mAsp = texture2D(tAsp, vMapUv).rg; float roughnessFactor = mix(mAsp.r, mAsp.g, gasto); if (uMetal < 0.5) roughnessFactor = max(roughnessFactor, 0.5);")
        .replace("#include <aomap_fragment>", "float aoB = mix(1.0, texture2D(tAsp, vMapUv).b, 0.85); reflectedLight.indirectDiffuse *= aoB; reflectedLight.indirectSpecular *= aoB; reflectedLight.directDiffuse *= mix(1.0, aoB, 0.35);")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = uMetal * mix(1.0, 0.55, gasto);");
    };
    m.customProgramCacheKey = () => "mulon-bolsa-v3-" + chave;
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

/* ---------- banco de academia: 73 pecas modeladas em medida real (blender/modelos/banco.py) ---------- */
/* montagem (Ato IV): ordem de oficina. [pecas, quando comeca (0 a 1), para onde o grupo sai] */
const OFICINA = [
  [/^(Longarina|Solda_suporte_longarina)/, 0.0, [0, 0.3, 0]],
  [/(Perna_frente|Pe_frente|Solda_perna_f|Parafuso_f)/, 0.08, [-0.16, -0.22, 0.36]],
  [/(Perna_tras|Pe_tras|Solda_perna_t|Parafuso_t)/, 0.18, [0.36, -0.14, 0.2]],
  [/(Travessa|Solda_travessa)/, 0.3, [0.14, -0.2, 0.62]],
  [/(Coluna|Tampa_coluna|Suporte|Escora|escora|Pino|Solda_suporte|Braco|Solda_braco)/, 0.4, [-0.4, 0.14, -0.1]],
  [/(Eixo_baixo|Rolo_baixo|Tampa_rolo_baixo|Tampa_anel_baixo)/, 0.54, [-0.52, -0.2, 0.24]],
  [/(Eixo_alto|Rolo_alto|Tampa_rolo_alto|Tampa_anel_alto)/, 0.62, [-0.36, 0.46, 0]],
  [/(Estofado|estofado|Parafuso_aba)/, 0.74, [0.14, 0.56, 0]],
];
/* cada peca ainda se solta do seu grupo: [pecas, deslocamento (z segue o lado _d/_e), atraso dentro do grupo] */
const SOLTA = [
  [/sapata/, [0, -0.15, 0.06], 0.05], [/^Parafuso/, [0, 0.07, 0.17], 0.08], [/^Solda/, [0, 0.05, 0], 0.03],
  [/^Tampa_rolo/, [0, 0, 0.36], 0.08], [/^Tampa_anel/, [0, 0, 0.07], 0.02], [/^Rolo/, [0, 0, 0.19], 0.05], [/^Tampa_coluna/, [0, 0.17, 0], 0.07],
  [/^Pino_manopla/, [-0.28, 0, 0], 0.08], [/^Pino/, [-0.16, 0, 0], 0.06], [/_chapa_/, [0, 0, 0.12], 0.04],
  [/^Escora/, [0.12, -0.12, 0], 0.03], [/^Braco/, [-0.12, -0.06, 0], 0.03], [/^Pe_/, [0, -0.1, 0], 0.02],
  [/^Base_estofado/, [0, -0.1, 0], 0], [/^Vivo/, [0, 0.13, 0], 0.07], [/^Estofado/, [0, 0, 0], 0.03],
];
export async function banco(renderer, celular, cores = {}) {
  const [g, ao] = await Promise.all([gltf.loadAsync(BASE + `banco/banco${celular ? "-m" : ""}.glb`), tex(BASE + "banco/ao.webp", false)]);
  ao.channel = 1;                                                  // a sombra de encosto usa o segundo mapa; o grao, o primeiro (1 unidade = 10 cm)
  const M = (o) => new THREE.MeshStandardMaterial({ aoMap: ao, aoMapIntensity: 1, ...o });
  const V = (o) => (celular ? M({ ...o, clearcoat: undefined, clearcoatRoughness: undefined }) : new THREE.MeshPhysicalMaterial({ aoMap: ao, ...o }));
  const pele = { color: cores.estofado || "#8a4a26", roughness: 0.5, bumpMap: couro("banco", 3, 24), bumpScale: 0.9 };
  const mats = {
    Quadro: V({ color: cores.estrutura || "#8d9094", metalness: 0.35, roughness: 0.46, bumpMap: pintura(), bumpScale: 0.35, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    Estofado: M(pele), Rolo: M({ ...pele, roughness: 0.56 }), Linha: M({ color: "#e3cfae", roughness: 0.8 }),
    Aco: M({ color: "#c9cbcc", metalness: 1, roughness: 0.28 }), Plastico: M({ color: "#26272a", roughness: 0.42 }),
    Borracha: M({ color: "#1d1d1e", roughness: 0.82 }), Base: M({ color: "#c2a98c", map: madeira(), roughness: 0.7 }),
  };
  const cena = g.scene;
  cena.traverse((o) => { if (o.isMesh) o.material = mats[o.material.name.replace(/\.\d+$/, "")] || mats.Aco; });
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
  return { grupo: normaliza(cena, 1.0), tom: THREE.NeutralToneMapping, exposicao: 1.0, olhar: 0.3, distancia: 3.0, elevacao: 0.45, movel: true, monta, total: oficina.length };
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
      const m = (o.material = o.material.clone()), n = m.name;
      if (/ABS/.test(n)) { m.metalness = 0; m.roughness = /rola/.test(n) ? 0.36 : 0.4; m.clearcoat = celular ? 0 : 0.45; m.clearcoatRoughness = 0.22; }   // plastico injetado com verniz fino
      else if (/Aço/.test(n)) { m.metalness = 1; m.roughness = 0.26; m.clearcoat = 0; }
      else if (/Metal/.test(n)) { m.metalness = 1; m.roughness = 0.2; m.clearcoat = 0; }
      else if (/Visor/.test(n)) { m.roughness = 0.08; m.metalness = 0.5; }
      else if (/LED/.test(n)) { m.emissive = new THREE.Color("#fff1d8"); m.emissiveIntensity = 0.9; }
    }
  });
  const grupo = normaliza(cena, 0.9);
  return { grupo, tom: THREE.ACESFilmicToneMapping, exposicao: 1.05, olhar: 0.45, distancia: 4.6, elevacao: 0.22 };
}

export const CARREGA = { prato, bolsa, banco, velura };
