// La sonrisa 3D: cada tratamiento se ve pasar de "antes" a "despues" con la misma barra.
import { THREE, stage, studio, unpack, ease, damp } from './stage.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { muela } from './muela3d.js';
const box = document.getElementById('boca');
if (box) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); start().catch(e => { console.warn('3D', e); box.classList.add('no3d'); }); } }, { rootMargin: '900px' }).observe(box);
const clamp = x => Math.max(0, Math.min(1, x)), sg = (p, a, b) => ease((p - a) / (b - a));
async function start() {
  const st = stage(box, { fov: 24, exposure: 1 }), { scene, cam, renderer } = st, tono = n => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(n).trim());
  const { default: M } = await import('./dientes.js'), mk = tono('--marca').lerp(new THREE.Color(1, 1, 1), .25);
  scene.environment = studio(renderer, [[0, 9, 5, 14, 4, 5], [-9, 3, 6, 3, 9, 5, 0xfffaf2], [9, 3, 6, 3, 9, 4, 0xfffaf2], [0, -7, 5, 12, 3, 1.2, mk.getHex()], [0, 3, -9, 14, 4, 2, mk.getHex()]], 0x9a9490, .28);
  const luz = (c, i, ...p) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); scene.add(l); }; luz(0xfff8f0, 1.8, -5, 6, 5); luz(mk, 3.4, 6, 4, -5); luz(mk, 2, -7, 2, -4);
  const U = { blanco: { value: 1 }, sarro: { value: 0 }, barre: { value: -9 }, manchas: { value: 0 } };
  const esmalte = (extra = {}) => { const m = new THREE.MeshPhysicalMaterial({ roughness: .26, clearcoat: 1, clearcoatRoughness: .07, ior: 1.6, envMapIntensity: .75, ...extra }), u = { ...U, propio: { value: -1 } }; m.userData.u = u;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; varying vec3 vI,vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvI=info; vB=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 vd=normalize(vViewPosition); float nv=dot(normal,vd); if(nv<.12) normal=normalize(normal+vd*(.12-nv)); nonPerturbedNormal=normal; }').replace('#include <common>', `#include <common>\nuniform float blanco,sarro,barre,propio,manchas; varying vec3 vI,vB;
        float rz(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.7)))*43758.5); } float rd(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(rz(i),rz(i+vec3(1,0,0)),f.x),mix(rz(i+vec3(0,1,0)),rz(i+vec3(1,1,0)),f.x),f.y),mix(mix(rz(i+vec3(0,0,1)),rz(i+vec3(1,0,1)),f.x),mix(rz(i+vec3(0,1,1)),rz(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <color_fragment>', `float w=propio<0.?blanco:propio; vec3 a=mix(vec3(.80,.64,.40),vec3(.88,.79,.60),smoothstep(0.,.45,vI.x)); a=mix(a,vec3(.82,.79,.72),smoothstep(.8,1.,vI.x)*.6);
          vec3 b=mix(vec3(.92,.88,.80),vec3(.955,.945,.92),smoothstep(0.,.4,vI.x)); b=mix(b,vec3(.90,.925,.94),smoothstep(.84,1.,vI.x)*.6);
          vec3 c=mix(a,b,w); float lim=smoothstep(barre-.12,barre+.12,vB.x), n=rd(vB*7.)*.6+rd(vB*17.)*.4; float t=sarro*lim*smoothstep(.62,.1,vI.x+n*.42-.12); c=mix(c,mix(vec3(.72,.56,.26),vec3(.52,.36,.18),n),t*.92);
          c=mix(c,vec3(.62,.44,.24),manchas*smoothstep(.55,.8,n)*.5); c*=mix(.55,1.,vI.y); diffuseColor.rgb=c*c;`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.75,.95,1.)*exp(-pow((vB.x-barre)/.10,2.))*.55*step(.01,sarro);'); }; return m; };
  const enamel = esmalte();
  const gum = new THREE.MeshPhysicalMaterial({ roughness: .42, clearcoat: .75, clearcoatRoughness: .22, sheen: .5, sheenColor: new THREE.Color(0xff9d94), envMapIntensity: .55 });
  gum.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; varying vec3 vI;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvI=info;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 vd=normalize(vViewPosition); float nv=dot(normal,vd); if(nv<.12) normal=normalize(normal+vd*(.12-nv)); nonPerturbedNormal=normal; }').replace('#include <common>', '#include <common>\nvarying vec3 vI;').replace('#include <color_fragment>', 'vec3 c=mix(vec3(.79,.38,.38),vec3(.87,.53,.51),smoothstep(.25,.95,vI.x)); c=mix(c,vec3(.66,.24,.27),smoothstep(.45,1.,vI.z)*.7); c*=mix(.5,1.,vI.y); diffuseColor.rgb=c*c;'); };
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xe4e7ea, metalness: 1, roughness: .18, envMapIntensity: 1.6 }), door = new THREE.MeshPhysicalMaterial({ color: mk, metalness: .6, roughness: .2, envMapIntensity: 1.5 }), titan = new THREE.MeshPhysicalMaterial({ color: 0xaeb6bf, metalness: 1, roughness: .3, envMapIntensity: 1.6 });
  const geo = {}; for (const k of ['c', 'l', 'k', 'p', 'm', 'i']) geo[k] = unpack(M[k]);
  const bx = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r), B = [bx(.36, .34, .06, .028), bx(.12, .12, .12, .03), bx(.3, .26, .08, .03), bx(.15, .2, .035, .014)];
  const bracket = () => { const g = new THREE.Group(), add = (ge, m, x, y, z) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); g.add(o); }; add(B[0], steel, 0, 0, 0); for (const x of [-.095, .095]) for (const y of [-.105, .105]) add(B[1], steel, x, y, .075); add(B[2], steel, 0, 0, .05); add(B[3], door, 0, .012, .132); return g; };
  const face = { c: .325, l: .295, k: .40, p: .435, m: .52, i: .265 }, mid = { c: -.52, l: -.50, k: -.52, p: -.42, m: -.36, i: -.46 };
  const crookU = { r: [[.34, .04, .08, .03], [-.42, .06, -.16, .08], [.24, -.07, .15, .15], [.20, .03, -.08, 0], [-.12, 0, .04, 0], [0, 0, 0, 0]], l: [[-.22, -.05, -.08, -.03], [.50, -.05, .09, .05], [-.30, .07, .06, .07], [-.24, -.03, .08, 0], [.12, 0, -.05, 0], [0, 0, 0, 0]] };
  const crookL = { r: [[-.42, .05, .09, .03], [.38, -.06, -.12, -.05], [-.26, .05, .08, .07], [.2, 0, -.07, 0], [0, 0, 0, 0], [0, 0, 0, 0]], l: [[.32, -.04, -.10, .06], [-.46, .06, .08, 0], [.30, -.05, -.02, .06], [-.2, 0, .07, 0], [0, 0, 0, 0], [0, 0, 0, 0]] };
  // Largo y forma disparejos para el diseño de sonrisa: [ancho, alto, giro]
  const dispar = [[.9, .78, .07], [.84, .74, -.09], [.93, .86, .05], [.95, .92, 0]];
  const mouth = new THREE.Group(); scene.add(mouth);
  const ferula = new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .30, envMapIntensity: 2.6, depthWrite: false, specularIntensity: 1 });
  const build = (gname, tname, flip, crook) => {
    const J = new THREE.Group(), g = new THREE.Mesh(unpack(M[gname]), gum); g.scale.y = flip; J.add(g); const T = M[tname], half = T.length / 2;
    const teeth = T.map(([k, x, z, a, side], i) => { const n = side > 0 ? i - half : half - 1 - i, c = crook[side > 0 ? 'r' : 'l'][n], o = new THREE.Group(), m = new THREE.Mesh(geo[k], enamel); m.scale.set(side, flip, 1); o.add(m); const b = bracket(); b.position.set(0, mid[k] * flip, face[k]); o.add(b); J.add(o);
      const al = new THREE.Mesh(geo[k], ferula); al.scale.set(side * 1.07, flip * 1.05, 1.07); al.renderOrder = 3; o.add(al); let ca = null; if (flip > 0 && n < 4) { ca = new THREE.Mesh(geo[k], esmalte()); ca.material.userData.u.propio.value = 1; J.add(ca); }
      return { o, m, b, al, ca, k, x, z, a, n, c, side, out: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)) }; });
    const w = new THREE.Mesh(new THREE.BufferGeometry(), steel); J.add(w); mouth.add(J); return { J, g, teeth, w, flip }; };
  const up = build('up', 'upT', 1, crookU), lo = build('lo', 'loT', -1, crookL), arcos = [up, lo]; lo.J.position.set(0, -1.74, -.30);
  // implante: tornillo, pilar y corona en un incisivo de arriba
  const zs = up.teeth.map(t => t.z), zMedio = (Math.max(...zs) + Math.min(...zs)) / 2 + .1;   // gira sobre su propio centro, para no salirse del cuadro
  const imp = new THREE.Group(), dImp = up.teeth.find(t => t.side < 0 && t.n === 0); { const pr = []; for (let i = 0; i <= 64; i++) { const h = i / 64, r = .135 - .05 * h * h + (i % 4 < 2 ? .022 : -.006) * (h < .94 ? 1 : 0); pr.push(new THREE.Vector2(i === 64 ? .001 : r, h * .95)); } const t = new THREE.Mesh(new THREE.LatheGeometry(pr, 36), titan); t.position.y = .06; imp.add(t); imp.userData.t = t; const pi = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, .5, 32), titan); pi.position.y = -.2; imp.add(pi); imp.userData.p = pi; up.J.add(imp); }
  const mu = await muela(true); mu.visible = false; mu.scale.setScalar(1.75); scene.add(mu); const cap = mu.userData.cap, UM = mu.userData.U;
  const v1 = new THREE.Vector3();
  const pose = (modo, p) => {
    const orto = modo === 'ortodoncia', ali = modo === 'alineadores', dis = modo === 'diseno', im = modo === 'implante';
    U.blanco.value = modo === 'blanqueamiento' ? p : orto ? .55 + .45 * sg(p, .86, 1) : dis ? .32 : modo === 'limpieza' ? .5 + .3 * p : .8; U.sarro.value = modo === 'limpieza' ? 1 : 0; U.barre.value = modo === 'limpieza' ? -3.9 + p * 7.8 : -9; U.manchas.value = 0;
    for (const A of arcos) { const pts = []; for (const t of A.teeth) {
      const m = orto ? sg(p, .2 + t.n * .02, .75 + t.n * .02) : ali ? sg(p, .22, .9) : 1, k = 1 - m, [r, l, io, ud] = t.c; t.o.position.set(t.x, ud * k * A.flip, t.z).addScaledVector(t.out, io * k); t.o.rotation.set(0, t.a + r * k, l * k * A.flip, 'YXZ');
      const on = orto ? sg(p, .04 + t.n * .014, .11 + t.n * .014) : 0, off = orto ? sg(p, .885 + t.n * .012, .935 + t.n * .012) : 0, s = on * (1 - off); t.b.visible = s > .01; t.b.scale.setScalar(Math.max(.01, s)); t.b.position.z = face[t.k] + (1 - on) * .7 + off * .5;
      const fa = ali ? sg(p, .04, .18) * (1 - sg(p, .92, 1)) : 0; t.al.visible = fa > .01; t.al.position.y = -(1 - fa) * 1.1 * A.flip; ferula.opacity = .34 * (ali ? clamp(fa * 1.4) : 0);
      const d = dis && t.ca ? dispar[t.n] : null, q = d ? sg(p, .1 + t.n * .09 + (t.side > 0 ? .045 : 0), .42 + t.n * .09 + (t.side > 0 ? .045 : 0)) : 0; t.m.scale.set(t.side * (d ? d[0] : 1), A.flip * (d ? d[1] : 1), 1); t.m.rotation.z = d ? d[2] * t.side : 0; t.m.visible = !(d && q > .985) && !(im && t === dImp);
      if (t.ca) { const x = d ? q : im && t === dImp ? sg(p, .62, .92) : 0; t.ca.visible = x > .01; t.ca.position.copy(t.o.position).addScaledVector(t.out, d ? (1 - x) * 1.5 : 0); t.ca.position.y -= d ? 0 : (1 - x) * 1.5; t.ca.rotation.copy(t.o.rotation); t.ca.rotation.x = d ? (1 - x) * -.5 : 0; const e = d ? 1.012 * Math.min(1, .3 + x) : 1; t.ca.scale.set(t.side * e, e, d ? e * 1.02 : 1); t.ca.material.userData.u.propio.value = d ? 1 : .8; }
      t.o.updateMatrix(); pts.push(v1.set(0, mid[t.k] * A.flip, face[t.k] + .095).applyMatrix4(t.o.matrix).clone()); }
      const w = orto ? sg(p, .15, .2) * (1 - sg(p, .87, .9)) : 0; A.w.visible = w > .01; if (A.w.visible) { const a = pts[0], b = pts[pts.length - 1]; pts.unshift(a.clone().add(a.clone().sub(pts[1]).multiplyScalar(.25))); pts.push(b.clone().add(b.clone().sub(pts[pts.length - 2]).multiplyScalar(.25))); A.w.geometry.dispose(); A.w.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 140, .021 * w, 7); } }
    imp.visible = im && p > .015; if (im) { const a = sg(p, .02, .36), b = sg(p, .4, .58); imp.position.set(dImp.x, 0, dImp.z); imp.userData.t.position.y = .06 - (1 - a) * 1.5; imp.userData.t.rotation.y = a * 26; imp.userData.t.scale.y = .76; imp.userData.p.visible = b > .01; imp.userData.p.position.y = -.2 - (1 - b) * .9; }
    // al poner el tornillo, la encia se vuelve translucida para que se vea por dentro
    const ver = im ? sg(p, .06, .2) * (1 - sg(p, .6, .8)) : 0; if (gum.transparent !== ver > .01) { gum.transparent = ver > .01; gum.needsUpdate = true; } gum.opacity = 1 - ver * .55; up.g.renderOrder = ver > .01 ? 2 : 0;
    const en = modo === 'endodoncia'; mouth.visible = !en; mu.visible = en; if (en) { const c = sg(p, .02, .22); UM.cut.value = c < .02 ? 9 : .62 - .62 * c; cap.visible = c > .02; UM.sello.value = sg(p, .3, .92); UM.dano.value = 1 - sg(p, .25, .6); }
  };
  const PASOS = { ortodoncia: [[0, 'Así llegan los dientes'], [.1, 'Se ponen los brackets'], [.2, 'El arco los va acomodando'], [.86, 'Sin brackets y alineados']], alineadores: [[0, 'Dientes con apiñamiento'], [.05, 'Se pone el alineador transparente'], [.22, 'Cada juego los mueve un poquito'], [.92, 'Alineados, sin brackets']], blanqueamiento: [[0, 'Tono inicial'], [.15, 'El tono sube poco a poco'], [.9, 'Tono final']], limpieza: [[0, 'Placa y sarro pegados a la encía'], [.06, 'El ultrasonido los va soltando'], [.95, 'Dientes limpios']], diseno: [[0, 'Bordes gastados y disparejos'], [.1, 'Se ponen las carillas, una por una'], [.88, 'Forma y tono parejos']], implante: [[0, 'Falta un diente'], [.03, 'Entra el implante en el hueso'], [.4, 'Se conecta el pilar'], [.62, 'Llega la corona'], [.92, 'Diente completo']], endodoncia: [[0, 'Una caries que llegó al nervio'], [.12, 'Así se ve por dentro'], [.3, 'Se limpian los conductos'], [.62, 'Se sellan'], [.92, 'Diente salvado']] };
  const range = document.getElementById('mueve'), lab = document.getElementById('fase'), bot = [...document.querySelectorAll('[data-demo]')]; let modo = null, v = 0, goal = 0, auto = !st.reduce, wait = .8, dir = 1, entra = 1;
  const say = p => { const s = [...PASOS[modo]].reverse().find(x => p >= x[0] - 1e-6)[1]; if (lab.textContent !== s) lab.textContent = s; range.setAttribute('aria-valuetext', s); range.style.setProperty('--p', p * 100 + '%'); };
  const pon = (m, u) => { if (!PASOS[m]) return; modo = m; v = goal = st.reduce ? 1 : 0; auto = !st.reduce; dir = 1; wait = .8; entra = st.reduce ? 1 : 0; range.value = goal * 1000; say(goal); st.redraw(); }; st.modo = pon; st.pon = p => { auto = false; v = goal = p; entra = 1; range.value = p * 1000; say(p); };
  document.addEventListener('tratamiento', e => pon(e.detail)); range.addEventListener('input', () => { auto = false; goal = +range.value / 1000; say(goal); st.redraw(); });
  st.fit = r => { const d = 11.9 * Math.max(1, 1.45 / r); cam.position.set(0, .5, d); cam.lookAt(0, -.05, -.4); };
  st.draw = (t, dt) => {
    if (auto) { if (wait > 0) wait -= dt; else { goal += dt * (dir > 0 ? .15 : -.6); if (goal >= 1) { goal = 1; dir = -1; wait = 3.5; } if (goal <= 0) { goal = 0; dir = 1; wait = 1.2; } } range.value = goal * 1000; say(goal); }
    v = st.reduce ? goal : damp(v, goal, 9, dt); entra = damp(entra, 1, 4, dt); pose(modo, v);
    if (!st.held) { st.spin = damp(st.spin, 0, 1.2, dt); st.tilt = damp(st.tilt, 0, 1.2, dt); } st.spin = Math.max(-1.3, Math.min(1.3, st.spin));
    const im = modo === 'implante' ? 1 : 0, giro = st.spin + st.mx * .3 + Math.sin(t * .45) * .2 + (1 - entra) * -1.6;
    mouth.rotation.y = giro + im * .1; mouth.rotation.x = .08 + st.tilt + st.my * .12; mouth.scale.setScalar(.8 + .2 * entra); const o = modo === 'limpieza' || modo === 'implante' ? .20 : .10 + .07 * Math.sin(t * .7) - sg(v, .9, 1) * .04; lo.J.rotation.x = o; lo.J.position.y = -1.74 - o * .9; mouth.position.y = .82; mouth.position.x = -Math.sin(mouth.rotation.y) * zMedio * mouth.scale.x;
    UM.T.value = t; mu.rotation.y = giro * .8 - .25; mu.rotation.x = .16 + st.tilt; mu.position.y = .42 + Math.sin(t) * .04;
  };
  pon(bot[0]?.dataset.demo && document.querySelector('[data-demo][aria-pressed=true]')?.dataset.demo || 'ortodoncia'); st.start();
}
