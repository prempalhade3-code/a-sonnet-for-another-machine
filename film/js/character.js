import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SK from 'three/addons/utils/SkeletonUtils.js';
import {V3,lerp,clamp,ss,rng,noise1,hash} from './engine.js';
const Q=()=>new THREE.Quaternion(),TAU=Math.PI*2,tl=new THREE.TextureLoader();
const tex=(u,srgb,rep=1)=>{const t=tl.load(u);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.repeat.set(rep,rep);return t};
export let G,REST={},CHILD={},scalp,A={};
const ORDER=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand'];
const FING=['Thumb','Index','Middle','Ring','Pinky'];
function brocade(kind){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,512);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineCap='round';
  const wrap=f=>{for(const dx of[-512,0,512])for(const dy of[-512,0,512]){g.save();g.translate(dx,dy);f();g.restore()}};
  const spiral=(x,y,r,a,d)=>{g.beginPath();for(let i=0;i<=40;i++){const t=i/40,q=a+d*t*5.2,R=r*(1-t*.88);g.lineTo(x+Math.cos(q)*R,y+Math.sin(q)*R)}g.stroke()};
  const petal=(x,y,r,a)=>{g.beginPath();g.ellipse(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.52,r*.3,a,0,TAU);g.fill();g.globalCompositeOperation='destination-out';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.stroke();g.globalCompositeOperation='source-over'};
  const peony=(x,y,r)=>{for(let k=0;k<8;k++)petal(x,y,r,k*TAU/8);for(let k=0;k<5;k++)petal(x,y,r*.5,k*TAU/5+.3)};
  const vine=(x,y,s)=>{g.lineWidth=5;g.beginPath();g.moveTo(x-120*s,y+60*s);g.bezierCurveTo(x-40*s,y-90*s,x+40*s,y+90*s,x+120*s,y-60*s);g.stroke();for(let i=0;i<5;i++){const a=i*1.3;petal(x-100*s+i*50*s,y+Math.sin(i*2.1)*42*s,20*s,a);petal(x-90*s+i*50*s,y+Math.sin(i*2.1+.4)*50*s,17*s,a+2)}};
  if(kind==0){wrap(()=>{peony(128,128,74);peony(384,384,74);vine(384,128,.95);vine(128,384,.95)})}
  if(kind==1){wrap(()=>{for(const[x,y]of[[128,128],[384,384]]){g.lineWidth=7;g.beginPath();g.arc(x,y,86,0,TAU);g.stroke();g.lineWidth=4;g.beginPath();g.arc(x,y,72,0,TAU);g.stroke();for(let k=0;k<4;k++)spiral(x+Math.cos(k*TAU/4)*34,y+Math.sin(k*TAU/4)*34,28,k*TAU/4,1);g.lineWidth=6;g.strokeRect(x-9,y-9,18,18)}g.lineWidth=4;for(const[x,y]of[[384,128],[128,384]]){spiral(x-26,y,30,0,1);spiral(x+26,y,30,Math.PI,-1);spiral(x,y-34,20,1,1)}})}
  if(kind==2){g.lineWidth=5;wrap(()=>{for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*128+(j%2)*64+32,y=j*128+64;spiral(x-20,y,26,2.6,1);spiral(x+22,y-4,20,.6,-1);g.beginPath();g.moveTo(x-46,y+22);g.quadraticCurveTo(x,y+38,x+58,y+14);g.stroke()}})}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;return t}
function strand(){const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d'),r=rng(5);g.fillStyle='#8a8a8a';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){const v=60+r()*195|0;g.strokeStyle=`rgba(${v},${v},${v},${.25+r()*.45})`;g.lineWidth=.5+r()*1.6;const x=r()*256;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+r()*8-4,80,x+r()*8-4,170,x+r()*6-3,256);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
export async function loadCharacters(){
  G=await new GLTFLoader().loadAsync('/film/assets/mpfb.glb');G.scene.updateMatrixWorld(true);
  G.scene.traverse(o=>{if(o.isBone){REST[o.name]={p:o.getWorldPosition(V3()),q:o.getWorldQuaternion(Q()),l:o.quaternion.clone(),par:o.parent.isBone?o.parent.name:null}}});
  A.pq=G.scene.getObjectByName('Hips').parent.getWorldQuaternion(Q());
  A.sat=tex('/film/assets/tex/crepe_satin_nor_gl.jpg');A.br=[0,1,2].map(brocade);A.strand=strand();A.jac=tex('/film/assets/tex/quatrefoil_jacquard_fabric_nor_gl.jpg');
  // scalp radius table by raycasting the head, so hair can lie on the real skull
  const body=G.scene.getObjectByName('Human'),pos=body.geometry.attributes.position,ix=body.geometry.index,C=V3(0,1.672,.012),tris=[];
  const m=body.matrixWorld,P=i=>V3().fromBufferAttribute(pos,i).applyMatrix4(m);
  for(let i=0;i<ix.count;i+=3){const a=P(ix.getX(i)),b=P(ix.getX(i+1)),c=P(ix.getX(i+2));if(a.y>1.53&&b.y>1.53)tris.push([a,b,c])}
  const W=40,H=26,tab=new Float32Array(W*(H+1)),ray=new THREE.Ray(),h=V3();
  for(let j=0;j<=H;j++)for(let i=0;i<W;i++){const az=i/W*TAU,el=(j/H-.5)*Math.PI*.98;ray.origin.copy(C);ray.direction.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));let d=0;for(const t of tris)if(ray.intersectTriangle(t[0],t[1],t[2],false,h)){const e=h.distanceTo(C);if(e>d&&e<.2)d=e}tab[j*W+i]=d||.1}
  scalp={C,r(d){const az=((Math.atan2(d.x,d.z)/TAU)%1+1)%1*W,el=clamp((Math.asin(clamp(d.y,-1,1))/(Math.PI*.98)+.5)*H,0,H-.001),i=Math.floor(az),j=Math.floor(el),f=az-i,g=el-j,T=(a,b)=>tab[Math.min(b,H)*W+(a%W)];return lerp(lerp(T(i,j),T(i+1,j),f),lerp(T(i,j+1),T(i+1,j+1),f),g)}};
  return A}
