import {create,step,dist,routes} from "./sim.mjs";
import {randomBytes,randomInt} from "node:crypto";
export const rooms=new Map(), clients=new Set();
const send=(p,data)=>{if(p.ws.readyState===1&&p.ws.bufferedAmount<200000)p.ws.send(JSON.stringify(data))};
function list(p){send(p,{servers:[...rooms.values()].filter(r=>!r.private).map(r=>[r.code,r.players[0].name,r.players.length,r.phase])})}
function announce(r){for(let p of r.players)send(p,{meta:{code:r.code,host:r.players[0]===p,phase:r.phase,until:r.end?Math.ceil((r.end-Date.now())/1000):0,players:r.players.map(q=>[q.name,q.avatar,q.id,q.role]),map:r.map,game:r.game,variant:r.variant,winner:r.winner,role:p.role,votes:r.players.map(q=>q.vote)}})}
function phase(r,name,seconds=0){
 r.phase=name;r.end=seconds?Date.now()+seconds*1000:0;
 for(let p of r.players)p.vote=null;announce(r)
}
function setup(r,waiting=false){
 let race=!waiting&&r.game<2,duo=race&&r.game===1;
 let m=waiting?5:r.map;
 let count=duo?r.players.length/2:r.players.length;
 let state=r.state=create(race?m:m>=6?3-m:m===5?-2:-1,count);
 state.boats.length=count;state.noShark=true;state.arena=!race&&!waiting;
 r.players.forEach((p,i)=>{p.id=duo?i>>1:i;p.role=duo?(i%2?'Helm · A/D':'Throttle · W/S'):'';p.input={}});
 let hunter=randomInt(count);
 for(let b of state.boats){
  let p=r.players[b.id*(duo?2:1)];
  Object.assign(b,{tier:p.tier,motor:p.motor,level:p.level,name:r.players.filter(q=>q.id===b.id).map(q=>q.name).join(' + '),hp:100,score:0,team:b.id%2,bot:false});
  if(!race){
   let route=routes[m],at=waiting?null:route[Math.floor(b.id*route.length/count)];
   if(at){[b.x,b.z]=at;b.a=0;if(r.variant===2){let point=route[(b.team* Math.floor(route.length/2)+1+Math.floor(b.id/2))%route.length];[b.x,b.z]=point}}else {b.x=410+12*(b.id%5);b.z=-125+12*Math.floor(b.id/5)}
   if(!waiting&&r.game===2){b.hunter=b.id===hunter;b.item=b.hunter?0:2}
   if(!waiting&&r.game===3){b.war=true;b.item=2}
  }
  b.spawn=[b.x,b.z];
 }
 if(state.arena){state.bases=[routes[m][0],routes[m][Math.floor(routes[m].length/2)]];state.points=[0,0];state.orbs=[]}
}
function waitRoom(r){r.game=null;r.variant=null;r.winner='';setup(r,true);phase(r,'Marina')}
function pick(r,n){
 let counts=Array(n).fill(0);for(let p of r.players)if(Number.isInteger(p.vote)&&p.vote>=0&&p.vote<n)counts[p.vote]++;
 return counts.indexOf(Math.max(...counts))
}
function start(r){setup(r);phase(r,'Playing',r.game<2?600:180)}
function finish(r,name){r.winner=name;phase(r,'Results',10)}
export function advance(r){
 if(r.players.length<2)return waitRoom(r);
 switch(r.phase){
 case 'Countdown':return phase(r,'Map',15);
 case 'Map':r.map=pick(r,routes.length);return phase(r,'Mode',12);
 case 'Mode':r.game=pick(r,4);if(r.game===1&&r.players.length%2){r.players.forEach(p=>send(p,{info:'Duos needs an even roster. Vote again.'}));return phase(r,'Mode',12)}
 if(r.game===3)return phase(r,'Battle',10);return start(r);
 case 'Battle':r.variant=pick(r,3);return start(r);
 case 'Playing':return finish(r,r.game===2?'Survivors':winner(r));
 default:return waitRoom(r)
 }}
