/* Mulon - som. Gravacoes reais (assets/som, Mixkit Sound Effects Free License) nos momentos que pedem realismo:
   gole, xicara na mesa, jornal, queda, respingo, fritura do prato e bebida enchendo a xicara. O resto e sintetizado
   com Web Audio, e o sintetizado tambem e a reserva se uma gravacao nao carregar. As gravacoes so baixam quando a pessoa liga o som.
   Comeca desligado (o navegador so deixa tocar depois de um toque da pessoa). Ligado, ele:
   - acompanha o filme da abertura pelo tempo do video (gole, xicara na mesa, balanco, esbarrao, queda, respingos);
   - faz o cafe escorrer e pingar junto com o desenho (eventos "mulon:som" de abertura.js);
   - no resto do site, um fundo bem baixo que muda de acorde a cada ato, texturas que seguem a velocidade da rolagem
     e detalhes de cada ato (chiado do prato, pecas encaixando, bebida caindo), mais um toque leve nos botoes. */
export function criaSom({ botao }) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC(), agora = () => ac.currentTime;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(ac.destination);
  const mestre = ac.createGain(); mestre.gain.value = 0; mestre.connect(comp);
  /* sala: um eco curto feito de ruido que some */
  const verbo = ac.createConvolver(), ir = ac.createBuffer(2, ac.sampleRate * 2.2, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  verbo.buffer = ir; const envio = ac.createGain(); envio.gain.value = 0.22; envio.connect(verbo); verbo.connect(mestre);
  const ruido = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  const saida = (pan = 0, molhado = 1) => {
    const g = ac.createGain(), p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(p); p.connect(mestre); if (molhado) { const e = ac.createGain(); e.gain.value = molhado; p.connect(e); e.connect(envio); }
    return g;
  };
  const env = (g, t, pico, ataque, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + dur); };
  function chiado(t, dur, { tipo = "bandpass", f = 1000, f2 = f, q = 1, ganho = 0.2, ataque = 0.005, pan = 0, molhado = 1 } = {}) {
    const s = ac.createBufferSource(); s.buffer = ruido; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(f2, t + ataque + dur);
    const g = saida(pan, molhado); s.connect(fl); fl.connect(g); env(g, t, ganho, ataque, dur);
    s.start(t, Math.random() * 1.5); s.stop(t + ataque + dur + 0.05);
  }
  function tom(t, f, dur, { tipo = "sine", ganho = 0.2, ataque = 0.003, f2 = f, pan = 0, molhado = 1 } = {}) {
    const o = ac.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + ataque + dur);
    const g = saida(pan, molhado); o.connect(g); env(g, t, ganho, ataque, dur); o.start(t); o.stop(t + ataque + dur + 0.05);
  }
  /* sons de objeto */
  const tilim = (t, f = 1650, g = 0.12, pan = 0) => {              // louca: parciais que nao sao harmonicas, cada uma some num tempo
    [[1, 1, 0.9], [2.32, 0.5, 0.5], [4.1, 0.3, 0.3], [6.7, 0.15, 0.18]].forEach(([m, a, d]) => tom(t, f * m, d, { ganho: g * a, pan }));
    chiado(t, 0.02, { f: 6000, q: 0.8, ganho: g * 0.6, pan });
  };
  const toc = (t, g = 0.25, f = 170, pan = 0) => { tom(t, f, 0.12, { f2: f * 0.6, ganho: g, pan, molhado: 0.6 }); chiado(t, 0.04, { f: 1300, q: 1.2, ganho: g * 0.5, pan }); };
  const papel = (t, g = 0.1, pan = 0) => { chiado(t, 0.07, { tipo: "highpass", f: 2600, ganho: g, pan }); tom(t, 140, 0.05, { ganho: g * 0.8, pan, molhado: 0.3 }); };
  const plip = (t, g = 0.12, pan = 0, f = 700 + Math.random() * 600) => tom(t, f, 0.07, { f2: f * 1.9, ganho: g, ataque: 0.002, pan });
  const gole = (t) => { chiado(t, 0.42, { f: 700, f2: 1500, q: 2.5, ganho: 0.07, ataque: 0.08 }); tom(t + 0.5, 150, 0.08, { f2: 90, ganho: 0.12, molhado: 0.2 }); };
  const despeja = (t, dur, g = 0.08) => { for (let i = 0; i < dur * 22; i++) plip(t + i / 22 + Math.random() * 0.03, g * (0.4 + Math.random() * 0.6), (Math.random() - 0.5) * 0.6); chiado(t, dur, { f: 900, f2: 600, q: 0.9, ganho: g * 0.8, ataque: 0.06 }); };
  const respingo = (t, g = 0.2, pan = 0) => { chiado(t, 0.16, { tipo: "lowpass", f: 2400, f2: 500, ganho: g, pan }); for (let i = 0; i < 5; i++) plip(t + 0.02 + Math.random() * 0.12, g * 0.5, pan + (Math.random() - 0.5) * 0.5); };
  /* gravacoes */
  const SONS = {}, NOMES = ["gole", "ahh", "xicara-mesa", "xicara-balanca", "jornal", "queda", "respingo", "servir", "fritura"];
  let carregou = null;
  const carrega = () => carregou || (carregou = Promise.all(NOMES.map(async (n) => {
    try { const r = await fetch(`assets/som/${n}.mp3`); if (r.ok) SONS[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { /* fica o sintetizado */ }
  })).then(montaLacos));
  function toca(n, t, { ganho = 1, pan = 0, offset = 0, dur = 0, taxa = 1, molhado = 0.35 } = {}) {
    const b = SONS[n]; if (!b) return false;
    const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = taxa;
    const g = saida(pan, molhado); g.gain.setValueAtTime(ganho, t); s.connect(g);
    if (dur) { g.gain.setValueAtTime(ganho, t + Math.max(0, dur - 0.15)); g.gain.linearRampToValueAtTime(0.0001, t + dur); s.start(t, offset, dur + 0.02); }
    else s.start(t, offset);
    return true;
  }
  const sopro = (t, dur) => { chiado(t, dur, { f: 260, f2: 1300, q: 0.8, ganho: 0.09, ataque: dur * 0.6 }); tom(t, 55, dur, { f2: 42, ganho: 0.1, ataque: dur * 0.5, molhado: 0.4 }); };

  /* ---------- abertura: o filme manda (tempos medidos no roteiro do Blender, 24 quadros por segundo) ---------- */
  const FILME = [
    /* o gole: a xicara encosta na boca em 1,15 s (a gravacao tem a sorvida, um segundo gole e a engolida) */
    [1.15, (t) => toca("gole", t, { ganho: 4.5, offset: 0.2, dur: 2.0, pan: -0.1, molhado: 0.2 }) || gole(t)],
    [2.95, (t) => toca("ahh", t, { ganho: 0.22, pan: -0.1, molhado: 0.25 })],
    [3.83, (t) => toca("xicara-mesa", t, { ganho: 0.5, pan: -0.25 }) || (toc(t, 0.3, 190), tilim(t + 0.005, 1500, 0.08))],
    [4.56, (t) => toca("xicara-balanca", t, { ganho: 0.32, pan: -0.25 }) || [0, 0.14, 0.28, 0.43].forEach((d, i) => { toc(t + d, 0.16 * Math.pow(0.62, i), 230, 0.1); tilim(t + d, 1500, 0.035 * Math.pow(0.6, i), 0.1); })],
    ...[6.1, 6.5, 6.9].map((s, i) => [s, (t) => toca("jornal", t, { ganho: 2.2 - i * 0.4, taxa: [1, 1.12, 0.92][i], pan: 0.2 }) || papel(t, 0.09, -0.2)]),
    [7.3, (t) => toca("xicara-mesa", t, { ganho: 0.6, taxa: 0.82, pan: -0.3 }) || (toc(t, 0.32, 150, 0.15), tilim(t, 1380, 0.12, 0.15))],
    [7.6, (t) => toca("servir", t, { ganho: 0.35, offset: 0.9, dur: 0.6, pan: -0.3 }) || despeja(t, 0.45, 0.07)],
    [8.3, (t) => toca("queda", t, { ganho: 0.32, molhado: 0.5 }) || sopro(t + 0.3, 1.2)],
    [8.9, (t) => toca("respingo", t, { ganho: 0.6 }) || respingo(t + 0.35, 0.26)],
    [9.3, (t) => toca("respingo", t, { ganho: 0.3, taxa: 1.25, pan: 0.35 }) || respingo(t + 0.12, 0.2, 0.3)],
    [9.55, (t) => toca("respingo", t, { ganho: 0.18, taxa: 1.5, pan: -0.35 }) || respingo(t + 0.03, 0.15, -0.3)],
  ];
  const video = document.getElementById("video");
  let ultimoT = -1;
  /* ---------- cafe escorrendo (abertura.js avisa) ---------- */
  addEventListener("mulon:som", (e) => {
    if (!ligado) return; const t = agora() + 0.01, d = e.detail || {}, pan = d.x != null ? (d.x - 0.5) * 1.4 : 0;
    if (d.nome === "cobre") { toca("respingo", t, { ganho: 0.45, taxa: 0.85, offset: 0.2 }) || respingo(t, 0.3); chiado(t, 0.9, { tipo: "lowpass", f: 1400, f2: 300, ganho: 0.18, ataque: 0.05 }); }
    if (d.nome === "escorre") { chiado(t, 3.6, { tipo: "lowpass", f: 700, f2: 260, ganho: 0.1, ataque: 0.25 }); for (let i = 0; i < 12; i++) plip(t + 0.3 + Math.random() * 3.2, 0.05, (Math.random() - 0.5) * 1.4); }
    if (d.nome === "solta") plip(t, 0.1, pan, 900);
    if (d.nome === "pingo") { plip(t, 0.09, pan, 520); plip(t + 0.05, 0.04, pan, 980); }
  });

  /* ---------- fundo: tres vozes bem baixas; cada ato tem o seu acorde ---------- */
  const fundoG = ac.createGain(); fundoG.gain.value = 0; const passa = ac.createBiquadFilter(); passa.type = "lowpass"; passa.frequency.value = 900;
  fundoG.connect(passa); passa.connect(mestre); const fundoEco = ac.createGain(); fundoEco.gain.value = 0.5; passa.connect(fundoEco); fundoEco.connect(envio);
  const vozes = [0, 1, 2].map((i) => { const o = ac.createOscillator(); o.type = i ? "sine" : "triangle"; o.detune.value = (i - 1) * 4; const g = ac.createGain(); g.gain.value = 0.33; o.connect(g); g.connect(fundoG); o.start(); return o; });
  const ACORDES = { topo: [146.8, 220, 370], ato1: [164.8, 246.9, 415.3], ato2: [130.8, 196, 329.6], ato3: [174.6, 261.6, 440], ato4: [146.8, 220, 349.2], ato5: [130.8, 196, 311.1], orcamento: [146.8, 220, 370] };
  const textura = ac.createBufferSource(); textura.buffer = ruido; textura.loop = true;
  const texF = ac.createBiquadFilter(); texF.type = "bandpass"; texF.Q.value = 0.7; texF.frequency.value = 1200;
  const texG = ac.createGain(); texG.gain.value = 0; textura.connect(texF); texF.connect(texG); texG.connect(mestre); textura.start();
  const chia = ac.createBufferSource(); chia.buffer = ruido; chia.loop = true;            // prato quente (ato II)
  const chiaF = ac.createBiquadFilter(); chiaF.type = "bandpass"; chiaF.frequency.value = 5200; chiaF.Q.value = 1.4;
  const chiaG = ac.createGain(); chiaG.gain.value = 0; chia.connect(chiaF); chiaF.connect(chiaG); chiaG.connect(mestre); chia.start();
  const cai = ac.createBufferSource(); cai.buffer = ruido; cai.loop = true;                // bebida caindo (ato V)
  const caiF = ac.createBiquadFilter(); caiF.type = "bandpass"; caiF.frequency.value = 1100; caiF.Q.value = 1.1;
  const caiG = ac.createGain(); caiG.gain.value = 0; cai.connect(caiF); caiF.connect(caiG); caiG.connect(mestre); cai.start();

  let friG = null, servG = null;
  function montaLacos() {
    const laco = (n, ini, fim, fl) => { const b = SONS[n]; if (!b) return null;
      const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = ini; s.loopEnd = Math.min(fim, b.duration);
      const g = ac.createGain(); g.gain.value = 0; s.connect(g); if (fl) { g.connect(fl); } else g.connect(mestre); s.start(0, ini); return g; };
    friG = laco("fritura", 0.5, 22);
    const e = ac.createGain(); e.gain.value = 0.25; e.connect(envio);
    const louca = ac.createBiquadFilter(); louca.type = "lowpass"; louca.frequency.value = 3000; louca.Q.value = 0.5; louca.connect(mestre);   // vidro soa claro demais: abafa para soar como louca
    servG = laco("servir", 1.0, 5.4, louca); if (servG) servG.connect(e);
  }
  const SECOES = ["ato1", "ato2", "ato3", "ato4", "ato5", "orcamento"].map((id) => document.getElementById(id)).filter(Boolean);
  const pecas = document.getElementById("pecas"), palavra5 = document.querySelector("#ato5 .palavra");
  let atual = "", ultY = scrollY, vel = 0, ultPecas = -1, montou = false, ultCheio = 0, ultClique = 0, fechoTocou = false, ligado = false, laco = 0;

  function passo() {
    laco = ligado ? requestAnimationFrame(passo) : 0;
    const t = agora();
    if (video && !video.paused && !video.ended && video.style.opacity !== "0") {         // filme
      const v = video.currentTime;
      if (ultimoT >= 0 && v > ultimoT && v - ultimoT < 0.5) for (const [s, f] of FILME) if (s > ultimoT && s <= v) f(t + 0.01);
      ultimoT = v;
    }
    const abriu = document.documentElement.classList.contains("abriu");
    /* ato visivel: aquele que esta no meio da tela */
    let id = "topo", sec = null;
    for (const s of SECOES) { const r = s.getBoundingClientRect(); if (r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5) { id = s.id; sec = s; break; } }
    if (id !== atual) {
      atual = id; ACORDES[id].forEach((f, i) => vozes[i].frequency.setTargetAtTime(f, t, 0.6));
      if (id === "orcamento" && !fechoTocou) { fechoTocou = true; [880, 1318.5, 1760].forEach((f, i) => tilim(t + 0.05 + i * 0.12, f, 0.05 - i * 0.012)); }
    }
    fundoG.gain.setTargetAtTime(abriu ? 0.03 : 0, t, 0.8);
    /* rolagem: um sopro que acompanha a velocidade (no ato I e um vento; no III, uma escova no couro) */
    const dy = scrollY - ultY; ultY = scrollY; vel += (Math.min(60, Math.abs(dy)) - vel) * 0.15;
    texF.frequency.setTargetAtTime(id === "ato1" ? 1900 : id === "ato3" ? 3600 : 800, t, 0.3);
    texG.gain.setTargetAtTime(abriu ? (vel / 60) * (id === "ato1" || id === "ato3" ? 0.045 : 0.018) : 0, t, 0.08);
    if (friG) friG.gain.setTargetAtTime(id === "ato2" ? 0.16 : 0, t, 0.4);                  /* frigideira de verdade */
    else chiaG.gain.setTargetAtTime(id === "ato2" ? 0.008 + Math.random() * 0.01 : 0, t, 0.05);
    if (id === "ato4" && pecas) {
      const n = +pecas.textContent || 0;
      if (ultPecas >= 0 && n > ultPecas && t - ultClique > 0.035) { ultClique = t; toc(t, 0.05, 900 + Math.random() * 300, (Math.random() - 0.5) * 0.6); }
      if (n >= 73 && !montou && ultPecas >= 0 && ultPecas < 73) { montou = true; toc(t + 0.02, 0.25, 95); tilim(t + 0.02, 980, 0.05); }
      if (n < 60) montou = false;
      ultPecas = n;
    } else ultPecas = -1;
    let derrama = 0;
    if (id === "ato5" && palavra5) { const c = +getComputedStyle(palavra5).getPropertyValue("--cheio") || 0; derrama = c > ultCheio + 0.0005 ? 1 : 0; ultCheio = c; }
    if (servG) servG.gain.setTargetAtTime(derrama * 0.4, t, 0.15);                         /* bebida enchendo a xicara */
    else caiG.gain.setTargetAtTime(derrama * 0.05, t, 0.12);
  }

  /* botoes e links: um toque bem leve ao passar e ao clicar */
  document.addEventListener("pointerover", (e) => { if (!ligado || e.pointerType === "touch") return; const a = e.target.closest("a, button"); if (a && !a.contains(e.relatedTarget)) tom(agora(), 2100, 0.03, { ganho: 0.018, molhado: 0.3 }); });
  document.addEventListener("click", (e) => { if (ligado && e.target.closest("a, button") && !e.target.closest("#som")) tom(agora(), 1200, 0.05, { f2: 900, ganho: 0.035, molhado: 0.3 }); });
  document.addEventListener("visibilitychange", () => { if (!ligado) return; document.hidden ? ac.suspend() : ac.resume(); });

  function mostra() {
    botao.setAttribute("aria-pressed", String(ligado));
    const t = window.MulonIdioma ? window.MulonIdioma.t : (k) => ({ somOn: "Ligar o som", somOff: "Desligar o som" })[k];
    botao.setAttribute("aria-label", t(ligado ? "somOff" : "somOn"));
    botao.classList.toggle("ligado", ligado);
  }
  function liga() {
    if (ligado) return; ligado = true; ac.resume(); carrega();
    mestre.gain.cancelScheduledValues(agora()); mestre.gain.setTargetAtTime(0.8, agora(), 0.15);
    ultimoT = video ? video.currentTime : -1;
    if (!laco) laco = requestAnimationFrame(passo);
    try { localStorage.setItem("mulon-som", "1"); } catch (e) { /* modo anonimo */ }
    mostra();
  }
  function desliga() {
    if (!ligado) return; ligado = false;
    mestre.gain.cancelScheduledValues(agora()); mestre.gain.setTargetAtTime(0, agora(), 0.12);
    setTimeout(() => { if (!ligado) ac.suspend(); }, 600);
    try { localStorage.setItem("mulon-som", "0"); } catch (e) { /* modo anonimo */ }
    mostra();
  }
  return { liga, desliga, alterna: () => (ligado ? desliga() : liga()), get ligado() { return ligado; } };
}
