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
