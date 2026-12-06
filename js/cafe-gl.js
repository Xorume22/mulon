/* Mulon - o cafe da abertura desenhado como liquido (WebGL2).
   Passo 1: um "campo de distancia" (quanto falta para a borda do liquido em cada ponto), em resolucao menor:
            letras (calculadas uma vez) + gotas, barrigas e pingos (formas redondas unidas com solda suave,
            que e o que faz duas gotas viraram uma so, como liquido de verdade).
   Passo 2: na resolucao da tela, o campo vira um liquido com volume: borda fina cor de ambar (a luz atravessa),
            miolo escuro, brilho de janela e ponto de luz nas curvas, e a lamina de cafe que ainda cobre a tela.
   Se nao houver WebGL2, abertura.js usa o desenho antigo em 2D. */
const MAXO = 56;

const VERT = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;

const CAMPO = `#version 300 es
precision highp float;
uniform sampler2D uLetra; uniform vec2 uTam; uniform float uEsc; uniform int uN; uniform bool uEnc;
uniform vec4 uO[${MAXO * 3}];
out vec4 cor;
float smin(float a, float b, float k){ if (k <= 0.) return min(a, b); float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float elipse(vec2 p, vec2 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k1 > 0. ? k0 * (k0 - 1.) / k1 : -min(r.x, r.y); }
/* cone de pontas redondas (Inigo Quilez): a haste da gota, larga em cima e mais fina embaixo */
float cone(vec2 p, vec2 a, vec2 b, float r1, float r2){
  vec2 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2;
  if (l2 <= rr * rr + 1e-3) return min(length(p - a) - r1, length(p - b) - r2);
  float a2 = l2 - rr * rr, il2 = 1. / l2; vec2 pa = p - a; float y = dot(pa, ba), z = y - l2;
  vec2 xv = pa * l2 - ba * y; float x2 = dot(xv, xv), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
  if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
  return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uTam.y * uEsc - gl_FragCoord.y) / uEsc;
  float dl = texture(uLetra, p / uTam).r, d = dl;
  for (int i = 0; i < ${MAXO}; i++) {
    if (i >= uN) break;
    vec4 A = uO[i * 3], B = uO[i * 3 + 1], C = uO[i * 3 + 2];
    if (abs(p.x - A.x) > C.z) continue;
    float o;
    if (C.x < .5) {                                  /* gota: A = x, raiz, comprimento, raio da conta; B = raio do pe, achatamento, raio do pescoco */
      float yb = A.y + A.z, topo = A.y - B.x, pesc = yb - A.w * B.y * .8;
      float h = pesc > topo + .5 ? cone(p, vec2(A.x, topo), vec2(A.x + B.w * (pesc - topo) / max(A.z, 1.), pesc), B.x, B.z) : 1e5;   /* B.w: quanto o filete desvia para o lado ate a ponta */
      o = smin(h, elipse(p - vec2(A.x + B.w, yb), vec2(A.w, A.w * B.y)), max(.6, min(B.z, A.w) * 1.2));
    } else if (C.x < 1.5) o = elipse(p - A.xy, A.zw);                          /* barriga, pingo ou gota caindo */
    else o = length(p - vec2(A.x, clamp(p.y, A.y, A.z))) - A.w;                 /* rastro fino no vidro */
    d = smin(d, o, C.y);
  }
  d = min(d, dl + 64.) - dl;                                                   /* so o que as gotas mudam na letra */
  cor = uEnc ? vec4(clamp(d / 128. + .5, 0., 1.), 0., 0., 1.) : vec4(d, 0., 0., 1.);
}`;

