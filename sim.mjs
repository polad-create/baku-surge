import {region,lakes,limit,bank} from "./regions.mjs";
export const routes = [
  [
    [0, 0],
    [0, -280],
    [280, -280],
    [280, 0],
    [140, 0],
    [140, 140],
    [0, 140],
  ],
  [
    [0, 0],
    [0, -140],
    [-280, -140],
    [-280, 140],
    [-140, 140],
    [-140, 280],
    [140, 280],
    [140, 0],
  ],
  [
    [0, 0],
    [0, -420],
    [420, -420],
    [420, -700],
    [840, -700],
    [840, 0],
    [420, 0],
    [420, 140],
    [0, 140],
  ],
  [
    [0, 0],
    [0, -140],
    [-420, -140],
    [-420, 560],
    [-840, 560],
    [-840, 840],
    [140, 840],
    [140, 280],
    [0, 280],
  ],
].map((a) =>
  a.flatMap(([x, z], i) => {
    let [u, v] = a[(i + 1) % a.length],
      n = Math.hypot(u - x, v - z) / 70;
    return Array.from({ length: n }, (_, j) => [
      x + ((u - x) * j) / n,
      z + ((v - z) * j) / n,
    ]);
  }),
);
for (let [i, j] of [0, 20, 13, 44].entries())
  routes[i] = routes[i].slice(j).concat(routes[i].slice(0, j));
// Curved, evenly spaced checkpoint samples in the open southeast bay.
const knots = [
  [420, 560],
  [420, 340],
  [530, 235],
  [766, 278],
  [908, 405],
  [788, 525],
  [655, 447],
  [556, 552],
  [691, 660],
  [867, 704],
  [876, 843],
  [674, 929],
  [462, 851],
  [420, 700],
];
const trace = [];
for (let i = 0; i < knots.length; i++) {
  const [a, b, c, d] = [-1, 0, 1, 2].map(
    (n) => knots[(i + n + knots.length) % knots.length],
  );
  for (let j = 0; j < 60; j++) {
    let t = j / 60;
    trace.push(
      b.map(
        (v, k) =>
          0.5 *
          (2 * v +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t +
            (3 * v - a[k] - 3 * c[k] + d[k]) * t * t * t),
      ),
    );
  }
}
let bay = [trace[0]];
for (let p of trace)
  if (Math.hypot(p[0] - bay.at(-1)[0], p[1] - bay.at(-1)[1]) > 59) bay.push(p);
if (Math.hypot(bay.at(-1)[0] - 420, bay.at(-1)[1] - 560) < 40) bay.pop();
routes.push(bay);
import {shore,seaRoute} from "./shore.mjs";
export const waterfront=m=>m===5||m===-2,seaItems=[],seaRamps=[[409,146,0],[409,9,0],[365,-223,0],[175,470,1],[-68,267,0],[122,394,1],[395,-532,1]];
routes.push(seaRoute,...lakes.map(l=>l.route));
seaRoute.forEach(([x,z],i)=>{
 const [X,Z]=seaRoute[(i+1)%seaRoute.length],u=(X-x)/61,v=(Z-z)/61;
 if(i%4===1)for(let r of [-10,0,10])seaItems.push([x+r*v,z-r*u,1]);
 else for(let r of [3,16,29])seaItems.push([x+r*u,z+r*v,0])
});
const obstacles=[];
for(let [x,z] of [[214,-203],[218,-229],[220,-254],[179,2],[177,29],[180,55],[326,150],[321,186],[315,222]])obstacles.push([[x-3,z-13],[x+3,z-13],[x+3,z+10],[x-3,z+10]]);
const edges=[...shore,...obstacles].flatMap(r=>r.map(([x,z],i)=>{
 let [u,v]=r[(i+1)%r.length],a=u-x,b=v-z;return {x,z,a,b,l:a*a+b*b||1,x0:Math.min(x,u)-5,x1:Math.max(x,u)+5,z0:Math.min(z,v)-5,z1:Math.max(z,v)+5};
}));
export function bankHit(x,z,r,fn){
 for(let e of edges){
  if(x<e.x0||x>e.x1||z<e.z0||z>e.z1)continue;
  let dx=x-e.x,dz=z-e.z,t=clamp((dx*e.a+dz*e.b)/e.l,0,1);
  dx-=t*e.a;dz-=t*e.b;
  let d=Math.hypot(dx,dz);
  if(d<r){if(!fn)return true;fn(dx/(d||1),dz/(d||1),r-d)}
 }
 return false
}