const lit=THREE.ShaderChunk.lights_physical_pars_fragment;
// ---------- materials
const FACE=`uniform vec4 uF;vec3 faceWarp(vec3 p){float hd=smoothstep(1.5,1.56,p.y);float nk=smoothstep(1.44,1.50,p.y)*(1.-smoothstep(1.535,1.575,p.y));p.x*=1.-.15*nk;p.z=mix(p.z,(p.z-.02)*.9+.02,nk);float tr=1.-smoothstep(1.40,1.47,p.y);float ax=abs(p.x);if(p.y>1.30&&p.y<1.50&&ax<.17)p.x-=sign(p.x)*.018*smoothstep(0.,.12,ax)*(1.-smoothstep(1.44,1.50,p.y));p.x*=1.-.045*hd;for(int i=0;i<2;i++){vec2 ec=vec2(i==0?.0315:-.0315,1.652);vec2 ed=(p.xy-ec)/vec2(.026,.017);p.xy+=(p.xy-ec)*vec2(.10,.17)*exp(-dot(ed,ed))*smoothstep(.09,.12,p.z);}float jaw=smoothstep(1.64,1.565,p.y)*hd;p.x*=1.+(uF.x*.7-.62)*jaw*.12;float ck=exp(-pow((p.y-1.615)/.022,2.))*hd;p.x*=1.+uF.y*ck*.07;p.y+=uF.z*.006*smoothstep(1.62,1.57,p.y)*hd;float ns=exp(-pow(p.x/.017,2.)-pow((p.y-1.618)/.016,2.))*smoothstep(.12,.15,p.z);p.x*=1.+(uF.w*.8-.35)*.28*ns;p.z-=max(0.,.12*ns*.035);return p;}`;
function hookFace(sh,u,vary=''){Object.assign(sh.uniforms,u);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;'+FACE).replace('#include <morphtarget_vertex>','#include <morphtarget_vertex>\nvB=position;transformed=faceWarp(transformed);'+vary)}
function skinMat(src,spec){const m=new THREE.MeshPhysicalMaterial({map:src.map,roughness:.5,metalness:0,specularIntensity:.55,sheen:.25,sheenRoughness:.5,sheenColor:new THREE.Color(1,.55,.45)});m.color.set(spec.skin||'#fff');
  const u={uF:{value:new THREE.Vector4(...(spec.face||[0,0,0,0]))},uLip:{value:new THREE.Color(spec.lip||'#b8323a')},uMark:{value:spec.mark||0},uBlush:{value:spec.blush??.5}};m.userData.u=u;
  m.onBeforeCompile=sh=>{hookFace(sh,u);sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;uniform vec3 uLip;uniform float uMark,uBlush;')
    .replace('#include <map_fragment>',`#include <map_fragment>
     {float bx=abs(vB.x);if(bx>.165&&bx<.425&&vB.y>.9)discard;if(vB.y<1.36&&vB.y>.9&&bx<.2)discard;}
     vec3 tx=texture2D(map,vMapUv).rgb;float fr=smoothstep(.1,.125,vB.z);
     float red=smoothstep(.02,.2,(tx.r-tx.g)/(tx.r+.05)-.34);vec2 lp=vec2(vB.x/.028,(vB.y-1.5925)/.0125);float lm=smoothstep(1.15,.75,length(lp))*fr;float lips=lm*(.35+.65*red);
     float lum=dot(tx,vec3(.35,.5,.15));diffuseColor.rgb=mix(diffuseColor.rgb,uLip*(.35+lum*1.1),lips*.8);
     vec2 bl=vec2((abs(vB.x)-.043)/.022,(vB.y-1.622)/.017);diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.87,.87),uBlush*exp(-dot(bl,bl))*fr);
     vec2 ey=vec2((abs(vB.x)-.036)/.024,(vB.y-1.662)/.0065);diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.74,.72),.36*exp(-dot(ey,ey))*fr);
     diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.88);float gold=0.;if(uMark>.5){vec2 q=vec2(vB.x,vB.y-1.703);if(uMark<1.5){q/=1.5;float d=max(length(q)-.0062,.0056-length(q-vec2(0.,.0034)));gold=smoothstep(.0005,-.0005,d);}else{q/=1.25;float a=atan(q.y,q.x);float r=length(q);gold=smoothstep(.0006,-.0006,r-.0052*(.62+.38*abs(cos(a*2.5+.785))));}gold*=fr;}
     diffuseColor.rgb=mix(diffuseColor.rgb,uMark<1.5?vec3(.95,.66,.22):vec3(.62,.05,.06),gold);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,lips);roughnessFactor=mix(roughnessFactor,.3,gold);')
    .replace('#include <lights_physical_pars_fragment>',lit.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;','float dn0=dot(geometryNormal,directLight.direction);float dotNL=saturate(dn0);vec3 wr=vec3(.32,.13,.08);vec3 irradiance=dotNL*directLight.color;vec3 irrD=saturate((vec3(dn0)+wr)/(1.+wr))*directLight.color;')
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert','reflectedLight.directDiffuse += irrD * BRDF_Lambert'))};
  m.customProgramCacheKey=()=>'skin3';return m}
function simpleFace(mat,spec,key,fn){const m=mat;const u={uF:{value:new THREE.Vector4(...(spec.face||[0,0,0,0]))},uE:{value:0}};m.userData.u=u;m.onBeforeCompile=sh=>{hookFace(sh,u);sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;');if(key==='eye')sh.vertexShader=sh.vertexShader.replace('uniform vec4 uF;','uniform vec4 uF;uniform float uE;').replace('transformed=faceWarp(transformed);','transformed=faceWarp(transformed);transformed.z-=uE*.0035;');fn&&fn(sh)};m.customProgramCacheKey=()=>key;return m}
export const DYE={value:1},LINEN={value:new THREE.Color('#b9b2a6')};
function silk(spec,part,o={}){const c=k=>new THREE.Color(k);
  const m=new THREE.MeshPhysicalMaterial({color:'#fff',roughness:.5,metalness:0,side:THREE.DoubleSide,sheen:.7,sheenRoughness:.38,normalMap:A.sat,normalScale:new THREE.Vector2(.35,.35),...o.mat});
  const col=o.col||spec.robe,u={uBase:{value:c(col)},uB2:{value:c(o.col2||spec.robe2||col)},uGold:{value:c(o.gold||spec.gold||'#c99a45')},uTrim:{value:c(o.trim||spec.trim||'#7a1420')},uPat:{value:A.br[(o.pat??spec.pat??0)]},uRep:{value:new THREE.Vector2(...(o.rep||[3,3]))},uAmt:{value:o.amt??1},uDye:DYE,uLin:LINEN,uLining:{value:c(spec.lining||'#e9d9c4')}};
  m.sheenColor=c(col).lerp(c('#fff'),.55);m.userData.u=u;
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec2 vS;').replace('#include <begin_vertex>',part==='bodice'?'vec3 transformed=position;vB=position;vS=uv;float axx=abs(position.x);transformed.x-=sign(position.x)*.020*smoothstep(0.,.12,axx);transformed+=normal*mix(.003,.0095,smoothstep(1.47,1.40,position.y));transformed.z+=.012*smoothstep(1.45,1.3,position.y)*step(0.,position.z);float bz=smoothstep(1.10,1.2,position.y)*(1.-smoothstep(1.36,1.45,position.y));transformed.z-=bz*max(0.,transformed.z-.085)*.42;':'#include <begin_vertex>\nvB=position;vS=uv;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vB;varying vec2 vS;uniform vec3 uBase,uB2,uGold,uTrim,uLin,uLining;uniform sampler2D uPat;uniform vec2 uRep;uniform float uAmt,uDye;float gPat=0.;')
    .replace('#include <map_fragment>',`
     vec2 pu=vS*uRep;float grad=vS.y;float trim=0.,edge=0.;bool lin=false;vec3 colr;
     ${part==='bodice'?`if(vB.y<1.03||abs(vB.x)>.27)discard;pu=vec2(atan(vB.x,vB.z)*1.1,vB.y*5.6);grad=0.;float f=step(-.01,vB.z);
       float y0=1.475,y1=1.10;float k=clamp((y0-vB.y)/(y0-y1),0.,1.);float xl=mix(-.066,.095,pow(k,.85)),xr=-xl;float dl=vB.x-xl,dr=vB.x-xr;float w=.021;
       float inV=f*step(0.,-(vB.x-(-xl)))*step(0.,vB.x-xl);float b1=f*step(abs(dl),w)*step(vB.y,y0+.02);float b2=f*step(abs(vB.x+xl),w)*step(vB.y,y0+.02);
       b2*=step(-w,xl*-1.+vB.x)*1.;float over=step(k,.44);trim=max(b1,b2*max(over,step(vB.x,xl)));edge=max(b1*smoothstep(w-.005,w-.003,abs(dl)),b2*trim*(1.-b1)*smoothstep(w-.005,w-.003,abs(vB.x+xl)));lin=(k<.44)&&vB.x>xl+w&&vB.x<-xl-w&&f>.5;`
      :part==='skirt'?'trim=step(.93,vS.y);edge=step(.918,vS.y)*step(vS.y,.93)+step(.985,vS.y);'
      :part==='coat'?'float sd=min(vS.x,1.-vS.x);trim=max(step(.95,vS.y),step(sd,.045));edge=max(step(.938,vS.y)*step(vS.y,.95),step(.045,sd)*step(sd,.053))*step(vS.y,.95);'
      :part==='sleeve'?'trim=step(.9,vS.y);edge=step(.885,vS.y)*step(vS.y,.9)+step(.985,vS.y);'
      :part==='sash'?'trim=0.;edge=step(.9,vS.y)+step(vS.y,.1);':''}
     float pat=texture2D(uPat,pu).r*uAmt;colr=mix(uBase,uB2,smoothstep(.15,.95,grad));vec3 tr=uTrim;float tp=texture2D(uPat,pu*2.).r;
     vec3 dyed=mix(mix(colr,uGold,pat*(1.-trim)*.9),mix(tr,uGold,tp*.75),trim);dyed=mix(dyed,uGold,clamp(edge,0.,1.));if(lin)dyed=uLining;
     if(!gl_FrontFacing${part==='bodice'?'&&false':''})dyed=mix(uLining*.75,uTrim,trim);
     float met=clamp(pat*(1.-trim)+tp*trim*.75+edge,0.,1.);if(lin||!gl_FrontFacing)met=0.;
     vec3 raw=uLin*(1.-.14*pat-.18*trim);diffuseColor.rgb=mix(raw,dyed,uDye);gPat=met*uDye;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(mix(.72,.46,uDye),.34,gPat);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=gPat*.72;')};
  m.customProgramCacheKey=()=>'silk4'+part;return m}
const goldM=new THREE.MeshStandardMaterial({color:'#e0ad4f',metalness:1,roughness:.24});
function hairMat(spec){const m=new THREE.MeshPhysicalMaterial({color:spec.hair||'#17120f',map:A.strand,roughness:.42,metalness:0,specularIntensity:.8,sheen:.14,sheenRoughness:.4,sheenColor:new THREE.Color(spec.hair||'#17120f').lerp(new THREE.Color('#fff'),.35),bumpMap:A.strand,bumpScale:1.6,side:THREE.DoubleSide});
  m.anisotropy=.75;m.anisotropyRotation=Math.PI/2;return m}
// ---------- geometry helpers
function tube(list,pts,w,th,{rad=6,up=null,u0=0,twist=0}={}){ // flattened tapered tube with uv along length
  const n=pts.length;const pos=[],uv=[],idx=[];const T=V3(),N=V3(),B=V3();
  for(let i=0;i<n;i++){T.subVectors(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]).normalize();const U=up?up(pts[i],i/(n-1)):V3(0,1,0);B.crossVectors(T,U).normalize();N.crossVectors(B,T).normalize();const s=i/(n-1),W=typeof w==='function'?w(s):w,H=typeof th==='function'?th(s):th;
    for(let k=0;k<=rad;k++){const a=k/rad*TAU+twist*s;pos.push(pts[i].x+B.x*Math.cos(a)*W+N.x*Math.sin(a)*H,pts[i].y+B.y*Math.cos(a)*W+N.y*Math.sin(a)*H,pts[i].z+B.z*Math.cos(a)*W+N.z*Math.sin(a)*H);uv.push(u0+k/rad*.35,s*1.0)}}
  for(let i=0;i<n-1;i++)for(let k=0;k<rad;k++){const a=i*(rad+1)+k,b=a+rad+1;idx.push(a,b,a+1,b,b+1,a+1)}
  list.push({pos,uv,idx})}
function merge(list){let v=0,q=0;for(const l of list){v+=l.pos.length/3;q+=l.idx.length}const P=new Float32Array(v*3),U=new Float32Array(v*2),I=new Uint32Array(q);let o=0,j=0;for(const l of list){P.set(l.pos,o*3);U.set(l.uv,o*2);for(const i of l.idx)I[j++]=i+o;o+=l.pos.length/3}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(new THREE.BufferAttribute(I,1));g.computeVertexNormals();return g}
class Grid{ // dynamic cloth surface, normals from grid differences
  constructor(nu,nv,closed,mat,flip){this.nu=nu;this.nv=nv;this.closed=closed;const n=(nu+1)*(nv+1);this.p=new Float32Array(n*3);this.n=new Float32Array(n*3);const uv=new Float32Array(n*2),I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const k=j*(nu+1)+i;uv[k*2]=i/nu;uv[k*2+1]=j/nv;if(i<nu&&j<nv)flip?I.push(k,k+1,k+nu+1,k+nu+1,k+1,k+nu+2):I.push(k,k+nu+1,k+1,k+nu+1,k+nu+2,k+1)}
    const g=this.g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(I);this.m=new THREE.Mesh(g,mat);this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true}
  set(i,j,x,y,z){const k=(j*(this.nu+1)+i)*3;this.p[k]=x;this.p[k+1]=y;this.p[k+2]=z}
  done(s=1){const{nu,nv,p,n,closed}=this,W=nu+1;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const l=closed?(i===0?nu-1:i-1):Math.max(0,i-1),r=closed?(i===nu?1:i+1):Math.min(nu,i+1),a=(j*W+l)*3,b=(j*W+r)*3,c=(Math.max(0,j-1)*W+i)*3,d=(Math.min(nv,j+1)*W+i)*3,k=(j*W+i)*3;
      const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[c],vy=p[d+1]-p[c+1],vz=p[d+2]-p[c+2];let x=vy*uz-vz*uy,y=vz*ux-vx*uz,z=vx*uy-vy*ux;const L=s/(Math.hypot(x,y,z)||1);n[k]=x*L;n[k+1]=y*L;n[k+2]=z*L}
    this.g.attributes.position.needsUpdate=this.g.attributes.normal.needsUpdate=true}}
