import {W,H,SEG,ROAD,CAM,DEPTH,PLAYER_Z,DRAW,FINISH,NIGHT_JUMP,jumpArc,lowRoadDrop,ZONES,BILLBOARD_LINES,rng,lerp,clamp} from './config.js';
import {art,landscape,poly} from './art.js';
export const zoneAt=z=>clamp(Math.floor(z/(FINISH/4)),0,3);
const layouts=ZONES.map((_,i)=>landscape(i)), night=landscape(3,true);
const darken=['#39404d','#424754'], pink=['#ee526f','#ffedce'];
const route=[],props=[],pickups=[],cars=[];
const ramp=NIGHT_JUMP;
const a=rng(48094), lane=()=>[-.59,0,.59][a()*3|0];
const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));
for(let i=0;i<FINISH/SEG+DRAW+20;i++){
 const z=i*SEG, k=zoneAt(z), t=i/55, entry=ease(i/105);
 const naturalCurve=entry*ZONES[k].curve*(.99*Math.sin(t)+.62*Math.sin(t*1.71+.2)+.37*Math.sin(t*.53-1.1));
 const naturalHeight=entry*(950*Math.sin(i/89)+550*Math.sin(i/43)+320*Math.sin(i/22));
 const rampBlend=ease((z-ramp.start+11000)/10400)*(1-ease((z-ramp.landing-4200)/10400));
 const incline=clamp((z-ramp.start)/(ramp.lip-ramp.start),0,1);
 const deck=460+1700*incline**2-760*ease((z-ramp.lip)/(ramp.landing-ramp.lip));
 const curve=naturalCurve*(1-rampBlend);
 const y=lerp(naturalHeight,deck,rampBlend);
 route.push({z,k,curve,y});
}
// Repeat the same campaign on clear shoulders, including the start and midpoint.
const billboards=[.008,.069,.144,.218,.29,.365,.442,.5,.574,.65,.725,.80,.896,.95].map((fraction,index)=>{
 const z=Math.round(FINISH*fraction/SEG)*SEG;
 const approach=route[Math.round((z-4200)/SEG)].curve;
 const side=index===0?1:Math.abs(approach)>.15?-Math.sign(approach):(index%2?-1:1);
 return {z,x:side*1.21,type:'billboard',size:3950};
});

// The cameo enters from behind when the player reaches the midpoint.
const jeepStart={z:FINISH*.495,x:0,type:'commandoJeep',size:1220,state:'waiting',frame:0};

function addShoulderProp(z,x,type,size){
 // Keep roadside scenery out of the sightline to each sign.
 const blocksBillboard=billboards.some(sign=>Math.sign(sign.x)===Math.sign(x)&&z>sign.z-8300&&z<sign.z+1700);
 if(!blocksBillboard&&(z<ramp.start-8500||z>ramp.landing+5300))props.push({z,x,type,size});
}

