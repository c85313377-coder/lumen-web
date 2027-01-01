// La muela: esmalte por fuera y, si se pide, corte por dentro con el nervio que se limpia y se sella.
import { THREE, unpack, bytes } from './stage.js';
export async function muela(corte = false) {
  const { default: M } = await import('./muela-datos.js');
  const g = new THREE.Group(), U = { cut: { value: 9 }, sello: { value: 0 }, dano: { value: 0 }, T: { value: 0 } };
  const m = new THREE.MeshPhysicalMaterial({ roughness: .27, clearcoat: 1, clearcoatRoughness: .08, ior: 1.6, envMapIntensity: .85 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; varying vec3 vI,vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvI=info; vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float cut,dano; varying vec3 vI,vP;')
      .replace('#include <clipping_planes_fragment>', 'if(vP.z>cut) discard;')
      .replace('#include <color_fragment>', `vec3 vJ=clamp(vI,0.,1.); vec3 en=mix(vec3(.95,.93,.89),vec3(.985,.98,.97),smoothstep(.1,.75,vP.y)); vec3 de=mix(vec3(.90,.80,.63),vec3(.93,.86,.74),smoothstep(-1.3,.05,vP.y));
        vec3 c=mix(de,en,vJ.x); c=mix(c,vec3(.45,.27,.14),smoothstep(.35,.0,length(vP-vec3(.12,.78,.05)))*dano*.9); c*=mix(vec3(.80,.68,.62),vec3(1.),vJ.y); diffuseColor.rgb=c*c*1.02;`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 vd=normalize(vViewPosition); float nv=dot(normal,vd); if(nv<.12) normal=normalize(normal+vd*(.12-nv)); nonPerturbedNormal=normal; }');
  };
  g.add(new THREE.Mesh(unpack(M.tooth), m));
  if (corte) {
    const [w, h, d] = M.vd, vol = new THREE.Data3DTexture(bytes(M.vol), w, h, d);
    vol.format = THREE.RGFormat; vol.minFilter = vol.magFilter = THREE.LinearFilter; vol.unpackAlignment = 1; vol.needsUpdate = true;
    Object.assign(U, { vol: { value: vol }, vo: { value: new THREE.Vector3(...M.vo) }, vs: { value: new THREE.Vector3(...M.vs) } });
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(M.vs[0], M.vs[1]).translate(M.vo[0] + M.vs[0] / 2, M.vo[1] + M.vs[1] / 2, 0), new THREE.ShaderMaterial({
      uniforms: U, transparent: true, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vP; uniform float cut; void main(){ vP=vec3(position.xy,cut); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }',
      fragmentShader: `precision highp sampler3D; uniform sampler3D vol; uniform vec3 vo,vs; uniform float T,sello,dano; varying vec3 vP;
      void main(){ vec3 u=(vP-vo)/vs; if(any(lessThan(u,vec3(0.)))||any(greaterThan(u,vec3(1.)))) discard;
        vec2 s=texture(vol,u).rg; float dep=s.r*.6, can=s.g, aa=.012, a=smoothstep(.004,.02,dep); if(a<.02) discard;
        float th=clamp((vP.y-.02)*.42,0.,.155), en=(1.-smoothstep(th-aa,th+aa,dep))*step(.001,th), lim=vP.y>-.15? .66:.70;
        float pu=smoothstep(lim-.03,lim+.03,can)*smoothstep(-1.29,-1.12,vP.y)*(1.-smoothstep(.40,.52,vP.y));
        vec3 de=mix(vec3(.93,.79,.55),vec3(.96,.86,.66),smoothstep(-1.2,.5,vP.y))*(.965+.035*(.5+.5*sin(atan(vP.y+.05,vP.x)*150.)));
        float core=smoothstep(lim,1.,can), late=.5+.5*sin(T*4.); vec3 nervio=mix(vec3(.78,.16,.2),vec3(.95,.36,.36),core)+vec3(.35,.05,.05)*late*dano;
        vec3 limpio=vec3(.24,.17,.13), goma=mix(vec3(.93,.50,.40),vec3(1.,.66,.55),core); float y0=mix(.62,-1.35,clamp(sello*2.,0.,1.)), y1=mix(-1.35,.62,clamp(sello*2.-1.,0.,1.));
        vec3 pc=mix(nervio,limpio,smoothstep(-.02,.02,vP.y-y0)); pc=mix(pc,goma,1.-smoothstep(-.02,.02,vP.y-y1));
        vec3 c=mix(de,vec3(.94,.935,.925),en); c=mix(c,vec3(.36,.2,.1),smoothstep(.34,.1,length(vP.xy-vec2(.12,.68)))*dano*(1.-pu)); c=mix(c,pc,pu);
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }` })); cap.name = 'corte'; g.add(cap); g.userData.cap = cap;
  }
  g.userData.U = U; return g;
}
