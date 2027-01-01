// La escultura: figura con traje y pelo recogido. Se arma en anillos, se transforma y dibuja las marcas del cirujano.
import { THREE, bytes } from './stage.js';
const PIEDRAS = { marmol: ['#efe8df', .42, 0], porcelana: ['#fbf8f4', .16, 0], terracota: ['#c47a58', .62, 0], bronce: ['#b98a5a', .30, .92], grafito: ['#54545a', .40, .25] };
const FUERZA = { rinoplastia: [.42, 1], mentoplastia: [.8, 1], lifting: [.6, 1] };   // el antes no debe verse exagerado
let datos;
export async function escultura({ piedra = 'marmol', traje, linea, luzAdentro, marca }) {
  datos ||= (await import('./escultura-datos.js')).default; const D = datos, g = new THREE.Group();
  const [c, rug, met] = PIEDRAS[piedra] || [piedra, .42, 0];
  const U = { abre: { value: 0 }, corre: { value: 0 }, plan: { value: 0 }, dens: { value: 9 }, guion: { value: 1 }, marca: { value: new THREE.Color(marca || linea) }, linea: { value: new THREE.Color(linea) }, traje: { value: new THREE.Color(traje) }, dentro: { value: new THREE.Color(luzAdentro || linea) } };
  const material = (pelo) => {
    const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: rug, metalness: met, clearcoat: met ? .3 : .35, clearcoatRoughness: .35, side: THREE.DoubleSide, envMapIntensity: 1 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sombra, tela, zona; varying float vS, vT, vZ; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=sombra; vT=tela; vZ=zona; vP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform float abre,corre,plan,dens,guion; uniform vec3 marca,linea,traje,dentro; varying float vS,vT,vZ; varying vec3 vP;
        float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float ru(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float ola=clamp(abre*1.35-.35*(.5+.5*sin(vP.y*1.3+corre*.7)),0.,1.); if(abre>.001 && fract(vP.y*dens+corre+.12*vP.x)>1.-ola*.93) discard;`)
        .replace('#include <color_fragment>', `float w=fwidth(vT)+1e-4, tl=smoothstep(-w,w,vT); float ve=ru(vP*1.7+ru(vP*4.)*1.6); ve=smoothstep(.0,.09,abs(ve-.5));
        vec3 pi=diffuseColor.rgb*mix(vec3(.93,.915,.90),vec3(1.),ve); float vs=max(vS,.72*exp(-pow(distance(vec3(abs(vP.x),vP.yz),vec3(.286,6.676,1.12))/.24,2.))); float so=mix(.30,1.,pow(vs,1.25)); vec3 tibio=mix(vec3(.80,.52,.42),vec3(1.),smoothstep(.15,.95,vs));
        diffuseColor.rgb=mix(pi*so*tibio,traje*so,tl); float w2=fwidth(vP.x)+fwidth(vP.y)+1e-4; float cos_=smoothstep(0.,w,abs(vT-.12)-.014), cin=smoothstep(0.,w2,abs(vP.y-1.55-.10*vP.x*vP.x)-.02), lado_=smoothstep(0.,w2,abs(abs(vP.x)-.62-.10*sin(vP.y*1.1))-.016);
        float punto=.92+.08*smoothstep(.2,.6,abs(sin(vP.y*70.))); diffuseColor.rgb*=mix(1.,min(cos_,min(cin,lado_))*.30+.70,tl)*mix(1.,mix(punto,.96,smoothstep(.02,.06,w2)),tl);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.82,tl);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-tl;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 vd=normalize(vViewPosition); float nv=dot(normal,vd); if(nv<.12) normal=normalize(normal+vd*(.12-nv)); nonPerturbedNormal=normal; }')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-tl;')
        .replace('#include <opaque_fragment>', `if(!gl_FrontFacing) outgoingLight=dentro*(.55+.45*vS);
        { float z=vZ*4.; float fw=fwidth(z)+1e-4; float l=1.-smoothstep(fw*1.3,fw*2.4,abs(fract(z-.5)-.5)); float gu=smoothstep(.30,.36,fract((vP.x+vP.z*.7+vP.y)*4.5*guion)); vec3 tin=mix(marca,linea,tl); float quien=smoothstep(.08,.10,vZ)*(1.-smoothstep(.66,.70,vZ))*step(1.-plan*1.02,1.-vZ*.98+.0001); outgoingLight=mix(outgoingLight,tin,l*gu*quien*min(1.,plan*3.)); }
        #include <opaque_fragment>`);
    }; return m;
  };
  const arma = (d, pelo) => { const q = new Uint16Array(bytes(d.p).buffer), n = q.length / 3, p = new Float32Array(q.length), b = new THREE.BufferGeometry(); for (let i = 0; i < q.length; i++) p[i] = q[i] * d.s + d.o[i % 3];
    const nn = new Int8Array(bytes(d.n).buffer), N = new Float32Array(q.length); for (let i = 0; i < N.length; i++) N[i] = nn[i] / 127;
    b.setAttribute('position', new THREE.BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('sombra', new THREE.BufferAttribute(bytes(d.ao), 1, true));
    b.setAttribute('tela', new THREE.BufferAttribute(pelo ? new Int8Array(n).fill(-127) : new Int8Array(bytes(d.t).buffer), 1, true)); b.setAttribute('zona', new THREE.BufferAttribute(new Float32Array(n), 1)); b.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i).buffer), 1)); return b; };
  const F = arma(D.figura), H = arma(D.pelo, true), P0 = F.attributes.position.array.slice(), N0 = F.attributes.normal.array.slice();
  const cuerpo = new THREE.Mesh(F, material()), pelo = new THREE.Mesh(H, material(true)); cuerpo.frustumCulled = pelo.frustumCulled = false; g.add(cuerpo, pelo);
  const abiertas = {}, abreForma = k => abiertas[k] ||= (l => l.map(f => ({ ...f, m: Float32Array.from(f.k, v => quieta(k, v * 3)) })))(D.formas[k].map((x, j) => ({ k: new Uint16Array(bytes(x.k).buffer), d: new Int16Array(bytes(x.d).buffer), n: new Int8Array(bytes(x.n).buffer), s: x.s * (FUERZA[k]?.[j] ?? 1), q: FUERZA[k]?.[j] ?? 1 })));
  // en el lifting solo se mueve la cara: la frente y la cabeza quedan quietas, debajo del pelo
  const suave = (x, a, b) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const quieta = (k, v) => k !== 'lifting' && k !== 'parpados' ? 1 : (1 - suave(P0[v + 1] - D.ojos, .16, .5)) * (1 - (1 - suave(P0[v + 2], .55, .95)) * suave(P0[v + 1] - D.ojos, -1, -.6));
  // forma(clave, avance de antes a despues, cuanto entra, donde se escribe)
  const forma = (k, p, w = 1, G = F) => { const a = G.attributes.position.array, n = G.attributes.normal.array; a.set(P0); n.set(N0); if (k) [1 - p, p].forEach((q, j) => { q *= w; if (q < 1e-4) return; const f = abreForma(k)[j]; for (let i = 0; i < f.k.length; i++) { const v = f.k[i] * 3, e = i * 3, m = f.m[i]; for (let r = 0; r < 3; r++) { a[v + r] += f.d[e + r] * f.s * q * m; n[v + r] += f.n[e + r] / 63 * f.q * q * m; } } }); G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true; };
  const zona = k => { const [A, B] = abreForma(k), z = F.attributes.zona.array, t = new Float32Array(P0.length); let m = 0; for (const [f, s] of [[A, -1], [B, 1]]) for (let i = 0; i < f.k.length; i++) for (let r = 0; r < 3; r++) t[f.k[i] * 3 + r] += s * f.d[i * 3 + r] * f.s * f.m[i]; for (let i = 0; i < z.length; i++) m = Math.max(m, z[i] = Math.hypot(t[i * 3], t[i * 3 + 1], t[i * 3 + 2])); for (let i = 0; i < z.length; i++) z[i] /= m || 1; F.attributes.zona.needsUpdate = true; };
  // silueta de como estaba antes
  const eco = () => { const G = F.clone(); for (const x of ['position', 'normal']) G.setAttribute(x, F.attributes[x].clone()); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: U.linea, o: { value: 0 } }, vertexShader: 'varying vec3 n,v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-p.xyz; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; uniform float o; varying vec3 n,v; void main(){ float r=1.-abs(dot(normalize(n),normalize(v))); gl_FragColor=vec4(c,o*(pow(r,2.6)*.95+.03));\n#include <colorspace_fragment>\n}' }); const e = new THREE.Mesh(G, m); e.frustumCulled = false; e.renderOrder = 3; g.add(e); return { e, pon: k => forma(k, 0, 1, G), o: m.uniforms.o }; };
  return { g, U, forma, zona, eco, cuello: D.cuello, ojos: D.ojos };
}
