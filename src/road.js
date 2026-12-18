import {W,H,SEG,ROAD,CAM,DEPTH,PLAYER_Z,DRAW,FINISH,ZONES,BILLBOARD_LINES,rng,lerp,clamp} from './config.js';
import {art,landscape,poly} from './art.js';
export const zoneAt=z=>clamp(Math.floor(z/(FINISH/4)),0,3);
const layouts=ZONES.map((_,i)=>landscape(i)), night=landscape(3,true);
const darken=['#39404d','#424754'], pink=['#ee526f','#ffedce'];
const route=[],props=[],pickups=[],cars=[];
const a=rng(48094), lane=()=>[-.59,0,.59][a()*3|0];
const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));
for(let i=0;i<FINISH/SEG+DRAW+20;i++){
 const z=i*SEG, k=zoneAt(z), t=i/55, entry=ease(i/105);
 const curve=entry*ZONES[k].curve*(.99*Math.sin(t)+.62*Math.sin(t*1.71+.2)+.37*Math.sin(t*.53-1.1));
 const y=entry*(950*Math.sin(i/89)+550*Math.sin(i/43)+320*Math.sin(i/22));
 route.push({z,k,curve,y});
}
// Repeat the same campaign on clear shoulders, including the start and midpoint.
const billboards=[.008,.069,.144,.218,.29,.365,.442,.5,.574,.65,.725,.80,.875,.95].map((fraction,index)=>{
 const z=Math.round(FINISH*fraction/SEG)*SEG;
 const approach=route[Math.round((z-4200)/SEG)].curve;
 const side=index===0?1:Math.abs(approach)>.15?-Math.sign(approach):(index%2?-1:1);
 return {z,x:side*1.21,type:'billboard',size:3950};
});

function addShoulderProp(z,x,type,size){
 // Keep trees, cacti and lamps out of the driver's sightline to each sign.
 const blocksSign=billboards.some(sign=>Math.sign(sign.x)===Math.sign(x)&&z>sign.z-8300&&z<sign.z+1700);
 if(!blocksSign)props.push({z,x,type,size});
}