const dirAE=(az,el)=>{az*=Math.PI/180;el*=Math.PI/180;return V3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))};
function buildHair(spec){const L=[],r=rng(spec.seed||3),C=scalp.C,bun=dirAE(180,spec.bunEl??50),up=p=>p.clone().sub(C).normalize();
  const hl=az=>{const a=Math.abs(az);return a<38?lerp(28,25,a/38):a<66?lerp(25,3,(a-38)/28):a<92?lerp(3,-17,(a-66)/26):a<122?lerp(-17,-34,(a-92)/30):lerp(-34,-44,(a-122)/58)};
  for(let lay=0;lay<2;lay++)for(let i=0;i<74;i++){let az=-180+(i+.5+lay*.5+(r()-.5)*.5)/74*360;const el=hl(az)+(lay?6+r()*7:r()*3-1),root=dirAE(az,el),side=Math.sign(az)||1;
      const front=Math.abs(az)<75,ctrl=front?dirAE(side*lerp(62,95,Math.abs(az)/75),lerp(56,40,Math.abs(az)/75)):root.clone().lerp(bun,.5).normalize();const pts=[],n=12;
      for(let k=0;k<n;k++){const t=k/(n-1),d=root.clone().multiplyScalar((1-t)*(1-t)).addScaledVector(ctrl,2*t*(1-t)).addScaledVector(bun,t*t).normalize();const vol=.004+.017*Math.sin(Math.PI*Math.min(1,t*1.25))*(spec.vol??1)+lay*.0035+(r()-.5)*.0012;pts.push(C.clone().addScaledVector(d,scalp.r(d)+vol))}
      tube(L,pts,s=>(.0098+.003*Math.sin(s*3.1))*(1-.35*s),s=>.0042*(s<.08?s/.08*.8+.2:1),{up,u0:r()})}
  const B=C.clone().addScaledVector(bun,scalp.r(bun)+.012),bz=bun.clone(),bx=V3(1,0,0),by=V3().crossVectors(bz,bx).normalize().negate();if(by.y<0)by.negate();
  const at=(x,y,z)=>B.clone().addScaledVector(bx,x).addScaledVector(by,y).addScaledVector(bz,z);
  const loop=(f,w,h=w*.8,n=30)=>{for(let s=0;s<3;s++){const pts=[];for(let i=0;i<n;i++){const t=i/(n-1),p=f(t);const o=s*TAU/3+t*5;pts.push(p.add(V3(Math.cos(o),Math.sin(o),Math.cos(o+1)).multiplyScalar(w*.45)))}tube(L,pts,x=>w*(.55+.45*Math.sin(Math.PI*clamp(x*.94+.03))),x=>h*(.55+.45*Math.sin(Math.PI*clamp(x*.94+.03))),{u0:r(),rad:7,up:p=>V3().subVectors(p,B).normalize()})}};
  const st=spec.style||'bun';
  if(st==='bun'){loop(t=>at(Math.cos(t*TAU*1.6)*.033*(1-t*.35),Math.sin(t*TAU*1.6)*.03*(1-t*.35),.008+t*.034),.0165)}
  if(st==='loops'){for(const s of[-1,1])loop(t=>at(s*(.014+Math.sin(t*Math.PI)*.046),Math.sin(t*Math.PI*2-.6)*.02+Math.sin(t*Math.PI)*.055,.012+Math.sin(t*Math.PI)*.012),.0125);loop(t=>at(Math.cos(t*TAU)*.02,Math.sin(t*TAU)*.02,.016),.015)}
  if(st==='high'){loop(t=>at(Math.sin(t*TAU*2.2)*.021*(1-t*.5),.01+t*.075,.004+Math.cos(t*TAU*2.2)*.02*(1-t*.5)),.0155)}
  if(st==='coil'){for(let k=0;k<5;k++){const a=k/5*TAU;loop(t=>at(Math.cos(a+t*2.6)*.034,Math.sin(a+t*2.6)*.03,.008+Math.sin(t*Math.PI)*.028),.0115,.0105,18)}}
  return{g:merge(L),B,at}}
