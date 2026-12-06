/* Mulon - o site: abertura, rolagem suave (Lenis no relogio do GSAP), indice dos atos e a camada 3D.
   Os atos ficam na lista ATOS: cada um diz como carregar o objeto e como a camera anda com a rolagem. */
import { iniciaAbertura } from "./abertura.js";
import { criaQuadros } from "./quadros.js";

const $ = (s) => document.querySelector(s);
const html = document.documentElement;
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* no celular os atos sao quadros prontos (js/quadros.js): nem o three.js e baixado. ?quadros=0 ou 1 forca */
const pede = new URLSearchParams(location.search), captura = pede.has("captura");
const comQuadros = captura ? false : pede.has("quadros") ? pede.get("quadros") === "1" : matchMedia("(max-width: 760px), (pointer: coarse) and (max-aspect-ratio: 1/1), (pointer: coarse) and (max-height: 600px)").matches;
const economia = !!(navigator.connection && navigator.connection.saveData);
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
scrollTo(0, 0);

await new Promise((ok) => (window.gsap && window.Lenis ? ok() : addEventListener("load", ok, { once: true })));
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });   // a barra do navegador do celular some e volta: nao refazer as contas por isso

/* rolagem suave: Lenis anda no relogio do GSAP e avisa o ScrollTrigger (travada durante a abertura) */
let lenis = null;
if (!reduzido && !comQuadros) {                        // no celular a rolagem e a do proprio aparelho
  lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
function abriu() {
  html.classList.add("abriu");
  if (lenis) lenis.start();
}
/* os arquivos do 3D comecam a baixar ja (o video toca enquanto isso). Montar a cena trava a tela por um instante,
   entao ela so e montada quando o cafe cobre a tela inteira: ninguem ve o tranco */
const modulos = comQuadros ? Promise.resolve([{}, {}, {}, {}]) : Promise.all(["./cena3d.js", "./objetos.js", "./xicara.js", "./prato-extras.js"].map((u) => import(u))).catch((e) => { console.error(e); return [{}, {}, {}, {}]; });
let cobriu; const coberto = new Promise((ok) => (cobriu = ok));
iniciaAbertura({ aoTerminar: abriu, aoCobrir: () => cobriu() });
setTimeout(abriu, 20000);   // ultima garantia: a pagina nunca fica presa

/* som: desligado ate a pessoa pedir. O codigo do som so baixa no primeiro clique (e lembra a escolha para a proxima visita) */
const botaoSom = $("#som");
let somPronto = null;
const som = () => somPronto || (somPronto = import("./som.js").then((m) => m.criaSom({ botao: botaoSom })));
botaoSom.addEventListener("click", () => som().then((s) => s.alterna()).catch(console.error));
try {
  if (localStorage.getItem("mulon-som") === "1") {
    const volta = (e) => { if (!e.target.closest || !e.target.closest("#som")) som().then((s) => s.liga()); removeEventListener("pointerdown", volta, true); removeEventListener("keydown", volta, true); };
    addEventListener("pointerdown", volta, true); addEventListener("keydown", volta, true);
  }
} catch (e) { /* sem localStorage */ }

/* o manifesto some antes de chegar no topo, para nao se misturar com a marca e o botao */
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) for (const el of document.querySelectorAll(".manifesto h2, .manifesto p"))
  gsap.fromTo(el, { opacity: 1 }, { opacity: 0, ease: "none", immediateRender: false, scrollTrigger: { trigger: el, start: "top 170px", end: "top 72px", scrub: true } });

/* abertura -> pedra: o MULON sobe e a tela vira pedra antes do manifesto */
const cafe = $("#cafe"), virada = $("#virada");
ScrollTrigger.create({
  trigger: "#abertura", start: "top top", end: "bottom bottom", scrub: true,
  onUpdate: (st) => {
    const p = st.progress;
    cafe.style.transform = `translateY(${-p * 18}vh) scale(${1 + p * 0.08})`;
    virada.style.opacity = Math.min(1, Math.max(0, (p - 0.6) / 0.4));
  },
});
/* barra: escura sobre a pedra */
for (const [sel, ate] of [["#abertura", ".manifesto"], ["#ato5", ".fecho"]]) {
  ScrollTrigger.create({ trigger: sel, start: sel === "#abertura" ? "top bottom" : "top 40px", endTrigger: ate, end: "bottom 40px", toggleClass: { targets: "#barra", className: "na-pedra" } });
}

