import * as THREE from 'three';
import {V3,lerp,clamp,ss,rng,noise1,hash} from './engine.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ImprovedNoise} from 'three/addons/math/ImprovedNoise.js';
const PN=new ImprovedNoise(),TAU=Math.PI*2,tl=new THREE.TextureLoader();
const fbm=(x,y,z,o=5)=>{let a=.5,s=0;for(let i=0;i<o;i++){s+=a*PN.noise(x,y,z);x*=2.03;y*=2.03;z*=2.03;a*=.5}return s};
const tex=(n,srgb,rx=1,ry=rx)=>{const t=tl.load('/film/assets/tex/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.repeat.set(rx,ry);if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
const cv=(w,h,f,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
export const WATER_Y=-1.15;
const GLSLN=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
// chip floorplan drawn as a die photograph: repeated cores, buses, pads
export function chipTexture(){const S=2048;return cv(S,S,(g)=>{const r=rng(77);g.fillStyle='#000';g.fillRect(0,0,S,S);const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  // red: traces, green: blocks, blue: pads/vias
  const core=(x,y,w,h)=>{g.strokeStyle='rgb(0,120,0)';g.lineWidth=2;g.strokeRect(x,y,w,h);const n=6;for(let i=0;i<n;i++){R(x+8,y+8+i*(h-16)/n,w*.36,(h-16)/n-6,`rgb(0,${40+r()*60|0},0)`);}
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)R(x+w*.45+i*w*.125,y+10+j*(h*.17),w*.1,h*.13,`rgb(0,${55+r()*70|0},${r()<.2?160:0})`);R(x+w*.45,y+h*.74,w*.5,h*.18,`rgb(0,${70+r()*40|0},0)`)};
  g.globalCompositeOperation='lighter';for(let i=0;i<8;i++)for(let j=0;j<8;j++)core(40+i*250,40+j*250,190,190);
  g.lineCap='square';for(let k=0;k<420;k++){let x=Math.round(r()*8)*250-6+(r()*22|0)*2.4,y=Math.round(r()*8)*250-6+(r()*22|0)*2.4;g.strokeStyle=`rgb(${120+r()*135|0},0,0)`;g.lineWidth=1.6+r()*1.6;g.beginPath();g.moveTo(x,y);for(let s=0;s<4;s++){if(r()<.5){x+=(r()<.5?-1:1)*(1+(r()*3|0))*250}else{y+=(r()<.5?-1:1)*(1+(r()*3|0))*250}g.lineTo(x,y)}g.stroke();g.fillStyle='rgb(200,0,255)';g.fillRect(x-4,y-4,8,8)}},false)}
export function makeWater(chip){const u={tRef:{value:null},mRef:{value:new THREE.Matrix4()},t:{value:0},uDeep:{value:new THREE.Color('#0d2b33')},uShal:{value:new THREE.Color('#2f6f70')},uChip:{value:0},uChipCol:{value:new THREE.Color('#ffb45a')},uChipB:{value:new THREE.Color('#1f6f8c')},tChip:{value:chip},uRip:{value:1},uFog:{value:new THREE.Color()},uFogD:{value:.006},uSun:{value:V3(0,.2,1)},uSunC:{value:new THREE.Color('#ffc27a')},uChipR:{value:40},uChipC:{value:new THREE.Vector2(0,0)},uMir:{value:1}};
  const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
   fragmentShader:`varying vec3 w;uniform sampler2D tRef,tChip;uniform mat4 mRef;uniform float t,uChip,uRip,uFogD,uChipR,uMir;uniform vec2 uChipC;uniform vec3 uDeep,uShal,uChipCol,uChipB,uFog,uSun,uSunC;${GLSLN}
   float H(vec2 p){float a=0.;a+=.55*vn(p*.55+vec2(t*.22,t*.13));a+=.3*vn(p*1.5+vec2(-t*.31,t*.24));a+=.14*vn(p*3.9+vec2(t*.5,-t*.42));a+=.06*vn(p*9.+vec2(-t*.7,-t*.6));return a;}
   void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 p=w.xz;float e=.03+D*.0025;float h0=H(p),hx=H(p+vec2(e,0.)),hz=H(p+vec2(0.,e));float amp=uRip*.085/(1.+D*.012);vec3 n=normalize(vec3(-(hx-h0)/e*amp,1.,-(hz-h0)/e*amp));
    vec4 q=mRef*vec4(w.x+n.x*2.2,w.y,w.z+n.z*2.2,1.);vec2 uv=q.xy/q.w*.5+.5;uv.y=clamp(uv.y+0.,.002,.998);uv.x=clamp(uv.x,.002,.998);vec3 rf=texture2D(tRef,uv).rgb*.6+.2*texture2D(tRef,clamp(uv+vec2(0.,.004),.002,.998)).rgb+.2*texture2D(tRef,clamp(uv-vec2(0.,.004),.002,.998)).rgb;rf=clamp(rf,vec3(0.),vec3(6.));
    float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);F=mix(F,1.,.06)*uMir;
    vec3 base=mix(uDeep,uShal,smoothstep(.35,.75,h0)*.4);vec3 L=normalize(uSun);vec3 hv=normalize(L+V);float sp=pow(max(dot(n,hv),0.),420.)*7.;base+=uShal*.25*pow(max(dot(V,-L)*.5+.5,0.),3.);
    vec3 c=mix(base,rf,clamp(F,0.,1.));c+=uSunC*sp*max(.12,1.-uChip*.55);
    if(uChip>0.){vec2 rp=(p+n.xz*1.1);vec3 k=texture2D(tChip,rp/13.).rgb;float pu=0.;{float a=fract(rp.x*.055-t*.16+vn(floor(rp*vec2(.0,1.6)))*7.),b=fract(rp.y*.055+t*.13+vn(floor(rp*vec2(1.6,0.))+9.)*7.);pu=smoothstep(.86,1.,a)+smoothstep(.86,1.,b);}
      float fall=smoothstep(uChipR,uChipR*.35,length(p-uChipC))/(1.+D*.018);vec3 g=uChipCol*k.r*(.30+3.2*pu)+uChipB*k.g*(.55+.5*pu)+uChipCol*k.b*.5;c+=g*uChip*fall;}
    float f=1.-exp(-D*D*uFogD*uFogD);c=mix(c,uFog,f);gl_FragColor=vec4(c,1.);}`});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400).rotateX(-Math.PI/2),m);mesh.position.y=WATER_Y;mesh.frustumCulled=false;return{mesh,uniforms:u,level:WATER_Y}}
