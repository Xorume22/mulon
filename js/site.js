/* Mulon - o site: abertura, rolagem suave (Lenis no relogio do GSAP), indice dos atos e a camada 3D.
   Os atos ficam na lista ATOS: cada um diz como carregar o objeto e como a camera anda com a rolagem. */
import { iniciaAbertura } from "./abertura.js";

const $ = (s) => document.querySelector(s);
const html = document.documentElement;
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
scrollTo(0, 0);

await new Promise((ok) => (window.gsap && window.Lenis ? ok() : addEventListener("load", ok, { once: true })));
const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);

/* rolagem suave: Lenis anda no relogio do GSAP e avisa o ScrollTrigger (travada durante a abertura) */
let lenis = null;
if (!reduzido) {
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
let liberou; const podeMontar = new Promise((ok) => (liberou = ok));
iniciaAbertura({ aoTerminar: () => { abriu(); setTimeout(liberou, 900); }, aoTocar: () => setTimeout(liberou, 900) });
setTimeout(abriu, 20000);   // ultima garantia: a pagina nunca fica presa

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

/* a cena 3D e pesada de montar: espera o video estar tocando (ou a abertura acabar) para nao travar o comeco */
if (!new URLSearchParams(location.search).get("ir") && location.hash.length < 2) await Promise.race([podeMontar, new Promise((ok) => setTimeout(ok, 6000))]);

/* ---------- camada 3D ---------- */
const canvas3d = $("#cena3d");
let cena = null;
/* se algum arquivo do 3D nao chegar, o site segue com as imagens paradas */
const [m3d, mObjetos, mXicara, mPrato] = await Promise.all(["./cena3d.js", "./objetos.js", "./xicara.js", "./prato-extras.js"].map((u) => import(u))).catch((e) => { console.error(e); return [{}, {}, {}, {}]; });
const { nivelDoAparelho, criaCena3d } = m3d;
const nivel = nivelDoAparelho ? nivelDoAparelho() : 0;
html.dataset.nivel = nivel;
if (nivel === 0) html.classList.add("sem-3d");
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
let esq3 = 0;
const mede3 = () => { esq3 = palavra3.offsetLeft; };
addEventListener("resize", mede3); document.fonts.ready.then(mede3); mede3();

/* Ato IV: as letras de "Montar" se encaixam junto com as pecas */
const letras4 = [...document.querySelectorAll("#ato4 .letra")];
const SOLTAS4 = [[-12, -46, -9], [5, 40, 7], [-4, -58, 5], [9, 52, -8], [2, -40, 10], [14, 46, 8]];   // x e y em % da letra, giro em graus

/* Ato V: a palavra enche junto com a xicara, na cor da bebida */
const palavra5 = $("#ato5 .palavra"), bebida5 = $("#bebida");

const ATOS = [
  { /* I · Girar: volta inteira e close na lamina */
    id: "ato1", repouso: 0.06, palavra: [11, -3],
    carregar: async (renderer) => {
      const r = await velura(renderer, nivel <= 2);
      // o eixo do giro e o corpo do aparelho, nao o meio do conjunto (a cabeca circular fica ao lado)
      r.grupo.position.x = -r.grupo.children[0].position.x * r.grupo.scale.x;
      return r;
    },
    aplicar(p, camera, grupo, extra) {
      const ang = -0.45 + p * Math.PI * 2, perto = ease(limita((p - 0.72) / 0.28)), altura = grupo.userData.altura;
      const dist = extra.distancia * (1 - perto * 0.6) * emPe(camera, 1.3);
      const alt = extra.elevacao + 0.35 * (1 - p) + perto * 1.5;
      const alvo = altura * (0.5 + perto * 0.4);
      camera.position.set(Math.sin(ang) * dist, alvo + alt * dist * 0.35, Math.cos(ang) * dist);
      camera.lookAt(0, alvo, 0);
      $("#graus").textContent = Math.round(p * 360);
    },
  },
  { /* II · Provar: de cima, o prato e um mapa; a camera desce ate a altura da mesa e chega perto */
    id: "ato2", repouso: 0.6, palavra: [5, -5],
    carregar: async (renderer, _, fraca) => {
      const r = await prato(renderer, nivel <= 2);
      r.ambiente = 1.15;                                    // mais reflexo: o cobre precisa dele para parecer metal
      const sombra = poeSombra(r.grupo), vapor = poeVapor(r.grupo, fraca || nivel <= 2);
      r.anima = (t, camera) => { sombra(camera); vapor(t, camera); };
      return r;
    },
    aplicar(p, camera, grupo) {
      const desce = ease(limita(p / 0.78)), perto = ease(limita((p - 0.45) / 0.55));
      const elev = 1.5 - desce * 1.2;                       // de 86 graus (quase em pe) ate 17 graus
      const ang = -0.5 + p * 1.15;
      const dist = (4.9 - desce * 0.7 - perto * 1.7) * emPe(camera, 1.75 - perto * 0.5);
      const alvo = grupo.userData.altura * (0.25 + perto * 0.15);
      camera.position.set(Math.sin(ang) * Math.cos(elev) * dist, alvo + Math.sin(elev) * dist, Math.cos(ang) * Math.cos(elev) * dist);
      camera.lookAt(0, alvo, 0);
    },
  },
  { /* III · Restaurar: a camera anda de lado e a bolsa fica nova da esquerda para a direita */
    id: "ato3", repouso: 0.5, palavra: null,
    carregar: (renderer, _, fraca) => bolsa(renderer, nivel <= 2, fraca),
    aplicar(p, camera, grupo, extra) {
      const anda = ease(limita((p - 0.12) / 0.66)), perto = Math.sin(Math.PI * limita((p - 0.04) / 0.84));
      const frente = -0.82 + anda * 1.64;                    // a bolsa vai de cerca de -0,8 a 0,8
      const ang = -0.5 + p * 1.0, dist = (4.3 - p * 0.5 - perto * 1.05) * emPe(camera, 1.65 - perto * 0.05);
      const alvoX = perto * (-0.28 + anda * 0.56), alvoY = grupo.userData.altura * (0.47 - perto * 0.07) + (camera.aspect < 1 ? 0.3 : 0);   // celular: bolsa mais embaixo, longe da frase
      camera.position.set(alvoX + Math.sin(ang) * dist, alvoY + dist * 0.17, Math.cos(ang) * dist);
      camera.lookAt(alvoX, alvoY, 0);
      extra.frente(frente);
      camera.updateMatrixWorld();
      const x = p <= 0.12 ? -1 : p >= 0.78 ? 2 : camera.position.clone().set(frente, alvoY, 0.25).project(camera).x * 0.5 + 0.5;
      palavra3.style.setProperty("--novo", `${Math.round(x * cena.largura - esq3)}px`);
    },
  },
  { /* IV · Montar: 44 pecas soltas se encaixam em ordem de oficina; a camera quase nao se mexe */
    id: "ato4", repouso: 1, palavra: null,
    carregar: async (renderer) => {
      const r = await banco(renderer, nivel <= 2, { estrutura: "#8a573a", estofado: "#463a32" });   // estrutura em cobre: separa das letras claras
      r.ambiente = 1.1;
      return r;
    },
    texto(p) {                                              // as letras nao esperam o 3D carregar
      const m = limita((p - 0.08) / 0.76), emPe_ = innerWidth < innerHeight;
      letras4.forEach((l, i) => {
        const k = 1 - ease(limita((m - i * 0.15) / 0.22)), s = SOLTAS4[i];
        l.style.transform = `translate(${s[0] * k}%, ${s[1] * k * (emPe_ && s[1] < 0 ? 0.35 : 1)}%) rotate(${s[2] * k}deg)`;
      });
    },
    aplicar(p, camera, grupo, extra) {
      const m = limita((p - 0.08) / 0.76), junta = ease(m);
      $("#pecas").textContent = extra.monta(m);
      const ang = -0.68 + p * 0.3, elev = 0.5 - p * 0.2, dist = (5.5 - junta * 1.6) * emPe(camera, 1.75);
      const alvoY = grupo.userData.altura * 0.5 + (camera.aspect < 1 ? 0.3 : 0);
      camera.position.set(Math.sin(ang) * Math.cos(elev) * dist, alvoY + Math.sin(elev) * dist, Math.cos(ang) * Math.cos(elev) * dist);
      camera.lookAt(0, alvoY, 0);
    },
  },
  { /* V · Servir: a rolagem serve quatro bebidas na mesma xicara e termina no cafe da abertura */
    id: "ato5", repouso: 1, palavra: null,
    carregar: (renderer) => xicara(renderer, nivel <= 2),
    texto(p) {
      const s = servico(p / 0.94);
      palavra5.style.setProperty("--cor", s.bebida.cor);
      palavra5.style.setProperty("--cheio", s.nivel.toFixed(3));
      if (bebida5.textContent !== s.bebida.nome) bebida5.textContent = s.bebida.nome;
    },
    aplicar(p, camera, grupo, extra) {
      extra.sirva(p / 0.94); const perto = ease(limita((p - 0.8) / 0.2));
      const ang = -0.75 + p * 1.75, elev = 0.62 + Math.sin(p * Math.PI) * 0.1 + perto * 0.12;
      const dist = (5.9 - p * 0.3 - perto * 0.35) * emPe(camera, 1.5), alvoY = 0.62 + (camera.aspect < 1 ? 0.25 : 0) - perto * 0.3;
      camera.position.set(Math.sin(ang) * Math.cos(elev) * dist, alvoY + Math.sin(elev) * dist, Math.cos(ang) * Math.cos(elev) * dist);
      camera.lookAt(0, alvoY, 0);
    },
  },
];

let saltando = false;   // num salto longo, os atos do caminho nao carregam
for (const ato of ATOS) {
  const sec = document.getElementById(ato.id), link = $(`[data-ato="${ato.id}"]`);
  if (!reduzido && ato.palavra) gsap.fromTo(sec.querySelector(".palavra"), { xPercent: ato.palavra[0] }, { xPercent: ato.palavra[1], ease: "none", scrollTrigger: { trigger: sec, start: "top top", end: "bottom bottom", scrub: true } });
  ScrollTrigger.create({ trigger: sec, start: "top 50%", end: "bottom 50%", toggleClass: { targets: link, className: "ativo" } });
  if (!cena) continue;
  cena.registra(ato.id, ato);
  if (ato.id === "ato4") $("#pecas").textContent = reduzido ? 44 : 0;
  const telaAto = sec.querySelector(".ato-tela");
  const prepara = () => cena.prepara(ato.id).then(() => sec.classList.add("pronto")).catch((e) => { console.error(e); sec.classList.add("sem-3d"); if (ato.id === "ato4") $("#pecas").textContent = 44; });
  ato.prepara = prepara;
  const atualiza = () => {
    const r = sec.getBoundingClientRect(), H = cena.altura;
    const fora = r.top > 0 ? r.top : Math.min(0, r.bottom - H);       // quanto a tela do ato esta deslocada (px)
    const p = reduzido ? ato.repouso : limita(-r.top / (r.height - H));
    if (ato.texto) ato.texto(p);
    telaAto.style.opacity = limita(1.15 - Math.abs(fora) / (H * 0.42)).toFixed(2);   // os textos somem ao sair, antes de bater na barra do alto
    cena.mostra(ato.id, p, fora);
  };
  // baixa o modelo uma tela antes
  ScrollTrigger.create({ trigger: sec, start: "top 200%", once: true, onEnter: () => { atualiza(); if (!saltando) prepara(); } });
  ScrollTrigger.create({ trigger: sec, start: "top bottom", end: "bottom top", onUpdate: atualiza, onToggle: atualiza, onRefresh: atualiza });
}
/* quando a rolagem descansa, adianta o preparo do proximo ato (assim ele nao pesa no meio do movimento) */
if (cena) {
  let parou = 0;
  addEventListener("scroll", () => {
    clearTimeout(parou);
    parou = setTimeout(() => {
      const prox = ATOS.find((a) => !cena.preparado(a.id));
      if (prox && html.classList.contains("abriu") && document.getElementById(prox.id).getBoundingClientRect().top < innerHeight * 5) prox.prepara();
    }, 260);
  }, { passive: true });
}

/* indice dos atos: escuro quando esta sobre a pedra */
ScrollTrigger.create({ trigger: "#ato5", start: "top 52%", end: "bottom 50%", toggleClass: { targets: "#indice", className: "na-pedra" } });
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
window.__mulon = { cena, nivel, lenis };

/* atalho de teste: ?ir=ato1&p=0.5 pula a abertura e vai direto para aquele ponto do ato */
const pede = new URLSearchParams(location.search);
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
