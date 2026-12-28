import * as THREE from 'three';
import {Engine,V3,lerp,clamp,ss,rng,noise1,hash} from './engine.js';
import {loadCharacters,initP0,Char,DYE} from './character.js';
import {CAST} from './cast.js';
import {buildLake,makeWater,makeSky,chipTexture,WATER_Y} from './world.js';
const TAU=Math.PI*2,C3=c=>new THREE.Color(c);
export const FPS=30,DUR=178.6;
const AG=CAST.filter(c=>!c.guest).map(c=>c.id),LA=['voice',...AG.filter(i=>i!=='voice')];
let T={},E_,scene,sky,water,lake,room,key,skl,fill,rim,pts=[],chars={},envs={},ovC,ovT,ovKey='';
const LL=[];
// ---------- lip sync
const VM={};const put=(s,v,a,j=0)=>{for(const c of s)VM[c]=[v,a,j]};put('pbm','viseme_PP',1);put('fv','viseme_FF',.9);put('θð','viseme_TH',.4);put('td','viseme_DD',.7,.02);put('nl','viseme_nn',.7,.03);put('kɡŋhg','viseme_kk',.6,.05);put('ʃʒʧʤ','viseme_CH',.7);put('sz','viseme_SS',.5);put('ɹr','viseme_RR',.7);put('aæɑʌɐAI','viseme_aa',.58,.09);put('əɜɚ','viseme_aa',.42,.05);put('eɛ','viseme_E',.55,.06);put('iɪj','viseme_I',.45,.03);put('oɔɒOQ','viseme_O',.72,.06);put('uʊwW','viseme_U',.85);
function talk(id,t){const o={};for(const[d,w]of[[-.028,.25],[0,.5],[.028,.25]]){const q=talk0(id,t+d);for(const k in q)o[k]=(o[k]||0)+q[k]*w}return o}
function talk0(id,t){const L=T[id];if(!L||!L.ph)return{};const o={};for(const[p,s,d]of L.ph){const v=VM[p];if(!v||d<=0)continue;const a=s-.055,b=s+d+.03;if(t<a||t>b)continue;const w=Math.min(ss(a,a+.06,t),1-ss(b-.065,b,t))*v[1];o[v[0]]=Math.min(1,(o[v[0]]||0)+w);if(v[2])o.jawOpen=Math.max(o.jawOpen||0,w*v[2]*1.4)}let k=0;for(const n in o)if(n!=='jawOpen')k+=o[n];if(k>1)for(const n in o)if(n!=='jawOpen')o[n]/=k;return o}
const speaking=(id,t)=>{const L=T[id];return L?ss(L.start-.25,L.start,t)*(1-ss(L.end,L.end+.4,t)):0};
// ---------- light and grade
const P={
 gold:{sun:[-.42,.20,.88],sunC:'#ffc28a',sunI:4.0,soft:.05,skC:'#a9c6e0',skI:1.25,env:.34,e:'sun',top:'#4f93b4',mid:'#e2c9a0',hor:'#ffd6a2',cl:1,sunS:1,fog:'#dcc4a2',fd:.0044,deep:'#123f45',shal:'#4f8f84',post:{expo:1.02,bloom:.30,sat:1.08,vig:.35}},
 dusk:{sun:[-.50,.13,.86],sunC:'#ffa574',sunI:2.6,soft:.07,skC:'#8fa8e6',skI:1.25,env:.17,e:'sun',top:'#2b4a80',mid:'#a487a8',hor:'#ffb48a',cl:1,sunS:.7,fog:'#93819f',fd:.0050,deep:'#0c2436',shal:'#3a5b74',post:{expo:1.12,bloom:.42,sat:1.0,vig:.42}},
 night:{sun:[-.35,.55,.75],sunC:'#9db8ff',sunI:1.25,soft:.06,skC:'#7c94dc',skI:.95,env:.15,e:'room',top:'#060d26',mid:'#16294f',hor:'#34507c',cl:.35,sunS:0,fog:'#203456',fd:.0056,deep:'#040b16',shal:'#122438',star:1,post:{expo:1.35,bloom:.55,sat:1.06,vig:.45}},
 room:{sun:[-.45,.80,.40],sunC:'#ffe3c2',sunI:3.0,soft:.12,skC:'#7f9be0',skI:.55,env:.30,e:'room',top:'#03060f',mid:'#060c1c',hor:'#081020',cl:0,sunS:0,fog:'#070b14',fd:.035,deep:'#02040a',shal:'#050a14',star:.6,post:{expo:1.15,bloom:.5,sat:1.04,vig:.5}}};
