/* Mulon - a camada 3D unica (um canvas fixo atras do texto). Como no documento de direcao:
   - niveis de aparelho: 0 = sem WebGL (imagens paradas), 1 = sem placa de video ou celular fraco, 2 = celular, 3 = computador;
   - so desenha quando algo muda (rolagem, tamanho da tela, modelo carregado): sem loop gastando processador;
   - cada modelo carrega so quando o ato dele se aproxima, e so o ato ativo fica na cena. */
import * as THREE from "three";

/* estudio proprio para os reflexos: sala escura, uma caixa de luz grande e macia em cima, tiras altas dos lados e um rebatedor quente.
   Cantos definidos no reflexo e o que faz metal e verniz parecerem de verdade (a sala pronta do three so deixa tudo lavado) */
function estudio() {
  const s = new THREE.Scene(), sala = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: "varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec3 v; void main() { float y = v.y * 0.5 + 0.5; gl_FragColor = vec4(mix(vec3(0.20, 0.17, 0.145), vec3(0.42, 0.42, 0.44), smoothstep(0.1, 0.95, y)), 1.0); }",
  }));
  s.add(sala);
  const luz = (x, y, z, w, h, f, cor = 0xffffff) => {          // painel com o meio mais claro que a beira, como um difusor
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { c: { value: new THREE.Color(cor).multiplyScalar(f) } },
      vertexShader: "varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec2 v; uniform vec3 c; void main() { vec2 b = smoothstep(vec2(1.0), vec2(0.86), abs(v)); gl_FragColor = vec4(c * (1.0 - 0.45 * dot(v, v) * 0.5), b.x * b.y); }" }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  luz(-3.5, 6.5, 2.5, 6, 4, 9, 0xfff4e6);                      // caixa grande
  luz(-7, 1.6, 2.2, 1.5, 6, 8, 0xffffff); luz(7, 2, 1, 1.1, 6.5, 10, 0xffe2c6);   // tiras dos lados
  luz(4.5, 3, -6.5, 3.4, 4, 7, 0xffd3ae); luz(-4.5, 2.4, -6.8, 1.2, 6, 8, 0xf2f6ff);   // contraluz
  luz(1.5, -2.6, 8, 8, 1.4, 1.8, 0xffe9d4); luz(3, -0.9, 8, 0.8, 4.4, 8, 0xfff0e0); luz(-2.6, -0.9, 8, 0.6, 4.4, 6, 0xfff6ec); luz(-7.5, -2.2, -1, 5, 1.6, 2, 0xffe0c4); luz(6.5, -2, 4, 4, 1.4, 1.6, 0xffe0c4);                    // rebatedor baixo, de frente
  return s;
}

/* placa de video de entrada (medida antes num Mali-G52): comeca ja com menos nitidez e materiais simples */
export function placaFraca() {
  const p = new URLSearchParams(location.search).get("fraca");
  if (p !== null) return p === "1";
  return /Mali-(G5[0-7]|G3\d|G6[0-8]|T\d|4)|Adreno \(TM\) (3\d\d|4\d\d|5\d\d|6[01]\d)\b|PowerVR|Xclipse 5[0-3]0/i.test(nomePlaca) || (navigator.deviceMemory || 8) <= 3;
}
let nomePlaca = "";
export function nivelDoAparelho() {
  const forcado = new URLSearchParams(location.search).get("nivel");
  let gl = null;
  try { gl = document.createElement("canvas").getContext("webgl2"); } catch (e) { /* sem webgl */ }
  if (!gl) return forcado !== null ? +forcado : 0;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const placa = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  nomePlaca = placa;
  const perde = gl.getExtension("WEBGL_lose_context"); if (perde) perde.loseContext();   // este canvas era so para perguntar
  if (forcado !== null) return +forcado;
  if (/SwiftShader|Basic Render|llvmpipe|Software/i.test(placa)) return 1;
  const celular = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  return celular ? 2 : 3;
}

