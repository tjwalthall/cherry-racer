import {W,H,PLAYER_Z,MAX,TOP_SPEED,TURBO,TIME,FINISH,NIGHT_JUMP,jumpProgress,jumpArc,GAMEPAD,ZONES,clamp,lerp} from './config.js';
import {art,poly} from './art.js';
import {drawRoad,newWorld,zoneAt,segment} from './road.js';
import {ArcadeAudio} from './audio.js';
const $=id=>document.getElementById(id),canvas=$('game'),g=canvas.getContext('2d',{alpha:false}),overlay=$('overlay'),screen=$('screen'),cabinet=$('cabinet');
g.imageSmoothingEnabled=false;
const touchScreen=matchMedia('(pointer: coarse)');
let declinedPlayView=false;
const arcadeMode=new URLSearchParams(location.search).get('arcade')==='1';
cabinet.classList.toggle('arcade-mode',arcadeMode);
$('keep-portrait').onclick=()=>{cabinet.querySelector('.rotate-tip').hidden=true};
const audio=new ArcadeAudio(), key=new Set(), held=new Map();
// Keep the original storage key so existing scores and preferences survive the rename.
const store='cherry-farari-v1';
function read(name,fallback){try{return JSON.parse(localStorage.getItem(store+name))??fallback}catch{return fallback}}
function save(name,value){try{localStorage.setItem(store+name,JSON.stringify(value))}catch{}}
let board=read('scores',[]);if(!Array.isArray(board))board=[];
board=board.filter(r=>r&&/^[A-Z]{3}$/.test(r.name)&&Number.isFinite(r.score)).sort((a,b)=>b.score-a.score).slice(0,5);
let muted=!!read('mute',false),crt=!!read('crt',false),mode='title',s,previous=0,padPrev={},letters=[0,0,0],cursor=0,result,run=0;
const ROLL_IMPACT=1.16;
const ROLL_BOUNCE_END=1.50;
const ROLL_STOP=2.36;
const ROLL_SPARKS=['#fff2ad','#ffcc62','#ff883f','#df4b55'];
let flashReduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function settings(){audio.mute(muted);$('mute').textContent=muted?'SOUND OFF':'SOUND ON';$('mute').setAttribute('aria-pressed',muted);$('tube').textContent=crt?'CRT ON':'CRT OFF';$('tube').setAttribute('aria-pressed',crt);screen.classList.toggle('crt',crt)}
settings();
function fresh(seed){return {pos:0,x:0,v:0,vx:0,elapsed:0,left:TIME,score:0,combo:0,best:0,count:0,boost:0,hit:0,damaged:false,rollover:null,pan:0,zone:0,ann:0,fx:[],banner:0,msg:'',world:newWorld(seed),countdown:3.35,go:0,turn:0,jump:null,jumpCleared:false,throttleRun:0,skid:0,slide:0,smoke:[],smokeIn:0,curveWarning:false}}
const rank=()=>board[0]?.score||0, num=(v,n=7)=>String(Math.floor(v)).padStart(n,'0');
const ranking=()=>'<table aria-label="Local high scores"><thead><tr><th>RANK</th><th>TAG</th><th>SCORE</th></tr></thead><tbody>'+Array.from({length:5},(_,i)=>'<tr><td>0'+(i+1)+'</td><td>'+(board[i]?.name??'---')+'</td><td>'+num(board[i]?.score??0)+'</td></tr>').join('')+'</tbody></table>';
function action(name,fn){overlay.querySelector('[data-action="'+name+'"]')?.addEventListener('click',fn)}
function setMode(m){mode=m;if(m!=='title')audio.setMusic(m==='count'||m==='race');screen.classList.toggle('playing',m==='race');$('pause').hidden=!['count','race','pause'].includes(m);$('pause').textContent=m==='pause'?'RESUME':'PAUSE';clearTouch()}
async function playTitleMusic(){
 if(mode!=='title')return;
 await audio.setMusic(true);
 const prompt=overlay.querySelector('[data-action="music"]');
 if(mode==='title'&&prompt)prompt.hidden=muted||!audio.track.paused;
}
function title(){
 audio.resetTrack();
 setMode('title');s=fresh(5);
 overlay.innerHTML='<div class="title"><div class="eyebrow">C4 CHERRY COLA PRESENTS</div><h1>CHERRY <span>RACER</span></h1><p>Classic flavor with a new kick</p><button class="cta" data-action="start">Let&#39;s Roll <span aria-hidden="true">▶</span></button><button class="music-enable" data-action="music" hidden>ENABLE MUSIC</button><small>ENTER / START &nbsp; · &nbsp; TOP SCORE '+num(rank())+'</small><div class="title-rail"><span>01 COAST</span><span>02 CANYON</span><span>03 HILLS</span><span>04 CITY</span></div></div>';
 action('start',start);
 playTitleMusic();
}
function start(){
 const quickRestart=mode==='result'&&result.reason==='crash';
 audio.unlock();
 if(mode!=='title')audio.resetTrack();
 s=fresh((Date.now()&65535)+ ++run*91);
 if(quickRestart)s.countdown=1.05;
 setMode('count');
 overlay.innerHTML='';
 audio.effect('count');
 window.getSelection()?.removeAllRanges();
 if(!arcadeMode&&touchScreen.matches&&!declinedPlayView&&matchMedia('(orientation: landscape)').matches){
  if(!document.fullscreenElement&&!cabinet.classList.contains('play-view'))enterPlayView();
 }
}
function pause(){
 if(mode==='race'||mode==='count'){s.saved=mode;setMode('pause');overlay.innerHTML='<div class="panel"><div class="eyebrow">PIT STOP</div><h2>PAUSED</h2><p>PRESS ENTER OR START TO RESUME</p><div class="actions"><button class="cta" data-action="resume">RESUME</button><button data-action="restart">RESTART</button><button data-action="title">EXIT</button></div></div>';action('resume',pause);action('restart',start);action('title',title)}
 else if(mode==='pause'){setMode(s.saved);overlay.innerHTML=''}
}
function end(finished,reason=finished?'finish':'timeout'){
 if(finished){s.score+=2400+Math.floor(s.left*65);audio.effect('finish');spark(320,220,70,['#ff557b','#ffe3a5','#fb98e0','#79f4db'],200)}
 else if(reason==='timeout')audio.effect('hit');
 result={finished,reason,qualified:s.jumpCleared&&s.score>0&&(board.length<5||s.score>board[4].score),delay:finished?1.65:reason==='crash'?.3:.65};
 setMode('finish');
}
function scores(){
 const record=result.qualified&&s.score>rank();setMode('result');
 letters=[0,0,0];cursor=0;
 if(record)audio.effect('record');
 overlay.innerHTML='<div class="panel"><div class="eyebrow">'+(record?'NEW HIGH SCORE':result.finished?'COAST TO CITY':result.reason==='crash'?'CAR WRECKED':'TIME EXPIRED')+'</div><h2>'+(result.finished?'RUN COMPLETE':'GAME OVER')+'</h2><p>'+num(s.score)+' PTS &nbsp; / &nbsp; '+s.count+' CHERRIES &nbsp; / &nbsp; BEST ×'+Math.max(1,s.best)+'</p>'+
 (!s.jumpCleared?'<p>CLEAR NIGHTFALL JUMP TO POST A HIGH SCORE</p>':'')+
 (result.qualified?'<div>ENTER YOUR INITIALS</div><div class="initials"><input aria-label="Three-letter initials" autocomplete="off" autocapitalize="characters" maxlength="3" placeholder="AAA"><div id="slots"><button type="button" data-slot="0">A</button><button type="button" data-slot="1">A</button><button type="button" data-slot="2">A</button></div></div><p>TYPE OR USE ↑ ↓ TO CHANGE · ← → TO SELECT</p><button class="cta" data-action="save">SAVE SCORE</button>'+(result.reason==='crash'?' <button data-action="restart">RACE AGAIN</button>':''):ranking()+'<div class="actions"><button class="cta" data-action="restart">RACE AGAIN</button><button data-action="title">TITLE</button></div>')+'</div>';
 action('save',submit);action('restart',start);action('title',title);
 if(result.qualified){
  overlay.querySelectorAll('[data-slot]').forEach((el,i)=>el.addEventListener('click',()=>{cursor=i;changeLetter(1)}));
  refreshLetters();
  if(!arcadeMode&&matchMedia('(pointer: fine)').matches)overlay.querySelector('input').focus({preventScroll:true});
 }
}
function refreshLetters(){overlay.querySelectorAll('[data-slot]').forEach((el,i)=>{el.textContent=String.fromCharCode(65+letters[i]);el.setAttribute('aria-current',i===cursor);el.setAttribute('aria-label','Initial '+(i+1)+': '+el.textContent)})}
function changeLetter(n){letters[cursor]=(26+letters[cursor]+n)%26;refreshLetters()}
function submit(){
 if(mode!=='result'||!result.qualified)return;
 const typed=overlay.querySelector('input').value.toUpperCase().replace(/[^A-Z]/g,'');
 const name=Array.from({length:3},(_,i)=>typed[i]||String.fromCharCode(65+letters[i])).join('');
 board=[...board,{name,score:Math.floor(s.score)}].sort((a,b)=>b.score-a.score).slice(0,5);save('scores',board);result.qualified=false;scores();
}
const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake'};
function command(k){
 if(k==='select'){if(mode==='race'||mode==='count'||mode==='pause')pause();else if(mode==='result'&&result.qualified){cursor=(cursor+1)%3;refreshLetters()}else if(mode==='result')title();return}
 if(k==='start'){
  if(mode==='title')start();else if(mode==='pause')pause();else if(mode==='result'){if(result.qualified)submit();else start()}else if(mode==='race'||mode==='count')pause();return;
 }
 if(mode==='result'&&result.qualified){if(k==='left'||k==='right'){cursor=(cursor+(k==='left'?2:1))%3;refreshLetters()}else if(k==='gas'||k==='brake')changeLetter(k==='gas'?1:-1)}
}
window.addEventListener('click',playTitleMusic);
window.addEventListener('keydown',e=>{
 if(!e.repeat)playTitleMusic();
 if(e.target instanceof HTMLInputElement){if(e.code==='Enter'){e.preventDefault();submit()}return}
 if(mode==='result'&&result.qualified&&!arcadeMode&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[a-z]$/i.test(e.key)){
  const input=overlay.querySelector('input');
  e.preventDefault();
  if(!e.repeat&&input.value.length<3)input.value+=e.key.toUpperCase();
  input.focus({preventScroll:true});
  return;
 }
 if((e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement)return;
 const k=bindings[e.code],c=e.code;
 if(k||['Enter','Space','Escape','KeyP','KeyM','KeyC','KeyF','KeyR'].includes(c))e.preventDefault();
 if(k)key.add(k);
 if(e.repeat&&!(k&&mode==='result'))return;
 if(k)command(k);if(c==='Enter'||c==='Space')command('start');if(c==='Escape'||c==='KeyP')command('select');
 if(c==='KeyM')$('mute').click();if(c==='KeyC')$('tube').click();if(c==='KeyF')fullscreen();if(c==='KeyR'&&mode==='result'&&(!result.qualified||result.reason==='crash'))start();
});
window.addEventListener('keyup',e=>{if(bindings[e.code])key.delete(bindings[e.code])});
function lost(){key.clear();clearTouch();if(mode==='race'||mode==='count')pause()}
window.addEventListener('blur',lost);document.addEventListener('visibilitychange',()=>{if(document.hidden)lost()});
const touchButtons=[...document.querySelectorAll('[data-hold]')];
function showTouchState(){
 const active=new Set(held.values());
 for(const button of touchButtons)button.toggleAttribute('data-active',active.has(button.dataset.hold));
}
function clearTouch(){
 held.clear();
 showTouchState();
}
if(!arcadeMode){
 for(const group of document.querySelectorAll('.touch-group')){
  const buttons=[...group.querySelectorAll('[data-hold]')];
  function updatePointer(event){
   if(mode!=='race'||!held.has(event.pointerId))return;
   const button=buttons.find(button=>{
    const rect=button.getBoundingClientRect();
    return event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
   });
   held.set(event.pointerId,button?.dataset.hold);
   showTouchState();
  }
  group.addEventListener('pointerdown',event=>{
   if(mode!=='race'||event.pointerType==='mouse')return;
   event.preventDefault();
   group.setPointerCapture(event.pointerId);
   held.set(event.pointerId,undefined);
   updatePointer(event);
  });
  group.addEventListener('pointermove',updatePointer);
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
   group.addEventListener(type,event=>{
    held.delete(event.pointerId);
    showTouchState();
   });
  }
 }
 matchMedia('(orientation: portrait)').addEventListener('change',clearTouch);
}
$('mute').onclick=()=>{audio.unlock();muted=!muted;save('mute',muted);settings()};
$('tube').onclick=()=>{crt=!crt;save('crt',crt);settings()};
// Keep the browser out of held pedals and steering. Text fields in the
// score dialog can still receive normal editing and selection gestures.
for(const eventName of ['contextmenu','selectstart','dragstart']){
 screen.addEventListener(eventName,event=>{
  if(!event.target.closest('input,textarea,[contenteditable]'))event.preventDefault();
 });
}
function syncPlayView(){
 const active=document.fullscreenElement===cabinet||cabinet.classList.contains('play-view');
 const exitButton=$('exit-play-view');
 if(exitButton)exitButton.hidden=!active;
 $('full').setAttribute('aria-pressed',String(active));
}
async function enterPlayView(){
 if(cabinet.requestFullscreen&&document.fullscreenEnabled&&navigator.userActivation?.isActive){
  try{
   await cabinet.requestFullscreen();
   syncPlayView();
   return;
  }catch{}
 }
 if(touchScreen.matches&&!arcadeMode){
  cabinet.classList.add('play-view');
  syncPlayView();
 }
}
function exitPlayView(){
 declinedPlayView=true;
 clearTouch();
 cabinet.classList.remove('play-view');
 if(document.fullscreenElement===cabinet)document.exitFullscreen().catch(()=>{});
 syncPlayView();
}
function fullscreen(){
 if(document.fullscreenElement===cabinet||cabinet.classList.contains('play-view'))exitPlayView();
 else enterPlayView();
}
$('full').onclick=fullscreen;
$('exit-play-view')?.addEventListener('click',exitPlayView);
$('pause').onclick=pause;
$('full').hidden=!cabinet.requestFullscreen&&(!touchScreen.matches||arcadeMode);
document.addEventListener('fullscreenchange',syncPlayView);
function controls(){
 const pads=navigator.getGamepads?.()||[],p=Array.from(pads).find(Boolean), b=i=>!!p?.buttons[i]?.pressed;
 const a=p?.axes[GAMEPAD.axis]||0,axis=Math.abs(a)>GAMEPAD.deadzone?Math.sign(a)*(Math.abs(a)-GAMEPAD.deadzone)/(1-GAMEPAD.deadzone):0;
 const digital={left:b(GAMEPAD.left)||axis<-.58,right:b(GAMEPAD.right)||axis>.58,gas:b(GAMEPAD.up)||GAMEPAD.gas.some(b),brake:b(GAMEPAD.down)||GAMEPAD.brake.some(b),start:b(GAMEPAD.start),select:b(GAMEPAD.select)};
 for(const k of Object.keys(digital))if(digital[k]&&!padPrev[k])command(k);
 padPrev=digital;
 const touch=Array.from(held.values()),has=k=>key.has(k)||touch.includes(k);
 return {steer:clamp((has('right')||b(GAMEPAD.right)?1:0)-(has('left')||b(GAMEPAD.left)?1:0)+axis,-1,1),gas:has('gas')||digital.gas,brake:has('brake')||digital.brake};
}
function spark(x,y,n,colors,power=95){
 for(let i=0;i<n;i++){const ang=Math.random()*Math.PI*2,v=power*(.25+.75*Math.random()),life=.28+Math.random()*.63;s.fx.push({x,y,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v-45,life,total:life,c:colors[i%colors.length],w:2+(Math.random()*4|0)})}
}
const carX=()=>W/2+s.turn*14;
const carY=()=>H-53;
function shout(str){s.msg=str;s.banner=1.65}
const mult=()=>Math.min(8,1+Math.floor(s.combo/3));
function crash(fatal=false){
 if(mode!=='race'||(!fatal&&s.hit>0))return;
 if(fatal||s.damaged){
  s.damaged=true;
  s.rollover={age:0,entrySpeed:s.v,nextSpark:ROLL_BOUNCE_END,direction:s.x>.05?-1:s.x<-.05?1:Math.sign(s.vx)||1};
  s.boost=0;
  s.combo=0;
  s.banner=0;
  setMode('rollover');
  audio.effect('hit');
  spark(carX(),carY()+18,32,['#fff1aa','#ff855c','#bc466e'],170);
  return;
 }
 s.damaged=true;
 s.v*=.57;s.combo=0;s.boost=0;s.hit=1;s.left=Math.max(0,s.left-1.15);
 shout('CAR DAMAGED!');
 audio.effect('hit');
 spark(carX(),carY()+15,22,['#fff0a7','#ff5574','#ffab64']);
}
function blastTraffic(car, distance){
 const direction=Math.sign(car.x-s.x)||Math.sign(s.turn)||(car.x<0?-1:1);
 car.wreck={age:0,direction,carry:s.v};
 car.crashed=true;
 car.passed=true;
 car.z+=Math.max(0,430-distance);
 s.score+=500*mult();
 shout('TURBO TAKEDOWN!');
 audio.effect('blast');
 const impactX=carX()+clamp((car.x-s.x)*280,-84,84);
 const impactY=carY()-19;
 spark(impactX,impactY,48,['#fff5b6','#ffbd56','#ff6537','#e83b55'],233);
 spark(impactX,impactY,19,['#f79c58','#53404b','#29263b'],166);
}
function updateTireSmoke(dt,off){
 for(const puff of s.smoke){
  puff.life-=dt;
  puff.x+=puff.vx*dt;
  puff.y-=puff.rise*dt;
 }
 s.smoke=s.smoke.filter(puff=>puff.life>0);
 const scrubbing=s.v>MAX*.28&&(s.slide>.12||off);
 if(!scrubbing&&!s.damaged){
  s.smokeIn=0;
  return;
 }
 s.smokeIn-=dt;
 if(s.smokeIn>0)return;
 s.smokeIn=scrubbing?(off?.065:lerp(.065,.024,s.slide)):.13;
 const dust=['#dbb793','#edd3aa','#b88d7b'];
 const smoke=['#f4e9e9','#d9c9d6','#aca0b7'];
 const colors=scrubbing?(off?dust:smoke):['#96818d','#715e78','#4c3c59'];
 for(const side of scrubbing?[-1,1]:[0]){
  const life=.27+Math.random()*.21;
  s.smoke.push({
   x:carX()+side*51,
   y:carY()+(scrubbing?36:-9),
   vx:side*(11+Math.random()*18)+s.vx*26,
   rise:5+Math.random()*20,
   life,total:life,size:6+Math.random()*5,colors
  });
 }
}