function flower(list,c,n,r,f=5){for(let k=0;k<f;k++){const a=k/f*TAU,x=V3().crossVectors(n,V3(0,1,.2)).normalize(),y=V3().crossVectors(n,x);const d=x.multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a));const p=[];for(let i=0;i<5;i++){const t=i/4;p.push(c.clone().addScaledVector(d,r*t).addScaledVector(n,r*.35*t*t))}tube(list,p,s=>r*.42*Math.sin(Math.PI*(s*.8+.12)),r*.05,{up:()=>n,rad:5})}}
class Chain{constructor(n,len,at){this.n=n;this.seg=len/(n-1);this.p=[];this.o=[];for(let i=0;i<n;i++){const v=at.clone();v.y-=i*this.seg;this.p.push(v);this.o.push(v.clone())}}
  step(anchor,collide,wind,damp=.93,g=-.0045,it=6){const{p,o,n,seg}=this;for(let i=1;i<n;i++){const x=p[i],vx=(x.x-o[i].x)*damp,vy=(x.y-o[i].y)*damp,vz=(x.z-o[i].z)*damp;o[i].copy(x);x.x+=vx+wind.x*i/n;x.y+=vy+g;x.z+=vz+wind.z*i/n}
    p[0].copy(anchor);o[0].copy(anchor);for(let k=0;k<it;k++){for(let i=1;i<n;i++){const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=Math.hypot(dx,dy,dz)||1e-6,d=(L-seg)/L;if(i===1){b.x-=dx*d;b.y-=dy*d;b.z-=dz*d}else{b.x-=dx*d*.5;b.y-=dy*d*.5;b.z-=dz*d*.5;a.x+=dx*d*.5;a.y+=dy*d*.5;a.z+=dz*d*.5}collide(b,i/n)}}}}
class Hang{ // bundle of hair or ribbon hung on a chain; rebuilt every frame
  constructor(chain,num,rad,w,depth,mat,o={}){Object.assign(this,{chain,num,rad,w,depth,o});const r=rng(o.seed||9),n=(chain.n-1)*3+1;this.off=[...Array(num)].map((_,i)=>({x:num>1?(i/(num-1)*2-1):0,z:r()*2-1,l:.84+r()*.16,ph:r()*6,u:r()}));this.P=new Float32Array(num*n*(rad+1)*3);const uv=[],I=[];let b=0;for(let q=0;q<num;q++){for(let i=0;i<n;i++)for(let k=0;k<=rad;k++)uv.push(this.off[q].u+k/rad*.3,i/(n-1)*2);for(let i=0;i<n-1;i++)for(let k=0;k<rad;k++){const a=b+i*(rad+1)+k,c=a+rad+1;I.push(a,c,a+1,c,c+1,a+1)}b+=n*(rad+1)}
    const g=this.g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(uv),2));g.setIndex(I);this.m=new THREE.Mesh(g,mat);this.m.frustumCulled=false;this.m.castShadow=this.m.receiveShadow=true}
  build(side,top){const{num,rad,w,depth,o,P}=this,ck=this.chain,cn=ck.n,n=(cn-1)*3+1,cp=[];for(let i=0;i<n;i++){const a=Math.min(cn-2,Math.floor(i/3)),f=i/3-a,p0=ck.p[Math.max(0,a-1)],p1=ck.p[a],p2=ck.p[a+1],p3=ck.p[Math.min(cn-1,a+2)],g=q=>{const b=f*f,d=b*f;return .5*(2*p1[q]+(p2[q]-p0[q])*f+(2*p0[q]-5*p1[q]+4*p2[q]-p3[q])*b+(3*p1[q]-p0[q]-3*p2[q]+p3[q])*d)};cp.push(V3(g('x'),g('y'),g('z')))}const chain={p:cp,seg:ck.seg/3},T=V3(),B=V3(),N=V3();let j=0;const fr=[];for(let i=0;i<n;i++){T.subVectors(chain.p[Math.min(n-1,i+1)],chain.p[Math.max(0,i-1)]).normalize();B.copy(side);if(top)B.lerp(top,Math.max(0,1-i/n*2.6));B.addScaledVector(T,-B.dot(T)).normalize();N.crossVectors(B,T);fr.push([B.clone(),N.clone()])}
    for(let q=0;q<num;q++){const f=this.off[q];for(let i=0;i<n;i++){const t=i/(n-1),s=Math.min(1,t/f.l),W=w*(o.spread?o.spread(t):1),[b,nn]=fr[i],c=chain.p[Math.min(n-1,Math.round(i*1))],wave=(o.wave||0)*Math.sin(t*(o.freq||9)+f.ph);const ox=f.x*W+wave,oz=(f.z*.5+(1-f.x*f.x)*.6)*depth*(o.dep?o.dep(t):1);const cl=i>0?(f.l-1)*chain.seg*i*.9:0;
        const tw=(o.tw||w/num*1.9)*((s>=1?0:Math.pow(1-s*s*s,.7)*(1-.35*s))*(.55+.45*Math.min(1,t*8))+.04),th=(o.th||tw*.55);for(let k=0;k<=rad;k++){const a=k/rad*TAU,ca=Math.cos(a)*tw,sa=Math.sin(a)*(o.th?o.th:tw*.55);P[j++]=c.x+b.x*(ox+ca)+nn.x*(oz+sa);P[j++]=c.y+b.y*(ox+ca)+nn.y*(oz+sa)-cl;P[j++]=c.z+b.z*(ox+ca)+nn.z*(oz+sa)}}}
    this.g.attributes.position.needsUpdate=true;this.g.computeVertexNormals()}}