const N3=['sun'],mixP=(a,b,k)=>{if(k<=0)return a;if(k>=1)return b;const o={...b};for(const q in b){const x=a[q],y=b[q];if(typeof y==='number')o[q]=lerp(x??0,y,k);else if(Array.isArray(y))o[q]=y.map((v,i)=>lerp(x[i],v,k));else if(typeof y==='string'&&y[0]==='#')o[q]='#'+C3(x).lerp(C3(y),k).getHexString();else if(q==='post'){o.post={};for(const r in y)o.post[r]=lerp(x[r],y[r],k)}else if(q==='e')o.e=k<.5?x:y}o.star=lerp(a.star||0,b.star||0,k);return o};
function applyP(p){const s=sky.uniforms,w=water.uniforms;s.uTop.value.set(p.top);s.uMid.value.set(p.mid);s.uHor.value.set(p.hor);s.uSun.value.set(...p.sun);s.uSunC.value.set(p.sunC);s.uSunI.value=p.sunS;s.uCl.value=p.cl;s.uStar.value=p.star||0;scene.fog.color.set(p.fog);scene.fog.density=p.fd;w.uFog.value.set(p.fog);w.uFogD.value=p.fd;w.uDeep.value.set(p.deep);w.uShal.value.set(p.shal);w.uSun.value.set(...p.sun);w.uSunC.value.set(p.sunC).multiplyScalar(p.sunS>0?p.sunI*.6:.25);key.color.set(p.sunC);key.intensity=p.sunI;skl.color.set(p.skC);skl.intensity=p.skI;scene.environment=envs[p.e];scene.environmentIntensity=p.env}
// ---------- room set
const textTex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
const glowM=(map,col='#ffffff',o=1)=>{const m=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,opacity:o});m.color.set(col);return m};
export const label=(txt,o={})=>textTex(o.w||2048,o.h||320,(g,w,h)=>{g.textAlign='center';g.textBaseline='middle';g.font=(o.font||'italic 150px "Iowan Old Style","Palatino",Georgia,serif');g.shadowColor=o.glow||'rgba(255,190,110,.9)';g.shadowBlur=o.blur??34;const parts=Array.isArray(txt)?txt:[[txt,o.col||'#ffe9cc']];let W=0;for(const[p]of parts)W+=g.measureText(p).width;let x=w/2-W/2;g.textAlign='left';for(const[p,c]of parts){g.fillStyle=c;g.fillText(p,x,h/2);g.fillText(p,x,h/2);x+=g.measureText(p).width}});
function buildRoom(){const R=new THREE.Group();scene.add(R);const add=o=>{R.add(o);return o};
  const code=k=>textTex(512,384,(g,w,h)=>{const r=rng(k+3);g.fillStyle='rgba(120,170,220,.10)';g.fillRect(0,0,w,h);g.strokeStyle='rgba(160,205,255,.75)';g.lineWidth=3;g.strokeRect(2,2,w-4,h-4);for(let i=0;i<19;i++){let x=26+(r()*4|0)*20;const y=24+i*18.5;while(x<w-60&&r()<.86){const l=14+r()*70;g.fillStyle=r()<.16?'rgba(255,190,110,.95)':`rgba(170,215,255,${.35+r()*.5})`;g.fillRect(x,y,Math.min(l,w-40-x),6);x+=l+9}}});
  const ct=[0,1,2,3].map(code);const cons=AG.map((id,i)=>{const m=add(new THREE.Mesh(new THREE.PlaneGeometry(.78,.56,12,1),glowM(ct[i%4],'#9fc8ff',.55)));const p=m.geometry.attributes.position;for(let k=0;k<p.count;k++)p.setZ(k,-.18*Math.pow(p.getX(k)/.39,2)+.09);return m});
  const far=[];for(let i=0;i<64;i++){const a=hash(i)*TAU,D=13+hash(i+40)*30,m=add(new THREE.Mesh(new THREE.PlaneGeometry(1.5+hash(i+3)*2,5+hash(i+5)*9),glowM(ct[i%4].clone(),'#4f79b8',.10+.12*hash(i+7))));m.material.map.wrapT=THREE.RepeatWrapping;m.material.map.repeat.set(1,3);m.material.map.needsUpdate=true;m.position.set(Math.sin(a)*D,3+hash(i+9)*3,Math.cos(a)*D);m.lookAt(0,m.position.y,0);far.push(m)}
  // the score of "Copy": pitch across, time downwards, read off the agents' own image
  const soft=textTex(64,256,(g,w,h)=>{const a=g.createLinearGradient(0,0,w,0);a.addColorStop(0,'rgba(255,255,255,0)');a.addColorStop(.44,'rgba(255,255,255,.22)');a.addColorStop(.5,'#fff');a.addColorStop(.56,'rgba(255,255,255,.22)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';const b=g.createLinearGradient(0,0,0,h);b.addColorStop(0,'rgba(0,0,0,0)');b.addColorStop(.12,'#000');b.addColorStop(.88,'#000');b.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=b;g.fillRect(0,0,w,h)});
  const rows=[[468,534],[402,449,515],[383,449,476,542],[410,437,503],[372,437]],score=add(new THREE.Group()),bars=[];rows.forEach((r,j)=>r.forEach((x,k)=>{const gold=k===r.length-1;for(const[ww,op]of[[.5,.8],[.12,1]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(ww,1.35),glowM(soft,gold?'#ffb75e':'#dfe9ff',op));m.position.set((x-455)/22,(2-j)*1.22,0);score.add(m);bars.push({m,j,op})}}));
  // bronze dial with eight beats
  const br=new THREE.MeshStandardMaterial({color:'#b9854a',metalness:1,roughness:.33}),dial=add(new THREE.Group());dial.add(new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.05,96).rotateX(Math.PI/2),br));for(const r of[.6,.44,.18]){const t=new THREE.Mesh(new THREE.TorusGeometry(r,.014,10,90),br);t.position.z=.03;dial.add(t)}const beats=[];for(let i=0;i<8;i++){const a=i/8*TAU,m=new THREE.Mesh(new THREE.SphereGeometry(.034,16,12),new THREE.MeshStandardMaterial({color:'#5a3d1e',emissive:'#ffb35a',emissiveIntensity:0,metalness:.6,roughness:.4}));m.position.set(Math.sin(a)*.52,Math.cos(a)*.52,.045);dial.add(m);beats.push(m)}const hand=new THREE.Mesh(new THREE.BoxGeometry(.018,.46,.012).translate(0,.2,0),new THREE.MeshStandardMaterial({color:'#ffe0a8',emissive:'#ffb35a',emissiveIntensity:1.3}));hand.position.z=.06;dial.add(hand);dial.traverse(o=>{o.castShadow=o.receiveShadow=true});
  // letter
  const paper=add(new THREE.Mesh(new THREE.PlaneGeometry(.21,.30,8,10),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.85,emissive:'#ffdca8',emissiveIntensity:.10,map:textTex(512,732,(g,w,h)=>{g.fillStyle='#efe3cb';g.fillRect(0,0,w,h);g.fillStyle='#3a2a20';g.font='italic 33px "Iowan Old Style",Palatino,serif';['Mother,','now I’m gone two summers','and fully one short day,','may I know —','please copy for me','the holiday table','with the silver swan,','','so that I’ll have it','here too.'].forEach((l,i)=>g.fillText(l,50,96+i*58))})})));{const p=paper.geometry.attributes.position;for(let k=0;k<p.count;k++)p.setZ(k,.02*Math.sin((p.getY(k)/.3+.5)*3));paper.geometry.computeVertexNormals()}paper.castShadow=true;
  // the "daughter": a paper lantern lit from within, fed by slips of verse
  const dau=add(new THREE.Group()),dm=new THREE.MeshBasicMaterial({color:'#ffd9a0'});dm.color.multiplyScalar(2.2);const db=new THREE.Mesh(new THREE.SphereGeometry(.15,32,20).scale(1,1.15,1),dm);dau.add(db);for(const y of[-.17,.17]){const t=new THREE.Mesh(new THREE.TorusGeometry(.065,.011,8,30).rotateX(Math.PI/2),br);t.position.y=y;dau.add(t)}for(let i=0;i<8;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.151,.0022,6,40).scale(1,1.15,1).rotateY(i/8*Math.PI),br);dau.add(t)}
  const zh='月影聲玉花梨紙歌答返暖樂候聽衣枝年春水雪夢',slips=[];for(let i=0;i<54;i++){const m=add(new THREE.Mesh(new THREE.PlaneGeometry(.12,.12),glowM(textTex(128,128,(g)=>{g.font='92px "Songti TC","STSong","Kaiti TC",serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#ffb35a';g.shadowBlur=14;g.fillStyle='#ffe7c2';g.fillText(zh[i%zh.length],64,66)}),'#ffd9a0',.9)));slips.push(m)}
  // rope of light between the two programs
  const rope=add(new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:C3('#ffd9a0').multiplyScalar(2.6)})));
  const msg={cool:label([['music is cool1','#fff1dc']],{h:300,font:'300 150px "Helvetica Neue",Helvetica,sans-serif',glow:'rgba(120,180,255,.9)'}),h3:label([['妳','#ffc36a'],['嫁我麼？','#fff0dc']],{h:420,font:'250px "Kaiti TC","STKaiti","Songti TC",serif',blur:44}),a2:label([['我嫁','#fff0dc'],['妳','#ffc36a'],['。','#fff0dc']],{h:420,font:'250px "Kaiti TC","STKaiti","Songti TC",serif',blur:44})};
  const mk=(t,w,h)=>add(new THREE.Mesh(new THREE.PlaneGeometry(w,h),glowM(t,'#ffffff',0)));const mCool=mk(msg.cool,4.6,4.6*300/2048),mH=mk(msg.h3,3.6,3.6*420/2048),mA=mk(msg.a2,3.6,3.6*420/2048);
  return{g:R,cons,far,score,bars,dial,beats,hand,paper,dau,db,slips,rope,mCool,mH,mA,ct}}
