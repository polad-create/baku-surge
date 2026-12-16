import z from "node:zlib";
import {serve,connect} from "./rooms.mjs";
import http from "node:http";
import fs from "node:fs";
import crypto from "node:crypto";
import { WebSocketServer } from "ws";
import { OAuth2Client } from "google-auth-library";
import { create, step } from "./sim.mjs";
const client = new OAuth2Client(),
  audience = process.env.GOOGLE_CLIENT_ID || "733720371498-b285jarauatgc1snqmfejlbnkfrgetoj.apps.googleusercontent.com",
  sessions = new Map(),
  active = new Set(),
  queues = [[], [], [], [], [], []];
const origin=process.env.PUBLIC_ORIGIN||(process.env.RENDER_EXTERNAL_HOSTNAME?"https://"+process.env.RENDER_EXTERNAL_HOSTNAME:"http://localhost:8080");
const file=new URL("./Baku Surge.html", import.meta.url);
const zipped=fs.existsSync(file)?z.gzipSync(fs.readFileSync(file),{level:5}):Buffer.concat([0,1].map(i=>fs.readFileSync(new URL("./game"+i+".bin", import.meta.url))));
const html=Buffer.from(z.gunzipSync(zipped).toString().replace(/<\/body>|$/i,'<a href="/privacy" target="_blank" style="position:fixed;bottom:3px;left:5px;color:white;font:11px Arial;z-index:16">Privacy</a></body>'));
const page=z.gzipSync(html,{level:4});const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if(req.url==="/privacy"){
 res.setHeader("Content-Type","text/html; charset=utf-8");
 return res.end('<title>Baku Surge privacy</title><main style="max-width:640px;margin:8vh auto;font:18px/1.6 system-ui"><h1>Baku Surge privacy</h1><p>Solo play stores progress in this browser. Multiplayer uses Google to verify your identity. The server saves a hashed account identifier, creation date, racer name and optional profile photo. It does not save the Google ID token. A short-lived cookie opens the multiplayer connection.</p><p>Room members see your name, photo, driving and messages. Public rooms list the host name. Chat is relayed live without a server chat archive. Render hosts this service and processes connections. Profiles remain until deleted or hosting storage resets. You can replace the name or remove the picture on login. For account removal contact the developer using the support email on the Google consent screen.</p><a href="/">Back to Baku Surge</a></main>')
}
if(req.url==="/health")return res.end("ok"); if (req.url === "/") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Vary","Accept-Encoding");
    if(/\bgzip\b/.test(req.headers["accept-encoding"]||"")){res.setHeader("Content-Encoding","gzip");return res.end(page)}
    return res.end(html);
  }
  if (req.url === "/config") return res.end(audience);
  if (
    req.url != "/login" ||
    req.method !== "POST" ||
    req.headers.origin !== origin ||
    !audience ||
    req.headers["content-type"] !== "application/json"
  ) {
    res.writeHead(403);
    return res.end();
  }
  try {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 10000) throw Error();
    }
    const ticket = await client.verifyIdToken({
      idToken: JSON.parse(raw).token,
      audience,
    });
    const sub = ticket.getPayload().sub;
    if (!sub) throw Error();
    const uid = crypto.createHash("sha256").update(sub).digest("hex");
    fs.mkdirSync("accounts", { recursive: true });
    const path = "accounts/" + uid + ".json";
    if (!fs.existsSync(path))
      fs.writeFileSync(path, JSON.stringify({ created: Date.now() }));
    const sid = crypto.randomBytes(32).toString("hex");
    sessions.set(sid, uid);
    setTimeout(() => sessions.delete(sid), 60000).unref();
    res.setHeader(
      "Set-Cookie",
      "race=" +
        sid +
        "; HttpOnly; SameSite=Strict; Path=/race; Max-Age=60" +
        (origin.startsWith("https:") ? "; Secure" : ""),
    );
    res.end("ok");
  } catch {
    res.writeHead(401);
    res.end();
  }
});
const hub = new WebSocketServer({ noServer: true, maxPayload: 24576 });
server.on("upgrade", (req, socket, head) => {
  const sid = req.headers.cookie?.match(/(?:^|; *)race=([a-f0-9]+)/)?.[1],
    uid = sessions.get(sid);
  if (
    !uid ||
    active.has(uid) ||
    req.headers.origin !== origin ||
    !req.url.startsWith("/race?")
  )
    return socket.destroy();
  sessions.delete(sid);
  hub.handleUpgrade(req, socket, head, (ws) => {
    active.add(uid);
    const params = new URL(req.url, origin).searchParams,
      number = (key, max) =>
        Math.min(max, Math.max(0, Number(params.get(key)) | 0)),
      track = number("track", 7),
      q = queues[track];

    ws.on("error",()=>ws.terminate());
    ws.on("close",()=>active.delete(uid));
    let path="accounts/"+uid+".json",data=JSON.parse(fs.readFileSync(path,"utf8"));
    connect({ws,tier:number("tier",15),level:number("level",3),motor:number("motor",3),profile:data.profile},profile=>fs.writeFileSync(path,JSON.stringify({...data,profile})));
  });
});
serve();
server.listen(Number(process.env.PORT||8080),process.env.PORT?"0.0.0.0":"127.0.0.1",()=>console.log("Baku Surge",origin));
