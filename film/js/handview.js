// dev: large stills of the opening shot. cams: undefined = film camera
import * as S from './handsolve.js';
export async function go(F,X,c,ts,name,o={}){const sol=S.solve(S.V(...(o.ax||[-.9,.2,-.35])).normalize(),o.k??2,o.gap??.5);const m=sol.e.pt.clone().add(sol.e.pi).multiplyScalar(.5);F.setPinch({W:sol.e.W,M:m.toArray()});
 const w=960,h=540,cols=2,s=document.createElement('canvas');s.width=w*cols;s.height=h*Math.ceil(ts.length/cols);const g=s.getContext('2d');for(let i=0;i<ts.length;i++){for(const k in X.chars){X.chars[k].sv={};X.chars[k].sk=undefined}F.draw(ts[i],{Nk:.4});const z=o.crop||[0,0,1920,1080];g.drawImage(c,...z,(i%cols)*w,Math.floor(i/cols)*h,w,h)}
 const b=await new Promise(r=>s.toBlob(r,'image/jpeg',.9));await fetch('/save/film/screens/'+name+'.jpg',{method:'POST',body:b});return JSON.stringify([ERR,sol.b,sol.e.L,sol.x.map(v=>+v.toFixed(3)),m.toArray(),sol.e.d.toArray(),sol.e.W])}
