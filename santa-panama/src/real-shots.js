const L=(a,b,t)=>a+(b-a)*t, S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// satélite: 1 unidad = 1 m, centro = (-79.51, 8.95), +x este, +z sur
export const SHOTS=[
 { d:6.5, sat:true, sunEl:17, sunAz:250, sun:[1,.78,.54], si:4.4, exp:.74, hemi:.35, envK:1, cl:[1500,2300,.40,1], head:[1,0,0], bank:t=>-.12+.1*Math.sin(t), shake:.4,
   pos:t=>[-5200+t*150,3050-t*22,3900-t*120], cam:t=>{const p=[-5200+t*150,3050-t*22,3900-t*120],u=S(0,6.5,t);return{p:[p[0]+L(-14,20,u),p[1]+L(15,10,u),p[2]+L(24,21,u)],l:[p[0]+8,p[1]-1.5,p[2]-3],f:L(52,48,u)};},
   title:['Navidad','SOBRE  PANAMÁ',.19], tin:[.8,1.8], tout:[4.8,5.8] },
 { d:4, photo:'fotos/aerea.jpg', sunEl:58, sunAz:200, sun:[1,.95,.86], si:2.6, exp:.8, hemi:.9, amb:[.8,.88,1], envK:1.1, head:[1,0,0], dust:.8, shake:0, bank:t=>.14-.03*t,
   pos:t=>{const u=t/4;return[L(-40,9,u),L(13,.5,u)+Math.sin(t*1.6)*.6,L(-112,-33,Math.pow(u,.85))];}, cam:t=>({p:[0,0,0],l:[0,0,-100],f:42}), pan:t=>[L(.47,.52,t/4),.52,L(.83,.77,t/4)] },
 { d:4, photo:'fotos/skyline.jpg', grade:[1.0,.90,.78], sunEl:20, sunAz:225, sun:[1,.80,.58], si:3.2, exp:.8, hemi:.7, amb:[.9,.9,1], envK:1, head:[-1,0,0], dust:1, shake:0, bank:t=>-.08,
   pos:t=>{const u=t/4;return[L(36,-3,u),L(8,4,u)+Math.sin(t*1.5)*.5,L(-62,-37,u)];}, cam:t=>({p:[0,0,0],l:[0,0,-100],f:42}), pan:t=>[L(.55,.47,t/4),.5,L(.95,.88,t/4)] },
 { d:4.5, photo:'fotos/noche.jpg', sunEl:-5, sunAz:250, sun:[1,.62,.34], si:3.2, exp:1.2, night:1, hemi:1.3, amb:[.55,.42,.42], envK:1.6, key:1, head:[1,0,0], dust:1.1, shake:0, bank:t=>.16-.05*t,
   pos:t=>{const u=t/4.5;return[L(-38,-1,u),L(19,1.5,u)+Math.sin(t*1.5)*.5,L(-118,-32,Math.pow(u,.8))];}, cam:t=>({p:[0,0,0],l:[0,0,-100],f:42}), pan:t=>[L(.48,.5,t/4.5),L(.53,.51,t/4.5),L(.97,.9,t/4.5)] },
];
