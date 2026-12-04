/* Mulon - atos no celular: em vez de calcular o 3D ao vivo, mostra quadros ja fotografados do proprio 3D do site.
   Cada ato e um arquivo so (assets/quadros/<ato>.bin): [tamanho do cabecalho, u32][cabecalho JSON][imagens WebP].
   As imagens vem do grosso ao fino (uma a cada 8, depois a cada 4...): poucos KB ja bastam para comecar.
   Guarda as imagens comprimidas e so deixa abertas as vizinhas da atual. */
const ABERTAS = 26, JUNTAS = 3, deitado = matchMedia("(min-aspect-ratio: 1/1)");   // celular deitado tem os quadros dele (<ato>-d.bin)

async function abre(blob) {
  if (window.createImageBitmap) { try { return await createImageBitmap(blob); } catch (e) { /* tenta pelo <img> */ } }
  const im = new Image(), u = URL.createObjectURL(blob); im.src = u;
  try { await im.decode(); } finally { URL.revokeObjectURL(u); }
  return im;
}

export function criaQuadros(sec, id, { economia = false } = {}) {
  const capa = document.createElement("div"); capa.className = "ato-quadros"; capa.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d"); capa.append(cv); sec.querySelector(".ato-fundo").after(capa);
  let cab = null, alvo = 0, pos = null, naTela = -1, andando = false, baixando = null, perto = false, ultimoP = 0, vez = 0;
  const blobs = new Map(), abertas = new Map(), abrindo = new Set();
  let primeira; const temPrimeira = new Promise((ok) => (primeira = ok));

  function desenha() {
    let melhor = -1, d = 1e9;
    for (const k of abertas.keys()) { const x = Math.abs(k - pos); if (x < d) { d = x; melhor = k; } }
    if (melhor < 0 || melhor === naTela) return;
    naTela = melhor; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(abertas.get(melhor), 0, 0); primeira();
  }
  function pedeVizinhas() {
    if (!cab || !perto) return;
    const i = Math.round(alvo);
    const fila = [...blobs.keys()].filter((k) => !abertas.has(k) && !abrindo.has(k) && Math.abs(k - i) <= ABERTAS / 2 + 4).sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
    while (abrindo.size < JUNTAS && fila.length) {
      const k = fila.shift(); abrindo.add(k);
      const v = vez;
      abre(blobs.get(k)).then((im) => {
        if (v !== vez) { if (im.close) im.close(); return; }
        abertas.set(k, im);
        if (abertas.size > ABERTAS) {
          const longe = [...abertas.keys()].sort((a, b) => Math.abs(b - alvo) - Math.abs(a - alvo))[0];
          const x = abertas.get(longe); abertas.delete(longe); if (x.close) x.close();
        }
      }).catch(() => { if (v === vez) blobs.delete(k); }).finally(() => { if (v !== vez) return; abrindo.delete(k); if (pos !== null) desenha(); pedeVizinhas(); });
    }
  }
  /* a imagem alcanca o dedo em poucos quadros: amacia o passo entre uma foto e outra */
  function anda() {
    const falta = alvo - pos;
    pos = Math.abs(falta) < 0.35 ? alvo : pos + falta * 0.38;
    desenha();
    if (pos !== alvo) requestAnimationFrame(anda); else andando = false;
  }

  async function baixa() {
    const minha = ++vez, r = await fetch(`assets/quadros/${id}${deitado.matches ? "-d" : ""}.bin`); if (!r.ok || !r.body) throw new Error("quadros " + id);
    const rd = r.body.getReader(); let resto = new Uint8Array(0), k = 0;
    for (;;) {
      const { done, value } = await rd.read(); if (done) break; if (minha !== vez) { rd.cancel(); return; }       // virou o aparelho no meio
      const junto = new Uint8Array(resto.length + value.length); junto.set(resto); junto.set(value, resto.length); resto = junto;
      if (!cab) {
        if (resto.length < 4) continue;
        const n = new DataView(resto.buffer, resto.byteOffset).getUint32(0, true); if (resto.length < 4 + n) continue;
        cab = JSON.parse(new TextDecoder().decode(resto.subarray(4, 4 + n))); resto = resto.slice(4 + n);
        cv.width = cab.w; cv.height = cab.h; mostra(ultimoP);
      }
      let chegou = false;
      while (k < cab.n && resto.length >= cab.tam[k]) { blobs.set(cab.ordem[k], new Blob([resto.subarray(0, cab.tam[k])], { type: "image/webp" })); resto = resto.slice(cab.tam[k]); k++; chegou = true; }
      if (chegou) pedeVizinhas();
      if (economia && k >= cab.n / 4) { rd.cancel(); break; }      // quem economiza dados recebe uma foto a cada quatro
    }
    if (!cab || !blobs.size) throw new Error("quadros vazios " + id);
  }
  function mostra(p) {
    ultimoP = p; if (!cab) return;
    alvo = p * (cab.n - 1); if (pos === null) pos = alvo;
    pedeVizinhas();
    if (!andando) { andando = true; requestAnimationFrame(anda); }
  }
  deitado.addEventListener("change", () => {                       // virou o aparelho: troca de jogo de quadros
    if (!baixando) return;
    for (const x of abertas.values()) if (x.close) x.close();
    abertas.clear(); blobs.clear(); abrindo.clear(); cab = null; pos = null; naTela = -1; baixa().catch(console.error);
  });
  return {
    prepara() { if (!baixando) baixando = baixa().then(() => temPrimeira); return baixando; },
    get preparado() { return !!baixando; }, primeira: temPrimeira, mostra,
    /* longe da tela nao guarda imagem aberta */
    perto(sim) { perto = sim; if (sim) pedeVizinhas(); else { for (const x of abertas.values()) if (x.close) x.close(); abertas.clear(); } },
    dados(p) { return cab ? cab.dados[Math.round(p * (cab.n - 1))] : null; },
    get estado() { return { naTela, alvo, abertas: abertas.size, chegaram: blobs.size, n: cab && cab.n }; },
  };
}