function drawTireSmoke(){
 for(const puff of s.smoke){
  const progress=1-puff.life/puff.total;
  const radius=puff.size*(.55+progress*.85);
  const x=Math.round(puff.x),y=Math.round(puff.y);
  g.globalAlpha=(1-progress)*.77;
  poly(g,puff.colors[2],x-radius,y+2,x-radius*.75,y-radius*.58,x+radius*.45,y-radius*.76,x+radius,y-radius*.22,x+radius*.76,y+radius*.43,x-radius*.69,y+radius*.49);
  poly(g,puff.colors[1],x-radius*.83,y,x-radius*.53,y-radius*.66,x+radius*.03,y-radius*.81,x+radius*.65,y-radius*.46,x+radius*.76,y+radius*.08,x-radius*.45,y+radius*.25);
  g.fillStyle=puff.colors[0];
  g.fillRect(x-Math.round(radius*.44),y-Math.round(radius*.62),Math.max(2,Math.round(radius*.63)),Math.max(2,Math.round(radius*.33)));
 }
 g.globalAlpha=1;
}

function updateCommandoJeep(dt,previousPlayerZ,playerZ){
 const jeep=s.world.commandoJeep;
 if(jeep.dead||jeep.wreck)return;
 if(jeep.state==='waiting'){
  if(playerZ<jeep.z||s.v<MAX*.38)return;
  jeep.state='overtake';
  jeep.side=s.x>.02?-1:1;
  jeep.x=jeep.side*.80;
  jeep.z=playerZ-3300;
  shout('WHOA! CANMADOS!!');
 }

 if(jeep.state==='overtake'){
  // Overtake on the clearer side before committing to a fixed crossing.
  jeep.z+=Math.max(TURBO+1200,s.v+5200)*dt;
  const cutSpeed=clamp(s.v*.40,1900,5500);
  const paceSpeed=s.v*.87;
  const glanceTime=.29;
  const lead=clamp((s.v-cutSpeed)*.50+140,1300,4400)+(s.v-paceSpeed)*glanceTime;
  if(jeep.z-playerZ<lead)return;
  jeep.state='pace';
  jeep.paceLeft=glanceTime;
  jeep.paceSpeed=paceSpeed;
  jeep.cutSpeed=cutSpeed;
  jeep.cutX=clamp(s.x,-.71,.71);
  return;
 }

 if(jeep.state==='pace'){
  jeep.z+=jeep.paceSpeed*dt;
  jeep.paceLeft-=dt;
  if(jeep.paceLeft<=0){
   jeep.state='cut';
   jeep.cutAge=0;
  }
  return;
 }

 const before=jeep.z-previousPlayerZ;
 jeep.cutAge+=dt;
 jeep.z+=jeep.cutSpeed*dt;
 jeep.frame=jeep.cutAge<.11?0:jeep.cutAge<.29?1:2;
 const crossing=.50;
 const exitTime=1.20;
 if(jeep.cutAge<crossing){
  const t=clamp(jeep.cutAge/crossing,0,1);
  jeep.x=lerp(jeep.side*.80,jeep.cutX,t*t*(3-2*t));
 }else{
  const t=clamp((jeep.cutAge-crossing)/(exitTime-crossing),0,1);
  jeep.x=lerp(jeep.cutX,-jeep.side*2.85,t*(2-t));
 }
 const gap=jeep.z-playerZ;
 const overlapsDepth=Math.min(before,gap)<255&&Math.max(before,gap)>-215;
 if(!jeep.crashed&&!s.jump&&overlapsDepth&&Math.abs(jeep.x-s.x)<.43){
  if(s.boost>0)blastTraffic(jeep,gap);
  else{
   jeep.crashed=true;
   crash(true);
  }
 }
 if(jeep.cutAge>=exitTime&&!jeep.wreck)jeep.dead=true;
}

