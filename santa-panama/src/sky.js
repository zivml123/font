import * as THREE from 'three';
/* Single-scattering Rayleigh/Mie/ozone atmosphere baked to a LUT, shared by every shader */
export const FS_VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const skyU = { tSky: { value: null }, uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 }, uSkyGain: { value: 1 }, uTime: { value: 0 } };
export const SKY_LIB = `
uniform sampler2D tSky; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uNight; uniform float uSkyGain;
vec3 skyLUT(vec3 d){ float e=asin(clamp(d.y,-1.,1.))/1.5707963; float v=.5+.5*sign(e)*sqrt(abs(e)); float u=atan(d.z,d.x)/6.2831853+.5; return textureLod(tSky,vec2(u,clamp(v,.004,.996)),0.).rgb*uSkyGain; }
`;
const ATMOS = `precision highp float; varying vec2 vUv; uniform vec3 uSunDir; 
const float Re=6360e3, Ra=6420e3; const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6); const float bM=9e-6; const vec3 bO=vec3(.65e-6,1.881e-6,.085e-6);
vec2 rs(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; if(h<0.) return vec2(1e9,-1e9); h=sqrt(h); return vec2(-b-h,-b+h); }
vec3 dens(float h){ return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.)); }
vec3 ext(vec3 o){ return exp(-(bR*o.x+bM*1.1*o.y+bO*o.z)); }
void main(){ float v=vUv.y*2.-1.; float el=sign(v)*v*v*1.5707963, az=(vUv.x-.5)*6.2831853; vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 vec3 o=vec3(0.,Re+300.,0.); float t1=rs(o,d,Ra).y; vec2 g=rs(o,d,Re); if(g.x>0.) t1=min(t1,g.x);
 float mu=dot(d,uSunDir), pR=.0596831*(1.+mu*mu), G=.8, pM=.1193662*(1.-G*G)*(1.+mu*mu)/((2.+G*G)*pow(1.+G*G-2.*G*mu,1.5));
 vec3 od=vec3(0.),sR=vec3(0.),sM=vec3(0.),ms=vec3(0.); float tp=0.;
 for(int i=0;i<28;i++){ float f=(float(i)+1.)/28.; float tn=t1*f*f; float ds=tn-tp; vec3 p=o+d*(tp+ds*.5); tp=tn; float h=length(p)-Re; vec3 k=dens(h)*ds; od+=k*.5;
  vec2 pg=rs(p,uSunDir,Re-2000.); float tl=rs(p,uSunDir,Ra).y; vec3 ol=vec3(0.); for(int j=0;j<10;j++){ vec3 q=p+uSunDir*tl*(float(j)+.5)/10.; ol+=dens(max(0.,length(q)-Re))*tl/10.; }
  float vis=pg.x>0.&&pg.y>0.?smoothstep(60e3,0.,pg.y-pg.x>0.?(Re-2000.)-length(p+uSunDir*max(0.,-dot(p,uSunDir))):0.):1.;
  vec3 T=ext(od+ol)*vis; sR+=T*k.x; sM+=T*k.y; ms+=ext(od+ol*.35)*(k.x*bR+k.y*bM); od+=k*.5; }
 float dusk=smoothstep(-.16,.12,uSunDir.y);
 vec3 L=20.*(sR*bR*pR+sM*bM*pM)+ms*vec3(.55,.75,1.1)*1.1*dusk;
 float bl=smoothstep(-.16,-.02,uSunDir.y)*smoothstep(.10,-.02,uSunDir.y); L+=vec3(.016,.042,.125)*bl*(.75+.35*mu)*(.7+.3*max(d.y,0.));
 gl_FragColor=vec4(L,1.); }`;
export function makeSky(renderer) {
  const tri = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); tri.frustumCulled = false; const sc = new THREE.Scene(); sc.add(tri); const cam = new THREE.Camera();
  const mat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: ATMOS, uniforms: { uSunDir: skyU.uSunDir }, depthTest: false, depthWrite: false });
  const bake = () => { const rt = new THREE.WebGLRenderTarget(512, 256, { type: THREE.HalfFloatType, depthBuffer: false }); rt.texture.wrapS = THREE.RepeatWrapping; tri.material = mat; renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(null); return rt.texture; };
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...skyU, uEnv: { value: 0 }, uMoon: { value: new THREE.Vector3(.62, .34, -.7).normalize() } },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: SKY_LIB + `varying vec3 vD; uniform float uEnv,uTime; uniform vec3 uMoon;
      float h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 d=normalize(vD); vec3 c=skyLUT(d.y<.012?normalize(vec3(d.x,.012,d.z)):d);
       if(uEnv>.5){ if(d.y<0.) c=mix(skyLUT(normalize(vec3(d.x,.03,d.z))),vec3(.012,.03,.04)*(.3+uSkyGain),smoothstep(0.,-.25,d.y)); c+=vec3(.05,.028,.012)*uNight*exp(-abs(d.y)*9.); }
       else { float m=dot(d,uSunDir); c+=uSunCol*(smoothstep(.99990,.99996,m)*60.+pow(max(m,0.),900.)*1.2)*step(-.01,d.y);
        vec3 g=d*170.,i=floor(g); float s=h(i); vec3 o=vec3(h(i+7.),h(i+13.),h(i+29.))*.6+.2; float r=length(fract(g)-o); c+=uNight*smoothstep(.0,.25,d.y)*step(.985,s)*smoothstep(.085,.0,r)*(.5+.5*sin(uTime*3.+s*900.))*vec3(.8,.9,1.2)*pow((s-.985)/.015,3.)*3.2;
        float mm=dot(d,uMoon); vec3 mc=normalize(d-uMoon*mm); float disc=smoothstep(.99982,.99985,mm); float tex=.75+.25*sin(d.x*900.)*sin(d.y*700.+d.z*300.); c+=uNight*(disc*vec3(2.4,2.3,2.)*tex+pow(max(mm,0.),700.)*vec3(.10,.12,.18)); }
       gl_FragColor=vec4(c,1.); }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), domeMat); dome.frustumCulled = false; dome.renderOrder = -10;
  const pm = new THREE.PMREMGenerator(renderer), envSc = new THREE.Scene(); const envMat = domeMat.clone(); envMat.uniforms = { ...domeMat.uniforms, uEnv: { value: 1 } }; const ed = new THREE.Mesh(dome.geometry, envMat); ed.scale.setScalar(50); ed.frustumCulled = false; envSc.add(ed);
  const env = () => pm.fromScene(envSc, 0, .1, 100).texture;
  return { bake, dome, env };
}
