import * as THREE from 'three';
import { FS_VERT, SKY_LIB, skyU } from './sky.js';
import { fbm, worley, noise3, V3 } from './util.js';
import { mirrorCam } from './ocean.js';
function cloudTex() { const n = 64, d = new Uint8Array(n * n * n * 2); let i = 0; for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, w = z / n; const p = fbm(u * 4, v * 4, w * 4, 1, 4) * .5 + noise3(u * 8, v * 8, w * 8, 8) * .28 + noise3(u * 16, v * 16, w * 16, 16) * .22; const w1 = 1 - worley(u * 4, v * 4, w * 4, 4), w2 = 1 - worley(u * 8, v * 8, w * 8, 8), w3 = 1 - worley(u * 16, v * 16, w * 16, 16); d[i++] = 255 * Math.min(1, Math.max(0, p * .55 + (w1 * .6 + w2 * .4) * .5)); d[i++] = 255 * Math.min(1, w2 * .55 + w3 * .5); } const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; }
const REC = `uniform sampler2D tDepth; uniform mat4 uIVP; uniform vec3 uCam; vec3 wpos(vec2 uv,float z){ vec4 p=uIVP*vec4(uv*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }`;
export function makePost(renderer, W, H, opt = {}) {
  const hf = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const main = hf(W, H, { depthBuffer: true, samples: opt.samples ?? 4 }); main.depthTexture = new THREE.DepthTexture(W, H, THREE.FloatType);
  const cw = W >> 1, ch = H >> 1, refl = hf(cw, ch, { depthBuffer: true }), cloud = hf(cw, ch), cloudB = hf(cw, ch), comp = hf(W, H), mb = hf(W, H);
  const mips = []; for (let i = 1; i <= 7; i++) mips.push([hf(Math.max(2, W >> i), Math.max(2, H >> i)), hf(Math.max(2, W >> i), Math.max(2, H >> i))]);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); const cam = new THREE.Camera();
  const P = (fs, u) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false });
  const pass = (m, rt) => { q.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  const R = { tDepth: { value: main.depthTexture }, uIVP: { value: new THREE.Matrix4() }, uCam: { value: V3(0, 0, 0) } };
  const uCl = { ...skyU, ...R, tC: { value: cloudTex() }, uLay: { value: new THREE.Vector4(900, 1500, .5, 1) }, uFrame: { value: 0 }, uWind: { value: V3(0, 0, 0) }, uCloudAmb: { value: 1 } };
  const clouds = P(SKY_LIB + REC + `precision highp sampler3D; uniform sampler3D tC; uniform vec4 uLay; uniform float uFrame,uTime,uCloudAmb; uniform vec3 uWind;
   float den(vec3 p,bool hi){ float h=(p.y-uLay.x)/(uLay.y-uLay.x); if(h<0.||h>1.) return 0.; vec3 q=p+uWind*uTime; float cov=texture(tC,vec3(q.xz*.00011,.37)).r*.62+texture(tC,vec3(q.zx*.00031,.11)).r*.38; cov=smoothstep(.62-uLay.z*.42,.86-uLay.z*.42,cov);
    float top=mix(.35,1.,texture(tC,vec3(q.xz*.00021,.71)).r*1.3-.2); float prof=smoothstep(0.,.10,h)*smoothstep(top,top*.45,h); float b=texture(tC,q*vec3(.00105,.0015,.00105)).r; float d=b*prof-(1.-cov)*.75-.22; if(d<=0.) return 0.;
    if(hi){ float e=texture(tC,q*.0052).g*.65+texture(tC,q*.0171).g*.35; d-=(1.-e)*.30*(1.-clamp(d*1.6,0.,1.)); } return clamp(d*2.6,0.,1.)*uLay.w; }
   float hg(float m,float g){ return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5); }
   void main(){ float z=textureLod(tDepth,vUv,0.).r; vec3 w=wpos(vUv,z), rd=w-uCam; float dm=length(rd); rd/=dm; if(z>=.9999999) dm=60000.; vec3 fr=wpos(vUv,.5)-uCam; if(z>=.9999999) rd=normalize(fr);
    float ta=(uLay.x-uCam.y)/rd.y, tb=(uLay.y-uCam.y)/rd.y; float t0=min(ta,tb), t1=max(ta,tb); if(uCam.y>uLay.x&&uCam.y<uLay.y){ t0=0.; } t0=max(t0,0.); t1=min(min(t1,dm),26000.); if(t1<=t0){ gl_FragColor=vec4(0.,0.,0.,0.); return; }
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFrame*.618034);
    vec3 L=uSunDir; vec3 LC=uSunCol; if(L.y<.02){ L=normalize(vec3(uSunDir.x,.08,uSunDir.z)); } float mu=dot(rd,L); float ph=hg(mu,.78)*.55+hg(mu,-.15)*.6+hg(mu,.35)*.5;
    vec3 amT=skyLUT(vec3(0.,1.,0.))*1.5+vec3(.006,.008,.015)*uNight, amB=skyLUT(normalize(vec3(L.x,.12,L.z)))*.35+vec3(.09,.05,.022)*uNight*.5; float T=1.; vec3 C=vec3(0.); float ad=0.,aw=0.; const int NS=${opt.cloudSteps ?? 64}; float span=t1-t0; float st0=min(span/float(NS),24.); float t=t0,dt=st0; float gr=1.;
    { float n=float(NS); float r=1.; for(int k=0;k<7;k++){ float s=r<1.0005?n:(pow(r,n)-1.)/(r-1.); if(s*st0<span) r+=.032; } gr=r; }
    t+=st0*j; for(int i=0;i<NS;i++){ if(t>t1||T<.015) break; vec3 p=uCam+rd*t; float d=den(p,t<9000.);
     if(d>.003){ float ld=0.; float ls=28.; vec3 lp=p; for(int k=0;k<5;k++){ lp+=L*ls; ld+=den(lp,k<2)*ls; ls*=1.75; } float od=ld*.016; float be=exp(-od)*.9+exp(-od*.22)*.24+exp(-od*.05)*.05; float pw=1.-exp(-d*5.); float h=clamp((p.y-uLay.x)/(uLay.y-uLay.x),0.,1.);
      vec3 S=LC*ph*be*mix(.6,1.6,pw)*4.+mix(amB,amT,sqrt(h))*uCloudAmb*(.45+.55*h); float sg=d*.020*dt; float a=1.-exp(-sg); C+=T*a*S; ad+=T*a*t; aw+=T*a; T*=1.-a; }
     t+=dt*(d>.003?1.:1.25); dt*=gr; }
    float al=1.-T; if(aw>0.){ float d=ad/aw; vec3 hz=skyLUT(normalize(vec3(rd.x,max(rd.y,.015),rd.z))); float f=exp(-d*.000075); C=mix(hz*al,C,f); } gl_FragColor=vec4(C,al); }`, uCl);
  const uBl = { t: { value: null }, uPx: { value: new THREE.Vector2(1 / cw, 1 / ch) } };
  const blurM = P(`uniform sampler2D t; uniform vec2 uPx; void main(){ vec4 s=vec4(0.); float w=0.; vec4 c=texture2D(t,vUv); for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){ vec4 q=texture2D(t,vUv+vec2(x,y)*uPx); float k=exp(-float(x*x+y*y)*.28)*exp(-abs(q.a-c.a)*1.5); s+=q*k; w+=k; } gl_FragColor=s/w; }`, uBl);
  const volA = hf(cw, ch), volB = hf(cw, ch), uVo = { ...skyU, ...R, tC: uCl.tC, uSM: { value: null }, uSMx: { value: new THREE.Matrix4() }, uFrame: uCl.uFrame, uHz: { value: .006 }, uG: { value: 1.6 }, uPf: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uPd: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uPc: { value: [0, 1, 2].map(() => V3(1, 1, 1)) }, uAm: { value: V3(.3, .35, .45) } };
  /* ray-marched volumes: sun shafts through the shadow map and self-shadowed smoke */
  const volM = P(SKY_LIB + REC + `precision highp sampler3D; precision highp sampler2DShadow; uniform sampler3D tC; uniform sampler2DShadow uSM; uniform mat4 uSMx; uniform float uFrame,uHz,uG; uniform vec4 uPf[3],uPd[3]; uniform vec3 uPc[3],uAm;
   float sh(vec3 p){ vec4 c=uSMx*vec4(p,1.); c.xyz/=c.w; if(any(lessThan(c.xyz,vec3(0.)))||any(greaterThan(c.xyz,vec3(1.)))) return 1.; return texture(uSM,vec3(c.xy,c.z-.0015)); }
   float dn(vec3 p,vec4 f,vec4 d){ vec3 q=(p-f.xyz)/vec3(f.w,f.w*d.z,f.w); float r=length(q); if(r>1.) return 0.; vec3 n=p*.85*d.w+vec3(0.,-d.y*.10,d.y*.03); float e=texture(tC,n).r*.62+texture(tC,n*2.1).g*.38; return d.x*smoothstep(0.,.34,(1.-r)*1.3+e*1.25-1.12)*smoothstep(1.,.72,r); }
   void main(){ float z=textureLod(tDepth,vUv,0.).r; vec3 w=wpos(vUv,z), d=w-uCam; float L=length(d); d/=L; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFrame*.37); float mu=dot(d,uSunDir), T=1.; vec3 S=vec3(0.); float ph=.055+.10*.64/pow(1.36-1.2*mu,1.5);
    for(int k=0;k<3;k++){ if(uPd[k].x<=0.) continue; vec4 f=uPf[k]; float sy=uPd[k].z; vec3 o=(uCam-f.xyz)/vec3(1.,sy,1.), e=d/vec3(1.,sy,1.); float a=dot(e,e), b=dot(o,e), c=dot(o,o)-f.w*f.w, D=b*b-a*c; if(D<=0.) continue; D=sqrt(D); float t0=max((-b-D)/a,0.), t1=min((-b+D)/a,L); if(t1<=t0) continue; float dt=(t1-t0)/18.; for(int i=0;i<18;i++){ vec3 p=uCam+d*(t0+(float(i)+j)*dt); float q=dn(p,f,uPd[k]); if(q<.01) continue; float od=0.; for(int m=1;m<4;m++) od+=dn(p+uSunDir*f.w*.17*float(m),f,uPd[k]); float s=exp(-od*f.w*.17*.55)*.85+.15; float a1=1.-exp(-q*dt); S+=T*a1*uPc[k]*(uSunCol*s*sh(p)*(.30+ph)+uAm); T*=1.-a1; if(T<.02) break; } }
    float tm=min(L,46.), dt=tm/16.; for(int i=0;i<16;i++){ vec3 p=uCam+d*((float(i)+j)*dt); float q=uHz*exp(-max(p.y-uG,0.)*.16)*(.5+texture(tC,p*.021).r); float a1=1.-exp(-q*dt); S+=T*a1*(uSunCol*ph*2.2*sh(p)+uAm*.35); T*=1.-a1; } gl_FragColor=vec4(S,T); }`, uVo);
  const uCo = { tVo: { value: volB.texture }, uVoOn: { value: 0 }, ...skyU, ...R, tM: { value: main.texture }, tCl: { value: cloudB.texture }, uFog: { value: 1 }, uPx: uBl.uPx };
  const compM = P(SKY_LIB + REC + `uniform sampler2D tM,tCl,tVo; uniform float uFog,uVoOn; uniform vec2 uPx; void main(){ vec3 c=min(texture2D(tM,vUv).rgb,vec3(400.)); float z=textureLod(tDepth,vUv,0.).r; vec3 w=wpos(vUv,z), d=w-uCam; float L=length(d); d/=L;
     if(z<.9999999){ float hm=max((uCam.y+w.y)*.5,0.); float od=L*uFog*exp(-hm/1100.); vec3 T=exp(-od*vec3(.000050,.000066,.000092)); vec3 hz=skyLUT(normalize(vec3(d.x,max(d.y,.012)+.01,d.z))); float mu=max(dot(d,uSunDir),0.); hz+=uSunCol*pow(mu,14.)*.10+vec3(.035,.021,.011)*uNight; c=c*T+hz*(1.-T); }
     vec4 k=texture2D(tCl,vUv); float sky=step(.9999999,z); if(sky<.5&&L<260.&&k.a>.0){ k*=smoothstep(0.,120.,L); } c=c*(1.-k.a)+k.rgb; if(uVoOn>.5){ vec4 V=texture2D(tVo,vUv); c=c*V.a+V.rgb; } gl_FragColor=vec4(c,1.); }`, uCo);
  const uMb = { ...R, t: { value: comp.texture }, uPVP: { value: new THREE.Matrix4() }, uObj: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uSh: { value: .5 }, uLo: { value: V3(-2.6, -.12, -1.7) }, uHi: { value: V3(13.8, 4, 1.7) }, uFrame: uCl.uFrame, uAsp: { value: W / H } };
  /* per-pixel velocity: camera reprojection + rigid motion of the sleigh (oriented box) */
  const mbM = P(REC + `uniform sampler2D t; uniform mat4 uPVP,uObj,uInv; uniform float uSh,uFrame,uAsp; uniform vec3 uLo,uHi;
   vec2 vel(vec2 uv){ float z=textureLod(tDepth,uv,0.).r; vec3 w=wpos(uv,z); vec4 l=uInv*vec4(w,1.); vec3 e=step(uLo,l.xyz)*step(l.xyz,uHi); if(e.x*e.y*e.z>.5&&z<.9999999) w=(uObj*l).xyz; vec4 p=uPVP*vec4(w,1.); return p.w<=0.?vec2(0.):(uv-(p.xy/p.w*.5+.5))*uSh; }
   void main(){ vec2 v=vel(vUv); float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFrame*.37)-.5; float m=length(v*vec2(uAsp,1.)); v*=min(1.,.07/max(m,1e-5)); vec3 c0=texture2D(t,vUv).rgb; if(m<.0006){ gl_FragColor=vec4(c0,1.); return; } vec3 s=c0; float w=1.; for(int i=0;i<13;i++){ vec2 u=vUv+v*((float(i)+.5+j)/13.-.5); vec2 vv=vel(u); float mm=length(vv*vec2(uAsp,1.)); float k=smoothstep(0.,1.,min(mm,m*2.)/m)+.02; s+=min(texture2D(t,u).rgb,vec3(60.))*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, uMb);
  const uD = { t: { value: null }, uPx: { value: new THREE.Vector2() }, uF: { value: 0 } };
  const downM = P(`uniform sampler2D t; uniform vec2 uPx; uniform float uF; vec3 S(vec2 o){ vec3 c=texture2D(t,vUv+o*uPx).rgb; if(uF>.5){ float b=max(c.r,max(c.g,c.b)); c=min(c,vec3(30.)); c*=smoothstep(.55,1.7,b)*.95+.05; c/=1.+max(c.r,max(c.g,c.b))*.05; } return c; } void main(){ vec3 a=S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.)); vec3 b=S(vec2(0.))*4.+(S(vec2(-2.,0.))+S(vec2(2.,0.))+S(vec2(0.,2.))+S(vec2(0.,-2.)))*2.+S(vec2(-2.,-2.))+S(vec2(2.,-2.))+S(vec2(-2.,2.))+S(vec2(2.,2.)); gl_FragColor=vec4(a*.125+b*.03125,1.); }`, uD);
  const uU = { t: { value: null }, tB: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: .7 } };
  const upM = P(`uniform sampler2D t,tB; uniform vec2 uPx; uniform float uK; void main(){ vec3 s=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) s+=texture2D(t,vUv+vec2(x,y)*uPx).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.; gl_FragColor=vec4(texture2D(tB,vUv).rgb+s*uK,1.); }`, uU);
  const uF = { t: { value: mb.texture }, tB: { value: mips[0][1].texture }, tT: { value: null }, uText: { value: 0 }, uFade: { value: 1 }, uExp: { value: 1 }, uFrame: uCl.uFrame, uBloom: { value: .1 }, uAsp: { value: W / H }, uRes: { value: new THREE.Vector2(W, H) }, uSunS: { value: V3(0, 0, 0) }, uSunC: { value: new THREE.Color() }, uBars: { value: 0 } };
  const finM = P(`uniform sampler2D t,tB,tT; uniform float uText,uFade,uExp,uFrame,uBloom,uAsp,uBars; uniform vec2 uRes; uniform vec3 uSunS,uSunC;
   vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.4329510)+.238081; v=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
   float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
   void main(){ vec2 q=vUv-.5; float r2=dot(q*vec2(uAsp,1.)*.8,q*vec2(uAsp,1.)*.8); vec2 ca=q*r2*.0045; vec3 c=vec3(texture2D(t,vUv+ca).r,texture2D(t,vUv).g,texture2D(t,vUv-ca).b); c+=texture2D(tB,vUv).rgb*uBloom;
    if(uSunS.z>0.){ vec2 s=uSunS.xy; for(int i=0;i<5;i++){ float k=-.45+.55*float(i); vec2 g=mix(s,vec2(.5),1.+k); float d=length((vUv-g)*vec2(uAsp,1.)); float R=.025+.022*float((i*3)%5); c+=uSunC*uSunS.z*.010*smoothstep(R,R*.75,d)*vec3(.6+.4*sin(k*4.),.6+.3*cos(k*3.),.9); } float st=exp(-abs(vUv.y-s.y)*150.)*exp(-abs(vUv.x-s.x)*2.6); c+=uSunC*uSunS.z*st*.05; }
    c*=uExp; c*=1.-smoothstep(.12,.75,r2)*.55; c=aces(c*1.25); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10); c=mix(c,c*vec3(.95,.99,1.07)+vec3(0.,.003,.010),smoothstep(.45,0.,l)); c=clamp(c,0.,1.);
    c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); vec4 tx=texture2D(tT,vUv); c=mix(c*(1.-.35*tx.a*uText),tx.rgb/max(tx.a,.001),tx.a*uText);
    c+=(h(vUv*uRes+fract(uFrame*.137)*91.)-.5)*.022; c*=uFade; if(abs(q.y)>.5-uBars) c=vec3(0.); gl_FragColor=vec4(c,1.); }`, uF);
  const mc = new THREE.PerspectiveCamera(), clip = [new THREE.Plane(V3(0, 1, 0), 0)], VP = new THREE.Matrix4(), prevVP = new THREE.Matrix4();
  function render(scene, camera, ocean, o) {
    camera.updateMatrixWorld(); R.uCam.value.copy(camera.position); VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); R.uIVP.value.copy(VP).invert();
    if (o.refl) { mirrorCam(camera, mc, ocean.u.uRM.value); ocean.mesh.visible = false; o.hideInRefl.forEach(x => x.visible = false); renderer.clippingPlanes = clip; renderer.setRenderTarget(refl); renderer.clear(); renderer.render(scene, mc); renderer.clippingPlanes = []; ocean.mesh.visible = true; o.hideInRefl.forEach(x => x.visible = true); }
    ocean.u.tRefl.value = refl.texture; renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
    pass(clouds, cloud); uBl.t.value = cloud.texture; pass(blurM, cloudB); uCo.uVoOn.value = o.vol ? 1 : 0; if (o.vol) { uVo.uSM.value = o.vol.shadow.map.depthTexture; uVo.uSMx.value.copy(o.vol.shadow.matrix); pass(volM, volA); uBl.t.value = volA.texture; pass(blurM, volB); } pass(compM, comp);
    uMb.uPVP.value.copy(o.prevVP); uMb.uObj.value.copy(o.prevObj); uMb.uInv.value.copy(o.obj).invert(); pass(mbM, mb);
    let src = mb.texture; mips.forEach((m, i) => { uD.t.value = src; uD.uPx.value.set(1 / (W >> i), 1 / (H >> i)); uD.uF.value = i ? 0 : 1; pass(downM, m[0]); src = m[0].texture; });
    for (let i = 5; i >= 0; i--) { uU.t.value = i === 5 ? mips[6][0].texture : mips[i + 1][1].texture; uU.tB.value = mips[i][0].texture; uU.uPx.value.set(1 / (W >> (i + 2)), 1 / (H >> (i + 2))); pass(upM, mips[i][1]); }
    pass(finM, null);
  }
  return { render, uVo, uCl, uCo, uMb, uF, main };
}