for(let i=8;i<FINISH/SEG-6;i++){
 const z=i*SEG,k=zoneAt(z),a1=a(),a2=a();
 if(i%(k===3?11:9)===0){
  const side=i%2?1:-1;
  addShoulderProp(z,side*(1.25+a1*.46),ZONES[k].prop,[1600,1150,1850,850][k]);
  if(a2>.26)addShoulderProp(z,-side*(1.33+a2*.55),ZONES[k].prop,[1550,1050,1650,850][k]);
 }
}
props.push(
 {z:ramp.start-3800,x:1.20,type:'jumpSign',size:3810},
 {z:ramp.start-730,x:-1.20,type:'jumpSign',size:3550}
);
props.push({z:FINISH,x:0,type:'finish',size:3760});
for(let z=7300,iCan=0;z<FINISH-6800;iCan++){
 const k=zoneAt(z),x=lane(), n=3+(a()*3|0);
 for(let j=0;j<n;j++){
  const cherryZ=z+j*1130;
  if(cherryZ<ramp.approach-3200||cherryZ>ramp.landing+2500)pickups.push({z:cherryZ,x,type:'cherry',size:370});
 }
 if(iCan===0||a()<.34){
  const canZ=z+n*1130+300, canX=a()<.52?x:lane();
  if(canZ<ramp.approach-3200||canZ>ramp.landing+2500)pickups.push({z:canZ,x:canX,type:'can',size:350});
 }
 z+=n*1130+4600+a()*3500-k*530;
}
// Leave just one can in each lane so lining one up still takes aim.
for(const x of [-.56,0,.56]){
 pickups.push({z:ramp.cans,x,type:'can',size:460,rampGate:true});
}
for(let i=1;i<=11;i++){
 const z=lerp(ramp.lip,ramp.landing,i/12);
 pickups.push({z,x:.35*Math.sin(i/12*Math.PI*2),type:'cherry',size:440,airborne:true});
}
const rampTraffic=[
 {z:ramp.lip-7800,x:-.63,frame:0,v:4700},
 {z:ramp.lip-6000,x:.66,frame:2,v:4750},
 {z:ramp.lip-4450,x:.43,frame:1,v:5150}
].map(car=>({...car,base:car.x,type:'traffic',size:870,phase:0,rampDecoy:true}));
for(let z=14400;z<FINISH-16000;){
 const k=zoneAt(z);
 const car={z,x:lane(),type:'traffic',frame:a()*4|0,size:870,v:2850+a()*2750+k*160,phase:a()*6.28};
 if(z<ramp.approach-33000||z>ramp.landing+1700)cars.push(car);
 z+=8100+a()*11600-k*1050;
}
function raceBillboards(random){
 const allLines=BILLBOARD_LINES.map((_,index)=>index);
 let deck=[];
 let previous=-1;
 return billboards.map(sign=>{
  if(deck.length===0){
   deck=allLines.slice();
   for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
   }
   // A new shuffle should not repeat the sign the driver just passed.
   const last=deck.length-1;
   if(deck[last]===previous){
    const swap=Math.floor(random()*last);
    [deck[last],deck[swap]]=[deck[swap],deck[last]];
   }
  }
  previous=deck.pop();
  return {...sign,frame:previous*2+Number(sign.x>0)};
 });
}