const LUZ = `#version 300 es
precision highp float;
uniform sampler2D uCampo, uBorda, uLetra, uFundo; uniform vec2 uTam; uniform vec4 uCover; uniform float uPx, uEsc, uM, uKs, uFilme, uEsc2; uniform bool uEnc, uFundoOk, uLeve;
out vec4 cor;
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float campo(vec2 p){
  float d = texture(uCampo, vec2(p.x / uTam.x, 1. - p.y / uTam.y)).r;
  if (uEnc) d = (d - .5) * 128.;
  d += texture(uLetra, p / uTam).r;
  float b = texture(uBorda, vec2(p.x / uTam.x, .5)).r;
  return smin(d, b - p.y, uKs);                       /* a lamina de cafe embaixo, soldada as letras quando passa por elas */
}
/* altura da superficie: sobe da linha de contato (angulo de uns 50 graus) e assenta plana; contas e pes ficam abaulados inteiros */
float alt(float d){ float t = clamp(-d / (uM * 1.35), 0., 1.); return uM * 1.35 * sin(t * 1.5708) * .8; }
/* relevo: liquido escorrendo no vidro e liso; so tem ondas largas e compridas no sentido da gravidade (filetes),
   sem calombos curtos (com eles a lamina parecia papel amassado). Ondas feitas de senos: sem grade, sem quadradinhos. */
float altura(vec2 p){ float d = campo(p), h = alt(d);
  if (uLeve) return h;
  float x = p.x / uM, y = p.y / uM;
  float r = .55 * sin(x * .105 + 1.6 * sin(y * .021 + x * .013))                   /* filetes largos, levemente tortos */
          + .28 * sin(x * .27 + 2.1 + .9 * sin(y * .034 + 1.3))                   /* filetes estreitos */
          + .17 * sin(x * .052 - y * .017 + 4.);                                   /* ondulacao bem larga */
  return h + uM * 1.2 * r * smoothstep(0., uM * 2.5, -d); }                      /* ondas longas: inclinacao suave, pega a janela em faixas */
/* o fundo que esta atras do vidro (a mesma foto e o mesmo enquadramento "cover" do CSS) */
vec3 fundo(vec2 p){ return uFundoOk ? texture(uFundo, clamp(p * uCover.xy + uCover.zw, .001, .999)).rgb : vec3(.84, .76, .62); }
/* sujeira de cafe que fica no vidro: escorre em riscos verticais finos (nao e mancha lisa) */
float riscos(float x){ float s = 0.; s += sin(x * .043 + 1.3) * .5; s += sin(x * .117 + 4.1) * .3; s += sin(x * .29 + .7) * .2; s += sin(x * .71 + 2.2) * .12; return clamp(.55 + s * .55, 0., 1.); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uTam.y * uEsc2 - gl_FragCoord.y) / uEsc2;
  float d = campo(p);
  float b = texture(uBorda, vec2(p.x / uTam.x, .5)).r;
  float filme = p.y < b ? uFilme * smoothstep(b - uTam.y * .26, b, p.y) * riscos(p.x) : 0.;
  vec3 corpo = vec3(.15, .066, .021);                                        /* cafe grosso: quase nao passa luz (a cor medida no fim do video) */
  vec3 sig = vec3(1.05, 2.45, 4.4);                                            /* cafe absorve muito azul, pouco vermelho (Beer-Lambert) */
  if (d > uPx * 1.5) {                                                       /* fora do liquido: so o filme fino que ficou no vidro */
    vec3 tf = exp(-sig * filme * .6), af = 1. - tf;
    float a = dot(af, vec3(.33)); cor = vec4(corpo * 1.5 * a, a); return;
  }
  vec3 n = vec3(0., 0., 1.);
  if (!uLeve || d > -uM * 1.4) {                                              /* sem placa de video: so a beira e curva, o miolo e plano (economiza a conta) */
    float e = max(1.5 / uEsc2, uM * .25);                                    /* passo largo: a derivada nao pega os degraus da textura do campo */
    float gx = (altura(p + vec2(e, 0.)) - altura(p - vec2(e, 0.))) / (2. * e);
    float gy = (altura(p + vec2(0., e)) - altura(p - vec2(0., e))) / (2. * e);
    n = normalize(vec3(-gx, -gy, 1.));
  }                                                                          /* y da tela cresce para baixo */
  float s = max(-d, 0.);
  float T = 2.9 * (1. - exp(-s / (uM * 1.25)));
  T *= 1. + 1.1 * smoothstep(uM * 2.5, uM * 7., s);                          /* a lamina e funda: cafe grosso quase nao deixa ver o fundo (as letras continuam translucidas) */
  float acima = uLeve ? -uM * 3. : .5 * (texture(uLetra, (p - vec2(0., uM * 2.)) / uTam).r + texture(uLetra, (p - vec2(0., uM * 4.5)) / uTam).r);   /* so a letra: duas leituras em vez de seis */                                /* gravidade: o filme escorre, fica fino em cima de cada traco e grosso embaixo */
  T *= .5 + .5 * smoothstep(uM * 1.2, -uM * 2.5, acima);                               /* espessura otica: haste fina deixa passar luz, traco da letra e lamina nao */
  float esp = clamp(alt(d) / (uM * 1.08), 0., 1.);
  /* refracao: a gota e uma lente; perto da borda e nas contas o fundo aparece deslocado e invertido */
  vec2 desvio = -n.xy * uM * (2.2 + 5. * esp);
  vec3 atras = fundo(p + desvio);
  vec3 tr = exp(-sig * T);
  vec3 c = atras * tr + corpo * (1. - dot(tr, vec3(.4, .4, .2)));
  /* luz da janela de cima entra na conta, atravessa o cafe e junta embaixo (meia-lua clara) */
  float baixo = max(0., n.y) * (1. - n.z);
  c += vec3(.75, .36, .1) * baixo * exp(-T * .7) * .9;
  /* reflexo do ambiente: sala escura com uma janela clara em cima a esquerda (com a cruz da esquadria) */
  vec3 r = reflect(vec3(0., 0., -1.), n);
  float jan = smoothstep(.12, .24, -r.x) * smoothstep(.8, .62, -r.x) * smoothstep(.18, .32, -r.y) * smoothstep(.92, .72, -r.y);
  jan *= 1. - .9 * smoothstep(.03, .0, abs(-r.x - .45)) - .9 * smoothstep(.03, .0, abs(-r.y - .56));
  float fres = .02 + .98 * pow(1. - n.z, 5.);
  vec3 sala = mix(vec3(.05, .035, .025), vec3(.2, .15, .1), smoothstep(.2, -.6, r.y));   /* o chao reflete escuro, o teto um pouco mais claro */
  c = mix(c, sala, fres * .85);                                              /* na beira inclinada o vidro molhado espelha a sala: contorno escuro */
  c += vec3(1., .95, .88) * jan * mix(.18, 1., fres) * .9;
  vec3 L = normalize(vec3(-.5, -.8, 1.)), Hh = normalize(L + vec3(0., 0., 1.));
  float nh = max(dot(n, Hh), 0.);
  c += vec3(1., .97, .92) * pow(nh, 220.) * 1.3;                             /* ponto de luz pequeno e duro: liquido, nao plastico */
  vec3 H2 = normalize(normalize(vec3(.6, -.5, 1.)) + vec3(0., 0., 1.));      /* segunda luz, mais fraca, da direita: brilhos nos calombos */
  c += vec3(1., .93, .84) * pow(max(dot(n, H2), 0.), 70.) * .7;
  float cob = clamp(.5 - d / uPx, 0., 1.);
  vec3 tf = exp(-sig * filme * .6); float af = dot(1. - tf, vec3(.33));
  cor = vec4(c * cob + corpo * 1.5 * af * (1. - cob), cob + af * (1. - cob));
}`;