if (!comQuadros && !pede.get("ir") && location.hash.length < 2) await Promise.race([coberto, new Promise((ok) => setTimeout(ok, 20000))]);

/* ---------- camada 3D ---------- */
const canvas3d = $("#cena3d");
let cena = null;
/* se algum arquivo do 3D nao chegar, o site segue com as imagens paradas */
const [m3d, mObjetos, mXicara, mPrato] = await modulos;
const { nivelDoAparelho, criaCena3d } = m3d;
const nivel = nivelDoAparelho ? nivelDoAparelho() : 0;
html.dataset.nivel = nivel;
if (comQuadros) html.classList.add("com-quadros");
else if (nivel === 0) html.classList.add("sem-3d");
else {
  try { cena = criaCena3d(canvas3d, nivel); } catch (e) { console.error(e); html.classList.add("sem-3d"); }
}

/* ---------- atos ----------
   Cada ato tem a sua secao (com a rolagem presa) e o seu objeto. Enquanto uma secao sai e a outra entra,
   cada objeto anda junto com a tela do seu ato (os dois sao desenhados no mesmo canvas). */
const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => x * x * (3 - 2 * x);
const emPe = (camera, longe) => (camera.aspect < 1 ? longe : 1);   // celular em pe: camera mais longe
const { velura, prato, bolsa, banco } = mObjetos, { xicara, servico } = mXicara, { poeVapor, poeSombra } = mPrato;

/* Ato III: a palavra acende ate o mesmo ponto da tela em que a bolsa ja ficou nova */
const palavra3 = $("#ato3 .palavra");
let esq3 = 0, novo3 = -1;
const mede3 = () => { esq3 = palavra3.getBoundingClientRect().left; };
addEventListener("resize", mede3); document.fonts.ready.then(mede3); mede3();
const acende3 = (x) => { novo3 = x; palavra3.style.setProperty("--novo", `${Math.round(x * innerWidth - esq3)}px`); };

/* Ato IV: as letras de "Montar" sobem para o lugar logo no comeco, uma depois da outra, sempre retas */
let letras4 = [...document.querySelectorAll("#ato4 .letra")];

/* Ato V: a palavra enche junto com a xicara, na cor da bebida */
const palavra5 = $("#ato5 .palavra"), bebida5 = $("#bebida");
const idioma = window.MulonIdioma;
const serve5 = (cor, nivel5, nome) => {
  palavra5.style.setProperty("--cor", cor); palavra5.style.setProperty("--cheio", nivel5);
  if (idioma) nome = idioma.bebida(nome);
  if (bebida5.textContent !== nome) bebida5.textContent = nome;
};
/* trocou o idioma: as letras de "Montar" sao outras e a palavra do Ato III mudou de largura */
if (idioma) idioma.quando(() => { letras4 = [...document.querySelectorAll("#ato4 .letra")]; mede3(); if (window.ScrollTrigger) ScrollTrigger.update(); });

/* poe a camera numa orbita e olha para o alvo; rola = inclinacao do quadro (radianos) */
function orbita(camera, ang, elev, dist, alvoY, alvoX = 0, rola = 0) {
  camera.position.set(alvoX + Math.sin(ang) * Math.cos(elev) * dist, alvoY + Math.sin(elev) * dist, Math.cos(ang) * Math.cos(elev) * dist);
  camera.lookAt(alvoX, alvoY, 0); if (rola) camera.rotateZ(rola);
}

