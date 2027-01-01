// Portada y mapa 3D: la escultura se abre en anillos y la camara la atraviesa, las salas se arman y el scroll las visita una por una.
import { THREE, studio, unpack, bytes, ease, damp } from './stage.js';
import { escultura } from './escultura.js';
const F = window.FICHA, $ = s => document.querySelector(s), caja = $('#lienzo'), viaje = $('#viaje');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, lerp = (a, b, t) => a + (b - a) * t, seg = (p, a, b) => ease((p - a) / (b - a));
const css = getComputedStyle(document.documentElement), tono = n => new THREE.Color(css.getPropertyValue(n).trim());
if (caja) inicia().catch(e => { console.warn('3D', e); document.documentElement.classList.add('sin3d'); });

async function inicia() {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.ACESFilmicToneMapping; caja.appendChild(R.domElement); R.domElement.setAttribute('aria-hidden', 'true'); R.domElement.style.touchAction = 'pan-y';
  const cam = new THREE.PerspectiveCamera(30, 1, .05, 120); let dpr = Math.min(devicePixelRatio || 1, 2), W = 1, H = 1;
  // --- escultura ---
  const A = new THREE.Scene(), marca = tono('--marca'), rebote = marca.clone().lerp(new THREE.Color(1, 1, 1), .35);
  A.environment = studio(R, [[-3, 8, 4, 9, 4, 4.6, 0xfff4e6], [-9, 2, 4, 3, 9, 3.4, 0xfff4e6], [9, 2, 2, 2.4, 10, 5.5, rebote.getHex()], [0, -8, 2, 14, 8, .9, rebote.getHex()], [2, 3, -9, 12, 6, 2.6, rebote.getHex()]], rebote.getHex(), .32);
  const key = new THREE.DirectionalLight(0xfff1e0, 2.3); key.position.set(-5, 5, 5); A.add(key);
  const rim = new THREE.DirectionalLight(tono('--marca-viva'), 4.2); rim.position.set(6, 3, -5); A.add(rim);
  const E = await escultura({ piedra: F.escultura, traje: tono('--traje'), marca: tono('--marca'), linea: tono('--marca-viva'), luzAdentro: tono('--marca-viva') }), T = new THREE.Group(); E.g.position.set(0, -E.ojos + .30, -.45); T.add(E.g); A.add(T);
  // --- consultorio ---
  const B = new THREE.Scene(); B.environment = studio(R, [[0, 9, 0, 16, 10, 3.2], [-9, 4, 5, 4, 9, 2.4], [9, 4, 5, 3, 9, 1.6]], 0xffffff, .55); B.environmentIntensity = .6;
  const salas = []; let listo = false, rect = { w: 10, d: 4 };
  const S = { p: 0, v: 0, mx: 0, my: 0, yaw: 0, tilt: 0, vyaw: 0, held: false };
  const n = F.salas.length, LLEGA = 1.25, MAPA = .9, FIN = LLEGA + MAPA + n; viaje.style.height = `calc(${(FIN + .25) * 100}vh + 100svh)`;
  const mide = () => { W = caja.clientWidth; H = caja.clientHeight; if (!W || !H) return; R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; };
  new ResizeObserver(mide).observe(caja); mide();
  const tex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, ok, undefined, no));
  const chicos = Math.min(innerWidth, innerHeight) < 600;

  const etiquetas = $('#etiquetas'), chips = [...document.querySelectorAll('#chips button')], fichas = [...document.querySelectorAll('.ficha-sala')], mapaTxt = $('#mapa-txt'), portada = $('#portada'), carga = $('#carga');
  const tope = () => viaje.getBoundingClientRect().top + scrollY, irA = k => scrollTo({ top: tope() + (k === 0 ? LLEGA + .35 : LLEGA + MAPA + k - .5) * innerHeight, behavior: quieto ? 'auto' : 'smooth' });
  chips.forEach((b, i) => b.addEventListener('click', () => irA(i)));
  document.querySelectorAll('[data-recorrer]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); irA(0); }));
  addEventListener('keydown', e => { if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && S.p > LLEGA - .1 && S.p < FIN && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) irA(Math.max(0, Math.min(n, parada() + (e.key === 'ArrowRight' ? 1 : -1)))); });
  const parada = () => S.p < LLEGA + MAPA ? 0 : Math.min(n, Math.floor(S.p - LLEGA - MAPA) + 1);

  async function armaSalas() {
    const { armar } = await import('./salas3d.js');
    const r = await armar({ F, tex, tono, chicos, avance: f => { carga.style.setProperty('--f', f); carga.querySelector('b').textContent = Math.round(f * 100) + ' %'; } });
    B.add(r.grupo); rect = r.rect; salas.push(...r.salas);
    salas.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = F.salas[i].nombre; b.addEventListener('click', () => irA(i + 1)); etiquetas.appendChild(b); s.et = b; });
    const an = Math.min(8, R.capabilities.getMaxAnisotropy()); B.traverse(o => { if (o.material?.map) o.material.map.anisotropy = an; });
    R.compile(B, cam); listo = true; carga.hidden = true;
  }
  // Zona libre de la pantalla (sin textos encima), en coordenadas de -1 a 1.
  const zona = sala => W > 900 ? { x: sala ? .24 : .27, y: sala ? .02 : -.02, w: sala ? .76 : .70, h: .78 } : { x: 0, y: sala ? .28 : -.06, w: sala ? .98 : .97, h: sala ? .66 : .58 };
  const v = new THREE.Vector3(), esq = [];
  const poseMapa = (yaw, el) => {   // distancia justa para que quepa todo
    const z = zona(false), c = new THREE.Vector3(0, .5, 0), dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)); let a = 4, b = 90;
    esq.length = 0; for (const x of [-1, 1]) for (const y of [0, 2.7]) for (const q of [-1, 1]) esq.push([x * rect.w / 2, y, q * rect.d / 2]);
    for (let i = 0; i < 18; i++) { const d = (a + b) / 2; cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c); cam.updateMatrixWorld(); const ok = esq.every(e => { v.set(...e).project(cam); return Math.abs(v.x) < z.w && Math.abs(v.y) < z.h; }); ok ? b = d : a = d; }
    return { p: c.clone().addScaledVector(dir, b), t: c, z };
  };
  const poseSala = (s, yaw, tl) => {
    const z = zona(true), t = new THREE.Vector3(...s.vista.mira).add(s.base), p = new THREE.Vector3(...s.vista.ojo).add(s.base), d = p.clone().sub(t); const f = W > 900 ? 1.12 : Math.max(1.05, 1.62 - cam.aspect * .55);
    d.multiplyScalar(f); const L = Math.hypot(d.x, d.z), a = Math.atan2(d.x, d.z) + yaw; d.x = Math.sin(a) * L; d.z = Math.cos(a) * L; d.y += tl * 2; return { p: t.clone().add(d), t, z };
  };
  // --- mover con el dedo o el mouse ---
  let px = 0, py = 0; const L = R.domElement; L.style.cursor = 'grab';
  L.addEventListener('pointerdown', e => { S.held = true; px = e.clientX; py = e.clientY; L.setPointerCapture(e.pointerId); L.style.cursor = 'grabbing'; });
  L.addEventListener('pointermove', e => { if (!S.held) return; const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; S.vyaw = -dx * .006; S.yaw += S.vyaw; if (e.pointerType === 'mouse') S.tilt = Math.max(-.35, Math.min(.35, S.tilt + dy * .003)); });
  const suelta = () => { S.held = false; L.style.cursor = 'grab'; }; L.addEventListener('pointerup', suelta); L.addEventListener('pointercancel', suelta);
  addEventListener('pointermove', e => { S.mx = e.clientX / innerWidth * 2 - 1; S.my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  let pedido = false, ult = 0, lento = 0, t = 0, kAnt = -1, intro = quieto ? 1 : 0, armado = quieto ? 1 : 0;
  const pinta = dt => {
    t += quieto ? 0 : dt; const meta = Math.max(0, Math.min(FIN + .25, (scrollY - tope()) / innerHeight)); S.v = S.p; S.p = quieto || dt > .2 ? meta : damp(S.p, meta, 9, dt); const p = S.p;
    if (!pedido && (p > .02 || t > 1.2)) { pedido = true; armaSalas().catch(e => { console.warn('salas', e); carga.querySelector('span').textContent = 'No se pudo cargar el mapa 3D'; }); }
    if (!S.held) { S.yaw += S.vyaw; S.vyaw *= .93; }
    const k = parada(); if (k !== kAnt) { kAnt = k; chips.forEach((b, i) => b.setAttribute('aria-current', i === k)); chips[k]?.parentElement.scrollTo({ left: chips[k].offsetLeft - chips[k].parentElement.clientWidth / 2 + chips[k].clientWidth / 2, behavior: 'smooth' }); }
    const cruza = seg(p, .78, .98); viaje.style.setProperty('--cruza', cruza); viaje.classList.toggle('dentro', p > .88); document.documentElement.classList.toggle('en-mapa', p > .88 && p < FIN + .9 && scrollY < tope() + viaje.offsetHeight - innerHeight * .5);
    const sale = seg(p, .04, .5); portada.style.opacity = 1 - sale; portada.style.transform = `translateY(${-sale * 60}px)`; portada.style.visibility = sale > .99 ? 'hidden' : 'visible'; $('#gigante').style.opacity = 1 - seg(p, .3, .75);
    if (p < 1.06) {   // portada: la escultura
      intro = damp(intro, 1, 2.2, dt); const z = seg(p, 0, 1.0), ancho = W > 900; R.toneMappingExposure = 1.02; cam.clearViewOffset(); cam.fov = 26;
      const medio = !ancho && cam.aspect > .7; const lejos = ancho ? 6.2 : 6.2 * Math.max(1, .74 / Math.max(.4, cam.aspect)) * .92; cam.position.set(0, .3 * (1 - z), lerp(lejos, .02, 1 - Math.pow(1 - z, 1.55))); cam.lookAt(0, 0, -1); cam.updateProjectionMatrix();
      if (!S.held) { S.yaw = damp(S.yaw, 0, .35, dt); if (p < .5) S.tilt = damp(S.tilt, 0, 2, dt); }
      const alto = cam.aspect < .7, lado = ancho ? 1.10 * Math.min(1.1, cam.aspect / 1.6) : medio ? .42 : .12, esc = ancho ? .80 : medio ? .52 : .54;
      E.U.abre.value = Math.max((1 - ease(intro)) * 1.04 - .04, seg(p, .06, .8) * .97); E.U.corre.value = t * .10 + z * 2.2 - (1 - intro) * 3;
      T.rotation.set(S.my * .05 + S.tilt * .5, -.62 + Math.sin(t * .33) * .34 - S.yaw * 1.4 + S.mx * .16 + z * 1.5 + (1 - intro) * -2.2, 0); T.position.set(lado * (1 - z), lerp(ancho ? -.06 : medio ? -.07 : .20, -.1, z), 0); T.scale.setScalar(esc * lerp(1, 1.5, z)); R.render(A, cam);
    } else if (listo) {   // mapa y salas
      armado = Math.min(1, armado + dt / (1.1 + n * .16)); R.toneMappingExposure = 1.0; cam.fov = W > 900 ? 34 : 46; cam.clearViewOffset(); cam.updateProjectionMatrix();
      if (!S.held) { S.yaw = damp(S.yaw, 0, .5, dt); S.tilt = damp(S.tilt, 0, .8, dt); } S.yaw = Math.max(-1.15, Math.min(1.15, S.yaw));
      const u = p - LLEGA - MAPA + .5, i0 = Math.max(0, Math.min(n, Math.floor(u))), f = u <= 0 || i0 >= n ? 0 : ease((u - i0 - .22) / .56);
      // i0 = parada de donde viene; f = cuanto va hacia la siguiente
      const pose = i => i <= 0 ? poseMapa((W > 900 ? .42 : .30) + Math.sin(t * .22) * .10 - S.yaw - S.mx * .06, (W > 900 ? .86 : .92) + S.tilt) : poseSala(salas[i - 1], Math.max(-.5, Math.min(.5, S.yaw * .6)) * -1 + S.mx * .05, S.tilt);
      const desde = i0, a = pose(desde), b = i0 >= n ? a : pose(i0 + 1), g = f;
      cam.position.lerpVectors(a.p, b.p, g); cam.position.y += Math.sin(Math.PI * g) * (desde === 0 ? 0 : 2.6); v.lerpVectors(a.t, b.t, g); cam.lookAt(v);
      const zx = lerp(a.z.x, b.z.x, g), zy = lerp(a.z.y, b.z.y, g); cam.setViewOffset(W, H, -zx * W / 2, zy * H / 2, W, H); cam.updateMatrixWorld();
      const act = desde + g, verMapa = Math.max(0, 1 - act * 2.4);
      salas.forEach((s, i) => { const cae = Math.max(0, 1 - Math.max(0, armado * (1 + n * .16) - i * .16)), e = cae * cae * cae; let h = 0;
        for (const [q, w_] of [[desde, 1 - g], [Math.min(n, desde + 1), g]]) if (q > 0 && salas[q - 1].fila > s.fila) h += w_; h = ease(Math.min(1, h * 1.5));
        s.g.position.y = e * 14 - h * 6.5; s.g.rotation.y = e * .5; s.g.visible = h < .98 && cae < 1;
        v.set(s.ancho / 2, 2.95, -s.fondo * .5).add(s.g.position).project(cam); s.et.style.transform = `translate(-50%,-100%) translate(${(v.x + 1) / 2 * W}px,${(1 - v.y) / 2 * H}px)`; s.et.style.opacity = verMapa * (armado >= 1 ? 1 : 0); s.et.style.pointerEvents = verMapa > .5 ? 'auto' : 'none'; s.et.tabIndex = verMapa > .5 ? 0 : -1; });
      R.render(B, cam);
      const llega = seg(p, 1.02, 1.2); mapaTxt.style.opacity = llega * Math.max(0, 1 - act * 3); mapaTxt.style.visibility = act > .34 ? 'hidden' : 'visible'; mapaTxt.style.transform = `translateY(${(1 - llega) * 30 - act * 60}px)`;
      fichas.forEach((el, i) => { const d = act - (i + 1), o = Math.max(0, 1 - Math.abs(d) * 3.2); el.style.opacity = o; el.style.transform = `translateY(${d * -90}px)`; el.style.visibility = o < .02 ? 'hidden' : 'visible'; });
    } else { R.clear(); carga.hidden = !pedido; }
    $('#chips').style.opacity = seg(p, 1.05, 1.2); $('#chips').style.pointerEvents = p > 1.1 ? 'auto' : 'none';
    if (p < 1.02) { mapaTxt.style.visibility = 'hidden'; fichas.forEach(f => f.style.visibility = 'hidden'); salas.forEach(s => { s.et.style.opacity = 0; s.et.style.pointerEvents = 'none'; }); carga.hidden = true; }
  };
  let visto = true; new IntersectionObserver(e => { visto = e[e.length - 1].isIntersecting; }).observe(caja);
  const ciclo = now => { const dt = Math.min(.05, (now - ult) / 1000 || .016);
    if (visto && !document.hidden) { if (ult && now - ult > 42) { if (++lento > 45 && dpr > 1) { dpr = Math.max(1, dpr * .7); lento = 0; mide(); } } else if (lento > 0) lento--; pinta(dt); caja.classList.add('ready'); }
    ult = now; requestAnimationFrame(ciclo); };
  if (!window.__quieto) requestAnimationFrame(ciclo);
  window.__viaje = { S, pinta: (veces = 1) => { mide(); for (let i = 0; i < veces; i++) pinta(.05); }, salta: () => { caja.classList.add('ready'); S.p = 1e-9 + (scrollY - tope()) / innerHeight; armado = 1; intro = 1; pinta(1); }, listo: () => listo, pide: () => { pedido || (pedido = true, armaSalas()); }, irA, info: () => R.info.render };
}
