/* Mulon - abertura "o cafe" (vinda do prototipo aprovado). O video do Blender termina com o cafe batendo na lente;
   daqui em diante o navegador desenha o cafe escorrendo pela tela. Por onde ele ja passou, fica MULON em cafe,
   com pingos descendo das letras. Chama aoTerminar() quando a legenda aparece. */
export function iniciaAbertura({ aoTerminar = () => {}, aoTocar = () => {} } = {}) {
  const palco = document.getElementById("palco"), video = document.getElementById("video");
  const cv = document.getElementById("cafe"), ctx = cv.getContext("2d");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const emPe = matchMedia("(max-aspect-ratio: 1/1)").matches, economia = !!(navigator.connection && navigator.connection.saveData);
  video.poster = `assets/img/abertura-capa${emPe ? "-pe" : ""}.jpg`;
  if (!reduzido && !economia) video.src = `assets/video/abertura-${emPe ? "em-pe" : "cafe"}.mp4`;   // quem economiza dados ou reduz movimento nao baixa o video
  const CAFE = "#3a1a08", CAFE_LETRA = "#2a1205", BRILHO = "rgba(255, 228, 196, 0.32)";
  let W = 0, H = 0, dpr = 1, letras = null, pingos = [], linguas = [], inicio = null, fim = false, comecou = false;

  function medidas() {
    dpr = Math.min(devicePixelRatio || 1, matchMedia("(pointer: coarse)").matches ? 1.25 : 1.5);
    W = palco.clientWidth; H = palco.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    prepara();
  }
  function prepara() {
    const tam = Math.min(W * (W < H ? 0.27 : 0.2), H * (H < 520 ? 0.27 : 0.34));
    const c = document.createElement("canvas"); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    const g = c.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.font = `700 ${tam}px "Hanken Grotesk", sans-serif`; g.textAlign = "center"; g.textBaseline = "alphabetic";
    if ("letterSpacing" in g) g.letterSpacing = `${-0.03 * tam}px`;
    const base = H * 0.5 + tam * 0.36;
    g.fillStyle = CAFE_LETRA; g.fillText("MULON", W / 2, base);
    g.globalCompositeOperation = "source-atop";   // filete de luz na borda de cima de cada traco (cafe molhado)
    g.fillStyle = "rgba(255, 226, 190, 0.38)"; g.fillText("MULON", W / 2 - tam * 0.012, base - tam * 0.016);
    g.fillStyle = CAFE_LETRA; g.fillText("MULON", W / 2 + tam * 0.004, base + tam * 0.006);
    g.globalCompositeOperation = "source-over";
    letras = { c, base, tam };
    const linha = g.getImageData(0, Math.round((base - 2) * dpr), Math.round(W * dpr), 1).data;
    const hastes = []; let dentro = false, x0 = 0;
    for (let x = 0; x < W * dpr; x++) {
      const on = linha[x * 4 + 3] > 120;
      if (on && !dentro) { dentro = true; x0 = x; }
      if (!on && dentro) { dentro = false; hastes.push((x0 + x) / 2 / dpr); }
    }
    let semente = 7; const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
    pingos = hastes.filter((_, i) => i % 2 === 0 || rnd() > 0.5).map((x) => ({ x, y: base - 1, comp: tam * (0.18 + rnd() * 0.5), larg: tam * (0.035 + rnd() * 0.02), atraso: rnd() * 0.6 }));
    linguas = []; let x = -W * 0.05; const u = Math.max(W, H) / 100;
    while (x < W * 1.05) {
      const fino = rnd() < 0.3;
      linguas.push({ c: x, w: fino ? u * (0.8 + rnd()) : u * (3 + rnd() * 4), a: fino ? u * (6 + rnd() * 10) : u * (3 + rnd() * 8) });
      x += u * (3 + rnd() * 6);
    }
  }
  const suave = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const DESCE = 3.4;
  function borda(x, t) {
    const p = suave(Math.min(1, t / DESCE));
    let y = -H * 0.05 + p * (H * 1.45);
    for (const l of linguas) y += -l.a * Math.min(1, p * 2.2) * Math.exp(-(((x - l.c) / l.w) ** 2));
    return y + H * 0.006 * Math.sin((x / W) * 9 + t * 2);
  }
  function desenha(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0);
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, borda(x, t));
    ctx.lineTo(W, 0); ctx.closePath(); ctx.clip();
    ctx.drawImage(letras.c, 0, 0, W, H);
    for (const p of pingos) {
      const passou = t - DESCE * 0.42 - p.atraso;
      if (passou <= 0) continue;
      const comp = p.comp * (1 - Math.pow(1 - Math.min(1, passou / 2.2), 3));
      ctx.fillStyle = CAFE_LETRA;
      ctx.fillRect(p.x - p.larg / 2, p.y - 2, p.larg, comp + 2);   // a ponta redonda e a gota desenhada embaixo
      ctx.beginPath(); ctx.ellipse(p.x, p.y + comp, p.larg * 0.95, p.larg * 1.25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = BRILHO; ctx.beginPath(); ctx.ellipse(p.x - p.larg * 0.3, p.y + comp - p.larg * 0.4, p.larg * 0.22, p.larg * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(0, H + 2);
    for (let x = 0; x <= W; x += 6) ctx.lineTo(x, borda(x, t));
    ctx.lineTo(W, H + 2); ctx.closePath(); ctx.fillStyle = CAFE; ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = BRILHO; ctx.lineWidth = 3;
    ctx.beginPath(); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, borda(x, t) + 4); ctx.stroke(); ctx.restore();
  }
  function quadro(agora) {
    if (inicio === null) inicio = agora;
    const t = (agora - inicio) / 1000;
    desenha(t);
    if (t > DESCE * 0.75 && !fim) { fim = true; palco.classList.add("pronta"); aoTerminar(); }
    if (t < DESCE + 2.6) requestAnimationFrame(quadro);
  }
  function comecaCafe() {
    if (comecou) return; comecou = true;
    if (letras === null) medidas();
    video.style.opacity = "0"; inicio = null; requestAnimationFrame(quadro);
  }
  function estadoFinal() {
    medidas(); video.style.opacity = "0";
    desenha(DESCE + 3);
    if (!fim) { fim = true; palco.classList.add("pronta"); aoTerminar(); }
  }
  addEventListener("keydown", (e) => { if (e.key === "Escape") pula(); });
  addEventListener("resize", () => { if (letras && (palco.clientWidth !== W || palco.clientHeight !== H)) { medidas(); if (fim) desenha(DESCE + 3); } });
  let pulou = false;
  const pula = () => { if (pulou || fim) return; pulou = true; video.pause(); fonte.then(comecaCafe); };   // espera a fonte: senao MULON sai com a letra errada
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
  return { canvas: cv };
}
