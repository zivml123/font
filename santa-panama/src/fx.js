import * as THREE from 'three';
import { V3, rng } from './util.js';
/* Stateless GPU particles: every vertex derives its birth, trajectory and death from the clock and the sleigh path texture */
const SPR = `varying vec3 vC; varying float vA; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; float g=exp(-r*4.)*.8+exp(-r*36.)*3.; gl_FragColor=vec4(vC*g*vA,0.); }`;
const H = `float h1(float n){return fract(sin(n*127.1)*43758.5453);} vec3 h3(float n){return vec3(h1(n),h1(n+17.3),h1(n+41.7));}`;
export function makeFX() {
  const grp = new THREE.Group(), N = 38000, SN = 512; const ids = n => { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a[i * 3] = i; g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; };
  const pd = new Float32Array(SN * 2 * 4), pt = new THREE.DataTexture(pd, SN, 2, THREE.RGBAFormat, THREE.FloatType); pt.minFilter = pt.magFilter = THREE.NearestFilter;
  const mk = (n, vs, u) => { const o = new THREE.Points(ids(n), new THREE.ShaderMaterial({ uniforms: u, vertexShader: H + vs, fragmentShader: SPR, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); o.frustumCulled = false; grp.add(o); return o; };
  const C = { uTime: { value: 0 }, uH: { value: 1080 }, uExp: { value: 1 } };
  const uT = { ...C, tPath: { value: pt }, uT0: { value: 0 }, uT1: { value: 1 }, uTouch: { value: 99 }, uGround: { value: 0 }, uAmt: { value: 1 }, uBird: { value: 0 } };
  mk(N, `uniform sampler2D tPath; uniform float uTime,uT0,uT1,uH,uTouch,uGround,uAmt,uExp,uBird; varying vec3 vC; varying float vA;
   vec4 P(float t,int r){ float x=clamp((t-uT0)/(uT1-uT0),0.,1.)*${SN - 1}.; int i=int(x); return mix(texelFetch(tPath,ivec2(i,r),0),texelFetch(tPath,ivec2(min(i+1,${SN - 1}),r),0),fract(x)); }
   void main(){ float id=position.x; float L=1.5+h1(id)*2.4; float ph=h1(id+3.1)*L; float cyc=floor((uTime+ph)/L); float age=(uTime+ph)-cyc*L; float tb=uTime-age; vec3 r=h3(id+cyc*13.7), r2=h3(id*1.7+cyc*5.1+9.);
    vec4 a=P(tb,0); vec3 f=P(tb,1).xyz; float sp=a.w; vec3 rt=normalize(cross(f,vec3(0.,1.,0.)));
    bool deer=r2.x<.42; vec3 p=a.xyz+f*(deer? mix(5.,20.,r.x):mix(-3.4,2.5,r.x))+rt*(r.y-.5)*(deer?2.8:2.6)+vec3(0.,deer?.2:.15,0.);
    if(uBird>.5){ if(h1(id+.7)>.13) { gl_Position=vec4(2.); return; } p=a.xyz+(r-.5)*.35; }
    vec3 v=f*sp*.10*(1.-exp(-age*1.4))/1.4+(r2-.5)*vec3(4.2,3.,4.2)*(1.-exp(-age*.9)); p+=v; p+=vec3(sin(p.y*.7+id),cos(p.x*.5+id*1.3),sin(p.x*.6+id*.7))*.32*age; p.y-=.55*age*age*.35;
    float spray=step(uTouch,tb)*step(r2.y,.7)*step(1.5,sp); if(spray>.5){ float vv=sp*.10+2.; p=a.xyz+f*mix(-3.4,3.2,r.x)+rt*(r.y>.5?1.:-1.)*1.3; p+=(f*(.45*r2.z)+rt*(r.y>.5?1.:-1.)*(.15+.7*r.z)+vec3(0.,.25+.7*r2.x,0.))*vv*age; p.y-=4.*age*age; p.y=max(p.y,uGround+.1); }
    if(uGround>.5) p.y=max(p.y,uGround+.08);
    float k=age/L; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float d=-mv.z; float s=(.03+.13*pow(r.z,5.))*(1.-k*.5)*2.6*projectionMatrix[1][1]*uH*.5/d; float mn=1.3*uH/720.; float e=min(1.,s/mn); gl_PointSize=clamp(s,mn,uH*.05);
    vC=(r2.z>.8?vec3(.55,.8,1.4):r2.z>.6?vec3(1.3,1.1,.9):vec3(1.4,.72,.22))*(spray>.5?1.:1.); float tw=.35+.65*pow(.5+.5*sin(uTime*(9.+r.x*14.)+id),2.);
    vA=uAmt*e*tw*pow(1.-k,1.6)*smoothstep(0.,.06,age)*2.5*uExp*smoothstep(1.,5.,d)*step(uT0,tb)*clamp(sp*.12,0.,1.); if(vA<.002) gl_Position=vec4(2.); }`, uT);
  // drifting magic snow around the camera
  const uS = { ...C, uC: { value: V3(0, 0, 0) }, uSnow: { value: 0 }, uWind: { value: V3(0, 0, 0) } };
  mk(7000, `uniform vec3 uC,uWind; uniform float uTime,uH,uSnow,uExp; varying vec3 vC; varying float vA; void main(){ float id=position.x; vec3 r=h3(id); vec3 B=vec3(46.,28.,46.); vec3 p=r*B+vec3(sin(uTime*.7+id)*.8,-uTime*(.9+r.x*.8),cos(uTime*.6+id)*.8)+uWind*uTime; p=mod(p-uC+B*.5,B)-B*.5+uC; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; float d=-mv.z; float s=.05*(.6+r.y)*2.*projectionMatrix[1][1]*uH*.5/d; float mn=1.4*uH/720.; gl_PointSize=clamp(s,mn,uH*.018); vC=vec3(.8,.88,1.); vA=uSnow*uExp*.32*min(1.,s/mn)*smoothstep(1.,3.5,d)*smoothstep(24.,14.,d)*step(${'5.'},p.y); if(vA<.002) gl_Position=vec4(2.); }`, uS);
  // fireworks: shell trail + burst with drag and gravity
  const FN = 15, PP = 900, B = [], Col = []; const r = rng(77); const cs = [[1.4, .5, .12], [1.3, .12, .1], [.2, .5, 1.5], [1.2, 1.1, 1], [.25, 1.3, .45], [1.3, .3, 1.1]]; for (let i = 0; i < FN; i++) { B.push(new THREE.Vector4(40 + (r() - .42) * 620, 185 + r() * 130, 330 - r() * 260, i * .52 + r() * .3)); Col.push(V3(...cs[i % 6])); }
  const uF = { ...C, uB: { value: B }, uCol: { value: Col }, uF0: { value: 1e9 } };
  mk(FN * PP, `uniform vec4 uB[${FN}]; uniform vec3 uCol[${FN}]; uniform float uTime,uH,uF0,uExp; varying vec3 vC; varying float vA; void main(){ float id=position.x; int b=int(id/${PP}.); float k=mod(id,${PP}.); float t=uTime-uF0-uB[b].w; vA=0.; gl_Position=vec4(2.); gl_PointSize=1.; vC=vec3(0.); if(t<-1.1||t>3.2) return; vec3 r=h3(id*1.37); float strand=floor(k/6.), lag=mod(k,6.)*.035; vec3 c=uB[b].xyz; vec3 p; float a;
    if(t<0.){ if(k>60.) return; float q=clamp((t+1.1)/1.1-k*.004,0.,1.); p=vec3(c.x,mix(4.,c.y,1.-(1.-q)*(1.-q)),c.z)+(r-.5)*k*.03; a=.5*(1.-k/60.); vC=vec3(1.2,.8,.4); }
    else { vec3 h=h3(strand*3.1+float(b)*91.); float z=h.x*2.-1., an=h.y*6.2832; vec3 d=vec3(sqrt(1.-z*z)*cos(an),z,sqrt(1.-z*z)*sin(an)); float tt=max(0.,t-lag); float R=(b%3==1?.55+.45*step(.5,h.z):.92+.08*h.z)*62.; p=c+d*R*(1.-exp(-tt*2.1))-vec3(0.,4.6*tt*tt,0.); a=pow(clamp(1.-t/(2.1+h.z),0.,1.),1.3)*(1.-mod(k,6.)*.14); vC=mix(vec3(1.5,1.3,1.1),b%2==0&&h.z>.6?uCol[(b+1)%${FN}]:uCol[b],smoothstep(0.,.35,t)); a*=1.+3.*exp(-t*9.); if(t>1.2) a*=.4+.9*step(.5,fract(uTime*9.+r.y*7.)); }
    vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(2.6*projectionMatrix[1][1]*uH*.5/-mv.z,2.2*uH/720.,uH*.03); vA=a*2.6*uExp; }`, uF);
  const glow = (t) => { let g = 0; const c = new THREE.Color(0, 0, 0); B.forEach((b, i) => { const q = t - uF.uF0.value - b.w; if (q > 0 && q < 2) { const e = Math.exp(-q * 2.6); g += e; c.add(new THREE.Color(Col[i].x, Col[i].y, Col[i].z).multiplyScalar(e)); } }); return { g, c }; };
  const setPath = (f, t0, t1) => { for (let i = 0; i < SN; i++) { const t = t0 + (t1 - t0) * i / (SN - 1), o = f(t); pd.set([o.p.x, o.p.y, o.p.z, o.v, o.f.x, o.f.y, o.f.z, 0].slice(0, 4), i * 4); pd.set([o.f.x, o.f.y, o.f.z, 0], (SN + i) * 4); } pt.needsUpdate = true; uT.uT0.value = t0; uT.uT1.value = t1; };
  return { grp, C, uT, uS, uF, setPath, glow };
}