function winner(r){
 let s=r.state;
 if(r.variant){let [a,b]=s.points;return a===b?'Draw':a>b?'Blue team':'Red team'}
 return [...s.boats].sort((a,b)=>r.game===3?b.score-a.score:b.n-a.n)[0].name
}
function arena(r,inputs){
 let s=r.state,t=s.t,boats=s.boats,shark=boats.find(b=>b.hunter);
 for(let b of boats){
  let k=inputs[b.id]||{};
  if(b.out){if(!shark&&b.returnAt<t){b.out=false;b.done=0;b.hp=100;b.shield=t+3;[b.x,b.z]=b.spawn}continue}
  if(b.hunter){b.item=b.reserve=0;continue;}
  if(shark&&dist(b,[shark.x,shark.z])<7&&b.shield<t){b.out=true;b.done=t;b.vx=b.vz=0;shark.score++;continue}
  if(k.action&&t>(b.ability||0)){
   b.ability=t+9;b.pulse=t;
   if(shark){if(dist(b,[shark.x,shark.z])<65)shark.slow=t+3;b.boost=t+2}
   else {b.hp=Math.min(100,b.hp+30);b.shield=t+1.5}
  }
  if(!b.war)continue;
  if(k.fire&&t>(b.nextFire||0)){b.nextFire=t+.53;s.orbs.push({id:b.id,x:b.x,z:b.z,a:b.a,end:t+2.4})}
  if(r.variant===2){
   if(!b.flag&&!boats.some(o=>o.team===b.team&&o.flag)&&dist(b,s.bases[1-b.team])<18)b.flag=true;
   if(b.flag&&dist(b,s.bases[b.team])<18){b.flag=false;s.points[b.team]++;b.score++}
  }
 }
 if(shark){if(boats.every(b=>b.hunter||b.out))finish(r,shark.name);return}
 s.orbs=s.orbs.filter(o=>{
  if(t>o.end)return false;
  o.x+=1.8*Math.sin(o.a);o.z-=1.8*Math.cos(o.a);
  let a=boats[o.id],b=boats.find(b=>b!==a&&!b.out&&(!r.variant||a.team!==b.team)&&dist(b,[o.x,o.z])<5);
  if(!b)return true;
  if(t>b.shield){b.hp-=25;b.bump=t;if(b.hp<=0){b.out=true;b.done=t;b.returnAt=t+4;b.flag=false;b.vx=b.vz=0;a.score++;if(r.variant===1)s.points[a.team]++}}
  return false
 });
 if(Math.max(...s.points)>=(r.variant===2?3:12)||(!r.variant&&boats.some(b=>b.score>=8)))finish(r,winner(r))
}
export function tick(r){
 if(r.end&&Date.now()>=r.end)advance(r);
 if(r.phase==='Results')return;
 let s=r.state,inputs=[];
 for(let p of r.players){
 let k=p.input;
 if(p.role.startsWith('Helm')){inputs[p.id].turn=k.turn;inputs[p.id].slide=k.slide}
 else inputs[p.id]={...k,job:false,reset:s.arena?false:k.reset}
 }
 step(s,inputs,1/60);
 if(s.arena)arena(r,inputs);
 else if(r.phase==='Playing'&&s.boats.some(b=>b.done))finish(r,s.boats.find(b=>b.done).name);
}
export function connect(p,save){
 clients.add(p);p.name='';p.avatar='';p.input={};send(p,{profile:p.profile||{}});
 p.ws.on('message',raw=>{
 try{
 let k=JSON.parse(raw),r=p.room;
 if(!r){
 if(k.profile){let name=String(k.profile.name||'').trim().slice(0,18),avatar=String(k.profile.avatar||'');
 if(!name||avatar&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,18000}$/.test(avatar))return send(p,{info:'Check name or image size'});
 p.name=name;p.avatar=avatar;save({name,avatar});return list(p)}
 if(!p.name)return;
 if(k.browse)return list(p);
 if(k.create){let code=randomBytes(4).toString('hex').toUpperCase();r={code,private:k.create==='private',players:[],map:5};rooms.set(code,r)}
 else if(k.join)r=rooms.get(String(k.join).trim().toUpperCase());
 if(!r||r.players.length>=20||r.phase&&r.phase!=='Marina')return send(p,{info:'Room unavailable, full or already starting'});
 p.room=r;r.players.push(p);waitRoom(r);return
 }
 if(k.start&&p===r.players[0]&&r.phase==='Marina'&&r.players.length>=2)return phase(r,'Countdown',30);
 if(k.chat&&Date.now()>(p.lastChat||0)){p.lastChat=Date.now()+700;for(let q of r.players)send(q,{chat:p.name+' · '+String(k.chat).slice(0,160)});return}
 if(Number.isInteger(k.vote)&&['Mode','Map','Battle'].includes(r.phase)){p.vote=k.vote;return announce(r)}
 p.input={gas:Math.sign(+k.gas)||0,turn:Math.sign(+k.turn)||0,use:!!k.use,reset:!!k.reset,slide:!!k.slide,fire:!!k.fire,action:!!k.action}
 }catch{}
 });
 p.ws.on('close',()=>{clients.delete(p);let r=p.room;if(!r)return;r.players.splice(r.players.indexOf(p),1);if(!r.players.length)rooms.delete(r.code);else waitRoom(r)})
}
let n=0;
export function serve(){setInterval(()=>{n++;for(let r of rooms.values()){
 tick(r);if(n%60===0)announce(r);
 if(n%4===0)for(let p of r.players)send(p,{state:r.state,id:p.id})
}},1000/60)}
