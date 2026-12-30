const L=(a,b,t)=>a+(b-a)*t, S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// satélite: 1 unidad = 1 m, centro = (-79.51, 8.95), +x este, +z sur
export const SHOTS=[
 { d:6.5, sat:true, sunEl:17, sunAz:250, sun:[1,.78,.54], si:4.4, exp:.74, hemi:.35, envK:1, cl:[1500,2300,.40,1], head:[1,0,0], bank:t=>-.12+.1*Math.sin(t), shake:.4,
   pos:t=>[-5200+t*150,3050-t*22,3900-t*120], cam:t=>{const p=[-5200+t*150,3050-t*22,3900-t*120],u=S(0,6.5,t);return{p:[p[0]+L(-14,20,u),p[1]+L(15,10,u),p[2]+L(24,21,u)],l:[p[0]+8,p[1]-1.5,p[2]-3],f:L(52,48,u)};},
   title:['Navidad','SOBRE  PANAMÁ',.19], tin:[.8,1.8], tout:[4.8,5.8] },
];