const basis=(x,n)=>{const y=V3().crossVectors(n,x).normalize(),z=V3().crossVectors(x,y);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x.clone().normalize(),y,z))};
const EUL=(x=0,y=0,z=0)=>Q().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
export class Char{
  constructor(spec){this.spec=spec;const r=rng(spec.seed||1);this.r=r;this.root=new THREE.Group();this.root.name=spec.id;const mdl=this.mdl=SK.clone(G.scene);this.root.add(mdl);this.b={};this.morph=[];this.hero=[];const sc=spec.h||1;this.root.scale.setScalar(sc);
    mdl.traverse(o=>{if(o.isBone)this.b[o.name]=o;if(!o.isSkinnedMesh)return;o.frustumCulled=false;o.castShadow=o.receiveShadow=true;const n=o.name;if(o.morphTargetDictionary){o.morphTargetInfluences=o.morphTargetInfluences.slice();this.morph.push(o)}
      if(n==='Human'){o.material=skinMat(o.material,spec);this.body=o}
      else if(/suit/.test(n)){o.material=silk(spec,'bodice',{rep:[1,1]});this.suit=o}
      else if(/poly/.test(n)){o.material=simpleFace(new THREE.MeshPhysicalMaterial({map:o.material.map,roughness:.18,clearcoat:1,clearcoatRoughness:.04,alphaTest:.5,envMapIntensity:1.3,color:spec.eye||'#fff'}),spec,'eye');o.castShadow=false;this.eyeM=o.material.userData.u}
      else if(/brows/.test(n)){o.material=simpleFace(new THREE.MeshStandardMaterial({color:spec.brow||'#2a1f1a',roughness:.8}),spec,'brow');this.hero.push(o);o.castShadow=false}
      else if(/lashes/.test(n)){o.material=simpleFace(new THREE.MeshStandardMaterial({color:'#0c0808',roughness:.7}),spec,'lash');this.hero.push(o);o.castShadow=false}
      else if(/pony/.test(n)){o.material=simpleFace(new THREE.MeshStandardMaterial({map:o.material.map,color:new THREE.Color(spec.hair||'#17120f').multiplyScalar(2.2),alphaTest:.35,roughness:.6,side:THREE.DoubleSide}),spec,'cap',sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','if((vB.z<-.075&&vB.y<1.70)||vB.y<mix(1.618,1.585,smoothstep(-.012,.03,vB.z))+.004*sin(vB.x*420.)*sin(vB.z*510.))discard;vec4 hc=texture2D(map,vMapUv);float hl=dot(hc.rgb,vec3(.33));vec3 hq=normalize(vB-vec3(0.,1.672,.012));vec3 bd=vec3(0.,.766,-.643);vec3 e1=vec3(1.,0.,0.),e2=cross(bd,e1);float an=atan(dot(hq,e2),dot(hq,e1))*150.;float ia=floor(an),fa=smoothstep(0.,1.,fract(an));float sn=mix(fract(sin(ia*91.7)*437.5),fract(sin((ia+1.)*91.7)*437.5),fa);diffuseColor.rgb*=(.3+hl*.7)*(.45+.8*sn);diffuseColor.a*=hc.a;')})}
      else if(/teeth/.test(n)){o.material=simpleFace(new THREE.MeshBasicMaterial({color:'#7d6350'}),spec,'teeth');this.hero.push(o)}
      else if(/tongue/.test(n)){o.material=simpleFace(new THREE.MeshBasicMaterial({color:'#4a1c1c'}),spec,'tongue');this.hero.push(o)}});
    mdl.updateMatrixWorld(true);this.root.updateMatrixWorld(true);
    // hair, ornaments
    const hm=this.hm=hairMat(spec),hb=buildHair(spec),head=new THREE.Group();const add=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;head.add(o);return o};add(hb.g,hm);
    if(!spec.plain){const L=[],P=[],J=[];const B=hb.B;
      for(const s of[-1,1]){const dd=dirAE(s*108,50),a=scalp.C.clone().addScaledVector(dd,scalp.r(dd)+.030),b=hb.at(s*.01,.0,.012);tube(L,[b,b.clone().lerp(a,.5),a],.0022,.0022,{rad:6});for(let k=0;k<4;k++)tube(L,[a.clone().add(V3(0,-.001,0)),a.clone().add(V3(s*(k-1.5)*.006,.018+k*.002,0)),a.clone().add(V3(s*(k-1.5)*.011,.026,.004))],s=>.0032*(1-s*.8),.0012,{rad:5});}
      const f0=C=>{};const fc=spec.flower;const pts=[[.045,.012,.03],[.058,-.004,.02],[.038,.034,.022]];if(fc)for(const s of spec.bothSides?[-1,1]:[1])pts.forEach(([x,y,z],i)=>{const n=dirAE(s*(118+(i-1)*17),34+(i%2)*13),c=scalp.C.clone().addScaledVector(n,scalp.r(n)+.014);flower(P,c.addScaledVector(n,.012),n,.021-.003*i);flower(P,c.clone().addScaledVector(n,.003),n,.010-.002*i)});
      // front comb
      for(let k=-4;k<=4;k++){const d=dirAE(k*5.2,72-Math.abs(k)*1.2),c=scalp.C.clone().addScaledVector(d,scalp.r(d)+.024),e=c.clone().addScaledVector(d,.016-.0022*Math.abs(k));tube(L,[c,c.clone().lerp(e,.5),e],s=>.0034*(1.1-s),.0014,{rad:5})}
      if(L.length)add(merge(L),goldM);if(P.length)add(merge(P),new THREE.MeshPhysicalMaterial({color:fc,roughness:.55,sheen:.6,side:THREE.DoubleSide}));
      const bead=new THREE.SphereGeometry(1,14,10),jm=new THREE.MeshPhysicalMaterial({color:spec.jewel||'#3f9c7e',roughness:.15,clearcoat:1});for(const s of[-1,1]){const e=V3(s*.0775,1.612,.018);for(let k=0;k<3;k++){const o=add(bead,k==1?jm:goldM);o.position.copy(e).add(V3(s*.002,-.011*k,0));o.scale.setScalar(k==1?.0052:.0028)}}
      if(spec.antler){const A2=[];for(const s of[-1,1])for(let k=0;k<4;k++){const a=hb.at(s*.02,.02,.02),t=a.clone().add(V3(s*(.02+k*.018),.075+.02*((k*7)%3),-.01+k*.012));tube(A2,[a,a.clone().lerp(t,.5).add(V3(s*.012,0,0)),t],s=>.0034*(1.05-s),s=>.0034*(1.05-s),{rad:5})}add(merge(A2),new THREE.MeshStandardMaterial({color:spec.antler,roughness:.6}))}}
    this.root.add(head);this.root.updateMatrixWorld(true);this.b.Head.attach(head);this.headG=head;
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.0098,.0017,10,28),goldM);const f1=REST.LeftHandRing1.p,f2=REST.LeftHandRing2.p;ring.position.copy(f1).lerp(f2,.62).multiplyScalar(sc);ring.quaternion.setFromUnitVectors(V3(0,0,1),V3().subVectors(f2,f1).normalize());ring.castShadow=true;this.root.add(ring);this.root.updateMatrixWorld(true);this.b.LeftHandRing1.attach(ring);this.ring=ring;{const f3=REST.LeftHandRing3.p.clone(),d=V3().subVectors(f2,f1).normalize();this.ringA=ring.position.clone();const g=new THREE.Object3D();g.position.copy(f3).addScaledVector(d,.024).multiplyScalar(sc);this.root.add(g);this.root.updateMatrixWorld(true);this.b.LeftHandRing1.attach(g);this.ringB=g.position.clone();this.root.updateMatrixWorld(true);this.pinch=[this.b.RightHandThumb3,this.b.RightHandIndex3];const tp=new THREE.Object3D();tp.position.copy(f3).addScaledVector(V3().subVectors(f3,f2).normalize(),.0275).multiplyScalar(sc);this.root.add(tp);this.root.updateMatrixWorld(true);this.b.LeftHandRing3.attach(tp);this.ringTip=tp;this.ringQ=ring.quaternion.clone()}ring.visible=false;
    // cloth
    const q=spec.lod?1:0;this.skirt=new Grid(q?72:132,q?14:24,true,silk(spec,'skirt',{col:spec.skirt||spec.robe,col2:spec.skirt2||spec.robe2,rep:[8,5],amt:spec.patS??.8,pat:spec.patSk??spec.pat}));this.coat=new Grid(q?56:96,q?12:22,false,silk(spec,'coat',{rep:[7,5]}));
    this.sl=[0,1].map(()=>new Grid(q?22:36,q?17:26,true,silk(spec,'sleeve',{rep:[3,4]}),true));this.sash=new Grid(48,9,true,silk(spec,'sash',{col:spec.sash||spec.trim||'#7a1420',rep:[6,1],amt:.8,pat:2}));
    [this.skirt,this.coat,...this.sl,this.sash].forEach(g=>this.root.add(g.m));if(spec.guest)this.coat.m.visible=false;
    // hanging things
    const hl=spec.hairLen??.8;this.hangs=[];{const nd=dirAE(180,16);this.nape=scalp.C.clone().addScaledVector(nd,scalp.r(nd)+.002)}
    if(hl>0)this.hangs.push({h:new Hang(new Chain(14,hl,this.nape),q?16:34,5,.064,.034,hm,{seed:spec.seed,wave:spec.wave??.004,freq:11,spread:t=>lerp(.62,1,Math.min(1,t*5))+.3*Math.sin(t*3)-.4*t*t,dep:t=>lerp(.35,.8,Math.min(1,t*4)),tw:q?.0135:.0088}),bone:'Head',at:this.nape,back:1});
    if(!spec.guest)for(const s of[-1,1]){const at=V3(s*.071,1.678,.052);this.hangs.push({h:new Hang(new Chain(11,.44+.06*r(),at),q?3:6,5,.009,.004,hm,{seed:spec.seed+s+5,wave:.0035,freq:9,spread:t=>1+.5*t-.9*t*t,tw:.0044}),bone:'Head',at,side:s})}
    if(spec.ribbon&&!q){const rm=new THREE.MeshPhysicalMaterial({color:spec.ribbon,roughness:.45,side:THREE.DoubleSide,sheen:.8});for(const s of[-1,1]){const at=hb.B.clone().add(V3(s*.03,-.02,-.02));this.hangs.push({h:new Hang(new Chain(14,.78,at),1,5,.001,0,rm,{tw:.011,th:.0012,seed:s+3}),bone:'Head',at,back:1.35,rib:1})}}
    if(!spec.guest)for(const s of[-1,1]){const at=V3(s*.028+.0,1.075,.182);this.hangs.push({h:new Hang(new Chain(12,.72-.06*s,at),1,5,.001,0,silk(spec,'rib',{col:spec.sash||spec.trim,amt:.5,rep:[1,3],pat:2}),{tw:.021,th:.0012,seed:s+3}),bone:'Spine',at,front:1})}
    this.hangs.forEach(h=>this.root.add(h.h.m));
    // rest hand frames
    this.H={};for(const S of['Left','Right']){const h=REST[S+'Hand'].p,f=V3().subVectors(REST[S+'HandMiddle1'].p,h).normalize(),k=V3().subVectors(REST[S+'HandIndex1'].p,REST[S+'HandPinky1'].p),p=V3().crossVectors(f,k).normalize();if(S==='Right')p.negate();this.H[S]={f,p,B:basis(f,p),ax:V3().crossVectors(f,p).normalize()}}
    this.so={};for(const S of['Left','Right']){const s=S==='Left'?1:-1,o=V3(-s*.03,-.004,0);this.so[S]=o;const pr=REST[S+'Shoulder'];const loc=o.clone().applyQuaternion(pr.q.clone().invert());this.b[S+'Arm'].position.add(loc)}this.D={};this.P={};this.vel=V3();this.lag=V3();this.lv=V3();this.last=null;this.blinkT=r()*3;this.sd=r()*100;this.faceAmt={}}
  // pose: {pos,yaw,lean,twist,bow,look:Vector3(world),lookW, L:{t:[x,y,z],pole,f,p,w,curl}, R:{...}, smile, brow, vis:{}, t, step}
  pose(o,dt=1/30){const D=this.D,P=this.P,b=this.b,t=o.t,sd=this.sd,root=this.root,k=root.scale.x;
    root.position.copy(o.pos);root.rotation.y=o.yaw;const wk=o.walk||0,ph=o.phase||0;root.position.y+=wk*.012*Math.sin(ph*2);root.updateMatrixWorld(true);
    const br=Math.sin(t*1.5+sd)*.5+.5,sw=noise1(t*.23,sd)*.02,sw2=noise1(t*.19,sd+9)*.02;
    const extra={Hips:EUL((o.bow||0)*.25,(o.twist||0)*.25+wk*.05*Math.sin(ph),sw*.8+(o.hip||0)),Spine:EUL((o.bow||0)*.3+(o.lean||0),(o.twist||0)*.25-wk*.04*Math.sin(ph),-sw-(o.hip||0)*.8),Spine1:EUL((o.bow||0)*.25-br*.008,(o.twist||0)*.25,sw2*.5),Spine2:EUL((o.bow||0)*.2-br*.012,(o.twist||0)*.25,0)};
    let prev=null;P.Hips=REST.Hips.p.clone();P.Hips.x+=sw*.5;
    const fk=(n,par,q)=>{D[n]=D[par].clone().multiply(q||Q());P[n]=V3().subVectors(REST[n].p,REST[par].p).applyQuaternion(D[par]).add(P[par])};
    D.Hips=extra.Hips;fk('Spine','Hips',extra.Spine);fk('Spine1','Spine',extra.Spine1);fk('Spine2','Spine1',extra.Spine2);
    fk('Neck','Spine2');fk('Head','Neck');
    // look-at, split across neck, head and eyes
    let ey=0,ep=0;{const lw=o.lookW??1,hp=P.Head.clone().add(V3(0,.09,.06));const T=o.look?root.worldToLocal(o.look.clone()):V3(0,1.62,3);const d=T.sub(hp).applyQuaternion(D.Spine2.clone().invert());let y=Math.atan2(d.x,d.z),p=-Math.atan2(d.y,Math.hypot(d.x,d.z));y=clamp(y,-1.25,1.25);p=clamp(p,-.55,.6);const hy=y*(o.headK??.82)*lw+noise1(t*.45,sd+3)*.025,hx=p*(o.headK??.8)*lw+noise1(t*.5,sd+5)*.018+(o.nod||0),hz=(o.tilt||0)+noise1(t*.3,sd+7)*.02;
      D.Neck=D.Spine2.clone().multiply(EUL(hx*.4,hy*.42,hz*.4));P.Head=V3().subVectors(REST.Head.p,REST.Neck.p).applyQuaternion(D.Neck).add(P.Neck);D.Head=D.Spine2.clone().multiply(EUL(hx,hy,hz));ey=clamp(y-hy,-.45,.45);ep=clamp(p-hx,-.35,.35)}
    const sac=Math.floor(t*1.1+sd);ey+=(hash(sac+sd)-.5)*.05;ep+=(hash(sac+sd+9)-.5)*.03;
    for(const S of['Left','Right']){const s=S==='Left'?1:-1,a=o[S[0]]||{};const T=a.t&&a.t.isVector3?a.t.clone():V3(...(a.t||[s*.26,.86,.06]));
      const sh=clamp((T.y-1.3)*.55+(a.shrug||0)-.16,-.17,.3);D[S+'Shoulder']=D.Spine2.clone().multiply(EUL(0,0,s*sh));P[S+'Shoulder']=V3().subVectors(REST[S+'Shoulder'].p,REST.Spine2.p).applyQuaternion(D.Spine2).add(P.Spine2);P[S+'Arm']=V3().subVectors(REST[S+'Arm'].p,REST[S+'Shoulder'].p).add(this.so[S]).applyQuaternion(D[S+'Shoulder']).add(P[S+'Shoulder']);
      if(a.world)root.worldToLocal(T);else if(!a.abs)T.sub(P0).applyQuaternion(D.Spine2).add(P.Spine2);
      if(!a.still)T.y+=noise1(t*.4,sd+s*4)*.006;if(!a.still)T.x+=noise1(t*.35,sd+s*6)*.005;
      const pA=P[S+'Arm'],u0=V3().subVectors(REST[S+'ForeArm'].p,REST[S+'Arm'].p),f0=V3().subVectors(REST[S+'Hand'].p,REST[S+'ForeArm'].p),l1=u0.length(),l2=f0.length(),v=V3().subVectors(T,pA);let L=v.length();const mx=(l1+l2)*.995;if(L>mx){v.multiplyScalar(mx/L);L=mx}v.normalize();
      const pole=V3(...(a.pole||[s*.55,-.8,-.55])).applyQuaternion(D.Spine2);pole.addScaledVector(v,-pole.dot(v)).normalize();const ca=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),e=pA.clone().addScaledVector(v,l1*ca).addScaledVector(pole,l1*Math.sqrt(1-ca*ca)),h=pA.clone().addScaledVector(v,L);
      const u=V3().subVectors(e,pA).normalize(),f=V3().subVectors(h,e).normalize();u0.normalize();f0.normalize();const n0=V3().crossVectors(u0,f0).normalize(),n1=V3().crossVectors(u,f);if(n1.lengthSq()<1e-5)n1.crossVectors(pole,v).negate();n1.normalize();
      D[S+'Arm']=basis(u,n1).multiply(basis(u0,n0).invert());D[S+'ForeArm']=basis(f,n1).multiply(basis(f0,n0).invert());P[S+'ForeArm']=e;P[S+'Hand']=h;
      const H=this.H[S];let dh=D[S+'ForeArm'].clone();if(a.f){const F=V3(...a.f).normalize(),N=V3(...(a.p||[-s,0,0])).normalize();if(a.wf){const iq=root.quaternion.clone().invert();F.applyQuaternion(iq);N.applyQuaternion(iq)}N.addScaledVector(F,-F.dot(N)).normalize();const w=basis(F,N).multiply(H.B.clone().invert());if(!a.abs&&!a.world)w.premultiply(D.Spine2);dh.slerp(w,a.w??.9);D[S+'ForeArm'].slerp(basisTwist(D[S+'ForeArm'],dh,f),.5)}
      D[S+'Hand']=dh;const cu=a.curl??.28,wob=noise1(t*.5,sd+s)*.03;
      if(a.hj){const W=(w)=>{const v=V3().addScaledVector(H.f,s*w[0]).addScaledVector(H.p,s*w[1]).addScaledVector(H.ax,w[2]),L=v.length();return L<1e-7?Q():Q().setFromAxisAngle(v.divideScalar(L),L)};FING.forEach((F,fi)=>{let q=dh.clone();for(let j=0;j<3;j++){q=q.clone().multiply(W(a.hj[fi][j]));D[S+'Hand'+F+(j+1)]=q}})}else FING.forEach((F,fi)=>{let c=(Array.isArray(a.fc)?a.fc[fi]:cu+(fi-2)*.05)+wob;const th=fi===0;let q=dh.clone();if(th)q.multiply(Q().setFromAxisAngle(H.f,s*(a.thumb??.15)));for(let j=1;j<=3;j++){const n=S+'Hand'+F+j;if(j===1&&!th)q.multiply(Q().setFromAxisAngle(H.p,s*[0,-.1,0,.09,.2][fi]*(a.splay??1)));q=q.clone().multiply(Q().setFromAxisAngle(H.ax,(th?.35:[.8,1.05,.7][j-1])*c));this.fset(n,q)}});}
    for(const n of ORDER){const r=REST[n],pq=r.par?D[r.par].clone().multiply(REST[r.par].q):A.pq;b[n].quaternion.copy(pq.clone().invert().multiply(D[n].clone().multiply(r.q)))}
    for(const S of['Left','Right'])for(const F of FING)for(let j=1;j<=3;j++){const n=S+'Hand'+F+j,r=REST[n],pd=D[r.par]||D[S+'Hand'];b[n].quaternion.copy(pd.clone().multiply(REST[r.par].q).invert().multiply(D[n].clone().multiply(r.q)))}
    this.mdl.position.set(sw*.5,0,0);root.updateMatrixWorld(true);
    // face
    const bl0=(t+this.sd)%(3.1+hash(Math.floor((t+this.sd)/4)+sd)*1.6),bl=Math.max(o.blink||0,bl0<.07?bl0/.07:bl0<.19?1-(bl0-.07)/.12:0);const F={eyeBlinkLeft:bl,eyeBlinkRight:bl,mouthSmileLeft:.1+(o.smile||0),mouthSmileRight:.09+(o.smile||0)*.93,cheekSquintLeft:(o.smile||0)*.5,cheekSquintRight:(o.smile||0)*.5,eyeSquintLeft:.12+(o.smile||0)*.35,eyeSquintRight:.12+(o.smile||0)*.35,browInnerUp:(o.brow||0)+noise1(t*.3,sd+2)*.05,browOuterUpLeft:(o.brow||0)*.3,browOuterUpRight:(o.brow||0)*.3,jawOpen:(o.jaw||0)};
    const R=ey/.5,U=-ep/.45;F.eyeLookOutLeft=clamp(R);F.eyeLookInRight=clamp(R);F.eyeLookInLeft=clamp(-R);F.eyeLookOutRight=clamp(-R);F.eyeLookUpLeft=F.eyeLookUpRight=clamp(U);F.eyeLookDownLeft=F.eyeLookDownRight=clamp(-U);if(o.vis)for(const n in o.vis)F[n]=(F[n]||0)+o.vis[n];
    for(const m of this.morph)for(const n in m.morphTargetDictionary)m.morphTargetInfluences[m.morphTargetDictionary[n]]=F[n]||0;
    if(this.eyeM)this.eyeM.uE.value=bl;this.cloth(o,dt)}
  fset(n,q){this.D[n]=q}
  cloth(o,dt){const{P,D,root,sd}=this,t=o.t,sp=this.spec;const wp=root.position.clone();const snap=!this.last||dt===0;const yaw=root.rotation.y;
    if(snap){this.lag.set(0,0,0);this.lv.set(0,0,0);this.vel.set(0,0,0);this.yawv=0}else{const v=wp.clone().sub(this.last).divideScalar(dt);const acc=v.clone().sub(this.vel);this.vel.copy(v);let dy=yaw-this.ly;dy=Math.atan2(Math.sin(dy),Math.cos(dy));this.yawv=lerp(this.yawv,dy/dt,.25);const tgt=v.clone().multiplyScalar(-.16);tgt.clampLength(0,.3);this.lv.addScaledVector(this.lag,-60*dt).addScaledVector(tgt,60*dt).multiplyScalar(Math.exp(-5.5*dt));this.lag.addScaledVector(this.lv,dt)}
    this.last=wp;this.ly=yaw;const inv=root.quaternion.clone().invert(),lag=this.lag.clone().applyQuaternion(inv),yv=this.yawv||0;const wind=V3(noise1(t*.35,sd)*.012+.006*Math.sin(t*1.3+sd),0,noise1(t*.3,sd+4)*.01).multiplyScalar(o.wind??1);
    const W=V3(0,1.105,.012).sub(REST.Spine.p).applyQuaternion(D.Spine).add(P.Spine),qw=D.Spine,foldS=sp.seed||1,wk=o.walk||0,ph=o.phase||0;
    const surf=(g,r0,hem,th0,th1,fk,fa,train,flare)=>{const{nu,nv}=g,v=V3();for(let j=0;j<=nv;j++){const y=j/nv,yy=Math.pow(y,1.15),rx=lerp(.138,.2,ss(0,.24,y))+flare*Math.pow(y,1.5)*.17+r0,rz=lerp(.108,.168,ss(0,.24,y))+flare*Math.pow(y,1.5)*.17+r0,Y=(W.y-hem)*yy,cx=lag.x*y*y+wind.x*y*y*2.2,cz=lag.z*y*y+wind.z*y*y*2.2,am=fa*ss(.02,.9,y);
        for(let i=0;i<=nu;i++){const th=th0+(th1-th0)*i/nu,u=th+yv*-.10*y*y;const f=Math.sin(th*fk+foldS+.5*Math.sin(y*2+foldS)+wind.x*30*y)*.5+Math.sin(th*(fk*1.73|0)+foldS*2.3+y)*.28+Math.sin(th*(fk*.5|0)+foldS*.7+t*.5)*.32;const F=1+am*(f-.35*Math.abs(f));let x=Math.sin(u)*rx*F,z=Math.cos(u)*rz*F;z+=.034*Math.max(0,Math.cos(u))*(1-y);const back=Math.max(0,-Math.cos(u));z-=train*back*Math.pow(y,3);const kn=wk*.05*Math.max(0,Math.cos(u))*Math.sin(Math.PI*Math.min(1,y*1.1))*(Math.sin(u)>0?Math.max(0,Math.sin(ph)):Math.max(0,-Math.sin(ph)));z+=kn;
          v.set(x,0,z).applyQuaternion(j<nv*.12?qw:qw.clone().slerp(QI,ss(.1,.5,y)));g.set(i,j,W.x+v.x+cx,W.y+v.y-Y,W.z+v.z+cz)}}g.done()};
    surf(this.skirt,0,.015,-Math.PI,Math.PI,15,.23,sp.train??.1,.8);if(this.coat.m.visible)surf(this.coat,.016,.13,.5,TAU-.5,11,.16,(sp.train??.1)+.05,.93);
    {const g=this.sash,v=V3();for(let j=0;j<=g.nv;j++)for(let i=0;i<=g.nu;i++){const th=i/g.nu*TAU,y=j/g.nv,bul=.006*Math.sin(Math.PI*y),tk=lerp(.80,1,ss(0,.16,y));v.set(Math.sin(th)*(.145+bul)*tk,.052-.125*y,Math.cos(th)*(.110+bul+.050*Math.max(0,Math.cos(th)))*tk).applyQuaternion(qw);g.set(i,j,W.x+v.x,W.y+v.y,W.z+v.z)}g.done()}
    ['Left','Right'].forEach((S,si)=>{const g=this.sl[si],s=si?-1:1,a=P[S+'Arm'],e=P[S+'ForeArm'],h=P[S+'Hand'],sh=P[S+'Shoulder'];const c=V3(),d=V3(),w=V3(),up=V3(),gv=V3(0,-1,0),bk=V3(0,0,-1).applyQuaternion(D.Spine2);const st=a.clone().lerp(sh,.13);const wide=sp.sleeve??1,narrow=sp.guest?.55:1;
      this.ss=this.ss||[V3(),V3()];const hv=this.ss[si];if(this.lh&&this.lh[si]&&!snap){const vv=h.clone().sub(this.lh[si]).divideScalar(dt);hv.lerp(vv.multiplyScalar(-.05).clampLength(0,.12),.2)}else hv.set(0,0,0);this.lh=this.lh||[];this.lh[si]=h.clone();
      const DM=5;const ds=V3().subVectors(e,a).normalize();for(let j=0;j<=g.nv;j++){const y=Math.max(0,(j-DM)/(g.nv-DM)),ph0=j<DM?j/DM*Math.PI/2:Math.PI/2;const m=.5;if(y<m){const q=y/m;c.lerpVectors(st,e,q)}else{const q=(y-m)/(1-m);c.lerpVectors(e,h,q*1.02)}
        const d1=V3().subVectors(e,st).normalize(),d2=V3().subVectors(h,e).normalize();d.copy(d1).lerp(d2,ss(.32,.68,y)).normalize();const hz=1-Math.abs(d.y);
        w.crossVectors(d,gv);if(w.lengthSq()<.02)w.crossVectors(d,bk);w.normalize();up.crossVectors(w,d).normalize();if(up.y<0){up.negate()}
        c.addScaledVector(ds,-.062*Math.cos(ph0));const r=lerp(.0675,.052,ss(0,.42,y))*Math.max(.02,Math.sin(ph0)),dr=(lerp(.0,.30*wide*narrow,Math.pow(ss(.12,1,y),1.3)));const ddir=gv.clone().multiplyScalar(lerp(.35,1,ss(.1,.6,hz))).addScaledVector(bk,(1-ss(.1,.7,hz))*.55);
        for(let i=0;i<=g.nu;i++){const th=i/g.nu*TAU,cs=Math.cos(th),sn=Math.sin(th),lo=Math.max(0,-sn);const fold=1+.13*ss(.2,1,y)*Math.sin(lo*9+y*4+foldS)*lo;const wd=r*(1+.35*lo*y);
          const x=c.x+w.x*cs*wd*fold+up.x*sn*r+ddir.x*lo*dr+hv.x*lo*y*y*2+wind.x*lo*y*1.5,yy=c.y+w.y*cs*wd*fold+up.y*sn*r+ddir.y*lo*dr+hv.y*lo*y,z=c.z+w.z*cs*wd*fold+up.z*sn*r+ddir.z*lo*dr+hv.z*lo*y*y*2+wind.z*lo*y*1.5;g.set(i,j,x,yy,z)}}g.done(-1)});
    // hanging hair and ribbons (simulated in character space with inertial wind)
    const Sp=P.Spine2.clone(),q2=D.Spine2,iq=q2.clone().invert();const side=V3(1,0,0).applyQuaternion(D.Spine1);const steps=snap?45:2;
    for(const H of this.hangs){const bn=H.bone,an=H.at.clone().sub(REST[bn].p).applyQuaternion(D[bn]).add(P[bn]);
      const col=(p,f)=>{const l=p.clone().sub(Sp).applyQuaternion(iq);l.y+=1.323;l.z+=-.017;if(l.y>1.0&&l.y<1.47){const w=1-Math.pow(Math.abs(l.y-1.22)/.34,2)*.35;if(H.back){const zb=-(.112*w+.006)*(H.back>1?1.12:1);if(l.z>zb)l.z=zb}else if(H.side){const zf=.135*w+.024;if(l.z<zf)l.z=lerp(l.z,zf,.6);const xx=.075;if(Math.abs(l.x)>.115)l.x=H.side*.115;if(l.x*H.side<.05)l.x=H.side*.05}else{if(l.z<.185)l.z=.185}l.y-=1.323;l.z-=-.017;p.copy(l.applyQuaternion(q2).add(Sp))}
        if(H.back){const c=V3().copy(scalp.C).sub(REST.Head.p).applyQuaternion(D.Head).add(P.Head),dx=p.x-c.x,dy=p.y-c.y,dz=p.z-c.z,L=Math.hypot(dx,dy*.9,dz);if(L<.112){const k=.112/L;p.x=c.x+dx*k;p.z=c.z+dz*k-.002}}
        if(p.y<1.02){const y=clamp((W.y-p.y)/(W.y),0,1),yy=Math.pow(y,1/1.15),R=lerp(.13,.185,ss(0,.24,yy))+Math.pow(yy,1.5)*.2+.03,cx=W.x+lag.x*yy*yy,cz=W.z+lag.z*yy*yy;const dx=p.x-cx,dz=p.z-cz,L=Math.hypot(dx,dz)||1e-5;if(H.front){if(dz<R+.05)p.z=cz+R+.05}else if(L<R){p.x=cx+dx/L*R;p.z=cz+dz/L*R}}};
      const iw=lag.clone().multiplyScalar(.02).add(V3(wind.x*.05,0,wind.z*.05-(H.back?.0004:0)));if(yv)iw.x+=-yv*.0009*(H.back?-1:1);
      if(snap){H.h.chain.p.forEach((p,i)=>{p.copy(an);p.y-=i*H.h.chain.seg;p.z+=H.back?-.02:H.front||H.side?.03:0;H.h.chain.o[i].copy(p)})}
      for(let k=0;k<steps;k++)H.h.chain.step(an,col,iw,snap?.8:.94);H.h.build(side,H.back?V3(1,0,0).applyQuaternion(D.Head):null)}}
  lod(h){this.hero.forEach(m=>m.visible=h)}
  headPos(){return this.b.Head.getWorldPosition(V3()).add(V3(0,.085,0).multiplyScalar(this.root.scale.x))}
}
const QI=Q(),P0=V3();export function initP0(){P0.copy(REST.Spine2.p)}
function basisTwist(fore,hand,axis){const d=hand.clone().multiply(fore.clone().invert());const p=axis.dot(V3(d.x,d.y,d.z));const tw=new THREE.Quaternion(axis.x*p,axis.y*p,axis.z*p,d.w);if(tw.lengthSq()<1e-8)return fore.clone();tw.normalize();return tw.multiply(fore)}
