/* Mulon - abertura "o cafe" (vinda do prototipo aprovado). O video do Blender termina com o cafe batendo na lente;
   daqui em diante o navegador desenha o cafe escorrendo pela tela. Por onde ele ja passou, fica MULON em cafe.
   O cafe e desenhado como liquido (js/cafe-gl.js): as gotas se juntam nos pontos mais baixos de cada letra,
   nascem de um pe largo, escorrem rapido e depois cada vez mais devagar (cafe e viscoso), engordam na ponta,
   e duas delas afinam o pescoco ate soltar, deixando um rastro fino no vidro e uma gotinha menor atras.
   aoCobrir(): a tela esta toda marrom (bom momento para trabalho pesado). aoTerminar(): a legenda aparece. */
import { criaCafeGL } from "./cafe-gl.js";

export function iniciaAbertura({ aoTerminar = () => {}, aoTocar = () => {}, aoCobrir = () => {} } = {}) {
  const palco = document.getElementById("palco"), video = document.getElementById("video");
  let cv = document.getElementById("cafe");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const emPe = matchMedia("(max-aspect-ratio: 1/1)").matches, economia = !!(navigator.connection && navigator.connection.saveData);
  video.poster = `assets/img/abertura-capa${emPe ? "-pe" : ""}.jpg`;
  if (!reduzido && !economia) video.src = `assets/video/abertura-${emPe ? "em-pe" : "cafe"}.mp4`;   // quem economiza dados ou reduz movimento nao baixa o video

  /* placa de video de verdade ou desenho por software (o calculo do liquido fica mais leve) */
  const fraco = (() => {
    try { const g = document.createElement("canvas").getContext("webgl2"); if (!g) return true;
      const i = g.getExtension("WEBGL_debug_renderer_info"); const nome = i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : "";
      g.getExtension("WEBGL_lose_context")?.loseContext();
      return /swiftshader|basic render|llvmpipe|software|warp/i.test(nome); } catch { return true; }
  })();
  let liq = new URLSearchParams(location.search).has("cafe2d") ? null : criaCafeGL(cv, { fraco, aoCarregar: redesenhaFoto });
  /* MULON em cafe de verdade: video renderizado no Blender (Cycles), com a mesma foto de fundo e o mesmo enquadramento.
     A lamina marrom (desenhada aqui) escorre e revela o video por baixo. Economia de dados, ?cafe2d, ?aovivo ou
     erro no video: o cafe desenhado ao vivo assume (letras, gotas e respingos). */
  /* dois filmes em resolucao cheia (1920x1080 e 1080x1920), os dois com as letras em 65% da largura:
     deitado para telas a partir de 5:4, em pe para o resto (celular, tablet em pe) */
  const deitado = innerWidth / innerHeight >= 1.25, nomeFilme = deitado ? "cafe-mulon" : "cafe-mulon-pe";
  const FILME = { solta: [[4.47, 0.185], [5.27, 0.38]], queda: 0.75 };   // quando as gotas do video se soltam (s, x de 0 a 1)
  let usaFilme = !!liq && !economia && !new URLSearchParams(location.search).has("aovivo");
  const filme = document.createElement("video");
  if (usaFilme) {
    Object.assign(filme, { muted: true, playsInline: true, preload: "auto", poster: `assets/img/${nomeFilme}-${reduzido ? "fim" : "inicio"}.jpg` });
    filme.setAttribute("aria-hidden", "true"); filme.style.objectFit = "cover";
    if (!reduzido) filme.src = `assets/video/${nomeFilme}.mp4`;
    palco.querySelector(".fundo").after(filme);
    filme.addEventListener("error", () => { if (!usaFilme) return; usaFilme = false; filme.remove(); if (letras) { medidas(); if (comecou) desenha(tAgora, tAgora >= FIM); } }, { once: true });
  }
  if (!liq && cv.getContext("webgl2")) { const novo = cv.cloneNode(); cv.replaceWith(novo); cv = novo; }   // o canvas ja virou WebGL: troca por um limpo
  let ctx = liq ? null : cv.getContext("2d");
  cv.addEventListener("webglcontextlost", (e) => e.preventDefault());
  cv.addEventListener("webglcontextrestored", () => { liq = criaCafeGL(cv, { fraco, aoCarregar: redesenhaFoto }); if (liq && letras) { medidas(); desenha(fim ? FIM : tAgora, fim); } });

  const CAFE = "#3a1a08", LETRA = "#2a1205", BRILHO = "rgba(255, 228, 196, 0.32)";
  const som = (nome, dados) => dispatchEvent(new CustomEvent("mulon:som", { detail: { nome, ...dados } }));
  let faixaAntes = null, campoAntes = null, redesenhaTudo = true, ultimo = 0;
  let W = 0, H = 0, dpr = 1, letras = null, gotas = [], bolsas = [], linguas = [], inicio = null, fim = false, comecou = false, tAgora = 0;

  function medidas() {
    dpr = Math.min(devicePixelRatio || 1, matchMedia("(pointer: coarse)").matches ? 1.25 : 1.5);
    W = palco.clientWidth; H = palco.clientHeight;
    if (!W || !H) { letras = null; return; }                                                         // aba aberta em segundo plano: mede quando aparecer
    if (!liq) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    prepara();
  }
  function prepara() {
    const tam = Math.min(W * (W < H ? 0.27 : 0.2), H * (H < 520 ? 0.27 : 0.34));
    const base = H * 0.42 + tam * 0.36;                                                              // um pouco acima do meio: nome e gotas juntos ficam no centro
    const texto = (g, cor = LETRA, dx = 0, dy = 0) => {
      g.font = `700 ${tam}px "Hanken Grotesk", sans-serif`; g.textAlign = "center"; g.textBaseline = "alphabetic";
      if ("letterSpacing" in g) g.letterSpacing = `${-0.03 * tam}px`;
      g.fillStyle = cor; g.fillText("MULON", W / 2 + dx, base + dy);
    };
    const c = document.createElement("canvas"); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const g = c.getContext("2d", { willReadFrequently: true }); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    texto(g);
    /* contorno de baixo de cada coluna: e dai que o cafe pinga */
    const y0 = Math.round((base - tam * 0.3) * dpr), alt = Math.round(tam * 0.4 * dpr), cw = c.width;
    const px = g.getImageData(0, y0, cw, alt).data, fundo = new Float32Array(cw).fill(-1);
    for (let x = 0; x < cw; x++) for (let y = alt - 1; y >= 0; y--) if (px[(y * cw + x) * 4 + 3] > 140) { fundo[x] = (y0 + y + 1) / dpr; break; }
    if (!liq) {                                                                                       // desenho 2D: brilho pintado na letra
      g.globalCompositeOperation = "source-atop";
      texto(g, "rgba(255, 226, 190, 0.36)", -tam * 0.012, -tam * 0.016); texto(g, LETRA, tam * 0.004, tam * 0.006);
      texto(g, "rgba(120, 58, 22, 0.35)", tam * 0.004, tam * 0.022); texto(g, LETRA, 0, tam * 0.03);
      g.globalCompositeOperation = "source-over";
    }
    letras = { c, base, tam };

    /* trechos do fundo das letras que encostam na linha de baixo (pernas do M e do N, curva do U e do O, barra do L) */
    let semente = 11; const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
    const entre = (a, b) => a + (b - a) * rnd();
    const trechos = []; let a = -1;
    for (let x = 0; x <= cw; x++) {
      const perto = x < cw && fundo[x] > base - tam * 0.035;
      if (perto && a < 0) a = x;
      if (!perto && a >= 0) { if ((x - a) / dpr > tam * 0.05) trechos.push([a / dpr, x / dpr]); a = -1; }
    }
    const yEm = (x) => Math.max(base - 2, fundo[Math.round(x * dpr)] || base) - 1;
    gotas = []; bolsas = [];
    /* tipos de gota: 0 conta curta pendurada, 1 media, 2 comprida, 3 gorda e curta (muito cafe, pouco caminho) */
    const MAX = [[0.035, 0.07], [0.15, 0.27], [0.38, 0.6], [0.08, 0.13]];
    const nova = (x, pe, tipo) => {
      const rTop = tam * (tipo === 3 ? entre(0.036, 0.044) : tipo === 0 ? entre(0.02, 0.026) : tipo === 2 ? entre(0.024, 0.033) : entre(0.02, 0.03));
      const R = tipo === 0 ? tam * entre(0.03, 0.04) : rTop * (tipo === 3 ? entre(1.15, 1.3) : entre(1.3, 1.6));
      gotas.push({ x, y: yEm(x), pe: Math.min(pe, tam * 0.18), rTop, R, tipo,
        ry0: tipo === 3 || tipo === 0 ? entre(1.04, 1.14) : entre(1.18, 1.42),                         // ponta de filete e gota alongada, nao bolinha
        desvio: tipo === 0 ? 0 : entre(-1, 1) * 0.06, onda: rnd(),                                       // vidro nunca e perfeito: o filete puxa um pouco para o lado
        max: tam * entre(...MAX[tipo]), tau: entre(0.55, 1.25) * (tipo === 3 ? 1.5 : 1), atraso: entre(0, 0.5), t0: null });
    };
    const ciclo = [2, 1, 0, 2, 3, 1, 2, 0];
    trechos.forEach(([x0, x1], i) => {
      const w = x1 - x0, meio = x0 + w / 2;
      if (w < tam * 0.3) {                                                                            // perna de letra: uma gota no meio
        nova(meio + w * entre(-0.12, 0.12), w * 0.9, ciclo[i % ciclo.length]);
        if (i % 3 === 1) nova(meio + w * (rnd() < 0.5 ? -0.33 : 0.33), w * 0.4, 0);                   // e as vezes uma conta pequena do lado
      } else {                                                                                        // curva ou barra larga: o cafe junta no ponto mais baixo
        nova(meio + w * entre(-0.08, 0.08), w * 0.4, 2);
        nova(x0 + w * entre(0.14, 0.24), w * 0.25, rnd() < 0.5 ? 1 : 3);
        nova(x1 - w * entre(0.12, 0.2), w * 0.22, 0);
      }
      bolsas.push({ x: meio, y: yEm(meio), w: w * 0.42, a: tam * entre(0.008, 0.015), atraso: entre(0, 0.4) });   // labio grosso embaixo de cada traco
    });
    /* nenhuma gota encosta na frase de baixo */
    const leg = palco.querySelector(".legenda"), pr = palco.getBoundingClientRect();
    const lr = leg ? leg.getBoundingClientRect() : null, legTopo = lr && lr.height ? lr.top - pr.top - 12 : H * 0.86;
    for (const p of gotas) p.max = Math.max(p.R, Math.min(p.max, legTopo - tam * 0.06 - p.y - p.R * 2.4));
    /* as duas compridas mais longe do meio pesam ate se soltar, em momentos diferentes: caem fora da frase */
    let fx0 = W * 0.3, fx1 = W * 0.7;
    if (leg) { let l = Infinity, r = -Infinity; const ws = document.createTreeWalker(leg, NodeFilter.SHOW_TEXT);   // so o texto (o span e bloco: a caixa dele ocupa a largura toda)
      for (let n = ws.nextNode(); n; n = ws.nextNode()) { const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width) { l = Math.min(l, q.left); r = Math.max(r, q.right); } }
      if (r > l) { fx0 = l - pr.left - tam * 0.1; fx1 = r - pr.left + tam * 0.1; } }
    [...gotas].filter((p) => p.tipo === 2 && (p.x < fx0 || p.x > fx1)).sort((p, q) => Math.abs(q.x - W / 2) - Math.abs(p.x - W / 2)).slice(0, 2).forEach((p, k) => { p.solta = p.tau * 2.3 + 0.9 + k * 1.6; });

    /* a borda de cima do cafe que escorre: ondas largas e gotinhas que ficam no vidro */
    linguas = []; let x = -W * 0.05; const u = Math.max(W, H) / 100;
    while (x < W * 1.05) { const w = u * (4 + rnd() * 6); linguas.push({ c: x, w, a: w * (0.25 + rnd() * 0.55) }); x += u * (4 + rnd() * 6); }
    /* o instante em que a borda do cafe passa por cada raiz (assim a gota nasce igual em qualquer velocidade de quadro) */
    const passa = (x, y) => { let lo = 0, hi = DESCE * 1.2; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; borda(x, m) > y ? (hi = m) : (lo = m); } return hi; };
    for (const p of gotas) p.t0 = passa(p.x, p.y + tam * 0.015);
    for (const b of bolsas) b.t0 = passa(b.x, b.y);

    redesenhaTudo = true;
    if (liq) liq.prepara({ W, H, dpr, tam, desenhaTexto: Object.assign(usaFilme ? () => {} : (g2) => texto(g2, "#000"), { faixa: [base - tam * 1.05, base + tam * 0.45] }) });   // com o video, o canvas so desenha a lamina
  }

  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const bossa = (d) => (Math.abs(d) < 1 ? (1 - d * d) * (1 - d * d) : 0);
  const DESCE = 3.4, FIM = DESCE + 9;
  function borda(x, t) {
    const p = suave(Math.min(1, t / DESCE));
    let y = -H * 0.05 + p * (H * 1.45);
    for (const l of linguas) y -= l.a * Math.min(1, p * 2.2) * bossa((x - l.c) / l.w);
    return y + H * 0.006 * Math.sin((x / W) * 9 + t * 2);
  }

  /* fisica de cada gota. G: comeca devagar (o cafe junta peso), acelera e depois freia (viscoso) */
  const G = (u) => (u <= 0 ? 0 : 1 - (1 + u) * Math.exp(-u));
  const queda = (d) => { const ac = H * 1.7, vm = H * 1.05, tv = vm / ac; return d < tv ? 0.5 * ac * d * d : 0.5 * vm * tv + vm * (d - tv); };
  function estado(p, s) {
    if (s <= 0) return null;
    const corpo = (s2) => {
      const g0 = G((s2 / p.tau) * 1.6), g = g0 - 0.4 * Math.sin(g0 * 6 * Math.PI * 2) / (6 * Math.PI * 2), k = Math.min(1, s2 / 0.5);   // prende e solta no vidro: anda aos pulinhos
      return { L: p.R * 0.35 * k + p.max * g, R: p.R * (0.55 + 0.45 * Math.min(1, s2 / (p.tau * 0.9))),
        rTop: p.rTop * (0.45 + 0.55 * k), rNeck: p.rTop * (1 - 0.18 * g), ry: p.ry0 + 0.05 * Math.sin(s2 * 7) * Math.exp(-s2 * 1.4) };
    };
    const e = corpo(Math.min(s, p.solta || s));
    if (!p.solta) { e.rNeck = Math.min(e.rNeck, e.R * 0.8); return e; }
    if (s < p.solta) {                                                                                // pesa, estica e o pescoco afina
      const k = Math.max(0, 1 - (p.solta - s) / 0.7);
      e.L += e.R * 0.9 * k * k; e.rNeck = Math.min(e.rNeck, e.R * 0.8) * (1 - 0.94 * Math.pow(k, 1.4)); e.ry += 0.14 * k * k;
      return e;
    }
    const d = s - p.solta, Ls = e.L + e.R * 0.9, Lr = p.max * 0.5;                                    // soltou: a haste volta como mola
    const y0 = p.y + Ls, v = Math.min(H * 1.7 * d, H * 1.05);
    return { L: Lr + (Ls - e.R * 1.3 - Lr) * Math.exp(-d * 5) * Math.cos(d * 13), R: p.R * (0.36 + 0.3 * Math.min(1, d / 3)),
      rTop: p.rTop, rNeck: p.rTop * 0.75, ry: p.ry0 + 0.1 * Math.exp(-d * 4) * Math.sin(d * 20),
      cai: { y: y0 + queda(d), R: p.R * 0.95, ry: 1 + Math.min(0.28, (v / H) * 0.27), y0 },
      rastro: p.R * 0.2 * Math.exp(-d * 1.7), sat: { y: y0 - e.R * 1.1 + queda(d * 0.85), r: p.R * 0.24 }, d };
  }

  function cena(t, final) {
    const { tam } = letras, obj = [];
    for (const p of gotas) {
      const s = final ? 30 : t - p.t0 - p.atraso, e = estado(p, s);
      p.e = e;
      if (!e) continue;
      obj.push([0, p.pe * 0.6, Math.max(e.R, e.rTop) * 1.3, p.x, p.y, e.L, e.R, e.rTop, e.ry, Math.max(0.35, e.rNeck), e.L * p.desvio]);
      if (p.tipo === 2 && !e.cai && e.L > p.R * 4) {                                                   // onda que desce pelo filete (o cafe chega em pulsos)
        const f = 0.12 + 0.76 * ((s * 0.32 + p.onda) % 1), y = p.y + e.L * f, r = e.rNeck * (1.25 + 0.15 * Math.sin(f * 9));
        obj.push([1, r * 0.9, r * 1.3, p.x + e.L * p.desvio * f, y, r * 1.18, r * 2.1]);
      }
      const xc = p.x + p.max * p.desvio;
      if (e.cai) {                                                                                       // o rastro da gota que caiu se parte em continhas (pearling)
        const cresce = Math.min(1, Math.max(0, (e.d - 0.25) / 0.35));
        if (cresce > 0) for (let k = 0; k < 3; k++) {                                                   // logo abaixo da ponta que voltou, cada vez menores
          const y = p.y + e.L + e.R * 1.2 + p.R * (1.4 + k * 1.9); if (!final && y > e.cai.y - p.R * 3) continue;
          const r = p.R * (0.34 - k * 0.08) * cresce; if (r > 0.6) obj.push([1, 0, r * 1.3, xc + Math.sin(k * 2.3 + 1) * r * 0.5, y, r * 0.9, r * 1.15]);
        }
      }
      if (e.cai && !final) {
        if (e.cai.y < H + p.R * 4) {
          obj.push([1, 0, e.cai.R * 1.2, xc, e.cai.y, e.cai.R / Math.sqrt(e.cai.ry), e.cai.R * Math.sqrt(e.cai.ry)]);
          if (e.rastro > 0.35) obj.push([2, e.cai.R * 0.7, e.rastro, xc, e.cai.y0 - e.R, e.cai.y, e.rastro]);
          if (e.sat.y < H + 20) obj.push([1, e.d < 0.12 ? e.sat.r : 0, e.sat.r * 1.2, xc, e.sat.y, e.sat.r, e.sat.r * 1.1]);
        } else if (!p.caiu) { p.caiu = true; som("pingo", { x: p.x / W }); }
        if (!p.soltou) { p.soltou = true; som("solta", { x: p.x / W }); }
      }
    }
    for (const b of bolsas) {                                                                         // labio de cafe que nao chegou a pingar
      const k = final ? 1 : Math.min(1, Math.max(0, (t - b.t0 - b.atraso) / 1.4));
      if (k > 0.02) { const ry = b.w * 0.3, sai = b.a * suave(k);                                     // elipse gorda escondida na letra: so a barriga sai (elipse achatada demais vira vinco)
        obj.push([1, b.a * 3, b.w, b.x, b.y - b.a * 0.3 + sai - ry, b.w, ry]); }
    }
    return obj;
  }

  function redesenhaFoto() { if (!letras || !liq || !comecou) return; redesenhaTudo = true; desenha(tAgora, tAgora >= FIM); }   // a foto do fundo chegou: o cafe passa a refratar
  function desenha(t, final = false) {
    tAgora = t;
    if (!letras) return;                                                                            // ainda sem tamanho de tela (aba escondida)
    if (liq && !liq.ok()) {                                                                         // o shader nao compilou nesta placa: volta para o desenho 2D
      liq = null; const novo = cv.cloneNode(); cv.replaceWith(novo); cv = novo; ctx = cv.getContext("2d"); medidas();
    }
    const obj = usaFilme ? [] : cena(t, final);
    if (liq) {
      const meio = borda(W / 2, t);
      /* depois que a lamina saiu da tela, so a faixa das gotas muda: redesenha so ela (mais a do quadro anterior) */
      const { base, tam } = letras; let fundo = base + tam * 0.1;
      for (const p of gotas) { const e = p.e; if (!e) continue; fundo = Math.max(fundo, p.y + e.L + e.R * 1.4 * e.ry); if (e.cai) fundo = Math.max(fundo, Math.min(H, e.cai.y + e.cai.R * 2)); }
      const junta = (a, b) => (b ? [Math.min(a[0], b[0]), Math.max(a[1], b[1])] : a);
      const nova = [base - tam * 1.05, fundo + 6], campoFaixa = redesenhaTudo || final ? null : junta(nova, campoAntes);
      campoAntes = nova;
      const faixa = !final && t > DESCE + 0.25 && !redesenhaTudo ? junta([base - tam * 0.2, fundo + 6], faixaAntes) : null;
      faixaAntes = faixa ? [base - tam * 0.2, fundo + 6] : null;
      redesenhaTudo = false;
      liq.desenha({ bordaY: (x) => borda(x, final ? FIM : t), objetos: obj, filme: meio > 0 && meio < H * 1.3 ? 0.32 : 0, faixa, campoFaixa });
      return;
    }
    desenha2d(t, final);
  }

  /* ---------- desenho 2D (sem WebGL2): o mesmo movimento, com formas pintadas ---------- */
  const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
  function gota2d(x, y, pe, r, L, R, ry) {
    const yc = y + Math.max(L, R * 0.7), Ry = R * ry, fundo = yc + Ry;
    const meia = (yy) => {
      const s = Math.max(0, yy - y), haste = r * (1 - 0.2 * Math.min(1, s / Math.max(1, L))) + (pe / 2 - r) * Math.exp(-s / (r * 2.2));
      const d = (yy - yc) / Ry, bola = Math.abs(d) < 1 ? R * Math.sqrt(1 - d * d) : 0;
      return yy > yc ? bola : smax(haste, bola, R * 0.9);
    };
    const lados = []; for (let yy = y - 2; yy < fundo; yy += 2) lados.push([yy, meia(yy)]);
    ctx.beginPath(); ctx.moveTo(x - pe / 2 - 1, y - 2);
    for (const [yy, h] of lados) ctx.lineTo(x - h, yy);
    ctx.ellipse(x, yc, R, Ry, 0, Math.PI - 0.2, 0.2, true);
    for (let i = lados.length - 1; i >= 0; i--) ctx.lineTo(x + lados[i][1], lados[i][0]);
    ctx.closePath(); ctx.fillStyle = LETRA; ctx.fill();
    conta(x, yc, R, ry);
  }
  function conta(x, yc, R, ry, alfa = 1) {
    ctx.globalAlpha = alfa; ctx.fillStyle = LETRA; ctx.beginPath(); ctx.ellipse(x, yc, R, R * ry, 0, 0, Math.PI * 2); ctx.fill();
    const v = ctx.createRadialGradient(x + R * 0.15, yc + R * 0.55 * ry, 0, x + R * 0.15, yc + R * 0.55 * ry, R * 1.05);
    v.addColorStop(0, "rgba(150, 72, 26, 0.75)"); v.addColorStop(1, "rgba(150, 72, 26, 0)");
    ctx.fillStyle = v; ctx.fill();
    ctx.fillStyle = "rgba(255, 238, 218, 0.45)"; ctx.beginPath(); ctx.ellipse(x - R * 0.42, yc - R * ry * 0.2, R * 0.12, R * 0.3, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function desenha2d(t, final) {
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0);
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, borda(x, t));
    ctx.lineTo(W, 0); ctx.closePath(); ctx.clip();
    ctx.drawImage(letras.c, 0, 0, W, H);
    for (const p of gotas) {
      const e = p.e; if (!e) continue;
      gota2d(p.x, p.y, p.pe, e.rTop, e.L, e.R, e.ry);
      if (e.cai && !final && e.cai.y < H + p.R * 4) conta(p.x, e.cai.y, e.cai.R / Math.sqrt(e.cai.ry), e.cai.ry);
    }
    const meio = borda(W / 2, t);
    if (meio > 0 && meio < H * 1.3) {
      const g = ctx.createLinearGradient(0, meio - H * 0.22, 0, meio); g.addColorStop(0, "rgba(58, 26, 8, 0)"); g.addColorStop(1, "rgba(58, 26, 8, 0.32)");
      ctx.fillStyle = g; ctx.fillRect(0, meio - H * 0.22, W, H * 0.22 + 40);
    }
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(0, H + 2);
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, borda(x, t));
    ctx.lineTo(W, H + 2); ctx.closePath();
    const corpo = ctx.createLinearGradient(0, Math.max(0, meio - H * 0.1), 0, H); corpo.addColorStop(0, "#43200b"); corpo.addColorStop(0.25, CAFE); corpo.addColorStop(1, "#2e1306");
    ctx.fillStyle = corpo; ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = BRILHO; ctx.lineWidth = 3;
    ctx.beginPath(); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, borda(x, t) + 5); ctx.stroke(); ctx.restore();
  }

  let escondido = false;
  addEventListener("scroll", () => { const e = scrollY > innerHeight * 1.3; if (escondido && !e) redesenhaTudo = true; escondido = e; }, { passive: true });
  function quadro(agora) {
    if (inicio === null) inicio = agora;
    const t = (agora - inicio) / 1000;
    if (!escondido && !document.hidden && !(fraco && agora - ultimo < 30)) { ultimo = agora; desenha(t); }   // sem placa de video: ate 30 quadros por segundo
    if (t > DESCE * 0.75 && !fim) { fim = true; palco.classList.add("pronta"); aoTerminar(); }
    if (usaFilme) for (const s of FILME.solta) {                                                      // sons das gotas que se soltam no video
      const v = filme.currentTime;
      if (!s.foi && v >= s[0]) { s.foi = true; som("solta", { x: s[1] }); }
      if (!s.caiu && v >= s[0] + FILME.queda) { s.caiu = true; som("pingo", { x: s[1] }); }
    }
    const ate = usaFilme ? Math.max(DESCE + 1, FILME.solta[1][0] + FILME.queda + 0.2) : FIM;
    if (t < ate) requestAnimationFrame(quadro); else desenha(FIM, true);   // estado final: a lamina ja escorreu toda (em tela alta ela demora mais)
  }
  function comecaCafe() {
    if (comecou) return; comecou = true;
    if (letras === null) medidas();
    desenha(0); video.style.opacity = "0";                                                              // a tela fica toda marrom...
    som("cobre");
    requestAnimationFrame(() => setTimeout(() => {                                                      // ...depois que ela aparece, o trabalho pesado e o cafe escorrendo
      try { aoCobrir(); } catch (e) { console.error(e); }
      inicio = null; som("escorre"); requestAnimationFrame(quadro);
      if (usaFilme) { filme.currentTime = 0; const p = filme.play(); if (p && p.catch) p.catch(() => {}); }
    }, 0));
  }
  function estadoFinal() {
    medidas(); video.style.opacity = "0";
    desenha(FIM, true);
    try { aoCobrir(); } catch (e) { console.error(e); }
    if (!fim) { fim = true; palco.classList.add("pronta"); aoTerminar(); }
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape") pula(); });
  addEventListener("resize", () => { if (letras ? (palco.clientWidth !== W || palco.clientHeight !== H) : comecou) { medidas(); if (!letras) return; desenha(fim ? Math.max(tAgora, FIM) : tAgora, fim && tAgora >= FIM); } });
  let pulou = false;
  const pula = () => { if (pulou || fim) return; pulou = true; video.pause(); som("pulou"); fonte.then(comecaCafe); };   // espera a fonte: senao MULON sai com a letra errada
  document.getElementById("pular").addEventListener("click", pula);
  const fonte = Promise.race([document.fonts.load('700 100px "Hanken Grotesk"').catch(() => null), new Promise((r) => setTimeout(r, 1500))]);
  fonte.then(() => {
    medidas();
    if (reduzido) { estadoFinal(); return; }
    if (pulou) return;
    if (economia) { comecaCafe(); return; }
    video.addEventListener("error", comecaCafe, { once: true });
    video.addEventListener("ended", comecaCafe, { once: true });
    video.addEventListener("playing", aoTocar, { once: true });
    /* internet travou o video: depois de 5 s sem andar, segue para o cafe em vez de prender a pessoa */
    let visto = -1, desde = performance.now();
    const vigia = setInterval(() => {
      if (comecou || fim) { clearInterval(vigia); return; }
      if (document.hidden || video.currentTime !== visto) { visto = video.currentTime; desde = performance.now(); return; }
      if (performance.now() - desde > 5000) { clearInterval(vigia); pula(); }
    }, 500);
    const p = video.play();
    if (p && p.catch) p.catch(() => comecaCafe());
  });
  /* para testes: congela o cafe num instante (__cafe.vaiPara(3.2)) */
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__cafe = { vaiPara: (t) => { comecou = true; fim = true; video.style.opacity = "0"; if (usaFilme) { filme.pause(); filme.currentTime = Math.min(t, filme.duration || t); } desenha(t, t >= FIM); }, filme: () => usaFilme, fraco, gl: !!liq, gotas: () => gotas.map((p) => [Math.round(p.x), p.tipo, p.solta && +p.solta.toFixed(2), +p.t0.toFixed(2), Math.round(p.max)]), mede: () => { const a = performance.now(); medidas(); return Math.round(performance.now() - a); } };
  return { canvas: cv, video };
}