function launchJump(){
 const clears=s.boost>0&&s.v>=NIGHT_JUMP.minimumSpeed&&Math.abs(s.x)<1.04;
 s.jump={clears,speed:clears?s.v:Math.max(s.v,MAX*.32)};
 s.vx*=.4;
 s.slide=0;
 if(!clears){
  s.boost=0;
  s.throttleRun=0;
 }
 shout(clears?'CHERRY SKYWAY!':'LOW ROAD · SPEED LOST');
 audio.effect(clears?'boost':'skid');
}

function update(dt,c){
 if(mode==='title'){
  s.elapsed+=dt;s.pos=(s.pos+dt*3200)%92000;s.x=.23*Math.sin(s.elapsed*.49);s.turn=Math.sin(s.elapsed*.7)*.32;s.pan+=dt*10;return;
 }
 if(mode==='pause'||mode==='result')return;
 s.elapsed+=dt;
 for(const p of s.fx){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=170*dt}
 s.fx=s.fx.filter(p=>p.life>0);
 if(mode==='rollover'){
  updateRollover(dt);
  return;
 }
 if(mode==='finish'){
  updateTireSmoke(dt,false);
  if(result.finished){s.pos+=s.v*dt;s.v=Math.max(0,s.v-7200*dt);if(Math.random()<dt*9)spark(80+Math.random()*480,80+Math.random()*130,14,['#ffd891','#f94a7a','#7cf9d0'],110)}
  result.delay-=dt;if(result.delay<=0)scores();return;
 }
 if(mode==='count'){
  const old=Math.ceil(s.countdown-.35);s.countdown-=dt;
  if(Math.ceil(s.countdown-.35)!==old&&s.countdown>.35)audio.effect('count');
  if(s.countdown<=0){setMode('race');s.go=1;s.ann=2.5;audio.effect('go')}return;
 }
 s.go-=dt;s.left-=dt;s.banner-=dt;s.ann-=dt;s.hit-=dt;s.boost-=dt;s.skid-=dt;
 const ramp=NIGHT_JUMP;
 const old=s.pos+PLAYER_Z, off=Math.abs(s.x)>1.04;
 const powered=s.boost>0;
 const pct=s.v/MAX;
 const accelerating=c.gas&&!c.brake&&pct>.80&&!off;
 s.throttleRun=clamp(s.throttleRun+dt*(accelerating?.19:-.85),0,1);
 const speedLimit=powered?TURBO:lerp(MAX,TOP_SPEED,s.throttleRun);
 const speedRisk=Math.max(0,pct-.91)*(powered?.65:2.55);
 const curve=segment(old).curve;
 const curveLoad=Math.abs(curve)*speedRisk;
 // Keep ordinary steering quick. Holding full throttle opens up a faster,
 // less forgiving speed range, while turbo gives the tires extra grip.
 const cornerSlide=clamp((curveLoad-.48)/.63,0,1);
 const brakeSlide=c.brake?Math.abs(c.steer)*clamp((pct-.73)*.42,0,.22):0;
 const targetSlide=off?Math.max(.22,cornerSlide):Math.max(cornerSlide,brakeSlide);
 s.slide=lerp(s.slide,targetSlide,1-Math.exp(-dt*(targetSlide>s.slide?9:10)));
 s.turn=lerp(s.turn,c.steer,1-Math.exp(-12*dt));
 const steering=lerp(.60,2.06,clamp(pct*3.5,0,1))*lerp(1,.68,s.slide)*(off?.85:1);
 const outward=-curve*pct*pct*(powered?.16:.25)-Math.sign(curve)*cornerSlide*2.05;
 const response=lerp(12,5.6,s.slide);
 s.vx=lerp(s.vx,c.steer*steering+outward,1-Math.exp(-response*dt));
 s.x=clamp(s.x+s.vx*dt,-1.68,1.68);
 const gasAcceleration=powered?5300:3820;
 const drive=c.gas||powered;
 const accel=c.brake?-11600:!drive?-2360:s.v>speedLimit?-2500:Math.min(gasAcceleration,(speedLimit-s.v)/dt);
 const shoulderDrag=off&&s.v>MAX*.39?7200:0;
 s.v=clamp(s.v+(accel-shoulderDrag-s.slide*350)*dt,0,TURBO);
 if(s.hit>.6)s.v=Math.max(0,s.v-350*dt);
 if(s.jump){
  // The boost carries the car through the air. The lower road scrubs speed.
  if(!s.jump.clears)s.jump.speed=Math.max(MAX*.32,s.jump.speed-24500*dt);
  s.v=s.jump.speed;
  s.x=clamp(s.x,s.jump.clears?-.97:-.82,s.jump.clears?.97:.82);
 }
 s.pos+=s.v*dt;s.pan+=(curve*19*pct+s.turn*2)*dt;
 const now=s.pos+PLAYER_Z;
 if(old<ramp.lip&&now>=ramp.lip&&!s.jumpCleared)launchJump();
 const zone=zoneAt(now);if(zone!==s.zone){s.zone=zone;s.ann=2.7}
 const upcoming=Math.max(
  Math.abs(segment(now).curve),
  Math.abs(segment(now+s.v*.25).curve),
  Math.abs(segment(now+s.v*.52).curve)
 );
 s.curveWarning=!s.jump&&!powered&&upcoming*speedRisk>.60;
 const onShoulder=Math.abs(s.x)>1.04;
 if(s.jump)s.smoke=[];
 else updateTireSmoke(dt,onShoulder);
 if(!s.jump&&(onShoulder||s.slide>.23)&&s.v>MAX*.28&&s.skid<0){
  s.skid=.28;
  audio.effect('skid');
 }
 for(const o of s.world.pickups){
  if(o.dead||o.z<old-120||o.z>now+115||Math.abs(o.x-s.x)>(o.airborne?.32:.24))continue;
  if(o.airborne&&!s.jump?.clears)continue;
  o.dead=true;
  if(o.rampGate){
   for(const gate of s.world.pickups)if(gate.rampGate)gate.dead=true;
  }
  if(o.type==='can'){const repaired=s.damaged;s.damaged=false;s.v=Math.max(s.v,MAX*1.10);s.boost=3.75;s.score+=300;audio.effect('boost');shout(repaired?'REPAIRED! C4 TURBO!':'CHERRY OVERDRIVE!');spark(carX(),carY(),34,['#ffeb9c','#ff385f','#fb83dd'],148)}
  else{s.combo++;s.count++;s.best=Math.max(s.best,mult());s.score+=100*mult();audio.effect(s.combo%3===0?'combo':'cherry',mult());if(s.combo%3===0&&!s.jump)shout('CHERRY FEVER!');spark(carX(),carY()-(s.jump?104*jumpArc(now):0),9,['#ff4769','#ffe29d','#fff5d8'])}
 }
 for(const o of s.world.traffic){
  if(o.dead||(o.type==='commandoJeep'&&!o.wreck))continue;
  if(o.wreck){
   const wreck=o.wreck;
   wreck.age+=dt;
   if(wreck.ramp){
    if(wreck.age-dt<.30&&wreck.age>=.30&&Math.abs(o.z-now)<15500)audio.effect('blast');
    o.x+=wreck.direction*.13*dt;
    o.z=Math.min(ramp.landing-1500,o.z+wreck.carry*Math.max(.04,.88-wreck.age*.60)*dt);
    o.dead=wreck.age>=3.5;
    continue;
   }
   o.x+=wreck.direction*(3.4-wreck.age*1.3)*dt;
   o.z+=wreck.carry*Math.max(.2,.92-wreck.age*.65)*dt;
   o.dead=wreck.age>=1.05;
   continue;
  }
  if(o.passed&&o.z<old-3000)continue;
  if(o.rampDecoy&&now<ramp.lip-17800)continue;
  const prev=o.z;
  o.z+=o.v*dt;
  if(o.type!=='horse')o.x=o.base+Math.sin(s.elapsed*.66+o.phase)*(.045+zone*.025);
  if(prev<ramp.lip&&o.z>=ramp.lip){
   o.crashed=o.passed=true;
   o.wreck={age:0,direction:o.x<0?-1:1,carry:o.v,ramp:true};
   continue;
  }
  const gap=Math.abs(s.x-o.x), dz=o.z-now;
  if(!s.jump&&!o.crashed&&o.type==='horse'){
   o.kicking=s.boost<=0&&dz>-80&&dz<1800&&gap<.34&&s.v>o.v+180;
   if(o.kicking&&dz<540&&gap<.26){
    o.crashed=true;
    audio.effect('kick');
    crash(true);
    return;
   }
  }else if(!s.jump&&!o.crashed&&(s.hit<=0||s.boost>0)&&dz>-210&&dz<240&&gap<.29&&s.v>o.v+180){
   if(s.boost>0)blastTraffic(o,dz);
   else{
    o.crashed=true;
    crash();
    if(mode==='rollover')return;
   }
  }
  if(!o.passed&&prev>=old&&o.z<now){o.passed=true;if(!o.crashed){s.score+=60;if(gap>=.29&&gap<.49&&pct>.48){s.score+=230*mult();shout('CHERRY CLOSE!');audio.effect('near')}}}
 }
 if(s.jump&&now>=ramp.landing){
  s.jumpCleared=s.jump.clears;
  s.jump=null;
  if(s.jumpCleared){
   s.score+=1200;
   shout('JUMP CLEARED! +1200');
   audio.effect('combo',mult());
   spark(carX(),carY()+28,22,['#fff2ab','#ffab73','#ff6798'],128);
  }
 }
 updateCommandoJeep(dt,old,now);
 if(mode==='rollover')return;
 if(now>=FINISH)end(true);else if(s.left<=0){s.left=0;end(false)}
}
function text(msg,x,y,size=13,color='#ffead3',align='left'){
 g.textAlign=align;g.font='bold '+size+'px monospace';g.fillStyle='#200c29';g.fillText(msg,x+2,y+2);g.fillStyle=color;g.fillText(msg,x,y);
}
function rolloverPosition(roll){
 const flight=clamp(roll.age/ROLL_IMPACT,0,1);
 const bounce=clamp((roll.age-ROLL_IMPACT)/(ROLL_BOUNCE_END-ROLL_IMPACT),0,1);
 const slide=clamp((roll.age-ROLL_BOUNCE_END)/(ROLL_STOP-ROLL_BOUNCE_END),0,1);
 return {
  x:carX()+roll.direction*(46*flight+15*bounce+42*(1-(1-slide)**2)),
  ground:carY()+39,
  lift:Math.sin(Math.PI*flight)*73+Math.sin(Math.PI*bounce)*29,
  slide
 };
}