for(let i=8;i<FINISH/SEG-6;i++){
 const z=i*SEG,k=zoneAt(z),a1=a(),a2=a();
 if(i%(k===3?11:9)===0){
  const side=i%2?1:-1;
  addShoulderProp(z,side*(1.25+a1*.46),ZONES[k].prop,[1600,1150,1850,850][k]);
  if(a2>.26)addShoulderProp(z,-side*(1.33+a2*.55),ZONES[k].prop,[1550,1050,1650,850][k]);
 }
}
props.push({z:FINISH,x:0,type:'finish',size:3760});
for(let z=7300,iCan=0;z<FINISH-6800;iCan++){
 const k=zoneAt(z),x=lane(), n=3+(a()*3|0);
 for(let j=0;j<n;j++)pickups.push({z:z+j*1130,x,type:'cherry',size:370});
 if(iCan===0||a()<.34)pickups.push({z:z+n*1130+300,x:a()<.52?x:lane(),type:'can',size:350});
 z+=n*1130+4600+a()*3500-k*530;
}
for(let z=14400;z<FINISH-16000;){
 const k=zoneAt(z);
 cars.push({z,x:lane(),type:'traffic',frame:a()*4|0,size:870,v:2850+a()*2750+k*160,phase:a()*6.28});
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
 return {props:[...props,...raceBillboards(b)],pickups:pickups.map(o=>({...o})),traffic:traffic.sort((l,r)=>l.z-r.z)};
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
 if(k===3&&f>.22){g.globalAlpha=ease((f-.22)/.63);paint(night);g.globalAlpha=1}
}
const quad=(g,c,p,q,w=1,offset=0)=>poly(g,c,p.x+p.w*(offset-w),p.y,q.x+q.w*(offset-w),q.y,q.x+q.w*(offset+w),q.y,p.x+p.w*(offset+w),p.y);
export function drawRoad(g,s){
 backdrop(g,s);
 const base=segment(s.pos), pc=(s.pos-base.z)/SEG, cy=heightAt(s.pos+PLAYER_Z)+CAM;
 const points=[],x0=s.x*ROAD;
 let bend=0,dx=-(base.curve)*pc;
 for(let i=0;i<=DRAW;i++){
  const p=segment(base.z+i*SEG),d=p.z-s.pos;
  const scale=DEPTH/Math.max(1,d);
  points.push({x:W/2+scale*(bend-x0)*W/2,y:H*.45-scale*(p.y-cy)*H/2,w:scale*ROAD*W/2,scale,d,clip:H});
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
   quad(g,pink[band],p,q,1.08);quad(g,z.edge,p,q,1.012);quad(g,darken[band],p,q,.982);
   if(r.k===3){quad(g,'#ac71a1',p,q,.013,-.954);quad(g,'#ac71a1',p,q,.013,.954)}
   if(band){quad(g,'#f2d8b3',p,q,.012,-1/3);quad(g,'#f2d8b3',p,q,.012,1/3)}
   if(Math.abs(r.z-FINISH)<SEG*3)for(let j=0;j<12;j++)if((j+Math.round((r.z-FINISH)/SEG))%2===0)quad(g,'#fff0d9',p,q,1/12,(j+.5)/6-1);
   g.restore();
  }
  clip=Math.min(clip,Math.round(q.y));
 }
 const far=s.pos+SEG*(DRAW-1);
 const visible=[...s.world.props.filter(o=>o.z>s.pos+350&&o.z<far),...s.world.pickups.filter(o=>!o.dead&&o.z>s.pos+430&&o.z<far),...s.world.traffic.filter(o=>!o.dead&&o.z>s.pos+400&&o.z<far)].sort((a,b)=>b.z-a.z);
 for(const o of visible){
  const i=Math.floor((o.z-base.z)/SEG), p=points[i],q=points[i+1];if(!q)continue;
  const t=(o.z-base.z-i*SEG)/SEG, d=o.z-s.pos,scale=DEPTH/d;
  const px=W/2+scale*(lerp((p.x-W/2)/p.scale,(q.x-W/2)/q.scale,t)+o.x*ROAD*W/2);
  let py=H*.45+scale*(cy-heightAt(o.z))*H/2;
  let w=Math.min(720,o.size*scale*W/2);
  const frame=o.type==='horse'?Number(Math.sin(s.elapsed*16)>.2||s.kick>0):o.frame||0, im=art[o.type][frame],h=w*im.height/im.width;
  if(o.type==='cherry'||o.type==='can'){py-=h*(.24+.12*Math.sin(s.elapsed*7+o.z*.002));g.globalAlpha=.88+.12*Math.sin(s.elapsed*7+o.z*.002)}
  if(o.type==='finish')py-=w*.23;
  const wreck=o.wreck;
  if(wreck)py-=Math.sin(Math.min(1,wreck.age/.8)*Math.PI)*w*.58;
  if(w>=2&&px+w*.65>0&&px-w*.65<W&&py-h<p.clip){
   const sx=Math.round(px-w/2),sy=Math.round(py-h);w=Math.round(w);
   g.save();g.beginPath();g.rect(0,0,W,p.clip);g.clip();
   if(wreck){
    g.translate(Math.round(px),Math.round(py-h*.5));
    g.rotate(wreck.direction*wreck.age*4.5);
    g.filter='brightness(.58) sepia(.45)';
    g.drawImage(im,-w/2,-h/2,w,h);
    g.filter='none';
    const pulse=.76+.18*Math.sin(wreck.age*49);
    const fire=w*pulse*Math.max(.32,1-wreck.age*.68);
    poly(g,'#e74343',-fire*.44,-h*.06,-fire*.32,-fire*.37,-fire*.16,-fire*.25,0,-fire*.64,fire*.15,-fire*.30,fire*.40,-fire*.42,fire*.36,-h*.03,fire*.17,h*.28,-fire*.21,h*.22);
    poly(g,'#ff9c37',-fire*.25,-h*.04,0,-fire*.43,fire*.09,-fire*.18,fire*.23,-fire*.31,fire*.18,h*.12,-fire*.10,h*.17);
    poly(g,'#fff3a9',-fire*.12,0,0,-fire*.26,fire*.13,0,0,h*.12);
   }else g.drawImage(im,sx,sy,w,Math.round(h));
   g.restore();
  }
  g.globalAlpha=1;
 }
}
