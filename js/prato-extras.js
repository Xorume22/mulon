/* Mulon - Ato II: o que acompanha o prato. Sombra de contato (cai em cima da palavra gigante quando a
   camera esta no alto) e vapor (some visto de cima, aparece quando a camera chega na altura da mesa). */
import * as THREE from "three";

const elevacao = (c) => Math.atan2(c.position.y, Math.hypot(c.position.x, c.position.z));

/* tamanhos em unidades da cena; o grupo do prato tem escala propria, entao desfaz */
const solta = (grupo, malha) => { malha.scale.setScalar(1 / grupo.scale.x); grupo.add(malha); return malha; };

export function poeSombra(grupo) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uForca: { value: 0 } }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 v; uniform float uForca; void main() { float d = length(v); gl_FragColor = vec4(0.05, 0.02, 0.01, uForca * (1.0 - smoothstep(0.45, 0.98, d))); }",
  });
  const p = solta(grupo, new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), m));
  p.rotation.x = -Math.PI / 2;
  p.position.y = -0.01 / grupo.scale.x;
  p.renderOrder = -1;
  return (camera) => { m.uniforms.uForca.value = 0.6 * THREE.MathUtils.smoothstep(elevacao(camera), 0.35, 1.2); };   // de lado ela cobriria a palavra
}

const VAPOR = /* glsl */ `
  varying vec2 v; uniform float uT, uForca;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < OITAVAS; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
  void main() {
    vec2 p = v;
    p.x += (fbm(vec2(v.x * 1.5, v.y * 1.8 - uT * 0.22)) - 0.5) * 0.55 * v.y;       // balanca mais no alto
    float fio = smoothstep(0.34, 0.86, fbm(vec2(p.x * 3.6, p.y * 2.6 - uT * 0.38)));
    float coluna = 1.0 - smoothstep(0.1, 0.46, abs(p.x - 0.5));
    float altura = smoothstep(0.0, 0.22, v.y) * (1.0 - smoothstep(0.3, 0.95, v.y));
    gl_FragColor = vec4(1.0, 0.95, 0.88, fio * coluna * altura * uForca);
  }`;

export function poeVapor(grupo, fraca = false) {
  const u = { uT: { value: 3 }, uForca: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, defines: { OITAVAS: fraca ? 2 : 4 }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fragmentShader: VAPOR,
    vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  });
  const g = new THREE.PlaneGeometry(1.3, 1.0); g.translate(0, 0.5, 0);
  const p = solta(grupo, new THREE.Mesh(g, m));
  p.position.y = (grupo.userData.altura * 0.55) / grupo.scale.x;
  p.renderOrder = 5;
  return (t, camera) => {
    u.uT.value = t;
    p.rotation.y = Math.atan2(camera.position.x, camera.position.z);               // gira so no eixo vertical
    u.uForca.value = 0.34 * (1 - THREE.MathUtils.smoothstep(elevacao(camera), 0.4, 0.85));
  };
}