export function makeSky(){const u={uTop:{value:new THREE.Color('#5d8ba5')},uMid:{value:new THREE.Color('#e9c79a')},uHor:{value:new THREE.Color('#ffd9a8')},uSun:{value:V3(0,.2,1)},uSunC:{value:new THREE.Color('#fff0d0')},uCl:{value:1},t:{value:0},uStar:{value:0},uM1:{value:V3(0,-1,0)},uM2:{value:V3(0,-1,0)},uMoon:{value:0},uSunI:{value:1}};
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p.xyww;}',fragmentShader:`varying vec3 d;uniform vec3 uTop,uMid,uHor,uSun,uSunC,uM1,uM2;uniform float uCl,t,uStar,uMoon,uSunI;${GLSLN}
   float moon(vec3 v,vec3 m,float r,out float gl){float c=dot(v,normalize(m));float a=acos(clamp(c,-1.,1.));gl=exp(-a*16.)*.30+exp(-a*4.5)*.022;return smoothstep(r,r-.004,a);}
   void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.16,y));c=mix(c,uTop,smoothstep(.1,.62,y));float s=max(dot(v,normalize(uSun)),0.);c+=uSunC*uSunI*(pow(s,900.)*9.+pow(s,60.)*.35+pow(s,7.)*.16);
    vec2 q=v.xz/(v.y+.14)*1.25;float cl=fb(q*vec2(.7,1.7)+vec2(t*.012,0.));float cm=smoothstep(.47,.78,cl)*smoothstep(.02,.22,v.y)*uCl;c=mix(c,mix(uHor*1.12,uMid*.8,smoothstep(.55,.9,cl))+uSunC*pow(s,5.)*.3*uSunI,cm*.75);
    if(uStar>0.){vec2 g=vec2(atan(v.z,v.x)*90.,v.y*120.);vec2 i=floor(g);float h=h2(i);vec2 o=fract(g)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.7;c+=vec3(.8,.9,1.)*uStar*step(.975,h)*smoothstep(.09,.0,length(o))*(.5+.5*sin(t*2.+h*90.))*smoothstep(0.,.2,v.y);}
    if(uMoon>0.){float g1,g2;float a=moon(v,uM1,.052,g1),b=moon(v,uM2,.045,g2);vec3 m1=vec3(1.,.93,.8),m2=vec3(.78,.88,1.);float cr=.78+.3*fb(v.xy*46.);c=mix(c,m1*2.1*cr,a*uMoon);c=mix(c,m2*1.9*cr,b*uMoon);c+=(m1*g1+m2*g2)*uMoon;}
    gl_FragColor=vec4(c,1.);}`});const s=new THREE.Mesh(new THREE.SphereGeometry(500,48,32),m);s.frustumCulled=false;s.renderOrder=-10;return{mesh:s,uniforms:u}}
const box=(L,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>{const g=new THREE.BoxGeometry(w,h,d);const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i));let U,V;if(a>.5){U=p.getZ(i);V=p.getY(i)}else if(b>.5){U=p.getX(i);V=p.getZ(i)}else{U=p.getX(i);V=p.getY(i)}if(w>h&&w>d||h<d&&b<.5&&w>=d){}else if(h>w&&h>d){const q=U;U=V;V=q}uv.setXY(i,U*.5,V*.5)}g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z);L.push(g)};
const cyl=(L,x,y,z,r1,r2,h,seg=20)=>{const g=new THREE.CylinderGeometry(r1,r2,h,seg);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*h*.4,uv.getX(i)*r2*3);g.translate(x,y+h/2,z);L.push(g)};
