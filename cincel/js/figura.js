// El taller: la misma escultura muestra cada cirugia, de antes a despues, con las marcas del cirujano.
import { THREE, stage, studio, ease, damp } from './stage.js';
import { escultura } from './escultura.js';
const box = document.getElementById('boca');
if (box) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); start().catch(e => { console.warn('3D', e); box.classList.add('no3d'); }); } }, { rootMargin: '900px' }).observe(box);
const sg = (p, a, b) => ease((p - a) / (b - a));
// [altura que mira (desde los ojos), alto que se ve, giro, adelante, cuanto se mece]
const TOMA = { rinoplastia: [-.12, 1.9, -1.42, .75, .16], otoplastia: [.02, 2.3, .0, .4, .34], mentoplastia: [-.42, 2.0, -1.36, .55, .16], parpados: [.0, 1.35, -.22, .85, .18], lifting: [-.30, 2.2, -.52, .6, .28], mamoplastia: [-2.75, 3.1, -.86, .3, .34], pexia: [-2.9, 3.3, -1.35, .3, .22], abdomen: [-4.0, 4.1, -1.05, .2, .32], lipo: [-4.1, 4.8, -.25, .1, .42], gluteos: [-5.45, 4.3, -2.15, -.1, .32] };
const PASOS = {
  rinoplastia: ['Dorso con giba y punta caída', 'Se afina el dorso y se sostiene la punta', 'Un perfil más suave'],
  otoplastia: ['Orejas separadas de la cabeza', 'Se moldea el cartílago y se acercan', 'Orejas más pegadas, sin que se note'],
  mentoplastia: ['Mentón hacia atrás', 'El mentón avanza', 'Perfil más equilibrado'],
  parpados: ['Piel sobrante arriba y bolsas abajo', 'Se retira el exceso de piel y las bolsas', 'Una mirada más descansada'],
  lifting: ['Piel y tejidos descolgados', 'Se reacomodan y se tensan por dentro', 'Contorno de la cara más firme'],
  mamoplastia: ['Poco volumen', 'Se pone el implante que escogiste en la valoración', 'Más volumen, a tu proporción'],
  pexia: ['Senos caídos', 'Se retira piel y se sube el tejido', 'Más arriba y más firmes'],
  abdomen: ['Piel floja y músculos separados', 'Se retira piel y se unen los músculos', 'Abdomen más plano'],
  lipo: ['Grasa que no baja con ejercicio', 'Se retira grasa y se marca la cintura', 'Contorno más definido'],
  gluteos: ['Poco volumen', 'Se agrega volumen y se da forma', 'Más proyección'] };
