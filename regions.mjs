export const destinations=['Göygöl','Şamaxı','Şuşa','Qarabağ','Qəbələ','Lənkəran'];
export function region(m){return m>=6?m-6:m<=-3?-m-3:-1}
export const knots=[108,114,120,126,131,136,140,143,147,151,155,159,163,168,173,179];
export const limit=b=>b.hunter?205:knots[b.tier]+2*(b.motor||0);
export function lake(i,a){return 395+49*Math.cos((i%3+2)*a+i)+32*Math.sin(5*a+i)+16*Math.cos(7*a)}
export const lakes=destinations.map((_,i)=>{
let route=[],loot=[],jumps=[];
for(let j=0;j<48;j++){
 let a=j*Math.PI/24,r=lake(i,a),x=r*Math.cos(a),z=-r*Math.sin(a);
 route.push([x,z]);if(j%12===0&&j)jumps.push([x,z,j===24?0:1]);
 for(let k=-1;k<=1;k++)loot.push([x+k*9*Math.cos(a),z-k*9*Math.sin(a),+(j%5===2)])
}
return {route,loot,jumps}
});
export function bank(b,i){
let a=Math.atan2(-b.z,b.x),r=Math.hypot(b.x,b.z),m=lake(i,a);
let d=Math.max(m-145,Math.min(m+155,r));
if(r!==d){b.x=d*Math.cos(a);b.z=-d*Math.sin(a);let v=(b.vx*Math.cos(a)-b.vz*Math.sin(a));if(v*(r-d)>0){b.vx-=1.2*v*Math.cos(a);b.vz+=1.2*v*Math.sin(a)}}
}