/* texto(p, d): o que a rolagem escreve na pagina. d = dados do quadro pronto (celular); sem d, o 3D ao vivo informa */
const ATOS = [
  { /* I · Girar: comeca colada na lamina, abre para o aparelho inteiro, da a volta e mergulha de novo */
    id: "ato1", repouso: 0.36, fotos: 90,
    carregar: async (renderer) => {
      const r = await velura(renderer, nivel <= 2);
      // o eixo do giro e o corpo do aparelho, nao o meio do conjunto (a cabeca circular fica ao lado)
      r.grupo.position.x = -r.grupo.children[0].position.x * r.grupo.scale.x;
      return r;
    },
    texto(p) { $("#graus").textContent = Math.round(p * 360); },
    aplicar(p, camera, grupo, extra) {
      const abre = ease(limita(p / 0.26)), perto = ease(limita((p - 0.76) / 0.24)), altura = grupo.userData.altura, cola = 1 - abre;
      const dist = extra.distancia * emPe(camera, 1.22) * (1 - cola * 0.56 - perto * 0.6);
      const elev = 0.30 * cola + 0.10 * abre + 0.16 * Math.sin(Math.PI * limita((p - 0.2) / 0.6)) + perto * 0.34;
      orbita(camera, -0.75 + p * Math.PI * 2, elev, dist, altura * (0.5 + cola * 0.36 + perto * 0.38), 0, -0.16 * cola + 0.12 * perto);
    },
  },
  { /* II · Provar: de cima, o prato e um mapa; a camera desce em espiral, passa pelo vapor e chega na altura da mesa */
    id: "ato2", repouso: 0.6, fotos: 60,
    carregar: async (renderer, _, fraca) => {
      const r = await prato(renderer, nivel <= 2);
      r.ambiente = 1.15;                                    // mais reflexo: o cobre precisa dele para parecer metal
      const sombra = poeSombra(r.grupo), vapor = poeVapor(r.grupo, fraca || nivel <= 2);
      r.anima = (t, camera) => { sombra(camera); vapor(t, camera); };
      return r;
    },
    aplicar(p, camera, grupo) {
      const desce = ease(limita(p / 0.74)), perto = ease(limita((p - 0.42) / 0.58));
      const dist = (5.0 - desce * 0.7 - perto * 2.12) * emPe(camera, 1.62 - perto * 0.42);
      orbita(camera, -1.35 + p * 2.15, 1.5 - desce * 1.08, dist, grupo.userData.altura * (0.25 + perto * 0.3), 0, 0.10 * Math.sin(Math.PI * p));
    },
  },
  { /* III · Restaurar: a camera anda de lado, baixa ate o couro e a bolsa fica nova da esquerda para a direita */
    id: "ato3", repouso: 0.5, fotos: 60,
    carregar: (renderer, _, fraca) => bolsa(renderer, nivel <= 2, fraca),
    texto(p, d) { if (d) acende3(d.x); },
    aplicar(p, camera, grupo, extra) {
      const anda = ease(limita((p - 0.12) / 0.66)), perto = Math.sin(Math.PI * limita((p - 0.04) / 0.84)), fim = ease(limita((p - 0.8) / 0.2));
      const frente = -0.82 + anda * 1.64;                    // a bolsa vai de cerca de -0,8 a 0,8
      const alvoX = perto * (-0.34 + anda * 0.68), alvoY = grupo.userData.altura * (0.47 - perto * 0.015 + (camera.aspect < 1 ? perto * 0.05 : 0));
      orbita(camera, -0.72 + p * 1.3, 0.34 - perto * 0.26 + fim * 0.06, (4.45 - p * 0.45 - perto * 0.98) * emPe(camera, 1.5 + perto * 0.16), alvoY, alvoX, 0.07 * Math.sin(Math.PI * 2 * p));
      extra.frente(frente);
      camera.updateMatrixWorld();
      acende3(p <= 0.12 ? -1 : p >= 0.78 ? 2 : +(camera.position.clone().set(frente, alvoY, 0.25).project(camera).x * 0.5 + 0.5).toFixed(3));
    },
  },
  { /* IV · Montar: a camera sai de dentro da nuvem de pecas, da meia volta enquanto tudo se encaixa e termina baixa */
    id: "ato4", repouso: 1, fotos: 72,
    carregar: async (renderer) => {
      const r = await banco(renderer, nivel <= 2, { estrutura: "#70757b", estofado: "#6a3a22" });   // aco cinza e couro: claros o bastante para nao sumir no preto
      r.ambiente = 1.2;
      return r;
    },
    texto(p, d) {                                           // as letras nao esperam o 3D carregar
      letras4.forEach((l, i) => { const k = 1 - ease(limita((p + 0.05 - i * 0.025) / 0.14)); l.style.transform = k ? `translateY(${(k * 105).toFixed(1)}%)` : ""; });
      if (d) $("#pecas").textContent = d.n;
    },
    aplicar(p, camera, grupo, extra) {
      const m = limita((p - 0.08) / 0.76), junta = ease(m), sai = ease(limita(p / 0.22));
      $("#pecas").textContent = extra.monta(m);
      const dist = (3.5 + sai * 2.2 - junta * 1.95) * emPe(camera, 1.78 + junta * 0.1);
      orbita(camera, -1.55 + ease(p) * 1.95, 0.62 - ease(p) * 0.46, dist, grupo.userData.altura * 0.5, 0, 0.09 * (1 - sai));
    },
  },
  { /* V · Servir: quatro bebidas na mesma xicara; no fim a camera sobe e olha para dentro do cafe, como na abertura */
    id: "ato5", repouso: 1, fotos: 72,
    carregar: (renderer) => xicara(renderer, nivel <= 2),
    texto(p, d) {
      if (d) return serve5(...d.s);
      if (!servico) return;
      const s = servico(p / 0.94); serve5(s.bebida.cor, s.nivel.toFixed(3), s.bebida.nome);
    },
    aplicar(p, camera, grupo, extra) {
      extra.sirva(p / 0.94); const perto = ease(limita((p - 0.80) / 0.2));
      orbita(camera, -0.95 + p * 2.1, 0.50 + Math.sin(p * Math.PI) * 0.14 + perto * 0.42, (5.8 - p * 0.3 - perto * (nivel <= 1 ? 0.9 : 1.5)) * emPe(camera, 1.36 + perto * 0.42), 0.62 - perto * 0.06, 0, -0.06 * Math.sin(Math.PI * 2 * p));
    },
  },
];
let saltando = false;   // num salto longo, os atos do caminho nao carregam
for (const ato of ATOS) {
  const sec = document.getElementById(ato.id), link = $(`[data-ato="${ato.id}"]`);
  ScrollTrigger.create({ trigger: sec, start: "top 50%", end: "bottom 50%", toggleClass: { targets: link, className: "ativo" } });
  if (!cena && !comQuadros) continue;
  const quadros = comQuadros ? criaQuadros(sec, ato.id, { economia }) : null;
  if (cena) cena.registra(ato.id, ato);
  if (ato.id === "ato4") $("#pecas").textContent = reduzido ? 73 : 0;
  const telaAto = sec.querySelector(".ato-tela");
  const falhou = (e) => { console.error(e); sec.classList.add("sem-3d"); if (ato.id === "ato4") $("#pecas").textContent = 73; };
  const prepara = () => (quadros ? quadros.prepara() : cena.prepara(ato.id)).then(() => { sec.classList.add("pronto"); atualiza(); }).catch(falhou);
  ato.prepara = prepara; ato.preparado = () => (quadros ? quadros.preparado : cena.preparado(ato.id));
  let opaco = "";
  const atualiza = () => {
    const r = sec.getBoundingClientRect(), H = cena ? cena.altura : telaAto.clientHeight;
    const fora = r.top > 0 ? r.top : Math.min(0, r.bottom - H);       // quanto a tela do ato esta deslocada (px)
    const p = reduzido ? ato.repouso : limita(-r.top / (r.height - H));
    if (ato.texto) ato.texto(p, quadros && quadros.dados(p));
    const o = limita(1.15 - Math.abs(fora) / (H * 0.42)).toFixed(2);   // os textos somem ao sair, antes de bater na barra do alto
    if (o !== opaco) telaAto.style.opacity = opaco = o;
    if (quadros) quadros.mostra(p); else cena.mostra(ato.id, p, fora);
  };
  // baixa o ato uma tela antes (no celular, duas)
  ScrollTrigger.create({ trigger: sec, start: comQuadros ? "top 300%" : "top 200%", once: true, onEnter: () => { atualiza(); if (!saltando) prepara(); } });
  ScrollTrigger.create({ trigger: sec, start: "top bottom", end: "bottom top", onUpdate: atualiza, onToggle: atualiza, onRefresh: atualiza });
  if (quadros) ScrollTrigger.create({ trigger: sec, start: "top 190%", end: "bottom -90%", onToggle: (s) => quadros.perto(s.isActive) });
  ato.quadros = quadros;
}
/* preparar um ato da um tranco: entao os atos sao preparados um por vez, sempre com a rolagem parada,
   comecando logo depois da abertura. Quando a pessoa chega, o ato ja esta pronto */