export function newWorld(seed){
 const b=rng(seed);
 const traffic=cars.map(o=>({...o,base:o.x,z:o.z+b()*3600}));
 if(b()<.32){const x=laneFor(b());traffic.push({z:FINISH*.32+b()*21000,x,base:x,type:'horse',size:600,v:1950,phase:0})}
 const commandoJeep={...jeepStart};
 return {commandoJeep,props:[...props,...raceBillboards(b)],pickups:pickups.map(o=>({...o})),traffic:[...traffic,commandoJeep,...rampTraffic.map(car=>({...car}))].sort((l,r)=>l.z-r.z)};
}
const laneFor=r=>[-.55,0,.55][Math.min(2,Math.floor(r*3))];
export const segment=z=>route[clamp(Math.floor(z/SEG),0,route.length-1)];
function heightAt(z){const p=segment(z);return lerp(p.y,segment(z+SEG).y,clamp((z-p.z)/SEG,0,1))}
function tile(g,c,x,y){const w=c.width;let j=((Math.floor(x)%w)+w)%w;g.drawImage(c,j,0,Math.min(c.width-j,W),c.height,0,y,Math.min(c.width-j,W),c.height);if(c.width-j<W)g.drawImage(c,0,0,W-(c.width-j),c.height,c.width-j,y,W-(c.width-j),c.height)}
function backdrop(g,s){
 const z=s.pos+PLAYER_Z,k=zoneAt(z);
 const q=z/(FINISH/4), f=q-Math.floor(q);
 const l=layouts[k];
 const incline=clamp((heightAt(z+9000)-heightAt(z))/75,-30,30);
 const y=74+Math.round(incline);
 const paint=(a)=>{g.drawImage(a.sky,0,0);tile(g,a.far,s.pan*.35,y);tile(g,a.near,s.pan*.86,y+14)};
 paint(l);
 if(k<3&&f>.92){g.globalAlpha=ease((f-.92)/.08);paint(layouts[k+1]);g.globalAlpha=1}
 if(k===3&&f>.22){g.globalAlpha=ease((f-.22)/.27);paint(night);g.globalAlpha=1}
}
const quad=(g,c,p,q,w=1,offset=0)=>poly(g,c,p.x+p.w*(offset-w),p.y,q.x+q.w*(offset-w),q.y,q.x+q.w*(offset+w),q.y,p.x+p.w*(offset+w),p.y);
export function drawRoad(g,s){
 backdrop(g,s);
 const playerZ=s.pos+PLAYER_Z;
 const onLowRoad=s.jump&&!s.jump.clears;
 const jumpLift=s.jump?.clears?jumpArc(playerZ)*1200:onLowRoad?-lowRoadDrop(playerZ):0;
 const base=segment(s.pos), pc=(s.pos-base.z)/SEG, cy=heightAt(playerZ)+CAM+jumpLift;
 const points=[],x0=s.x*ROAD;
 let bend=0,dx=-(base.curve)*pc;
 for(let i=0;i<=DRAW;i++){
  const p=segment(base.z+i*SEG),d=p.z-s.pos;
  const scale=DEPTH/Math.max(1,d);
  const deckY=p.y-(onLowRoad?lowRoadDrop(p.z):0);
  points.push({x:W/2+scale*(bend-x0)*W/2,y:H*.45-scale*(deckY-cy)*H/2,w:scale*ROAD*W/2,scale,d,clip:H});
  bend+=dx;dx+=p.curve;
 }
 let clip=H;
 for(let i=0;i<DRAW;i++){
  const p=points[i],q=points[i+1],r=segment(base.z+i*SEG);p.clip=clip;
  if(p.d<45||q.y>=clip||q.y>=p.y)continue;
  const z=ZONES[r.k], band=(Math.floor(r.z/SEG/4)&1);
  const top=Math.max(0,Math.round(q.y)),bottom=Math.min(clip,Math.round(p.y));
  if(bottom>top){
   g.save();g.beginPath();g.rect(0,top,W,bottom-top);g.clip();
   g.fillStyle=z.land[band];g.fillRect(0,top,W,bottom-top);
   const gap=r.z>=ramp.lip&&r.z<ramp.landing;
   const launch=r.z>=ramp.start&&r.z<ramp.lip;
   const landing=r.z>=ramp.landing&&r.z<ramp.landing+2700;
   if(gap){
    // The missing road spans the full lane width. The colored rails stay on the edges.
    quad(g,'#2e1c3b',p,q,1.2);
    quad(g,band?'#160f25':'#1a112b',p,q,.97);
    quad(g,'#684365',p,q,.018,-1.10);
    quad(g,'#684365',p,q,.018,1.10);
    if(onLowRoad){
     quad(g,'#ad755e',p,q,.91);
     quad(g,band?'#40303e':'#493745',p,q,.88);
     if(band)quad(g,'#ba8b76',p,q,.013);
    }
   }else{
    quad(g,landing?'#6be6d7':launch?'#ff9b68':pink[band],p,q,1.08);
    quad(g,z.edge,p,q,1.012);
    quad(g,launch?(band?'#593452':'#4e2948'):darken[band],p,q,.982);
    if(r.k===3){quad(g,'#ac71a1',p,q,.013,-.954);quad(g,'#ac71a1',p,q,.013,.954)}
    if(band){quad(g,'#f2d8b3',p,q,.012,-1/3);quad(g,'#f2d8b3',p,q,.012,1/3)}
    if(launch&&Math.floor((r.z-ramp.start)/SEG)%12<2){
     for(let j=0;j<8;j++)if(j%2===band)quad(g,'#ffca73',p,q,1/8,(j+.5)/4-1);
    }
    if((r.z>=ramp.lip-360&&r.z<ramp.lip)||(landing&&r.z<ramp.landing+360)){
     quad(g,landing?'#8ff2e1':'#ff9b5f',p,q,1);
     for(let j=0;j<10;j++)if(j%2===0)quad(g,'#31162c',p,q,.1,(j+.5)/5-1);
    }
   }
   if(Math.abs(r.z-FINISH)<SEG*3)for(let j=0;j<12;j++)if((j+Math.round((r.z-FINISH)/SEG))%2===0)quad(g,'#fff0d9',p,q,1/12,(j+.5)/6-1);
   g.restore();
  }
  clip=Math.min(clip,Math.round(q.y));
 }
 const far=s.pos+SEG*(DRAW-1);
 const visible=[...s.world.props.filter(o=>o.z>s.pos+350&&o.z<far),...s.world.pickups.filter(o=>!o.dead&&o.z>s.pos+430&&o.z<far),...s.world.traffic.filter(o=>!o.dead&&o.state!=='waiting'&&o.z>s.pos+400&&o.z<far)].sort((a,b)=>b.z-a.z);
 for(const o of visible){
  const i=Math.floor((o.z-base.z)/SEG), p=points[i],q=points[i+1];if(!q)continue;
  const t=(o.z-base.z-i*SEG)/SEG, d=o.z-s.pos,scale=DEPTH/d;
  const px=W/2+scale*(lerp((p.x-W/2)/p.scale,(q.x-W/2)/q.scale,t)+o.x*ROAD*W/2);
  let py=H*.45+scale*(cy-heightAt(o.z))*H/2;
  let w=Math.min(720,o.size*scale*W/2);
  const horse=o.type==='horse';
  const stride=horse?(s.elapsed*2.65+o.phase)%1:0;
  // Extended hind legs alternate between the two suspension beats.
  const gallopPose=stride<.28?0:stride<.49?1:stride<.76?2:1;
  const horseFrames=art.horse;
  const frame=horse?(o.kicking?horseFrames.length-1:gallopPose):o.frame||0;
  const im=art[o.type][frame]||art[o.type][0];
  const h=w*im.height/im.width;
  if(o.type==='cherry'||o.type==='can'){py-=h*(.24+.12*Math.sin(s.elapsed*7+o.z*.002));g.globalAlpha=.88+.12*Math.sin(s.elapsed*7+o.z*.002)}
  if(o.type==='finish')py-=w*.23;
  if(horse&&!o.kicking)py-=Math.sin(stride*2*Math.PI)**2*h*.055;
  if(o.airborne)py-=scale*H/2*(200+1750*jumpArc(o.z));
  const wreck=o.wreck;
  if(wreck?.ramp)py+=scale*H/2*Math.min(1650,Math.pow(wreck.age,1.5)*1500);
  else if(wreck)py-=Math.sin(Math.min(1,wreck.age/.8)*Math.PI)*w*.58;
  const spriteClip=wreck?.ramp?H:p.clip;
  if(w>=2&&px+w*.65>0&&px-w*.65<W&&py-h<spriteClip){
   const sx=Math.round(px-w/2),sy=Math.round(py-h);w=Math.round(w);
   g.save();g.beginPath();g.rect(0,0,W,spriteClip);g.clip();
   if(wreck){
    g.translate(Math.round(px),Math.round(py-h*.5));
    g.rotate(wreck.direction*wreck.age*4.5);
    g.filter=wreck.ramp&&wreck.age<.30?'none':'brightness(.58) sepia(.45)';
    g.drawImage(im,-w/2,-h/2,w,h);
    g.filter='none';
    const pulse=.76+.18*Math.sin(wreck.age*49);
    const fire=w*pulse*(wreck.ramp?(wreck.age<.30?0:Math.max(.5,1.28-wreck.age*.24)):Math.max(.32,1-wreck.age*.68));
    poly(g,'#e74343',-fire*.44,-h*.06,-fire*.32,-fire*.37,-fire*.16,-fire*.25,0,-fire*.64,fire*.15,-fire*.30,fire*.40,-fire*.42,fire*.36,-h*.03,fire*.17,h*.28,-fire*.21,h*.22);
    poly(g,'#ff9c37',-fire*.25,-h*.04,0,-fire*.43,fire*.09,-fire*.18,fire*.23,-fire*.31,fire*.18,h*.12,-fire*.10,h*.17);
    poly(g,'#fff3a9',-fire*.12,0,0,-fire*.26,fire*.13,0,0,h*.12);
   }else{
    if(o.type==='commandoJeep'){
     const shadowWidth=w*[.63,.89,1][o.frame];
     poly(g,'#22162370',px-shadowWidth*.51,py-w*.025,px-shadowWidth*.35,py-w*.07,px+shadowWidth*.35,py-w*.07,px+shadowWidth*.49,py,px+shadowWidth*.33,py+w*.035,px-shadowWidth*.38,py+w*.035);
    }
    if(o.type==='commandoJeep'&&o.frame>0&&o.side>0){
     g.translate(sx+w,sy);
     g.scale(-1,1);
     g.drawImage(im,0,0,w,Math.round(h));
    }else g.drawImage(im,sx,sy,w,Math.round(h));
   }
   g.restore();
  }
  g.globalAlpha=1;
 }
}
