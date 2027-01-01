// Arma la clinica con las salas de la ficha y le pone los colores, el logo y las fotos del cliente.
import { THREE, bytes } from './stage.js';
const V = new URL('../', import.meta.url).href;
export async function armar({ F, tex, tono, chicos, avance }) {
  const tipos = [...new Set(F.salas.map(s => s.tipo))]; let hechos = 0; const total = tipos.length * 2 + 2, ya = x => { avance(++hechos / total); return x; };
  const [piso, madera, ...mods] = await Promise.all([tex(V + 'tex/' + (F.piso?.tipo || 'tablones') + '.webp').then(ya), tex(V + 'tex/madera.webp').then(ya), ...tipos.map(k => import(`../salas/${k}.js`).then(m => ya(m.default))), ...tipos.map(k => tex(V + `salas/${k}.webp`).then(ya))]);
  const datos = {}, luz = {}; tipos.forEach((k, i) => { datos[k] = mods[i]; const l = luz[k] = mods[tipos.length + i]; l.colorSpace = THREE.NoColorSpace; });
  for (const x of [piso, madera]) x.wrapS = x.wrapT = THREE.RepeatWrapping;
  const C = c => new THREE.Color(c), marca = tono('--marca-sala');
  const M = { pared: [C(F.pared || '#f4f1ec'), .85], marca: [marca, .55], tapiz: [C(F.tapizado || '#' + marca.clone().lerp(C('#ffffff'), .12).getHexString()), .45], madera: [C(F.madera || '#c89a6a'), .5, madera], blanco: [C('#fbfaf8'), .22], piso: [C(F.piso?.color || '#d9b48c'), .38, piso],
    metal: [C('#d5d8da'), .22, null, 1], oscuro: [C('#1b1c1f'), .4], hoja: [C('#3f7a35'), .55], tela: [C('#e6ddd0'), .95], tierra: [C('#3b2a1e'), 1], piedra: [C('#efece7'), .18] };
  const material = (n, l, k) => {
    if (n === 'luz') return new THREE.MeshBasicMaterial({ color: C(k === 'quirofano' ? '#f2fbff' : '#fff1d6').multiplyScalar(2.2) });
    if (n === 'pantalla') return new THREE.MeshBasicMaterial({ color: tono('--marca-honda') });
    const [c, r, t, m] = k === 'quirofano' && n === 'piso' ? [C('#d9dedd'), .24] : M[n] || M.blanco,   // el quirofano lleva piso liso, sin uniones
      mat = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0 });
    mat.onBeforeCompile = s => {
      s.uniforms.lm = { value: l }; if (t) s.uniforms.veta = { value: t };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 luv; centroid varying vec2 vL; varying vec3 vQ,vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=luv; vQ=position; vK=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 vd=normalize(vViewPosition); float nv=dot(normal,vd); if(nv<.12) normal=normalize(normal+vd*(.12-nv)); nonPerturbedNormal=normal; }').replace('#include <common>', `#include <common>\nuniform sampler2D lm; ${t ? 'uniform sampler2D veta;' : ''} centroid varying vec2 vL; varying vec3 vQ,vK;`)
        .replace('#include <color_fragment>', t ? `vec3 aN=abs(vK); vec2 q=${n === 'piso' ? 'vQ.xz*.5' : 'aN.y>.6? vQ.zx*vec2(.9,.55) : vec2(vQ.x+vQ.z,vQ.y)*vec2(.9,.55)'}; float g=texture2D(veta,q).r; diffuseColor.rgb*=pow(g*1.1,1.9);` : '#include <color_fragment>')
        .replace('#include <lights_fragment_maps>', `vec3 lz=texture2D(lm,vL).rgb; lz=lz*lz*2.2; irradiance+=lz*PI;
          #if defined( USE_ENVMAP )
            radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*clamp(dot(lz,vec3(.45)),0.,1.2);
          #endif`);
    }; mat.customProgramCacheKey = () => 'sala' + (t ? n : ''); return mat;
  };
  const geom = d => { const g = new THREE.BufferGeometry(), q = new Uint16Array(bytes(d.p).buffer), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = q[i] * d.s + d.o[i % 3];
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.n).buffer), 3, true)); g.setAttribute('luv', new THREE.BufferAttribute(new Uint16Array(bytes(d.u).buffer), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(bytes(d.i).buffer), 1)); return g; };
  const fotos = await Promise.all((F.cuadros || []).map(u => tex(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; return t; }).catch(() => null))).then(a => a.filter(Boolean));
  const logo = await letrero(F, tono), sig = signos(), perfil = await tex(V + 'tex/perfil.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; return t; }), cielo = ventana(); ya();
  let nf = 0; const plano = (a, t, op) => { const g = new THREE.PlaneGeometry(a.w, a.h), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, color: op?.brillo ? C('#fff').multiplyScalar(op.brillo) : 0xffffff, transparent: !!op?.alfa, toneMapped: !op?.alfa })); m.position.set(...a.c); m.lookAt(new THREE.Vector3(...a.c).add(new THREE.Vector3(...a.n))); if (op?.esp) { m.scale.x = -1; } return m; };
  const cubre = (t, w, h) => { const c = t.clone(), r = t.image.width / t.image.height, q = w / h; r > q ? (c.repeat.set(q / r, 1), c.offset.set((1 - q / r) / 2, 0)) : (c.repeat.set(1, r / q), c.offset.set(0, (1 - r / q) / 2)); c.needsUpdate = true; return c; };
  const hace = (k, esp) => { const d = datos[k], G = new THREE.Group(), g = geom(d.malla), ms = d.malla.g.map(([n, a, c], i) => { g.addGroup(a, c, i); return material(n, luz[k], k); }); G.add(new THREE.Mesh(g, ms));
    if (d.vidrio) { const vg = geom(d.vidrio); vg.computeBoundingBox(); const b = vg.boundingBox, w = b.max.x - b.min.x, h = b.max.y - b.min.y; G.add(plano({ c: [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.max.z], w, h, n: [0, 0, 1] }, cielo, { brillo: 1.15 })); }
    for (const a of d.anclas.logo || []) G.add(plano({ ...a, w: 2.6, h: 1.3 }, logo, { alfa: true, esp }));
    for (const a of d.anclas.signos || []) G.add(plano(a, sig, { esp })); for (const a of d.anclas.perfil || []) G.add(plano(a, cubre(perfil, a.w, a.h), { esp }));
    for (const a of d.anclas.foto || []) if (fotos.length) G.add(plano(a, cubre(fotos[nf++ % fotos.length], a.w, a.h), { brillo: .82, esp })); return G; };
  // --- distribucion: hileras con pasillo. En pantallas altas (celular) van mas hileras para que el mapa se vea grande ---
  const an = F.salas.map(s => datos[s.tipo].ancho), D = 4, PAS = 1.4, n = an.length, alto = innerHeight > innerWidth * 1.15, K = alto ? Math.min(n, Math.max(Math.ceil(n / 2), n > 1 ? 2 : 1)) : n > 2 ? 2 : 1;
  const suma = (a, b) => an.slice(a, b).reduce((x, y) => x + y, 0), parte = (i, k) => { if (k === 1) return [suma(i, n), [n]]; let m = [1e9, []]; for (let j = i + 1; j <= n - k + 1; j++) { const [w, r] = parte(j, k - 1), q = Math.max(suma(i, j), w); if (q < m[0] - .01) m = [q, [j, ...r]]; } return m; };
  const [mejor, cortes] = parte(0, K), prof = K * D + (K - 1) * PAS, grupo = new THREE.Group(), salas = []; let i = 0;
  cortes.forEach((fin, f) => { let x = -suma(i, fin) / 2; for (; i < fin; i++) { const s = F.salas[i], esp = F.salas.slice(0, i).filter(q => q.tipo === s.tipo).length % 2 === 1, G = hace(s.tipo, esp), v0 = datos[s.tipo].vista, vista = esp ? { ojo: [an[i] - v0.ojo[0], ...v0.ojo.slice(1)], mira: [an[i] - v0.mira[0], ...v0.mira.slice(1)] } : v0; if (esp) { G.scale.x = -1; G.position.x = an[i]; } const base = new THREE.Vector3(x, 0, prof / 2 - f * (D + PAS)), g = new THREE.Group(); x += an[i]; g.position.copy(base); g.add(G); grupo.add(g); salas.push({ g, base, fila: f, ancho: an[i], fondo: D, vista }); } });
  const tonoPiso = C(F.piso?.color || '#d9b48c'), base = new THREE.Mesh(new THREE.BoxGeometry(mejor + .3, .1, prof + .3), new THREE.MeshBasicMaterial({ color: tono('--marca-placa'), toneMapped: false })); base.position.y = -.175; grupo.add(base);
  if (K > 1) { const c = document.createElement('canvas'); c.width = 8; c.height = 128; const q = c.getContext('2d'), l = q.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, '#d6d2cd'); l.addColorStop(.35, '#f4f1ed'); l.addColorStop(1, '#a5a19c'); q.fillStyle = l; q.fillRect(0, 0, 8, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const lado = new THREE.MeshBasicMaterial({ color: tonoPiso.clone().multiplyScalar(.7) }), arriba = new THREE.MeshBasicMaterial({ map: t, color: tonoPiso.clone().multiplyScalar(1.05) });
    for (let f = 1; f < K; f++) { const m = new THREE.Mesh(new THREE.BoxGeometry(mejor, .12, PAS), [lado, lado, arriba, lado, lado, lado]); m.position.set(0, -.06, prof / 2 - f * (D + PAS) + PAS / 2); grupo.add(m); } }
  // sombra suave en el suelo
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.filter = 'blur(20px)'; q.fillStyle = '#' + tono('--marca-honda').getHexString(); q.globalAlpha = .55; q.fillRect(48, 48, 160, 160); const sm = new THREE.Mesh(new THREE.PlaneGeometry(mejor * 1.6, prof * 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false })); sm.rotation.x = -Math.PI / 2; sm.position.y = -.24; grupo.add(sm);
  return { grupo, salas, rect: { w: mejor, d: prof } };
}
// Letrero de la recepcion: el logo del cliente con luz por detras (o su nombre, si no hay logo).
async function letrero(F, tono) {
  const c = document.createElement('canvas'); c.width = 1536; c.height = 768; const q = c.getContext('2d'), claro = F.letreroClaro !== false, tinta = claro ? '#fffdf8' : '#' + tono('--marca-honda').getHexString();
  const hoja = document.createElement('canvas'); hoja.width = 1536; hoja.height = 768; const h = hoja.getContext('2d');
  if (F.logo) { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = F.logoMono || F.logo; }), r = Math.min(1180 / im.width, 470 / im.height); h.drawImage(im, 768 - im.width * r / 2, 384 - im.height * r / 2, im.width * r, im.height * r); if (F.logoMono) { h.globalCompositeOperation = 'source-in'; h.fillStyle = tinta; h.fillRect(0, 0, 1536, 768); } }
  else { const fam = getComputedStyle(document.querySelector('#gigante')).fontFamily, peso = getComputedStyle(document.querySelector('#gigante')).fontWeight; await document.fonts.ready; h.fillStyle = tinta; h.textAlign = 'center'; h.textBaseline = 'middle'; let s = 230; do h.font = `${peso} ${s -= 6}px ${fam}`; while (h.measureText(F.nombre).width > 1240); h.fillText(F.nombre, 768, 350); h.font = `500 ${Math.min(74, s * .42)}px ${getComputedStyle(document.body).fontFamily}`; h.fillText(F.descriptor || '', 768, 350 + s * .5 + 62); }
  if (claro) { q.save(); q.shadowColor = 'rgba(255,240,205,.95)'; q.shadowBlur = 60; q.drawImage(hoja, 0, 0); q.globalAlpha = .6; q.shadowBlur = 26; q.drawImage(hoja, 0, 0); q.restore(); } q.drawImage(hoja, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Pantalla de signos vitales.
function signos() {
  const c = document.createElement('canvas'); c.width = 768; c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#071016'; q.fillRect(0, 0, 768, 512); const g = u => { const e = (a, b, w) => a * Math.exp(-(((u - b) / w) ** 2)); return e(.12, .18, .03) - e(.14, .27, .012) + e(1, .30, .014) - e(.28, .335, .014) + e(.22, .52, .05); };
  const linea = (col, y, h, f) => { q.strokeStyle = col; q.lineWidth = 5; q.lineJoin = 'round'; q.shadowColor = col; q.shadowBlur = 12; q.beginPath(); for (let x = 20; x < 560; x++) q.lineTo(x, y - f(((x - 20) / 135) % 1) * h); q.stroke(); };
  linea('#4be38a', 150, 92, g); linea('#58c7ff', 300, 62, u => Math.sin(Math.min(1, u * 2.6) * Math.PI) * (u < .385 ? 1 : 0) + .28 * Math.exp(-(((u - .5) / .08) ** 2))); linea('#ffd25e', 442, 48, u => u > .12 && u < .62 ? 1 : 0);
  q.shadowBlur = 0; q.font = '600 82px system-ui,sans-serif'; q.textAlign = 'right'; [['72', '#4be38a', 150], ['98', '#58c7ff', 300], ['14', '#ffd25e', 446]].forEach(([t, k, y]) => { q.fillStyle = k; q.fillText(t, 744, y); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ventana() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 340; const q = c.getContext('2d'), l = q.createLinearGradient(0, 0, 0, 340); l.addColorStop(0, '#bfe0f2'); l.addColorStop(.6, '#eef7f6'); l.addColorStop(1, '#dfead8'); q.fillStyle = l; q.fillRect(0, 0, 512, 340); q.filter = 'blur(9px)';
  const p = (y, a, col) => { q.fillStyle = col; q.beginPath(); q.moveTo(-40, 400); for (let x = -40; x <= 560; x += 20) q.lineTo(x, y + Math.sin(x * .013 + a) * 22 + Math.sin(x * .031 + a * 2) * 9); q.lineTo(560, 400); q.fill(); }; p(190, 1, '#a9c9b9'); p(236, 3, '#7fae86'); q.filter = 'blur(6px)'; for (let i = 0; i < 26; i++) { q.fillStyle = ['#5d9560', '#76aa6c', '#8dbb7a'][i % 3]; q.beginPath(); q.arc(i * 21, 312 + (i * 37 % 26), 30 + (i * 13 % 16), 0, 7); q.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