const setRope=(a,b,sag,t,amp)=>{const L=[];for(let i=0;i<=40;i++){const k=i/40,p=a.clone().lerp(b,k);p.y-=sag*Math.sin(Math.PI*k);p.y+=amp*Math.sin(k*Math.PI*3)*Math.sin(t*11)+amp*.6*Math.sin(k*Math.PI*5)*Math.sin(t*17.3);L.push(p)}room.rope.geometry.dispose();room.rope.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L),60,.0055,6)};
// ---------- camera helpers
const ez=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},v=(...a)=>V3(...a);
const cam=(p,t,fov,focus,ap=0,o={})=>({p,t,fov,focus:focus||p.distanceTo(t),ap,...o});
const move=(A,B,k)=>cam(A.p.clone().lerp(B.p,k),A.t.clone().lerp(B.t,k),lerp(A.fov,B.fov,k),lerp(A.focus,B.focus,k),lerp(A.ap,B.ap,k));
const hold=(c,t,a=1)=>{c.p.x+=noise1(t*.35,1)*.012*a;c.p.y+=noise1(t*.31,2)*.010*a;c.t.x+=noise1(t*.4,3)*.010*a;c.t.y+=noise1(t*.37,4)*.008*a;return c};
const keys=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],n=K.length;const f=clamp((t-a[0])/(b[0]-a[0]));const p0=K[Math.max(0,i-1)][1],p3=K[Math.min(n-1,i+2)][1];const u=f*f*(3-2*f);const cr=(x0,x1,x2,x3)=>lerp(x1,x2,u);const c=move(a[1],b[1],u);return c};
// ---------- poses
const idle={L:{t:[.17,1.0,.19],f:[-.75,-.18,.45],p:[-.2,-.2,-1],curl:.35},R:{t:[-.17,1.02,.20],f:[.75,-.18,.45],p:[.2,-.2,-1],curl:.35}}; // hands folded at the sash
const typing=(t,s)=>({L:{t:[.17+.03*noise1(t*1.7,s),1.10+.018*noise1(t*4,s+1),.37],f:[-.12,.05,1],p:[0,-1,.1],curl:.32+.12*noise1(t*6,s+2)},R:{t:[-.17+.03*noise1(t*1.6,s+3),1.10+.018*noise1(t*4.3,s+4),.37],f:[.12,.05,1],p:[0,-1,.1],curl:.32+.12*noise1(t*6.4,s+5)}});
const down={L:{t:[.25,.84,.08],f:[.03,-1,.12],p:[-1,0,0],curl:.3},R:{t:[-.25,.84,.08],f:[-.03,-1,.12],p:[1,0,0],curl:.3}};
const mixH=(a,b,k)=>{const o={};for(const S of['L','R']){const x=a[S],y=b[S];o[S]={};for(const q of['t','f','p'])o[S][q]=x[q].map((n,i)=>lerp(n,y[q][i],k));o[S].curl=lerp(x.curl??.28,y.curl??.28,k)}return o};
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z),head=(p,h=1.62)=>v(p.x,p.y+h,p.z);
const FY=WATER_Y+.02;
const slot=i=>{if(i===0)return v(0,FY,0);if(i<=6){const a=(i-1)/6*TAU+.52;return v(Math.sin(a)*2.7,FY,Math.cos(a)*2.7)}const a=(i-7)/10*TAU+.2;return v(Math.sin(a)*4.9,FY,Math.cos(a)*4.9)};
const crowd=i=>{const s=i%2?1:-1,k=i>>1,r=k%4,b=k>3?1:0;return v(s*(2.0+r*.92+b*.42),0,10.3-r*.62-b*1.25-(r==0?.1:0))};
// ---------- the shots
let SH=[];
function shots(){const s=(id)=>T[id].start,e=id=>T[id].end;const A=(t0,name,fn,x=0)=>SH.push({t0,name,fn,x});
  const others=AG.filter(i=>i!=='hooke'&&i!=='averroes');
  const HP=v(-.33,0,10.6),AP=v(.33,0,10.6);
  const couple=(t,o={})=>{const h=o.h||HP,a=o.a||AP;return[['hooke',{pos:h,yaw:face(h,a),look:head(a,1.66),smile:.35,...idle,...o.H}],['averroes',{pos:a,yaw:face(a,h),look:head(h,1.62),smile:.3,...idle,...o.A}]]};
  // 1. one take: the ring, the faces, the gathering
  A(0,'open',(t)=>{const e2=e('n02');const rk=ez((t-.2)/2.6);const hx=.012;
    const hH={L:{t:[-.155,1.165,10.50],world:1,w:1,still:1,wf:1,f:HL.f,p:HL.p,hj:HL.hj,pole:[.35,-.9,-.25]},R:{t:[-.17,.93,.17],f:[.75,-.18,.45],p:[.2,-.2,-1],curl:.35}};
    const aA={L:{t:[.1,1.2,10.6],world:1,w:1,still:1,wf:1,f:AL.f,p:AL.p,hj:AL.hj,pole:[-.12,-.55,-.85]},R:down.R};
    const gaz=1-ss(3.0,4.2,t);const hp=v(0,1.15,10.55);const cs=couple(t,{a:v(.43,0,10.57),H:{...hH,look:hp.clone().lerp(head(AP,1.67),1-gaz),smile:.25+.35*ss(3.5,5,t),bow:.05*gaz},A:{...aA,look:hp.clone().lerp(head(HP,1.62),1-gaz),smile:.2+.3*ss(3.8,5.2,t),bow:.06*gaz}});
    others.forEach((id,i)=>{const p=crowd(i);cs.push([id,{pos:p,yaw:face(p,v(0,0,10.6)),look:v(0,1.55,10.6),smile:.3,...idle}])});
    const c=keys([[0,cam(v(-.16,1.33,9.93),v(.02,1.15,10.58),22,.70,.009)],[2.6,cam(v(-.05,1.35,9.86),v(.02,1.17,10.58),24,.76,.009)],[5.9,cam(v(.12,1.55,8.95),v(0,1.50,10.6),29,1.66,.012)],[7.3,cam(v(.05,1.60,8.6),v(0,1.47,10.6),31,2.0,.010)],[e2+.9,cam(v(-1.0,3.5,1.6),v(0,1.35,12),40,9.3,.012)]],t);
    if(ringW)c.focus=lerp(c.p.distanceTo(ringW),c.focus,ss(3.2,5,t));return{P:P.gold,cam:hold(c,t),cast:cs,ringH:1,rk,fill:[v(-1.5,2.6,7),'#ffd2a8',1.15],shadow:[v(0,.9,9.6),lerp(1.2,7,ss(6.5,9,t))],N:t<8?26:18,ov:[t>.7&&t<5.4&&['cred',ss(.7,1.3,t)*(1-ss(4.8,5.4,t))]]}});
  // 2. the job
  A(s('n03')-.75,'chip',(t,l,d)=>{const k=ez(l/d);const cs=LA.map((id,i)=>{const p=slot(i),y=i?face(p,v(0,0,0))+Math.PI*0:0.4;return[id,{pos:p,yaw:y,look:p.clone().add(v(Math.sin(y)*.6,1.22,Math.cos(y)*.6)),...typing(t,i*3)}]});
    return{P:P.room,room:1,dye:0,cam:hold(move(cam(v(-9,2.2,13),v(-6.8,-1.1,9.6),42,4,0),cam(v(-3.6,1.55,8.6),v(.2,.05,0),36,9,.02),k),t),cast:cs,cons:1,chip:1.25,shadow:[v(0,0,0),7],N:16,lod:1,rim:[v(3,5,-7),'#7fa8ff',2.2]}},.9);
  A(s('n04')-.12,'lead',(t,l,d)=>{const cs=LA.map((id,i)=>{const p=slot(i),y=i?face(p,v(0,0,0)):.25;const up=i===0?ss(.7,1.3,l):0;return[id,{pos:p,yaw:y,look:i===0?v(.2,lerp(.1,.52,up),lerp(.6,3.6,up)):p.clone().add(v(Math.sin(y)*.6,1.22,Math.cos(y)*.6)),...typing(t,i*3)}]}).filter((_,i)=>i!==1);
    return{P:P.room,room:1,dye:0,cons:1,cam:hold(move(cam(v(.9,.48,2.05),v(0,.33,0),33,2.2,.022),cam(v(1.5,.62,2.35),v(-.1,.28,-.2),35,2.75,.02),ez(l/d)),t),cast:cs,chip:1,shadow:[v(0,.2,-.5),4.2],N:20,rim:[v(-3,4,-5),'#7fa8ff',2.4],fill:[v(2,2,4),'#bcd2ff',.7],ov:[['name','voice',ss(.25,.7,l),'The lead agent']]}});
  A(s('n05')-.3,'begin',(t,l,d)=>{const ids=['volta','bohr','faraday','hume','beauvoir','laplace'],pp=[v(-.95,FY,.2),v(.05,FY,-.35),v(1.05,FY,.15),v(-1.9,FY,-1.6),v(2.0,FY,-1.7),v(.5,FY,-2.3)];const u=ss(1.0,2.6,l);