export const moorings = [
  [338, 478],
  [535, 362],
  [826, 393],
  [646, 534],
  [704, 798],
  [534, 724],
  [946, 602],
  [345, 826],
];

export const ramps = [],
  items = [],
  blocks = [];
for (let i = -7; i <= 7; i++)
  for (let j = -7; j <= 7; j++) {
    let x = i * 140,
      z = j * 140;
    if (i < 7 && j < 7 && !(i >= 2 && j >= 1) && !(j <= -4 && i < -2))
      blocks.push([x + 70, z + 70]);
    for (let k of [0, 1]) {
      if (k ? i == 7 : j == 7) continue;
      let side = (i + j) % 2 ? 11 : -11;
      ramps.push([x + (k ? 70 : side), z + (k ? side : 70), k]);
      for (let t of [32, 44, 56, 92])
        items.push([
          x + (k ? t : -side * 0.34),
          z + (k ? -side * 0.34 : t),
          t == 92 ? 1 : 0,
        ]);
    }
  }
bay.forEach(([x, z], i) => {
  let [a, b] = bay[(i + 1) % bay.length],
    dx = (a - x) / 60,
    dz = (b - z) / 60;
  if (i % 4 === 2) {
    for (let j of [-10, 0, 10]) items.push([x + j * dz, z - j * dx, 1]);
  } else for (let j of [0, 12, 24]) items.push([x + j * dx, z + j * dz, 0]);
});
function indexZones(items){ const zones=new Map();
items.forEach(([x, z, k], i) => {
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      let key = (Math.floor(x / 80) + a) * 100 + Math.floor(z / 80) + b;
      if (!zones.has(key)) zones.set(key, []);
      zones.get(key).push(i);
    }
});
return zones}
const lakeZones=lakes.map(l=>indexZones(l.loot));const oldZones=indexZones(items),newZones=indexZones(seaItems);
export const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  dist = (b, [x, z]) => Math.hypot(x - b.x, z - b.z);
export function wave(x, z, t) {
  return (
    0.19 * Math.sin(0.42 * x + 0.57 * z + 2.63 * t) +
    0.105 * Math.sin(0.94 * x - 0.32 * z + 3.12 * t) +
    0.055 * Math.sin(0.6 * x + 1.8 * z - 4.31 * t)
  );
}
export function create(mode, humans, tiers = [0], levels = [0]) {
  return {
    mode,
    traps: [],
    t: mode < 0 ? 0 : -3,
    boats: Array.from({ length: mode < 0 ? humans : Math.max(6,humans) }, (_, i) => ({
      x: region(mode)>=0&&mode<0?lakes[region(mode)].route[0][0]+(i%3-1)*9:mode===-2?404:mode < 0 ? 0 : routes[mode][0][0] + ((i % 3) - 1) * 9,
      z: region(mode)>=0&&mode<0?12*Math.floor(i/3):mode===-2?-128+i*12:(mode < 0 ? 0 : routes[mode][0][1] + 22) + 12 * Math.floor(i / 3),
      a: mode===-2?-1.57:0,
      y: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      roll: 0,
      pitch: 0,
      boost: 0,
      slow: 0,
      shield: 0,
      air: false,
      cool: 0,
      id: i,
      n: 1,
      coins: 0,
      item: 0,
      bot: i >= humans,
      motor:0,tier: tiers[i] || 0,
      level: levels[i] || 0,
      done: 0,
      msg: "",
      until: 0,
    })),
    taken: {},
    next: 35 + Math.random() * 95,
  };
}
export function step(s, inputs, d) {
  s.t += d;
  if (s.t < 0) {
    s.boats.forEach((b) => {
      if (!inputs[b.id]?.gas) {
        b.start = false;
        b.launch = false;
      } else if (!b.start) {
        b.start = true;
        b.launch = s.t > -0.65;
      }
    });
    return;
  }
  s.traps = s.traps.filter((p) => p.end > s.t);
  if (Math.floor(s.t * 60) % 60 === 0)
    for (let i in s.taken) if (s.taken[i] < s.t) delete s.taken[i];
  let ri=region(s.mode),lake=lakes[ri],real=waterfront(s.mode),zones=lake?lakeZones[ri]:real?newZones:oldZones;let path = routes[s.mode],
    t = s.t;
  for (let b of s.boats) {
    let { x, z, a, id } = b,
      key = inputs[id] || {},
      notice = (m) => {
        b.msg = m;
        b.until = t + 1.65;
      };
    if (b.done) continue;b.a+=(b.yawKick||0)*d;b.yawKick=(b.yawKick||0)*Math.exp(-4*d);
    if (b.launch && key.gas > 0 && t < 0.1) {
      b.boost = t + 1.8;
      b.launch = false;
      notice("PERFECT START");
    }
    if (key.reset && !path && t > b.cool) {
      b.delivery = null;
      b.x = b.id * 4;
      b.z = b.vx = b.vz = b.a = 0;
      if(lake){b.x=lake.route[0][0];b.z=b.id*5}if(real){b.x=404;b.z=-128+b.id*12;b.a=-1.57} b.cool=t+3;
      continue;
    }
    if (!path) {
      if (key.job && !b.jobPress) {
        if (b.delivery) {
          b.delivery = null;
          notice("DELIVERY CANCELLED");
        } else {
          let ix = clamp(Math.round(b.x / 140), -7, 7),
            iz = clamp(Math.round(b.z / 140), -7, 7);
          let way = [],
            dirX = ix > 2 ? -1 : ix < -2 ? 1 : Math.random() > 0.5 ? 1 : -1;
          let dirZ = iz > 2 ? -1 : iz < -2 ? 1 : Math.random() > 0.5 ? 1 : -1;
          if (Math.hypot(b.x - ix * 140, b.z - iz * 140) > 30)
            way.push([ix * 140, iz * 140]);
          for (let [dx, dz] of [
            [0, dirZ],
            [0, dirZ],
            [dirX, 0],
            [dirX, 0],
            [0, dirZ],
          ]) {
            ix += dx;
            iz += dz;
            way.push([ix * 140, iz * 140]);
          }
          if(real||lake){
 let seaRoute=lake?.route||routes[5];let n=seaRoute.reduce((j,p,i)=>dist(b,p)<dist(b,seaRoute[j])?i:j,0);
 way.splice(0,way.length,...Array.from({length:6},(_,i)=>seaRoute[(n+2*i)%seaRoute.length]))
}
b.delivery = { way, index: 0, end: t + 46 };
          notice("SPECIAL DELIVERY");
        }
      }
      b.jobPress = !!key.job;
      let task = b.delivery;
      if (task) {
        if (t >= task.end) {
          b.delivery = null;
          notice("TIME EXPIRED");
        } else if (dist(b, task.way[task.index]) < 23) {
          task.index++;
          if (task.index === task.way.length) {
            let prize = 25 + Math.floor(task.end - t);
            b.coins += prize;
            b.delivery = null;
            notice("DELIVERED   +" + prize);
          } else notice("ON ROUTE   " + task.index + " / " + task.way.length);
        }
      }
    }

    if (path) {
      let target = path[b.n % path.length];
      if (
        b.n % path.length === 0
          ? b.z <= target[1] &&
            Math.abs(b.x - target[0]) < 28 &&
            b.z > target[1] - 26
          : dist(b, target) < 29
      ) {
        b.n++;
        if (b.n > path.length * 2) {
          b.done = t;
          if (!s.trial)
            b.coins += 20 + 10 * s.boats.filter((o) => !o.done).length;
          continue;
        }
      }
      let [u, v] = path[b.n % path.length],
        prev = path[(b.n - 1) % path.length];
      let lane = b.bot ? (id - 3) * 3 + 1.1 * Math.sin(id + t * 0.56) : 0;
      let delta =
        Math.atan2(
          u - x + ((v - prev[1]) * lane) / 70,
          z - v + ((u - prev[0]) * lane) / 70,
        ) - a;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      if (b.bot) {
        let near = s.boats.filter(
          (o) => o !== b && !o.done && Math.hypot(x - o.x, z - o.z) < 45,
        );
        let tail = near.some(
          (o) => (o.x - x) * Math.sin(a) - (o.z - z) * Math.cos(a) < -3,
        );
        let straight = Math.abs(delta) < 0.29;
        let use = [
          false,
          straight && t > b.boost,
          near.length > 0 && t > b.shield,
          near.some((o) => o.shield < t),
          true,
          tail,
        ][b.item];
        let traffic = near.find((o) => {
          let X = o.x - x,
            Z = o.z - z,
            along = X * Math.sin(a) - Z * Math.cos(a);
          return (
            along > 3 &&
            along < 13 &&
            Math.abs(X * Math.cos(a) + Z * Math.sin(a)) < 3
          );
        });
        let avoid = traffic
          ? (traffic.x - x) * Math.cos(a) + (traffic.z - z) * Math.sin(a) > 0
            ? -0.33
            : 0.33
          : 0;
        let rate =
          [0.82, 0.94, 0.88, 0.92, 0.84, 0.98][id] +
          0.035 * Math.sin(0.29 * t + id);
        key = {
          turn: clamp(delta * 2.3 + avoid, -1, 1),
          gas: Math.abs(delta) > 1.25 ? -0.45 : rate,
          use: (use || b.reserve) && t > (b.lastUse || 0) + 1.45,
        };
        if (b.n !== b.lastPoint) {
          b.lastPoint = b.n;
          b.progressTime = t;
        }
        if (t - b.progressTime > 9) {
          key.reset = true;
          b.progressTime = t;
        }
      }

      if (key.reset && t > b.cool) {
        b.x = prev[0];
        b.z = prev[1];
        b.a = Math.atan2(u - b.x, b.z - v);
        b.vx = b.vz = 0;
        b.cool = t + 3;
        continue;
      }
    }
    let deploy = key.use && (!b.pressed || b.bot);
    b.pressed = !!key.use;
    if (deploy && b.item) {
      b.lastUse = t;
      if (b.item == 1) b.boost = Math.max(b.boost, t + 3 + b.level);
      if (b.item == 2) b.shield = t + 7 + 2 * b.level;
      if (b.item == 3) b.pulse = t;
      if (b.item == 3)
        for (let o of s.boats)
          if (o !== b && dist(o, [x, z]) < 65 && o.shield < t)
            o.slow = t + 2 + b.level * 0.6;
      if (b.item === 4) b.magnet = t + 9 + 2 * b.level;
      if (b.item === 5)
        s.traps.push({
          x: x - 6 * Math.sin(a),
          z: z + 6 * Math.cos(a),
          id,
          end: t + 14 + 3 * b.level,
        });
      notice(["", "TURBO", "SHIELD", "PULSE", "MAGNET", "WHIRLPOOL"][b.item]);
      b.item = b.reserve || 0;
      b.reserve = 0;
    }
    let speed = Math.hypot(b.vx, b.vz);
    b.rudder =
      (b.rudder || 0) +
      ((key.turn || 0) - (b.rudder || 0)) *
        (1 - Math.exp(-d * (b.bot?16:key.turn ? 5.4 : 7.2)));
    let turn = b.rudder;
    for (let p of s.traps)
      if (
        p.id !== id &&
        p.end > t &&
        b.shield < t &&
        Math.hypot(x - p.x, z - p.z) < 5
      ) {
        p.end = 0;
        b.slow = t + 2.4;
        b.a += 0.66;
        notice("WHIRLPOOL HIT");
      }
    let draft =
      speed > 12 &&
      s.boats.some((o) => {
        let dx = o.x - x,
          dz = o.z - z,
          l = dx * Math.sin(a) - dz * Math.cos(a);
        return (
          !o.done &&
          l > 6 &&
          l < 30 &&
          Math.abs(dx * Math.cos(a) + dz * Math.sin(a)) < 3.8 &&
          Math.cos(o.a - a) > 0.8
        );
      });
    b.draft = draft && b.boost < t ? (b.draft || 0) + d : 0;
    if (b.draft > 1.25) {
      b.boost = t + 1.8;
      b.draft = 0;
      notice("SLIPSTREAM");
    }
    let carve = key.slide && speed > 12 && !b.air && t > b.slow && key.gas > 0;
    if (carve && Math.abs(turn) > 0.28)
      b.charge = Math.min(1.2, (b.charge || 0) + d);
    else if (!carve || !key.turn) {
      if (
        !key.slide &&
        b.charge >= 0.43 &&
        !b.air &&
        speed > 11 &&
        t > b.slow
      ) {
        let strong = b.charge >= 0.95;
        b.boost = Math.max(b.boost, t + (strong ? 2.1 : 1.2));
        notice(strong ? "GOLD CARVE" : "CARVE BOOST");
      }
      b.charge = 0;
    }
    b.a +=
      turn *
      d *
      (carve ? 0.89 : 1) *
      (b.bot?1.05+Math.min(speed/12,1)*.72:.38+Math.min(speed/11,1)*1.16-Math.max(0,speed-24)*.012) *
      (b.air ? 0.36 : 1);
    let f = Math.sin(b.a),
      g = -Math.cos(b.a),
      v = f * b.vx + g * b.vz,
      w = -g * b.vx + f * b.vz;
    if (!b.air) {
      let power = b.slow > t ? 0.24 : b.boost > t ? 2.2 : 1;
      v +=
        d *
        ((key.gas < 0 && v < 0 ? -0.31 : key.gas || 0) *
          (b.hunter?65:18+1.97*b.tier+1.3*b.motor) *
          power -
          (v * Math.abs(v) * 0.015) / (power < 1 ? 2.6 : 1) -
          0.12 * v);
      w *= Math.exp(-d * (carve ? 1.38 : b.bot?4.7:3.5));
      let cap=(b.boost>t&&!b.hunter?Math.min(b.tier>=6?limit(b):158,limit(b)*1.23):limit(b))/3.6;let scale=Math.min(1,cap/(Math.hypot(v,w)||1));v*=scale;w*=scale;b.vx = f * v - g * w;
      b.vz = g * v + f * w;
    }
    if(lake){b.x=x+b.vx*d;b.z=z+b.vz*d;bank(b,ri)}else if(real){
 b.x=clamp(x+b.vx*d,-110,2000);b.z=clamp(z+b.vz*d,-1115,936);
 bankHit(b.x,b.z,3.25,(u,v,h)=>{
 let speed=Math.min(0,b.vx*u+b.vz*v);
 b.x+=h*u;b.z+=h*v;b.vx-=1.19*u*speed;b.vz-=1.19*v*speed;
 if(speed< -6&&t>(b.impact||0)+1){b.impact=t;notice("HULL IMPACT")}
 })
}else{
 b.x = clamp(x + b.vx * d, -1014, 1014);
    b.z = clamp(z + b.vz * d, -1014, 1014);
    for (let [u, r] of blocks) {
      let dx = b.x - u,
        dz = b.z - r;
      if (Math.max(Math.abs(dx), Math.abs(dz)) < 45) {
        if (Math.abs(dx) > Math.abs(dz)) {
          b.x = u + 45 * Math.sign(dx);
          b.vx *= -0.25;
        } else {
          b.z = r + 45 * Math.sign(dz);
          b.vz *= -0.25;
        }
      }
    }
    for (let [u, r] of moorings) {
      let dx = b.x - u,
        dz = b.z - r,
        l = Math.hypot(dx, dz);
      if (l < 13) {
        dx = l ? dx / l : 1;
        dz = l ? dz / l : 0;
        let inward = Math.min(0, b.vx * dx + b.vz * dz);
        b.x = u + 13 * dx;
        b.z = r + 13 * dz;
        b.vx -= 1.32 * dx * inward;
        b.vz -= 1.32 * dz * inward;
        if (inward < -5) {
          b.impact = t;
          notice("HULL IMPACT");
        }
      }
    }
    if (
      speed > 9 &&
      !b.air &&
      t > (b.impact || 0) + 1 &&
      blocks.some(
        ([u, r]) =>
          Math.abs(Math.max(Math.abs(u - b.x), Math.abs(r - b.z)) - 45) < 0.001,
      )
    ) {
      b.impact = t;
      notice("HULL IMPACT");
    }
    }
let h = (p, q) => wave(x + p * f - q * g, z + p * g + q * f, t),
      front = h(2, 0),
      back = h(-2, 0),
      surface = (front + back + h(0, 1) + h(0, -1)) / 4 + 0.004 * speed;
    if (b.air && key.slide && !b.tricked && b.vy < 3 && b.vy > -6) {
      b.tricked = t;
      notice("AIR SPIN");
    }
    if (!b.air && t > b.cool && speed > 9)
      for (let [u, r, k] of (lake?lake.jumps:real?seaRamps:ramps))
        if (Math.abs(x - u) < (k ? 3 : 4) && Math.abs(z - r) < (k ? 4 : 3)) {
          b.vy = 9;
          b.air = true;
          b.tricked = 0;
          b.boost = Math.max(t + 4, b.boost);
          b.cool = t + 2;
          notice("RAMP  /  +4s");
          if (!path && !b.stunt) {
            b.jumps = (b.jumps || 0) + 1;
            if (b.jumps == 3) {
              b.stunt = true;
              b.coins += 15;
              notice("STUNT BONUS   +15");
            }
          }
        }
    if (b.air) {
      b.vy -= 14 * d;
      if (b.y <= surface && b.vy < 0) {
        b.air = false;
        b.vy = -1;
        if (b.tricked) {
          b.boost += 1.5;
          if (!s.trial) b.coins += 2;
          notice(s.trial ? "SPIN LANDING" : "SPIN LANDING   +2");
        }
      }
    } else b.vy += d * (78 * (surface - b.y) - 10 * b.vy);
    b.y += d * b.vy;
    b.pitch +=
      ((b.air ? b.vy * 0.034 : (front - back) / 4 + speed * 0.002) - b.pitch) *
      d *
      7;
    b.roll +=
      ((h(0, 1) - h(0, -1)) * 0.4 - turn * speed * 0.009 - b.roll) * d * 6;
    if (!s.trial)
      (zones.get(Math.floor(x / 80) * 100 + Math.floor(z / 80)) || []).forEach(
        (i) => {
          let [u, r, k] = (lake?lake.loot:real?seaItems:items)[i];
          if (
            Math.abs(x - u) < 32 &&
            !(s.taken[i] > t) &&
            Math.hypot(x - u, z - r) < (!k && b.magnet > t ? 28 : 4.8)
          ) {
            if (b.hunter)return;if (k && !b.reserve) {
              let bag = path
                ? s.boats.filter((o) => o.n > b.n || o.done).length >= 3
                  ? [1, 1, 1, 3, 3, 4, 2]
                  : [1, 2, 3, 4, 5, 5]
                : s.boats.length > 1
                  ? [1, 2, 3, 4, 5]
                  : [1, 2, 4];
              let received = bag[Math.floor(Math.random() * bag.length)];
              if (!b.item) b.item = received;
              else b.reserve = received;
              s.taken[i] = t + 7;
              notice(
                ["", "TURBO", "SHIELD", "PULSE", "MAGNET", "WHIRLPOOL"][
                  received
                ],
              );
            }
            if (!k) {
              b.coins++;
              s.taken[i] = t + 24;
              b.chain = t < (b.chainEnd || 0) ? b.chain + 1 : 1;
              b.chainEnd = t + 4.4;
              if (b.chain % 10 === 0) {
                b.coins += 5;
                b.boost = Math.max(b.boost, t + 1.5);
                notice("COIN RUN   +5");
              } else if (b.until < t || b.msg.includes("COIN"))
                notice("+1  COIN");
            }
          }
        },
      );
    if (!path) {
      if (!s.noShark&&(t>s.next||(!s.shark&&b===s.boats[0]&&t>15&&Math.floor(t/60)!==Math.floor((t-d)/60)&&Math.random()<.02))) {
        let target = s.boats[Math.floor(Math.random() * s.boats.length)];
        s.shark = {
          target: target.id,
          x: target.x + Math.sin(target.a) * 54,
          z: target.z - Math.cos(target.a) * 54,
          end: t + 4,
        };
        if(real)for(let d=1;d<=54;d++){if(bankHit(target.x+Math.sin(target.a)*d,target.z-Math.cos(target.a)*d,2)){s.shark=null;break}}
        s.next = t + 55 + Math.random() * 135;
      }
      let q = s.shark;
      if (q && q.target === b.id) {
        if (q.a == null || dist(b, [q.x, q.z]) > 19)
          q.a = Math.atan2(x - q.x, q.z - z);
        q.x += Math.sin(q.a) * d * 19;
        q.z -= Math.cos(q.a) * d * 19;
        if(real&&bankHit(q.x,q.z,1.4))s.shark=null;else if (dist(b, [q.x, q.z]) < 4) {
          if (b.shield < t && !b.air) {
            b.slow = t + 3;
            b.vx *= 0.32;
            b.vz *= 0.32;
            notice("SHARK IMPACT");
          } else notice(b.air ? "SHARK JUMP" : "SHIELD BLOCK");
          s.shark = null;
        } else if (q.end < t) s.shark = null;
      }
    }
  }
  // Resolve the closest pair of fore and aft hull samples.
  for (let i = 0; i < s.boats.length; i++)
    for (let j = i + 1; j < s.boats.length; j++) {
      let a = s.boats[i],
        b = s.boats[j];
      if (
        a.done ||
        b.done ||
        Math.abs(a.y - b.y) > 1.6 ||
        Math.hypot(a.x - b.x, a.z - b.z) > 10
      )
        continue;
      let length = 3.3,
        nx = 0,
        nz = 0;
      for (let m of [-2.6, 0, 2.6])
        for (let n of [-2.6, 0, 2.6]) {
          let dx = b.x + n * Math.sin(b.a) - a.x - m * Math.sin(a.a),
            dz = b.z - n * Math.cos(b.a) - a.z + m * Math.cos(a.a),
            l = Math.hypot(dx, dz);
          if (l < length) {
            nx = l ? dx / l : 1;
            nz = l ? dz / l : 0;
            length = l;
          }
        }
      if (length >= 3.3) continue;
      let closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      for (let o of [a, b]) {
        let sign = o === a ? -1 : 1,
          impulse = Math.max(0, closing) * 0.57 * (o.shield > t ? 0.25 : 1);
        o.x += nx * sign * (3.3 - length) * 0.49;
        o.z += nz * sign * (3.3 - length) * 0.49;
        o.vx += nx * sign * impulse;
        o.vz += nz * sign * impulse;
        if(closing>2){let offset=(nx*Math.cos(o.a)+nz*Math.sin(o.a));o.yawKick=clamp((o.yawKick||0)+sign*offset*closing*.073,-1.65,1.65);o.vy+=Math.min(.95,closing*.04)}if (closing > 5 && t > (o.bump ?? -1) + 0.45) {
          o.bump = t;
          o.roll += sign * 0.14;
        }
      }
    }

 for(let b of s.boats){
 let max=b.hunter?205:b.tier<6&&b.boost>t?Math.min(158,limit(b)*1.23):limit(b);
 let scale=Math.min(1,max/(3.6*Math.hypot(b.vx,b.vz)||1));b.vx*=scale;b.vz*=scale
 }
}