export function criaCafeGL(cv, { fraco = false, aoCarregar = null } = {}) {
  const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  /* compilar o shader leva segundos em algumas placas: com KHR_parallel_shader_compile ele compila em segundo plano
     enquanto o video toca, e so conferimos o resultado quando o cafe vai aparecer (perguntar antes trava a pagina) */
  const paralelo = !!gl.getExtension("KHR_parallel_shader_compile");
  const prog = (fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); }
    gl.linkProgram(p);
    return { p, u: null };
  };
  const confere = (o) => {
    if (o.u) return true;
    if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { console.warn("cafe-gl:", gl.getProgramInfoLog(o.p)); return false; }
    const u = {}; const n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const nome = gl.getActiveUniform(o.p, i).name.replace("[0]", ""); u[nome] = gl.getUniformLocation(o.p, nome); }
    o.u = u; return true;
  };
  const pc = prog(CAMPO), pl = prog(LUZ);
  if (!paralelo && !(confere(pc) && confere(pl))) return null;
  let estado = paralelo ? null : true;                                                            // null: ainda nao conferido
  const ok = () => { if (estado === null) estado = confere(pc) && confere(pl); return estado; };
  const flutua = !!gl.getExtension("EXT_color_buffer_float");
  const vao = gl.createVertexArray();
  const tex = (filtro = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t; };
  const tLetra = tex(), tBorda = tex(), tCampo = tex(), fbo = gl.createFramebuffer();
  const NB = 256, borda = new Float32Array(NB), objs = new Float32Array(MAXO * 12);
  let W = 0, H = 0, esc = 0.5, dpr = 1, fw = 0, fh = 0, M = 10, Ks = 10;
  /* a foto de fundo (a mesma do CSS), para o cafe refratar o que esta atras do vidro */
  const tFundo = tex(); let foto = null, fotoOk = false, fotoNome = "";
  function carregaFundo() {
    const nome = W <= H ? "abertura-fundo-pe.jpg" : "abertura-fundo.jpg";                        // igual ao CSS: (max-aspect-ratio: 1/1) usa a foto em pe
    if (nome === fotoNome) return; fotoNome = nome; fotoOk = false;
    const im = new Image(); im.decoding = "async";
    im.onload = () => { if (fotoNome !== nome || gl.isContextLost()) return; foto = im;
      gl.bindTexture(gl.TEXTURE_2D, tFundo); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); fotoOk = true; aoCarregar && aoCarregar(); };
    im.src = new URL(`../assets/img/${nome}`, import.meta.url).href;
  }

  /* letras: mapa de distancia ate a borda de MULON (algoritmo de Felzenszwalb, como no tiny-sdf) */
  function distancia(alfa, w, h) {
    const INF = 1e20, n = w * h, fora = new Float64Array(n), dentro = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = alfa[i] / 255; fora[i] = a >= 1 ? 0 : a <= 0 ? INF : Math.max(0, 0.5 - a) ** 2; dentro[i] = a >= 1 ? INF : a <= 0 ? 0 : Math.max(0, a - 0.5) ** 2; }
    const m = Math.max(w, h), f = new Float64Array(m), v = new Uint16Array(m), z = new Float64Array(m + 1);
    const linha = (g, ini, passo, len) => {
      v[0] = 0; z[0] = -INF; z[1] = INF; f[0] = g[ini];
      for (let q = 1, k = 0, s = 0; q < len; q++) {
        f[q] = g[ini + q * passo]; const q2 = q * q;
        do { const r = v[k]; s = (f[q] - f[r] + q2 - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      for (let q = 0, k = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k], qr = q - r; g[ini + q * passo] = f[r] + qr * qr; }
    };
    for (const g of [fora, dentro]) { for (let x = 0; x < w; x++) linha(g, x, w, h); for (let y = 0; y < h; y++) linha(g, y * w, 1, w); }
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = Math.sqrt(fora[i]) - Math.sqrt(dentro[i]);
    return d;
  }

  /* o cafe foi jogado no vidro: a letra nao tem borda de fonte, tem calombos; em volta ficam contas, respingos e
     manchas grandes nos cantos. Tudo entra no mesmo mapa da letra (de graca a cada quadro). Sorteio fixo: igual em toda visita. */
  function respingos(g, c, el, tam) {
    let sem = 20261205; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
    /* tudo vai para dois caminhos e e pintado de uma vez: no Chrome cada pintura com desfoque desfoca a tela inteira */
    const borrado = new Path2D(), nitido = new Path2D(); let alvo = borrado;
    const bola = (x, y, r, ry = r, ang = 0) => { r = Math.max(0.4, r); ry = Math.max(0.4, ry); alvo.moveTo(x + r * Math.cos(ang), y + r * Math.sin(ang)); alvo.ellipse(x, y, r, ry, ang, 0, Math.PI * 2); };
    const cw = c.width, chh = c.height, px = g.getImageData(0, 0, cw, chh).data, passo = Math.max(2, Math.round(tam * 0.012 * el));
    const a = (x, y) => (x < 0 || y < 0 || x >= cw || y >= chh ? 0 : px[(y * cw + x) * 4 + 3]);
    const borda = []; let x0 = 1e9, x1 = -1e9, yt = 1e9, yb = -1e9;
    for (let y = passo; y < chh - passo; y += passo) for (let x = passo; x < cw - passo; x += passo) {
      if (a(x, y) < 128) continue;
      x0 = Math.min(x0, x / el); x1 = Math.max(x1, x / el); yt = Math.min(yt, y / el); yb = Math.max(yb, y / el);
      const gx = a(x + passo, y) - a(x - passo, y), gy = a(x, y + passo) - a(x, y - passo);
      if (gx || gy || a(x + passo, y) < 128 || a(x - passo, y) < 128 || a(x, y + passo) < 128 || a(x, y - passo) < 128) { const l = Math.hypot(gx, gy) || 1; borda.push([x / el, y / el, -gx / l, -gy / l]); }
    }
    if (!borda.length) return;
    g.fillStyle = "#000"; g.strokeStyle = "#000"; g.lineCap = "round";
    const ponto = () => borda[Math.floor(rnd() * borda.length)];
    /* calombos na borda (ainda com o desfoque: ficam redondos e soldados a letra) */
    for (let i = 0; i < 300; i++) { const [x, y, nx, ny] = ponto(), r = tam * (0.008 + 0.03 * rnd() ** 2), o = r * (rnd() * 1.1 - 0.4); bola(x + nx * o, y + ny * o, r); }
    alvo = nitido;
    /* conta presa por um fio, saindo da letra (como gota que espirrou e ficou) */
    for (let i = 0, n = 0; i < 400 && n < 9; i++) { const [x, y, nx, ny] = ponto(); if (ny > 0.35) continue; n++;
      const L = tam * (0.03 + 0.05 * rnd()), ex = x + nx * L, ey = y + ny * L;
      const lw = tam * (0.007 + 0.004 * rnd()); nitido.moveTo(x - ny * lw * 1.6, y + nx * lw * 1.6); nitido.lineTo(ex - ny * lw, ey + nx * lw); nitido.lineTo(ex + ny * lw, ey - nx * lw); nitido.lineTo(x + ny * lw * 1.6, y - nx * lw * 1.6); nitido.closePath(); bola(ex, ey, tam * (0.018 + 0.016 * rnd())); }
    /* respingos em volta do nome: poucos grandes, muitos pequenos */
    const area = (n, rMin, rVar, pot, fx0, fx1, fy0, fy1) => { for (let i = 0; i < n; i++) {
      const x = fx0 + rnd() * (fx1 - fx0), y = fy0 + rnd() * (fy1 - fy0), r = tam * (rMin + rVar * rnd() ** pot);
      if ((x > W - 270 && (y < 100 || y > H - 120))) continue;                                     // longe dos botoes de som e de pular
      bola(x, y, r, r * (1 + 0.22 * rnd()), (rnd() - 0.5) * 0.4); } };
    area(150, 0.006, 0.026, 3, x0 - tam * 0.7, x1 + tam * 0.7, yt - tam * 0.8, yb + tam * 1.9);
    area(40, 0.006, 0.004, 1, x0 - tam * 0.5, x1 + tam * 0.5, yt - tam * 0.6, yb + tam * 1.2);
    area(45, 0.006, 0.026, 2, 0, W, 0, H);
    /* manchas grandes nos cantos, com raios de gotas para fora (longe dos botoes) */
    const mancha = (cx, cy, R, dir) => {                                                         // respingo que entrou pela beira: poca irregular + leque de gotas
      alvo = borrado;
      for (let i = 0; i < 7; i++) { const an = dir + (rnd() - 0.5) * 2.6, o = R * 0.6 * rnd(); bola(cx + Math.cos(an) * o, cy + Math.sin(an) * o, R * (0.16 + 0.22 * rnd())); }
      alvo = nitido;
      for (let i = 0; i < 70; i++) { const an = dir + (rnd() - 0.5) * 2.2, u = rnd(), d = R * (0.6 + 2.4 * u * u);
        bola(cx + Math.cos(an) * d, cy + Math.sin(an) * d, Math.max(tam * 0.005, R * 0.1 * (1 - u) ** 1.6 * (0.4 + rnd()))); }
    };    mancha(-tam * 0.12, H * 0.04, tam * 0.5, 0.5);
    mancha(-tam * 0.14, H * 0.9, tam * 0.55, -0.4);
    mancha(W + tam * 0.14, W - x1 < tam * 1.3 ? Math.min(H * 0.72, yb + tam * 2.2) : H * 0.45, tam * 0.5, 3.14);   // nome perto da borda (celular em pe): a mancha desce
    g.fill(borrado);                                                                              // ainda com o desfoque da letra
    if ("filter" in g) g.filter = "none";
    g.fill(nitido);
  }

  let pendente = null;
  const concluido = () => estado !== null || (gl.getProgramParameter(pc.p, 0x91B1) && gl.getProgramParameter(pl.p, 0x91B1));   // COMPLETION_STATUS_KHR: nao trava
  function prepara(args) {
    if (!concluido()) { pendente = args; return; }                                              // ainda compilando: prepara no primeiro desenho
    pendente = null; if (ok()) preparaJa(args);
  }
  function preparaJa({ W: w, H: h, dpr: r, desenhaTexto, tam }) {
    W = w; H = h; dpr = fraco ? Math.min(r, 1) * 0.72 : r;                                   // sem placa: menos pixels (o navegador amplia; quase nao se nota no cafe)
    esc = fraco ? 0.34 : matchMedia("(pointer: coarse)").matches ? 0.45 : 0.55;
    M = tam * 0.04; Ks = tam * 0.07;
    carregaFundo();
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    fw = Math.max(2, Math.round(W * esc)); fh = Math.max(2, Math.round(H * esc));
    const el = fraco ? 0.6 : 1, lw = Math.round(W * el), lh = Math.round(H * el);                // a letra: mapa fino, calculado uma vez
    /* letras so numa faixa em volta do nome (fora dela nao ha letra perto) */
    const c = document.createElement("canvas"); c.width = lw; c.height = lh;
    const g = c.getContext("2d", { willReadFrequently: true }); g.setTransform(el, 0, 0, el, 0, 0);
    if ("filter" in g) g.filter = `blur(${(tam * 0.016 * el).toFixed(2)}px)`;                     // quinas arredondadas: liquido nao faz canto vivo
    desenhaTexto(g);
    respingos(g, c, el, tam);                                                                     // borda irregular, contas e respingos: cafe jogado no vidro
    const y0 = 0, y1 = lh;
    const px = g.getImageData(0, y0, lw, y1 - y0).data, alfa = new Uint8Array(lw * (y1 - y0));
    const nit = Math.max(1, tam * 0.032 * el);                                                   // o desfoque arredondou as quinas; aqui a borda volta a ser fina
    for (let i = 0; i < alfa.length; i++) alfa[i] = Math.max(0, Math.min(255, (px[i * 4 + 3] - 127.5) * nit + 127.5));
    const parcial = distancia(alfa, lw, y1 - y0), campo = new Float32Array(lw * lh).fill(tam * 0.4 * el);
    campo.set(parcial, y0 * lw);
    const teto = tam * 0.3;                                                                       // longe da letra o valor e o mesmo: sem degrau na beira da faixa
    const kt = tam * 0.12;
    for (let i = 0; i < campo.length; i++) { const a = campo[i] / el, h = Math.max(kt - Math.abs(a - teto), 0) / kt; campo[i] = Math.min(a, teto) - h * h * kt * 0.25; }   // teto suave: sem quina no campo                    /* em pixels da pagina */
    gl.bindTexture(gl.TEXTURE_2D, tLetra); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, lw, lh, 0, gl.RED, gl.FLOAT, campo);
    gl.bindTexture(gl.TEXTURE_2D, tBorda); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, NB, 1, 0, gl.RED, gl.FLOAT, borda);
    gl.bindTexture(gl.TEXTURE_2D, tCampo);
    if (flutua) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tCampo, 0);
    gl.clearColor(flutua ? 0 : 0.5, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);                        // longe do nome as gotas nao mudam nada
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /* cena: { borda(x) -> y, objetos: [[tipo, k, alcance, a0,a1,a2,a3, b0,b1,b2], ...], filme } */
  /* faixa: [y0, y1] em pixels da pagina; fora dela o quadro anterior continua valendo (so as gotas mudam) */
  function desenha({ bordaY, objetos, filme, faixa = null, campoFaixa = null }) {
    if (pendente) { const a = pendente; pendente = null; if (ok()) preparaJa(a); }
    if (!ok()) return;
    for (let i = 0; i < NB; i++) borda[i] = bordaY(((i + 0.5) / NB) * W);
    gl.bindTexture(gl.TEXTURE_2D, tBorda); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NB, 1, gl.RED, gl.FLOAT, borda);
    const n = Math.min(MAXO, objetos.length); objs.fill(0);
    for (let i = 0; i < n; i++) {
      const [tipo, k, alc, a0, a1, a2, a3, b0 = 0, b1 = 0, b2 = 0, b3 = 0] = objetos[i], o = i * 12;
      objs.set([a0, a1, a2, a3, b0, b1, b2, b3, tipo, k, alc + k + M + Math.abs(b3), 0], o);
    }
    gl.bindVertexArray(vao);
    const corte = (alt, s, faixa) => { if (!faixa) { gl.disable(gl.SCISSOR_TEST); return; }
      const y0 = Math.max(0, Math.floor(faixa[0] * s) - 2), y1 = Math.min(alt, Math.ceil(faixa[1] * s) + 2);
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, alt - y1, Math.ceil(W * s) + 1, Math.max(0, y1 - y0)); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh); corte(fh, fw / W, campoFaixa);
    gl.useProgram(pc.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tLetra); gl.uniform1i(pc.u.uLetra, 0);
    gl.uniform2f(pc.u.uTam, W, H); gl.uniform1f(pc.u.uEsc, fw / W); gl.uniform1i(pc.u.uN, n); gl.uniform1i(pc.u.uEnc, flutua ? 0 : 1);
    gl.uniform4fv(pc.u.uO, objs);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); corte(cv.height, cv.width / W, faixa);
    gl.useProgram(pl.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tCampo); gl.uniform1i(pl.u.uCampo, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tBorda); gl.uniform1i(pl.u.uBorda, 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tLetra); gl.uniform1i(pl.u.uLetra, 2);
    gl.uniform2f(pl.u.uTam, W, H); gl.uniform1f(pl.u.uEsc, fw / W); gl.uniform1f(pl.u.uEsc2, cv.width / W);
    gl.uniform1f(pl.u.uPx, W / cv.width); gl.uniform1f(pl.u.uM, M); gl.uniform1f(pl.u.uKs, Ks); gl.uniform1f(pl.u.uFilme, filme);
    gl.uniform1i(pl.u.uEnc, flutua ? 0 : 1); gl.uniform1i(pl.u.uLeve, fraco ? 1 : 0);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tFundo); gl.uniform1i(pl.u.uFundo, 3); gl.uniform1i(pl.u.uFundoOk, fotoOk ? 1 : 0);
    if (fotoOk) { const k = Math.max(W / foto.naturalWidth, H / foto.naturalHeight), iw = foto.naturalWidth * k, ih = foto.naturalHeight * k;   // background-size: cover, centro
      gl.uniform4f(pl.u.uCover, 1 / iw, 1 / ih, -(W - iw) / 2 / iw, -(H - ih) / 2 / ih); }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return { prepara, desenha, gl, ok, perdido: () => gl.isContextLost() };
}
