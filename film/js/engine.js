import * as THREE from 'three';
export const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export function rng(seed){let s=seed*2654435761>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
export const hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
export function noise1(x,seed=0){const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(hash(i+seed*57.3),hash(i+1+seed*57.3),u)*2-1}
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};
const FS=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const quadG=new THREE.PlaneGeometry(2,2),quadC=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
export class Engine{
  constructor(w,h,canvas){
    this.w=w;this.h=h;
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    r.setPixelRatio(1);r.setSize(w,h,false);r.toneMapping=THREE.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;
    const o={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
    this.rt=new THREE.WebGLRenderTarget(w,h,{...o,samples:0});
    this.acc=new THREE.WebGLRenderTarget(w,h,{...o,type:THREE.FloatType,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
    this.res=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false});
    this.refl=new THREE.WebGLRenderTarget(960,540,{...o,samples:4});
    this.mips=[];for(let i=1;i<=6;i++)this.mips.push([0,1].map(()=>new THREE.WebGLRenderTarget(w>>i,h>>i,{...o,depthBuffer:false})));
    this.qs=new THREE.Scene();this.quad=new THREE.Mesh(quadG,null);this.quad.frustumCulled=false;this.qs.add(this.quad);
    const M=(fs,u,x={})=>new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:'varying vec2 vUv;'+fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...x});
    this.mAdd=M('uniform sampler2D t;uniform float k;void main(){vec4 c=texture2D(t,vUv);gl_FragColor=vec4(min(max(c.rgb,0.),vec3(9.))*k,k);}',{t:{value:null},k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendEquation:THREE.AddEquation,transparent:true});
    this.mCopy=M('uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,vUv).rgb,1.);}',{t:{value:null}});
    this.mDown=M('uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=vec3(0.);for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++)c+=texture2D(t,vUv+(vec2(i,j)-.5)*p).rgb;c/=16.;float l=max(c.r,max(c.g,c.b));if(th>0.)c*=max(l-th,0.)/max(l,1e-4);gl_FragColor=vec4(c,1.);}',{t:{value:null},p:{value:new THREE.Vector2()},th:{value:0}});
    this.mBlur=M('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;float w[4];w[0]=.1946;w[1]=.1216;w[2]=.054;w[3]=.0162;for(int i=0;i<4;i++){vec2 o=d*float(i+1);c+=(texture2D(t,vUv+o).rgb+texture2D(t,vUv-o).rgb)*w[i];}gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new THREE.Vector2()}});
    const bu={};for(let i=0;i<6;i++)bu['b'+i]={value:null};
    this.mPost=M(`uniform sampler2D t,b0,b1,b2,b3,b4,b5,ov;uniform float expo,bloom,time,vig,sat,ovA,xf;uniform vec3 lift,gain;uniform sampler2D prev;
      vec3 agx(vec3 x){const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);x=A*x;x=clamp((log2(max(x,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=x*x,x4=x2*x2;x=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;
        float l=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.22));x=l+(x-l)*1.38;
        const mat3 I=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);return max(I*x,0.);}
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec2 c=vUv-.5;vec3 x=texture2D(t,vUv).rgb;float ca=dot(c,c)*.0016;x.r=texture2D(t,vUv+c*ca).r;x.b=texture2D(t,vUv-c*ca).b;
      vec3 b=(texture2D(b0,vUv).rgb*.6+texture2D(b1,vUv).rgb*.8+texture2D(b2,vUv).rgb+texture2D(b3,vUv).rgb*1.1+texture2D(b4,vUv).rgb*1.2+texture2D(b5,vUv).rgb*1.2)/5.9;
      x+=b*bloom*vec3(1.08,1.,.92);x*=expo*(1.-vig*smoothstep(.1,.62,dot(c*vec2(1.,.72),c*vec2(1.,.72))*2.2));