if (cena || comQuadros) {
  let ultima = 0, ocupado = false;
  addEventListener("scroll", () => { ultima = performance.now(); }, { passive: true });
  const ocioso = window.requestIdleCallback || ((f) => setTimeout(f, 50));
  const proximo = () => {
    const prox = ATOS.find((a) => a.prepara && !a.preparado());
    if (!prox) return;
    if (comQuadros && document.getElementById(prox.id).getBoundingClientRect().top > innerHeight * 5) { setTimeout(proximo, 1000); return; }   // celular: nao gastar dados com o que esta longe
    if (ocupado || saltando || !html.classList.contains("abriu") || performance.now() - ultima < 450) { setTimeout(proximo, 300); return; }
    ocioso(() => {
      if (performance.now() - ultima < 450) { setTimeout(proximo, 300); return; }
      ocupado = true;
      Promise.resolve(prox.prepara()).finally(() => { ocupado = false; setTimeout(proximo, 700); });
    }, { timeout: 2000 });
  };
  setTimeout(proximo, comQuadros ? 1500 : 2500);
}
/* indice dos atos: escuro quando esta sobre a pedra (vira antes da pedra chegar no meio da tela) */
ScrollTrigger.create({ trigger: "#ato5", start: "top 80%", end: "bottom 50%", toggleClass: { targets: "#indice", className: "na-pedra" } });
/* visivel do primeiro ao ultimo ato */
ScrollTrigger.create({ trigger: "#ato1", start: "top 40%", endTrigger: "#" + ATOS[ATOS.length - 1].id, end: "bottom 62%", toggleClass: { targets: "#indice", className: "visivel" } });