async function start() {
  const st = stage(box, { fov: 22, exposure: 1.02 }), { scene, cam, renderer } = st, tono = n => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim()), viva = tono('--marca-viva');
  scene.environment = studio(renderer, [[-3, 8, 5, 9, 4, 4.4, 0xfff4e6], [-9, 2, 5, 3, 9, 3.2, 0xfff4e6], [9, 2, 2, 2.4, 10, 4.6, viva.getHex()], [0, 3, -9, 12, 5, 2, viva.getHex()]], 0x8d8580, .25);
  const luz = (c, i, ...p) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); }; luz(0xfff1e0, 2.2, -5, 5, 5); luz(viva, 3.6, 6, 3, -5); luz(viva, 1.2, -6, 1, -5);
  const E = await escultura({ piedra: window.FICHA.escultura, traje: tono('--traje'), marca: tono('--marca'), linea: viva, luzAdentro: viva }), eco = E.eco(), eje = new THREE.Group(); eje.add(E.g); scene.add(eje); E.U.dens.value = 7;
  const range = document.getElementById('mueve'), lab = document.getElementById('fase'), bot = [...document.querySelectorAll('[data-demo]')];
  let modo = null, sig = null, v = 0, goal = 0, auto = !st.reduce, wait = 1.4, dir = 1, entra = 0, ult = '', C = null;
  const fases = m => [[0, PASOS[m][0]], [.07, 'El cirujano marca el plan'], [.27, PASOS[m][1]], [.9, PASOS[m][2]]];
  const say = p => { const s = fases(sig || modo).reverse().find(x => p >= x[0] - 1e-6)[1]; if (lab.textContent !== s) lab.textContent = s; range.setAttribute('aria-valuetext', s); range.style.setProperty('--p', p * 100 + '%'); };
  const usa = m => { modo = m; sig = null; E.zona(m); E.U.guion.value = TOMA[m][1] < 2.4 ? 2.2 : 1; eco.pon(m); ult = ''; v = goal = st.reduce ? 1 : 0; range.value = goal * 1000; };
  const pon = m => { if (!PASOS[m] || m === modo && !sig) return; auto = !st.reduce; dir = 1; wait = 1.4; if (!modo || st.reduce) { usa(m); entra = st.reduce ? 1 : 0; C = null; } else sig = m; goal = 0; range.value = 0; say(st.reduce ? 1 : 0); st.redraw(); };
  st.modo = pon; st.pon = p => { if (sig) { usa(sig); } C = null; auto = false; v = goal = p; entra = 1; range.value = p * 1000; say(p); };
  document.addEventListener('tratamiento', e => pon(e.detail)); range.addEventListener('input', () => { auto = false; if (sig) usa(sig); goal = +range.value / 1000; say(goal); st.redraw(); });
  let asp = 1.36; st.fit = r => { asp = r; };
  st.draw = (t, dt) => {
    if (sig) { entra = damp(entra, 0, 9, dt); if (entra < .06) usa(sig); } else entra = damp(entra, 1, 3.6, dt);
    if (auto && !sig) { if (wait > 0) wait -= dt; else { goal += dt * (dir > 0 ? .17 : -.7); if (goal >= 1) { goal = 1; dir = -1; wait = 3.8; } if (goal <= 0) { goal = 0; dir = 1; wait = 1.4; } } range.value = goal * 1000; say(goal); }
    v = st.reduce ? goal : damp(v, goal, 9, dt); const k = sg(v, .27, .9), q = modo + k.toFixed(3); if (q !== ult) { ult = q; E.forma(modo, k); }
    E.U.plan.value = sg(v, .05, .26) * (1 - sg(v, .86, .98)); E.U.abre.value = Math.max(0, 1 - entra * 1.04) * .9; E.U.corre.value = t * .15; eco.o.value = sg(v, .3, .5) * (1 - .35 * sg(v, .92, 1)) * entra; eco.e.visible = eco.o.value > .01;
    if (!st.held) { st.spin = damp(st.spin, 0, 1.1, dt); st.tilt = damp(st.tilt, 0, 1.2, dt); } st.spin = Math.max(-2.6, Math.min(2.6, st.spin));
    const m = TOMA[modo], [y, al, g, z, me] = m; C ||= { y, al, g, z }; for (const [n, x] of [['y', y], ['al', al], ['g', g], ['z', z]]) C[n] = st.reduce ? x : damp(C[n], x, 4.2, dt);
    const alto = C.al * Math.max(1, 1.18 / asp) * 1.06, d = alto / 2 / Math.tan(cam.fov * Math.PI / 360); E.g.position.set(0, -E.ojos - C.y, -C.z); eje.rotation.set(st.tilt * .6 + st.my * .05, C.g + st.spin + Math.sin(t * .42) * me + st.mx * .14 + (1 - entra) * -.8, 0); cam.position.set(0, alto * .10, d); cam.lookAt(0, -alto * .055, 0); cam.near = .1; cam.far = 80; cam.updateProjectionMatrix();
  };
  pon(document.querySelector('[data-demo][aria-pressed=true]')?.dataset.demo || bot[0].dataset.demo); st.start();
}