function updateRollover(dt){
 const roll=s.rollover;
 const previousAge=roll.age;
 roll.age=Math.min(ROLL_STOP,roll.age+dt);
 const {x,ground,slide}=rolloverPosition(roll);
 const previousSpeed=s.v;
 if(roll.age<ROLL_IMPACT){
  s.v=roll.entrySpeed*lerp(1,.69,roll.age/ROLL_IMPACT);
 }else if(roll.age<ROLL_BOUNCE_END){
  s.v=roll.entrySpeed*lerp(.69,.41,(roll.age-ROLL_IMPACT)/(ROLL_BOUNCE_END-ROLL_IMPACT));
 }else{
  s.v=roll.entrySpeed*.41*(1-slide)**1.5;
 }
 s.pos+=(previousSpeed+s.v)*.5*dt;
 s.x=clamp(s.x+roll.direction*.44*(1-slide)*dt,-1.68,1.68);
 updateTireSmoke(dt,false);

 if(previousAge<ROLL_IMPACT&&roll.age>=ROLL_IMPACT){
  audio.effect('blast');
  spark(x,ground-3,42,ROLL_SPARKS,188);
 }
 if(previousAge<ROLL_BOUNCE_END&&roll.age>=ROLL_BOUNCE_END){
  audio.effect('hit');
  spark(x,ground-3,24,ROLL_SPARKS,132);
 }
 if(roll.age>=roll.nextSpark&&slide<.98){
  roll.nextSpark=roll.age+.051;
  const speed=1-slide;
  for(let i=0;i<2+Math.ceil(speed*4);i++){
   const life=.19+Math.random()*.25;
   s.fx.push({
    x:x-roll.direction*(20+Math.random()*21),y:ground-2,
    vx:-roll.direction*(55+Math.random()*105)*(.5+speed),
    vy:-14-Math.random()*52,life,total:life,c:ROLL_SPARKS[i%ROLL_SPARKS.length],
    w:2+(Math.random()*3|0)
   });
  }
 }
 if(roll.age>=ROLL_STOP)end(false,'crash');
}