export function criaCena3d(canvas, nivel) {
  const leve = { fraca: nivel <= 1 || (nivel === 2 && placaFraca()) };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: nivel >= 2, alpha: true, powerPreference: "high-performance" });
  let nitidez = nivel === 1 ? 0.5 : nivel === 2 ? Math.min(devicePixelRatio || 1, leve.fraca ? 1.1 : 1.5) : Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(nitidez);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const cena = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  cena.environment = pm.fromScene(estudio(), 0.012, 0.1, 100, { size: nivel <= 1 ? 128 : nivel === 2 ? 256 : 512 })   /* sem placa de video, 512 levava 4,6 s */.texture;
  cena.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
  const chave = new THREE.DirectionalLight(0xfff1e2, 1.6); chave.position.set(-3, 4, 3); cena.add(chave);
  /* sombra de uma peca na outra: no computador e nos quadros do celular. So e refeita quando o ato muda ou tem peca andando */
  const comSombra = nivel >= 3;
  if (comSombra) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
    chave.castShadow = true; chave.shadow.mapSize.set(2048, 2048); chave.shadow.radius = 3.5; chave.shadow.bias = -0.0004; chave.shadow.normalBias = 0.012;
    const sc = chave.shadow.camera; sc.left = sc.bottom = -1.45; sc.right = sc.top = 1.45; sc.near = 1; sc.far = 10; chave.target.position.set(0, 0.55, 0); cena.add(chave.target);
  }
  let sombraDe = null;
  const sombreia = (a) => { if (comSombra && (a.extra.movel || sombraDe !== a)) { renderer.shadowMap.needsUpdate = true; sombraDe = a; } };
  const recorte = new THREE.DirectionalLight(0xffd2b0, 1.2); recorte.position.set(3, 2.5, -3); cena.add(recorte);

  const atos = new Map();      // id -> { carregar, aplicar, grupo, extra, p, fora, visivel }
  const parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let pedido = false, relogio = 0, W = 1, H = 1;
  renderer.autoClear = false;

  function tamanho() {
    const w = canvas.clientWidth, h = canvas.clientHeight;       // altura "svh": nao muda quando a barra do navegador do celular some
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    renderer.setSize(W, H, false); camera.aspect = W / H;
    if (W < H) camera.setViewOffset(W, H, 0, -H * 0.06, W, H); else camera.clearViewOffset();   // em pe: objeto um pouco mais embaixo, longe dos textos
    camera.updateProjectionMatrix(); pede();
  }
  addEventListener("resize", tamanho); tamanho();

  /* um quadro: cada ato visivel e desenhado na faixa da tela que a secao dele ocupa (na passagem, dois) */
  /* se a rolagem estiver pesada, baixa a nitidez um degrau por vez (nunca sobe: ficar trocando pisca) */
  const tempos = []; let antes = 0, ultimo = 0, medindo = false;
  const PISO = nivel === 1 ? 0.5 : nivel === 2 ? 0.75 : 1;
  function mede(t) {                                                // conta quadros de verdade, so enquanto ha movimento
    if (t - ultimo > 160 || document.hidden) { medindo = false; tempos.length = 0; return; }
    if (antes) tempos.push(t - antes);
    antes = t;
    if (tempos.length >= 40) {
      const meio = [...tempos].sort((a, b) => a - b)[20]; tempos.length = 0;
      if (meio > 23 && nitidez > PISO) { nitidez = Math.max(PISO, nitidez * 0.82); leve.fraca = leve.fraca || nivel === 2; renderer.setPixelRatio(nitidez); renderer.setSize(W, H, false); pede(); }
    }
    requestAnimationFrame(mede);
  }
  function vigia(t) { ultimo = t; if (!medindo) { medindo = true; antes = 0; requestAnimationFrame(mede); } }
  let animando = false;
  function desenha(t) {
    pedido = false;
    if (!animando) vigia(t);
    renderer.setScissorTest(false); renderer.clear();
    let anima = false;
    for (const a of atos.values()) {
      if (!a.grupo || !a.visivel) continue;
      for (const b of atos.values()) if (b.grupo) b.grupo.visible = b === a;
      cena.environmentIntensity = a.extra.ambiente || 0.55; chave.intensity = a.extra.chave || 1.6; recorte.intensity = a.extra.recorte ?? 1.2;
      renderer.toneMapping = a.extra.tom; renderer.toneMappingExposure = a.extra.exposicao || 1;
      a.aplicar(a.p, camera, a.grupo, a.extra);
      if (a.extra.anima) { a.extra.anima(t / 1000, camera); anima = true; }
      renderer.setViewport(0, -a.fora, W, H); renderer.setScissor(0, -a.fora, W, H); renderer.setScissorTest(true);
      sombreia(a); renderer.render(cena, camera);
    }
    clearTimeout(relogio);   // so o vapor se mexe sozinho, a 30 quadros e so com placa de video
    animando = false;
    if (anima && nivel >= 3 && !parado && !document.hidden) relogio = setTimeout(() => { animando = true; pede(); }, 33);   // no celular o vapor so anda com a rolagem (poupa bateria e calor)
  }
  /* manda texturas e materiais para a placa aos poucos, antes de o ato aparecer (senao a rolagem engasga) */
  const respira = () => new Promise((ok) => setTimeout(ok, 20));
  async function aquece(r) {
    for (const m of r.reflexoProprio || []) m.envMap = cena.environment;   // sem envMap proprio, o envMapIntensity do material e ignorado
    const texturas = new Set(r.texturas || []);
    r.grupo.traverse((o) => { if (o.material) for (const v of Object.values(o.material)) if (v && v.isTexture) texturas.add(v); });
    for (const t of texturas) { renderer.initTexture(t); await respira(); }
    if (nivel <= 1) r.grupo.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material.bumpMap = o.material.normalMap = null; });   // sem placa de video: o relevo fino e caro e nem aparece na nitidez baixa
    if (comSombra) r.grupo.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.castShadow = !o.userData.semSombra; o.receiveShadow = true; } });
    renderer.toneMapping = r.tom;
    await Promise.race([renderer.compileAsync(r.grupo, camera, cena), new Promise((ok) => setTimeout(ok, 3000))]);
    /* manda as malhas para a placa uma por vez, desenhando em 1 ponto do canto da tela (o quadro seguinte limpa). Num alvo a parte, os materiais compilariam de novo */
    const malhas = []; r.grupo.traverse((o) => { if (o.isMesh) { malhas.push([o, o.visible]); } });
    const guarda = [...cena.children];
    for (let i = 0; i < malhas.length; i += 6) {
      const vis = guarda.map((o) => o.visible), lote = new Set(malhas.slice(i, i + 6).map((m) => m[0]));
      guarda.forEach((o) => { if (!o.isLight) o.visible = false; });
      malhas.forEach(([m]) => { m.visible = lote.has(m); m.frustumCulled = false; });
      cena.add(r.grupo); r.grupo.visible = true;
      renderer.toneMapping = r.tom; renderer.setViewport(0, 0, 1, 1); renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true); renderer.render(cena, camera);
      sombraDe = null; cena.remove(r.grupo); guarda.forEach((o, k) => (o.visible = vis[k])); pede();
      await respira();
    }
    malhas.forEach(([m, v]) => { m.visible = v; m.frustumCulled = true; });
  }
  function pede() { if (!pedido) { pedido = true; requestAnimationFrame(desenha); } }
  addEventListener("visibilitychange", () => { if (!document.hidden) pede(); });

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); document.documentElement.classList.add("sem-3d"); canvas.style.visibility = "hidden"; });
  canvas.addEventListener("webglcontextrestored", () => { document.documentElement.classList.remove("sem-3d"); canvas.style.visibility = ""; pede(); });

  return {
    get nitidez() { return nitidez; }, get fraca() { return leve.fraca; }, get placa() { return nomePlaca; },
    get altura() { return H; }, get largura() { return W; },
    renderer, camera, cena, nivel, pede,
    registra(id, def) { atos.set(id, { ...def, grupo: null, carregando: null, p: 0, fora: 0, visivel: false }); },
    /* comeca a baixar o modelo do ato (chamado quando o ato se aproxima) */
    preparado: (id) => !!atos.get(id).carregando,
    prepara(id) {
      const a = atos.get(id);
      if (!a.carregando) a.carregando = a.carregar(renderer, nivel, leve.fraca).then(async (r) => { await aquece(r); a.extra = r; a.grupo = r.grupo; a.grupo.visible = false; cena.add(a.grupo); pede(); });
      return a.carregando;
    },
    /* p = progresso do ato (0 a 1); fora = quantos px a tela dele esta deslocada (entrando ou saindo) */
    mostra(id, p, fora) { const a = atos.get(id); a.p = p; a.fora = fora; a.visivel = Math.abs(fora) < H; pede(); },
    /* so para montar os quadros do celular: um ato, num ponto, com o dobro da nitidez e depois reduzido. Devolve WebP com transparencia */
    foto(id, p, w, h, q = 0.7) {
      const a = atos.get(id), F = 2; chave.shadow.mapSize.width < 4096 && chave.shadow.map === null && chave.shadow.mapSize.set(4096, 4096); renderer.setPixelRatio(1); renderer.setSize(w * F, h * F, false); W = w; H = h;
      camera.aspect = w / h; if (w < h) camera.setViewOffset(w, h, 0, -h * 0.06, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix();
      renderer.setScissorTest(false); renderer.setViewport(0, 0, w * F, h * F); renderer.clear();
      for (const b of atos.values()) if (b.grupo) b.grupo.visible = b === a;
      cena.environmentIntensity = a.extra.ambiente || 0.55; chave.intensity = a.extra.chave || 1.6; recorte.intensity = a.extra.recorte ?? 1.2; renderer.toneMapping = a.extra.tom; renderer.toneMappingExposure = a.extra.exposicao || 1;
      a.aplicar(p, camera, a.grupo, a.extra); if (a.extra.anima) a.extra.anima(p * 9, camera);
      sombreia(a); renderer.render(cena, camera);
      const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(canvas, 0, 0, w, h);
      return c.toDataURL("image/webp", q);
    },
    get visiveis() { return [...atos].filter(([, a]) => a.grupo && a.visivel).map(([id]) => id); },
  };
}