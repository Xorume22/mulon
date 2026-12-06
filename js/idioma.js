/* Mulon - idioma.js: o mesmo sistema de tres linguas da Velura (pt, en, es).
   As MESMAS chaves nos tres blocos. No HTML: data-t (texto), data-th (texto com <br>), data-ta (aria-label), data-talt (alt).
   Escolha salva no navegador ("mulon-lang"); na primeira visita, o primeiro idioma do navegador que o site tem (senao ingles).
   Roda antes do site.js (script comum no fim do <body>) e expoe window.MulonIdioma. */
(() => {
  const T = {
    pt: {
      ttl: "Mulon · sites em três dimensões",
      mdesc: "Mulon faz sites em três dimensões: produtos que giram, pratos que dão vontade de pegar, objetos que se montam na rolagem.",
      ogt: "Mulon: sites em três dimensões",
      ogd: "Produtos que giram, pratos que dão vontade de pegar, objetos que se montam na rolagem.",
      oga: "MULON escrito em café escorrendo",
      lang: "Idioma",
      topo: "Mulon, voltar ao início",
      som: "Som", somOn: "Ligar o som", somOff: "Desligar o som",
      orc: "Pedir orçamento", assunto: "Orçamento Mulon",
      atos: "Atos",
      w1: "Girar", w2: "Provar", w3: "Restaurar", w4: "Montar", w5: "Servir",
      video: "Animação: alguém lê o jornal e toma café, deixa a caneca na beira da mesa, esbarra nela sem olhar e o café cai em cima da tela",
      h1: "Mulon: sites em três dimensões",
      leg: "Sites em três dimensões.", rola: "Role a página", pular: "Pular abertura",
      man: "Plano é passado.", manp: "O mundo tem profundidade. Seu site também deveria.",
      alt1: "Velura, aparelho rosé de duas cabeças, sobre fundo escuro",
      f1: "Seu produto, de todos os ângulos.", c1: "Velura, marca própria da Mulon",
      alt2: "Camarões empanados sobre arroz cremoso, com limão e salsinha, numa panela de cobre",
      f2: "Dá vontade de pegar com a mão.", c2: "Casa Cobre, restaurante fictício criado pela Mulon",
      alt3: "Bolsa de couro caramelo com vivo branco e ferragens douradas",
      f3: "Do gasto ao novo, no rolar da página.", c3: "Conceito: projeto demonstrativo para um ateliê de bolsas",
      alt4: "Banco de academia montado, com rolos de apoio para as pernas",
      f4: "Cada peça<br>no seu lugar.", p4: " de 73 peças", c4: "Conceito: projeto demonstrativo para uma academia",
      alt5: "Xícara preta com borda de cobre, cheia de café, num pires",
      f5: "A bebida muda.<br>A xícara fica.", c5: "Conceito: projeto demonstrativo para um café",
      fim: "Vamos tirar o seu site do plano?",
    },
    en: {
      ttl: "Mulon · websites in three dimensions",
      mdesc: "Mulon builds websites in three dimensions: products that spin, dishes you want to grab, objects that assemble as you scroll.",
      ogt: "Mulon: websites in three dimensions",
      ogd: "Products that spin, dishes you want to grab, objects that assemble as you scroll.",
      oga: "MULON written in dripping coffee",
      lang: "Language",
      topo: "Mulon, back to top",
      som: "Sound", somOn: "Turn sound on", somOff: "Turn sound off",
      orc: "Get a quote", assunto: "Mulon quote",
      atos: "Acts",
      w1: "Spin", w2: "Taste", w3: "Restore", w4: "Build", w5: "Serve",
      video: "Animation: someone reads the newspaper and drinks coffee, leaves the mug at the edge of the table, bumps it without looking and the coffee spills over the screen",
      h1: "Mulon: websites in three dimensions",
      leg: "Websites in three dimensions.", rola: "Scroll down", pular: "Skip intro",
      man: "Flat is the past.", manp: "The world has depth. Your website should too.",
      alt1: "Velura, a rose two-head device, on a dark background",
      f1: "Your product, from every angle.", c1: "Velura, Mulon's own brand",
      alt2: "Breaded shrimp over creamy rice, with lime and parsley, in a copper pan",
      f2: "You'll want to reach in and grab it.", c2: "Casa Cobre, a fictional restaurant created by Mulon",
      alt3: "Caramel leather handbag with white piping and gold hardware",
      f3: "From worn to new, as the page scrolls.", c3: "Concept: demo project for a handbag workshop",
      alt4: "Assembled gym bench with leg support rollers",
      f4: "Every part<br>in its place.", p4: " of 73 parts", c4: "Concept: demo project for a gym",
      alt5: "Black cup with a copper rim, full of coffee, on a saucer",
      f5: "The drink changes.<br>The cup stays.", c5: "Concept: demo project for a café",
      fim: "Ready to give your website depth?",
    },
    es: {
      ttl: "Mulon · sitios web en tres dimensiones",
      mdesc: "Mulon hace sitios web en tres dimensiones: productos que giran, platos que dan ganas de agarrar, objetos que se arman al desplazar.",
      ogt: "Mulon: sitios web en tres dimensiones",
      ogd: "Productos que giran, platos que dan ganas de agarrar, objetos que se arman al desplazar.",
      oga: "MULON escrito con café que escurre",
      lang: "Idioma",
      topo: "Mulon, volver al inicio",
      som: "Sonido", somOn: "Activar el sonido", somOff: "Desactivar el sonido",
      orc: "Pedir presupuesto", assunto: "Presupuesto Mulon",
      atos: "Actos",
      w1: "Girar", w2: "Probar", w3: "Restaurar", w4: "Armar", w5: "Servir",
      video: "Animación: alguien lee el periódico y toma café, deja la taza al borde de la mesa, la golpea sin mirar y el café cae sobre la pantalla",
      h1: "Mulon: sitios web en tres dimensiones",
      leg: "Sitios web en tres dimensiones.", rola: "Desplázate", pular: "Saltar intro",
      man: "Lo plano ya pasó.", manp: "El mundo tiene profundidad. Tu sitio también debería.",
      alt1: "Velura, aparato rosado de dos cabezales, sobre fondo oscuro",
      f1: "Tu producto, desde todos los ángulos.", c1: "Velura, marca propia de Mulon",
      alt2: "Camarones empanizados sobre arroz cremoso, con limón y perejil, en una olla de cobre",
      f2: "Dan ganas de agarrarlo con la mano.", c2: "Casa Cobre, restaurante ficticio creado por Mulon",
      alt3: "Bolso de cuero caramelo con ribete blanco y herrajes dorados",
      f3: "De gastado a nuevo, al desplazar la página.", c3: "Concepto: proyecto de demostración para un taller de bolsos",
      alt4: "Banco de gimnasio armado, con rodillos de apoyo para las piernas",
      f4: "Cada pieza<br>en su lugar.", p4: " de 73 piezas", c4: "Concepto: proyecto de demostración para un gimnasio",
      alt5: "Taza negra con borde de cobre, llena de café, sobre un platillo",
      f5: "La bebida cambia.<br>La taza se queda.", c5: "Concepto: proyecto de demostración para una cafetería",
      fim: "¿Le damos profundidad a tu sitio?",
    },
  };
  /* nomes das bebidas do Ato V (o 3D e os quadros do celular guardam o nome em portugues) */
  const BEBIDAS = [
    { pt: "Chá de hibisco", en: "Hibiscus tea", es: "Té de hibisco" },
    { pt: "Matcha", en: "Matcha", es: "Matcha" },
    { pt: "Latte", en: "Latte", es: "Latte" },
    { pt: "Café", en: "Coffee", es: "Café" },
  ];
  const NOMES = { pt: "Português", en: "English", es: "Español" };

  let L = null;
  try { L = localStorage.getItem("mulon-lang"); } catch (e) { /* modo anonimo */ }
  if (!T[L]) L = (navigator.languages || [navigator.language || ""]).map((l) => String(l).slice(0, 2).toLowerCase()).find((l) => T[l]);
  if (!T[L]) L = "en";

  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const ouvintes = [];
  const bebida = (nome) => { const b = BEBIDAS.find((b) => b.pt === nome || b.en === nome || b.es === nome); return b ? b[L] : nome; };

  /* largura da palavra do ato em "em" (--l no CSS): medida de novo a cada troca, porque cada lingua tem a sua palavra */
  function medePalavras() {
    $$(".ato .palavra").forEach((p) => {
      p.style.removeProperty("--l");
      const fs = parseFloat(getComputedStyle(p).fontSize);
      if (!fs) return;
      const fora = p.style.whiteSpace; p.style.width = "max-content";
      const l = p.getBoundingClientRect().width / fs;
      p.style.width = ""; p.style.whiteSpace = fora;
      if (l > 0.5) p.style.setProperty("--l", (l + 0.1).toFixed(3));   // +0,1: margem da direita e folga (em portugues da os mesmos valores que estavam fixos no CSS)
    });
  }

  function aplica() {
    const t = T[L];
    document.documentElement.lang = { pt: "pt-BR", en: "en", es: "es" }[L];
    $$("[data-t]").forEach((e) => { e.textContent = t[e.dataset.t]; if (e.hasAttribute("data-texto")) e.dataset.texto = t[e.dataset.t]; });
    $$("[data-th]").forEach((e) => { e.innerHTML = t[e.dataset.th]; });
    $$("[data-ta]").forEach((e) => e.setAttribute("aria-label", t[e.dataset.ta]));
    $$("[data-talt]").forEach((e) => (e.alt = t[e.dataset.talt]));
    /* "Montar": uma letra por <span> (sobem uma a uma no site.js) */
    const w4 = $("#ato4 .letras");
    if (w4) w4.innerHTML = [...t.w4].map((c) => `<span class="letra">${c}</span>`).join("");
    const b = $("#bebida"); if (b) b.textContent = bebida(b.textContent);
    const som = $("#som"); if (som) som.setAttribute("aria-label", som.getAttribute("aria-pressed") === "true" ? t.somOff : t.somOn);
    $$("a[href^='mailto:']").forEach((a) => { a.href = a.href.replace(/\?subject=.*$/, "?subject=" + encodeURIComponent(t.assunto)); });
    document.title = t.ttl;
    const meta = (s, v) => { const m = $(s); if (m) m.content = v; };
    meta("meta[name=description]", t.mdesc);
    meta('meta[property="og:title"]', t.ogt);
    meta('meta[property="og:description"]', t.ogd);
    meta('meta[property="og:image:alt"]', t.oga);
    meta('meta[property="og:locale"]', { pt: "pt_BR", en: "en_US", es: "es_ES" }[L]);
    $$(".idioma button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.l === L)));
    $$(".idioma-sel select").forEach((s) => (s.value = L));
    $$(".idioma-sel span").forEach((s) => (s.textContent = L.toUpperCase()));
    medePalavras();
    ouvintes.forEach((f) => { try { f(L); } catch (e) { console.error(e); } });
  }

  function troca(l) {
    if (!T[l] || l === L) return;
    L = l;
    try { localStorage.setItem("mulon-lang", L); } catch (e) { /* modo anonimo */ }
    aplica();
  }

  $$(".idioma button").forEach((x) => x.addEventListener("click", () => troca(x.dataset.l)));
  $$(".idioma-sel select").forEach((s) => {
    s.innerHTML = Object.keys(T).map((k) => `<option value="${k}">${NOMES[k]}</option>`).join("");
    s.addEventListener("change", () => troca(s.value));
  });

  window.MulonIdioma = { get L() { return L; }, t: (k) => T[L][k], bebida, quando: (f) => ouvintes.push(f) };
  aplica();
  if (document.fonts) document.fonts.ready.then(medePalavras);
})();
