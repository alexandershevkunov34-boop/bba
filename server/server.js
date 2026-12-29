const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');
const server = http.createServer((req,res)=>{
 if(req.url==='/'||req.url==='/index.html'){
  res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
  fs.createReadStream(path.join(__dirname,'index.html')).pipe(res);
 }else{res.writeHead(200,{'content-type':'text/plain; charset=utf-8'});res.end('Night Shift server is running.');}
});
const wss = new WebSocket.Server({server});
const rooms = new Map();
const layouts = [
 {keyPos:{x:115,y:430},monster:{x:790,y:115},walls:[[250,24,18,180],[250,300,18,216],[500,24,18,150],[500,270,18,246],[700,24,18,180],[700,300,18,216]]},
 {keyPos:{x:300,y:80},monster:{x:770,y:430},walls:[[180,24,18,210],[180,330,18,186],[390,24,18,120],[390,250,18,266],[620,24,18,210],[620,330,18,186],[800,24,18,100]]},
 {keyPos:{x:550,y:450},monster:{x:800,y:90},walls:[[260,24,18,150],[260,260,18,256],[470,24,18,210],[470,320,18,196],[690,24,18,140],[690,250,18,266]]}
];
const makeState=()=>({house:1,key:false,keyPos:{...layouts[0].keyPos},monster:{...layouts[0].monster,alive:true},players:[{x:75,y:90,light:false},{x:75,y:145,light:false}],walls:layouts[0].walls,done:false});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const code=()=>Math.random().toString(36).slice(2,7).toUpperCase();
function send(ws,obj){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))}
function broadcast(room,obj){room.clients.forEach(c=>send(c,obj))}
function blocked(x,y,walls){return walls.some(([a,b,w,h])=>x+13>a&&x-13<a+w&&y+13>b&&y-13<b+h)}
function step(room){
 const s=room.state;if(!s||s.done||room.clients.length<2)return;
 room.clients.forEach((client,i)=>{
  const k=room.inputs[i]||{},p=s.players[i],v=2.5;
  let dx=(k.d?v:0)-(k.a?v:0),dy=(k.s?v:0)-(k.w?v:0);
  const nx=Math.max(38,Math.min(922,p.x+dx)),ny=Math.max(38,Math.min(502,p.y+dy));
  if(!blocked(nx,p.y,s.walls))p.x=nx;if(!blocked(p.x,ny,s.walls))p.y=ny;
  p.light=!!k.f;if(dx||dy){const d=Math.hypot(dx,dy);p.dx=dx/(d||1);p.dy=dy/(d||1)}
 });
 const m=s.monster;
 if(m.alive){
  for(const p of s.players){if(p.light&&dist(p,m)<155){const vx=m.x-p.x,vy=m.y-p.y;if(vx*(p.dx||0)+vy*(p.dy||0)>0)m.stun=(m.stun||0)+1}}
  if((m.stun||0)>70)m.alive=false;
  else{const p=s.players.slice().sort((a,b)=>dist(a,m)-dist(b,m))[0],d=dist(p,m);if(d>25){m.x+=(p.x-m.x)/d*.65;m.y+=(p.y-m.y)/d*.65}}
 }
 if(!s.key&&s.players.some(p=>dist(p,s.keyPos)<24))s.key=true;
 if(s.key&&s.players.every(p=>dist(p,{x:880,y:240})<48)){
  if(s.house===3)s.done=true;
  else{const n=layouts[s.house];s.house++;s.key=false;s.keyPos={...n.keyPos};s.monster={...n.monster,alive:true};s.walls=n.walls;s.players.forEach((p,i)=>{p.x=75;p.y=90+i*55;p.dx=1;p.dy=0})}
 }
 broadcast(room,{type:'state',state:s});
}
setInterval(()=>rooms.forEach(step),33);
wss.on('connection',ws=>{
 ws.on('message',raw=>{
  let m;try{m=JSON.parse(raw)}catch{return}
  if(m.type==='create'){
   const id=code(),room={id,clients:[ws],inputs:[{},{}],state:makeState()};rooms.set(id,room);ws.room=room;ws.slot=0;send(ws,{type:'created',code:id});
  }else if(m.type==='join'){
   const room=rooms.get(String(m.code||'').toUpperCase());
   if(!room||room.clients.length!==1){send(ws,{type:'error',message:'Комната не найдена или уже заполнена.'});return}
   room.clients.push(ws);ws.room=room;ws.slot=1;send(ws,{type:'joined',code:room.id});broadcast(room,{type:'start',state:room.state});
  }else if(m.type==='input'&&ws.room&&ws.slot!==undefined){ws.room.inputs[ws.slot]=m.keys||{}}
 });
 ws.on('close',()=>{const r=ws.room;if(r){r.clients=r.clients.filter(c=>c!==ws);broadcast(r,{type:'peer-left'});if(!r.clients.length)rooms.delete(r.id)}});
});
const port=process.env.PORT||3000;
server.listen(port,'0.0.0.0',()=>console.log(`Server listening on ${port}`));