function drawWreckFire(age){
 const growth=clamp((age-ROLL_BOUNCE_END)/.19,0,1);
 for(const [x,base,size,phase] of [[28,-34,32,0],[-23,-13,22,2.4]]){
  const flicker=flashReduce?0:Math.sin(age*37+phase)*4;
  const height=(size+flicker)*growth;
  poly(g,'#d32e4f',x-9,base,x-7,base-height*.45,x-2,base-height*.35,x+flicker,base-height,x+5,base-height*.40,x+9,base-height*.53,x+10,base);
  poly(g,'#ff7534',x-6,base,x-3,base-height*.42,x+flicker*.7,base-height*.73,x+6,base-height*.32,x+7,base);
  poly(g,'#ffe195',x-3,base,x+flicker*.3,base-height*.43,x+4,base);
 }
}

function drawRollover(){
 const roll=s.rollover;
 const {age,direction}=roll;
 const {x,ground,lift}=rolloverPosition(roll);
 poly(g,'#150d2377',x-55,ground,x-43,ground-6,x+43,ground-6,x+55,ground,x+44,ground+3,x-44,ground+3);
 g.save();
 if(direction<0){
  g.translate(Math.round(x),0);
  g.scale(-1,1);
 }else g.translate(Math.round(x),0);
 if(age<ROLL_IMPACT){
  const progress=age/ROLL_IMPACT;
  const angle=progress*Math.PI*4.5;
  // Blend the authored rear, tilted, side and underbody poses with rotation.
  const poses=[
   {angle:0,image:art.player[0],center:34},
   {angle:Math.PI/4,image:art.playerRoll[0],center:57},
   {angle:Math.PI/2,image:art.playerRoll[1],center:65},
   {angle:Math.PI,image:art.playerRoll[2],center:39},
   {angle:1.5*Math.PI,image:art.playerRoll[1],center:65,mirror:true},
   {angle:2*Math.PI,image:art.player[0],center:34}
  ];
  const turn=angle%(2*Math.PI);
  const pose=poses.reduce((near,frame)=>Math.abs(turn-frame.angle)<Math.abs(turn-near.angle)?frame:near);
  g.translate(0,Math.round(ground-lift-lerp(34,65,progress)));
  g.rotate(pose.angle-turn);
  if(pose.mirror)g.scale(-1,1);
  g.drawImage(pose.image,-pose.image.width/2,pose.center-pose.image.height);
 }else{
  const side=art.playerRoll[1];
  g.translate(0,Math.round(ground-lift));
  if(age<ROLL_BOUNCE_END){
   const bounce=(age-ROLL_IMPACT)/(ROLL_BOUNCE_END-ROLL_IMPACT);
   g.rotate(.13*Math.sin(Math.PI*bounce));
  }
  g.drawImage(side,-side.width/2,-side.height);
  if(age>=ROLL_BOUNCE_END)drawWreckFire(age);
 }
 g.restore();
}
function car(){
 if(s.rollover){drawRollover();return;}
 const z=s.pos/100, cx=carX(), turbo=s.boost>0;
 let cy=carY()+Math.sin(z*1.26)*(s.v/MAX)*1.6;
 let pitch=0;
 if(s.jump?.clears){
  const t=jumpProgress(s.pos+PLAYER_Z);
  cy-=104*Math.sin(Math.PI*t);
  pitch=.17*(.5-t);
 }
 if(mode==='title'){cy-=9}
 const contact=carY()+39;
 if(!s.jump?.clears)poly(g,'#150d2399',cx-68,contact-2,cx-56,contact-7,cx+56,contact-7,cx+68,contact-2,cx+57,contact+3,cx-57,contact+3);
 if(turbo){
  for(let i=0;i<16;i++){
   const phase=((s.elapsed*(1.15+i%3*.37)+i*.183)%1), side=i%2?1:-1,x=W/2+side*(89+phase*(W*.51)+i%4*12),y=H*.47+phase*(H*.57)+i%4*3;
   poly(g,i%3===0?'#ffe8a4':'#fc5f87',x,y,x-side*(5+phase*14),y-6-phase*13,x+side*2,y-2);
  }
  g.globalAlpha=.60;
  poly(g,'#c3316b',cx-36,cy+19,cx+36,cy+19,cx+54,cy+56,cx-54,cy+56);
  g.globalAlpha=1;
 }
 g.save();g.translate(Math.round(cx),Math.round(cy));
 const r=s.hit>0?Math.sin(s.elapsed*28)*(.045+.075*Math.min(1,s.hit)):s.turn*.033+clamp(s.vx,-1.5,1.5)*s.slide*.075;
 if(r||pitch)g.rotate(r+pitch);
 const im=art.player[0];
 g.transform(1,0,-s.turn*.115,1,0,0);
 if(s.hit>0&&!flashReduce&&Math.floor(s.elapsed*18)%3===0)g.globalAlpha=.65;
 g.drawImage(im,-im.width/2,40-im.height);
 g.globalAlpha=1;
 if((key.has('brake')||s.braking)&&mode==='race'){
  g.fillStyle='#ff5334a8';
  g.fillRect(-54,2,24,5);
  g.fillRect(30,2,24,5);
  g.fillStyle='#ffc47e';
  for(const x of [-50,-38,33,45])g.fillRect(x,3,6,2);
 }
 if(turbo)for(const x of [-29,29]){
  const length=flashReduce?22:22+Math.sin(s.elapsed*52+x)*7+Math.cos(s.elapsed*37)*3;
  const tip=x-Math.sign(x)*4+s.turn*5;
  poly(g,'#f04a60',x-6,29,x+6,29,x+8,39,tip+3,36+length*.74,tip,36+length,x-5,39);
  poly(g,'#ff9e38',x-4,29,x+4,29,x+5,36,tip,34+length*.80,x-4,36);
  poly(g,'#fff2af',x-2,29,x+2,29,x+3,34,tip,33+length*.47,x-2,36);
  g.fillStyle='#ffbc62';
  g.fillRect(Math.round(tip-4),Math.round(32+length),2,2);
  g.fillRect(Math.round(tip+6),Math.round(27+length*.83),2,2);
 }
 g.restore();
}
function hud(){
 g.fillStyle='#180b24cc';g.fillRect(0,0,W,44);g.fillStyle='#ff7385';g.fillRect(0,43,W,1);
 text('SCORE',17,14,10,'#ff8ba6');text(num(s.score),17,33,18);
 text('BEST',148,14,10,'#ff8ba6');text(num(s.jumpCleared?Math.max(rank(),s.score):rank()),148,33,15);
 text('TIME',322,14,10,'#ffc084','center');text(num(Math.ceil(s.left),3),322,34,21,s.left<20?'#ff6c85':'#fff0cf','center');
 text('CHERRIES',472,14,10,'#ff8ba6','right');text(num(s.count,2)+' / ×'+mult(),472,33,17,'#ffe1af','right');
 text('MPH',623,14,10,'#ff8ba6','right');text(num(Math.round(s.v/MAX*188),3),623,34,21,s.boost>0?'#ff8ea8':'#ffe1af','right');
 const y=61,x=473;g.fillStyle='#220e2bbd';g.fillRect(x,y,151,28);
 text('ROUTE',x+7,y+11,8,'#ffa3b8');text('0'+(s.zone+1)+'/04',x+143,y+11,8,'#ffc386','right');
 const p=clamp((s.pos+PLAYER_Z)/FINISH,0,1);
 for(let i=0;i<4;i++){g.fillStyle=['#75e6d7','#ffb389','#b1d578','#e986cf'][i];g.globalAlpha=i<=s.zone?.94:.32;g.fillRect(x+7+i*34,y+17,30,3)}
 g.globalAlpha=1;g.fillStyle='#fff8de';g.fillRect(x+7+132*p,y+15,3,8);
 if(mode==='race'&&(s.curveWarning||s.slide>.18)){
  g.fillStyle='#240f2ad9';g.fillRect(473,92,151,19);
  const drifting=s.slide>.18&&Math.abs(s.x)<=1.04;
  const cue=Math.abs(s.x)>1.04?'OFF ROAD':drifting?'DRIFTING':'LIFT OR BRAKE';
  text(cue,548,105,10,drifting?'#ffe59e':'#ffad8c','center');
 }
 const rampDistance=NIGHT_JUMP.lip-(s.pos+PLAYER_Z);
 if(mode==='race'&&!s.jump&&rampDistance>=0&&rampDistance<24700){
  g.fillStyle='#290f2de8';g.fillRect(16,61,206,34);
  text('NIGHTFALL JUMP',24,75,12,'#ffe0ac');
  text(s.boost>0?'BOOST READY · STAY ON ROAD':'GRAB CHERRY COLA TO CLEAR',24,89,10,s.boost>0?'#8eeeda':'#ffc088');
 }else if(s.jump&&!s.jump.clears){
  g.fillStyle='#290f2de8';g.fillRect(16,61,206,34);
  text('LOW ROAD',24,75,12,'#ffe0ac');
  text('BOOST THE JUMP TO RANK',24,89,10,'#ffc088');
 }else if(s.ann>0){g.fillStyle='#180d25d9';g.fillRect(16,61,191,32);text('STAGE 0'+(s.zone+1),24,73,9,'#ffc287');text(ZONES[s.zone].name,24,88,15,'#fff0cd')}
 if(s.damaged&&mode==='race'){
  g.fillStyle='#351324e8';g.fillRect(16,119,159,20);
  text('DAMAGED · GRAB C4',24,133,10,'#ffb094');
 }
 if(s.boost>0){g.fillStyle='#210c24df';g.fillRect(237,309,166,26);text('C4 TURBO',320,320,10,'#ffe49e','center');g.fillStyle='#ff587e';g.fillRect(246,325,148*s.boost/3.75,3)}
 if(s.banner>0)text(s.msg,320,235,19,'#ffdc98','center');
 if(mode==='count'||s.go>0){text(mode==='count'?Math.max(1,Math.ceil(s.countdown-.35)):'GO!',320,190,63,mode==='count'?'#fff0b6':'#ff648a','center');if(mode==='count')text('GET READY',320,214,14,'#ff9ab2','center')}
 if(mode==='finish'&&result.finished)text('FINISH!',320,190,53,'#ffe0a5','center');
}
function frame(t){
 const dt=Math.min(.04,(t-(previous||t))/1000);previous=t;
 const c=controls();s.braking=c.brake;update(dt,c);
 drawRoad(g,s);drawTireSmoke();car();
 for(const p of s.fx){g.globalAlpha=clamp(p.life/p.total,0,1);g.fillStyle=p.c;g.fillRect(Math.round(p.x),Math.round(p.y),p.w,p.w)}g.globalAlpha=1;
 if(mode!=='title')hud();
 audio.tick(mode==='race'||mode==='count',s.v/MAX,Math.max(0,s.boost),mode==='pause');
 requestAnimationFrame(frame);
}
title();requestAnimationFrame(frame);
