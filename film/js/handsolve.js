// dev helper: solve a natural thumb/index pinch in the hand frame (f = fingers, p = palm, u = toward little finger), cm
import * as THREE from 'three';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const J={T:[[3.73,.41,-2.45],[4.88,2.48,-4.43],[7.41,4.29,-6.36],[9.83,5.83,-7.26]],I:[[10.4,.45,-2.63],[12.89,1.16,-3],[14.94,2.25,-3.21],[17.21,3.75,-3.45]]};
const ta=V(1.19,-3.76,-3.24).normalize();
const rv=w=>{const a=Math.hypot(...w);return a<1e-9?new THREE.Quaternion():new THREE.Quaternion().setFromAxisAngle(V(...w).divideScalar(a),a)};
const fk=(P,W)=>{const p=P.map(q=>V(...q));let q=new THREE.Quaternion(),o=[p[0].clone()];for(let j=0;j<3;j++){q=q.clone().multiply(rv(W[j]));o.push(p[j+1].clone().sub(p[j]).applyQuaternion(q).add(o[j]))}return{o,q}};
const un=x=>({T:[[x[0],x[1],x[2]],ta.toArray().map(v=>v*x[3]),ta.toArray().map(v=>v*x[4])],I:[[0,x[6],x[5]],[0,0,x[7]],[0,0,x[8]]]});
export const ev=x=>{const W=un(x),t=fk(J.T,W.T),i=fk(J.I,W.I);const dt=t.o[3].clone().sub(t.o[2]).normalize(),di=i.o[3].clone().sub(i.o[2]).normalize();const nt=ta.clone().applyQuaternion(t.q).cross(dt).normalize(),ni=V(0,0,1).applyQuaternion(i.q).cross(di).normalize();const pt=t.o[2].clone().lerp(t.o[3],.62).addScaledVector(nt,.55),pi=i.o[2].clone().lerp(i.o[3],.62).addScaledVector(ni,.55);const d=pt.clone().sub(pi),L=d.length();d.divideScalar(L);return{W,pt,pi,d,L,nt,ni,dt,di}};
const rest=[0,0,0,.15,.15,.55,0,.5,.2];
export const solve=(tg,k=3,gap=2.35)=>{const cost=x=>{const e=ev(x);let c=3*(e.L-gap)**2+3*(1-e.ni.dot(e.d))+3*(1+e.nt.dot(e.d))+k*e.d.distanceToSquared(tg);const w=[1.2,1.2,1.2,.6,.6,.8,4,.8,1.2];x.forEach((v,j)=>c+=w[j]*(v-rest[j])**2);for(const j of[3,4,7,8])if(x[j]<-.05)c+=20*(x[j]+.05)**2;return c};let sd=1;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};let x=rest.slice(),b=cost(x),s=.3;for(let n=0;n<60000;n++){const y=x.map(v=>v+(R()-.5)*s*(R()<.4?1:0)),c=cost(y);if(c<b){b=c;x=y}if(n%6000===5999)s*=.6}return{b,x,e:ev(x)}};