/* links da propria pagina. Perto: rola. Longe: escurece, salta e clareia (atravessar tudo carregaria os cinco objetos de uma vez) */
const cortina = $("#cortina");
async function vaiPara(alvo) {
  const el = alvo === "#topo" ? $("#abertura") : $(alvo); if (!el) return;
  const y = alvo === "#topo" ? 0 : el.getBoundingClientRect().top + scrollY;
  const longe = Math.abs(y - scrollY) > innerHeight * 2.2;
  const rola = (op) => (lenis ? lenis.scrollTo(y, { force: true, ...op }) : scrollTo(0, y));
  if (reduzido || !longe) rola({ duration: 1.2 });
  else {
    saltando = true; cortina.classList.add("fecha");
    await new Promise((ok) => setTimeout(ok, 260));
    rola({ immediate: true }); ScrollTrigger.update();
    const ato = ATOS.find((a) => a.id === el.id); if (ato && ato.prepara) ato.prepara();
    await new Promise((ok) => setTimeout(ok, 120));
    saltando = false; cortina.classList.remove("fecha");
    dispatchEvent(new Event("scroll"));
  }
  const foco = el.querySelector("h1, h2"); if (foco) { foco.tabIndex = -1; foco.focus({ preventScroll: true }); }   // o teclado continua de onde a pessoa chegou
}
document.querySelectorAll('.indice a, .marca, a[href="#orcamento"]').forEach((a) => a.addEventListener("click", (e) => {
  e.preventDefault(); vaiPara(a.getAttribute("href"));
}));
/* link direto (ex.: mulon/#orcamento): pula a abertura e vai para la */
if (/^#(ato[1-5]|orcamento)$/.test(location.hash)) { document.getElementById("pular").click(); abriu(); setTimeout(() => vaiPara(location.hash), 300); }

document.fonts.ready.then(() => ScrollTrigger.refresh());   // a fonte muda a altura do manifesto
window.__mulon = { cena, nivel, lenis, atos: ATOS, comQuadros };
/* ferramenta de casa (?captura): fotografa um ato num ponto da rolagem, para montar os quadros do celular */
if (captura && cena) window.__foto = (id, p, w, h, q) => {
  const ato = ATOS.find((a) => a.id === id), foto = cena.foto(id, p, w, h, q), d = {};
  if (id === "ato3") d.x = novo3;
  if (id === "ato4") d.n = +$("#pecas").textContent;
  if (id === "ato5") { const s = servico(p / 0.94); d.s = [s.bebida.cor, s.nivel.toFixed(3), s.bebida.nome]; }
  return { foto, d, fotos: ato.fotos };
};

/* atalho de teste: ?ir=ato1&p=0.5 pula a abertura e vai direto para aquele ponto do ato */
if (pede.get("ir")) {
  document.getElementById("pular").click();
  abriu();
  setTimeout(() => {
    const sec = document.getElementById(pede.get("ir")); if (!sec) return;
    const y = sec.offsetTop + (sec.offsetHeight - innerHeight) * (+pede.get("p") || 0);
    lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
    ScrollTrigger.update();
  }, 400);
}
