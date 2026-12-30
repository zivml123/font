import * as THREE from 'three';
import { SKY_LIB, skyU } from './sky.js';
import { pbrLib, rng } from './util.js';
const N = 12; let W = ''; { const r = rng(11); for (let i = 0; i < N; i++) { const L = 95 * Math.pow(.735, i), a = 2.55 + (r() - .5) * 1.7, amp = .0062 * L * (i < 2 ? .7 : 1); W += `G(${Math.cos(a).toFixed(4)},${Math.sin(a).toFixed(4)},${L.toFixed(3)},${amp.toFixed(4)},${(r() * 6.28).toFixed(3)})`; } }
/* Sum of 12 Gerstner waves: displaced position, analytic normal and Jacobian for foam */
const GERST = `uniform float uTime; uniform float uSea;
void gerst(vec2 p,float dist,out vec3 off,out vec3 n,out float J){ off=vec3(0.); n=vec3(0.,1.,0.); J=1.;
#define G(dx,dz,L,A,ph) { float k=6.2831853/L, a=A*uSea*smoothstep(L*170.,L*45.,dist), f=k*(dx*p.x+dz*p.y)-sqrt(9.81*k)*uTime+ph, c=cos(f), s=sin(f), q=.78; off+=vec3(-q*a*dx*s*0.+q*a*dx*c,a*s,q*a*dz*c); n.xz-=vec2(dx,dz)*k*a*c; n.y-=q*k*a*s; J-=q*k*a*s; }
${W} n=normalize(n); }`;
export function makeOcean(shoreTex, shoreRect) {
  const rings = 230, seg = 288, P = [0, 0, 0], I = []; for (let i = 0; i < rings; i++) { const r = 1.2 * Math.pow(26000 / 1.2, i / (rings - 1)); for (let j = 0; j < seg; j++) { const a = (j + (i & 1) * .5) / seg * 6.28318; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
  for (let j = 0; j < seg; j++) I.push(0, 1 + (j + 1) % seg, 1 + j); for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) { const a = 1 + i * seg + j, b = 1 + i * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const u = { ...skyU, uSea: { value: 1 }, uC: { value: new THREE.Vector3() }, tRefl: { value: null }, uRM: { value: new THREE.Matrix4() }, tN: { value: pbrLib().water }, tShore: { value: shoreTex }, uShore: { value: shoreRect }, uGlow: { value: new THREE.Vector3() }, uGlowC: { value: new THREE.Color(0, 0, 0) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, vertexShader: GERST + `uniform vec3 uC; varying vec3 vW; varying vec2 vP; void main(){ vec3 p=position; p.xz+=uC.xz; vP=p.xz; vec3 o,n; float J; gerst(p.xz,length(position.xz)+uC.y,o,n,J); p+=o; vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: SKY_LIB + GERST + `uniform sampler2D tRefl,tN,tShore; uniform mat4 uRM; uniform vec4 uShore; uniform vec3 uGlow,uGlowC; varying vec3 vW; varying vec2 vP;
    void main(){ vec3 V=cameraPosition-vW; float d=length(V); V/=d; vec3 o,n; float J; gerst(vP,d,o,n,J);
     vec4 a=texture2D(tN,vP*.021+uTime*vec2(-.011,.006)), b=texture2D(tN,vP*.083+uTime*vec2(-.03,-.017)), c=texture2D(tN,vP*.31+uTime*vec2(.05,-.06));
     vec2 dn=((a.xy-.5)*.5+(b.xy-.5)*.55+(c.xy-.5)*.4)*mix(1.,.35,smoothstep(100.,4000.,d)); n=normalize(n+vec3(dn.x,0.,dn.y));
     vec3 Nf=n; if(dot(Nf,V)<.02) Nf=normalize(Nf+V*(.03-dot(Nf,V)));
     float F=.02+.98*pow(1.-max(dot(Nf,V),0.),5.); F*=mix(1.,.72,smoothstep(200.,6000.,d));
     vec3 R=reflect(-V,Nf); R.y=abs(R.y)+.01; vec3 sky=skyLUT(normalize(R));
     vec4 rc=uRM*vec4(vW.x,0.,vW.z,1.); vec2 ru=rc.xy/rc.w; vec2 ds=n.xz*vec2(.10,.0)+vec2(0.,(length(n.xz))*.10); vec4 rf=vec4(0.); float sp=.045/(1.+d*.0008);
     for(int i=0;i<5;i++){ float k=(float(i)-1.)*sp*.55; rf+=texture2D(tRefl,clamp(ru+vec2(n.x*.06,(n.z*.05)+k*(.4+length(n.xz)*3.)),.002,.998)); } rf/=5.;
     vec3 refl=mix(sky,rf.rgb,clamp(rf.a,0.,1.)*.92);
     vec3 deep=vec3(.004,.022,.03), scat=vec3(.012,.085,.085); vec3 amb=skyLUT(vec3(0.,1.,0.));
     float crest=clamp(vW.y*.35+.35,0.,1.); float sss=pow(max(dot(V,-normalize(vec3(uSunDir.x,-.15,uSunDir.z))),0.),3.)*crest;
     vec3 body=deep*(.4+amb*5.)+scat*(amb*crest*2.2+uSunCol*sss*.35);
     vec3 H=normalize(V+uSunDir); float nh=max(dot(Nf,H),0.), al=mix(.035,.16,smoothstep(50.,5000.,d)); al*=al; float D=al*al/(3.14159*pow(nh*nh*(al*al-1.)+1.,2.)); vec3 spec=uSunCol*min(D*.25*F*max(uSunDir.y*3.+.12,0.),40.);
     vec3 col=mix(body,refl,F)+spec;
     vec3 gl=uGlow-vW; float gd=dot(gl,gl); vec3 gH=normalize(V+normalize(gl)); col+=uGlowC*(pow(max(dot(Nf,gH),0.),160.)*28.+.02)/(1.+gd*.02);
     vec2 su=(vW.xz-uShore.xy)/uShore.zw; float sh=0.; if(su.x>0.&&su.x<1.&&su.y>0.&&su.y<1.) sh=texture2D(tShore,su).r;
     float fn=texture2D(tN,vP*.06+uTime*.01).a*.6+texture2D(tN,vP*.23-uTime*.02).a*.6; float foam=smoothstep(.50,.12,J+fn*.32)*smoothstep(500.,60.,d)*.75;
     foam+=smoothstep(.35,.95,sh+.18*sin(sh*30.-uTime*1.6)*sh+(fn-.5)*.5)*step(.04,sh); foam=clamp(foam,0.,1.);
     col=mix(col,vec3(.75,.8,.82)*(amb*.9+uSunCol*.22*max(uSunDir.y*4.+.2,0.)+.015*uNight),foam*.8);
     gl_FragColor=vec4(col,1.); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return { mesh, u };
}
/* planar reflection camera */
export function mirrorCam(cam, out, RM) {
  out.copy(cam, false); cam.updateMatrixWorld(); const p = cam.getWorldPosition(new THREE.Vector3()), f = cam.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  out.position.set(p.x, -p.y, p.z); out.up.set(up.x, -up.y, up.z).negate(); out.up.set(-up.x, up.y, -up.z); // keep right-handed; image is flipped in X
  out.lookAt(p.x + f.x, -p.y - f.y, p.z + f.z); out.updateMatrixWorld(); out.projectionMatrix.copy(cam.projectionMatrix);
  RM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(out.projectionMatrix).multiply(out.matrixWorldInverse);
}
