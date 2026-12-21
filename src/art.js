import {ASSETS,BILLBOARD_LINES,ZONES,rng} from './config.js';
export const poly=(g,c,...p)=>{g.fillStyle=c;g.beginPath();g.moveTo(Math.round(p[0]),Math.round(p[1]));for(let i=2;i<p.length;i+=2)g.lineTo(Math.round(p[i]),Math.round(p[i+1]));g.fill()};
function sheet(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function sprite(key,frame){
 const {width:w,height:h}=ASSETS[key],c=sheet(w,h),g=c.getContext('2d');
 const r=(x,y,a,b,k)=>{g.fillStyle=k;g.fillRect(x,y,a,b)},p=(k,...v)=>poly(g,k,...v);
 const ink='#211125',red='#bd173f',light='#ff5b76',gold='#ffd68d';
 if(key==='player'||key==='traffic'){
  const is=key==='player', colors=[['#d92249','#ff6b7a','#830a34'],['#36aab8','#91ffdb','#176375'],['#e6ae44','#fff2a8','#8d4b43'],['#9166c3','#e4b7fa','#543273'],['#dfd9bf','#fff7cf','#746885']];
  g.scale(w/112,h/54);const [base,shine,dark]=colors[is?0:frame+1],s=is&&ASSETS.player.frames>1?(frame-1)*7:0;
  p('#150c1d',0,47,12,42,100,42,112,47,104,52,11,52);
  r(8,30,16,20,ink);r(89,30,16,20,ink);r(10,44,11,4,'#42324b');r(92,44,11,4,'#42324b');
  p(dark,4,28,12,17,23+s,15,34+s,5,76+s,5,88+s,15,102,17,109,28,107,43,5,43);
  p(shine,9,25,15,17,27+s,14,37+s,6,75+s,6,86+s,14,98,17,105,25);
  p('#26334e',27+s,16,37+s,8,74+s,8,84+s,16);p('#546281',38+s,9,72+s,9,78+s,12,34+s,12);
  p(base,10,25,24,20,87,20,104,25,104,39,9,39);
  r(8,27,97,11,ink);r(34,28,44,8,'#3d2540');r(35,30,42,1,'#63455e');r(35,33,42,1,'#63455e');
  r(11,29,20,6,'#ff3451');r(81,29,20,6,'#ff3451');r(11,29,20,2,'#ff9a96');r(81,29,20,2,'#ff9a96');
  r(29,29,2,6,ink);r(81,29,2,6,ink);r(6,38,101,3,shine);r(9,41,96,4,dark);r(48,36,16,5,'#ffe4ad');r(51,37,10,2,'#846479');r(13,44,8,2,'#c5969d');r(91,44,8,2,'#c5969d');
 } else if(key==='cherry'){
  p('#174d36',7,23,13,9,22,2,26,5,23,11,24,23,20,24,19,9,14,15,11,24);
  p('#72de76',17,8,20,2,29,1,28,7,23,10);r(21,4,5,2,'#d5f393');
  for(const [x,y] of [[2,18],[16,20]]){p(ink,x,y+4,x+4,y,x+11,y,x+15,y+4,x+15,y+10,x+11,y+14,x+4,y+14,x,y+10);p(red,x+1,y+4,x+5,y+1,x+11,y+1,x+14,y+5,x+13,y+11,x+9,y+13,x+4,y+12,x+1,y+9);r(x+3,y+3,5,3,light);r(x+4,y+3,2,1,'#fff1cf')}
 }else if(key==='can'){
  p(ink,4,2,22,2,26,7,26,37,22,42,4,42,1,37,1,7);
  r(4,4,19,35,red);r(4,8,4,28,light);r(20,8,3,27,'#76133f');r(4,4,19,4,'#fff3d3');r(8,5,9,1,'#92617b');r(4,37,19,3,'#ffb4ab');
  p(gold,3,14,23,10,23,23,4,29);g.font='italic bold 12px monospace';g.fillStyle=ink;g.fillText('C4',5,22);g.font='bold 4px monospace';g.fillStyle='#fff4d3';g.fillText('CHERRY',6,31);g.fillText('COLA',8,35);
 }else if(key==='billboard'){
  const rightShoulder=frame%2===1;
  const pole=rightShoulder?140:15;
  const direction=rightShoulder?-1:1;
  // Only the outer end has a ground support. The inner end cantilevers over the lane.
  r(pole-6,88,13,4,'#342534');
  r(pole-4,53,9,37,'#493647');
  r(pole-2,55,2,34,'#a58b74');
  p('#493647',pole,77,pole+direction*30,64,pole+direction*23,64,pole,72);
  r(0,2,164,65,'#241228');r(2,4,160,61,'#ffca5d');r(5,7,154,55,'#1e1421');
  for(let i=7;i<158;i+=9)r(i,7,1,55,'#3a2d2c');for(let i=10;i<61;i+=8)r(5,i,154,1,'#3a2d2c');
  p('#a62439',5,49,70,48,133,35,159,25,159,33,137,43,68,57,5,58);
  p('#ffe071',5,48,71,47,133,34,159,23,159,27,133,38,70,52,5,53);
  p('#ffefd3',5,56,66,55,137,41,159,31,159,33,137,45,68,58,5,59);
  r(112,8,44,52,'#251724');g.imageSmoothingEnabled=false;
  g.drawImage(art.can?.[0]||sprite('can',0),120,8,29,51);
  g.font='italic bold 15px monospace';g.fillStyle='#ffd249';g.fillText('C4',10,22);g.font='bold 7px monospace';g.fillText('CHERRY COLA',32,21);
  r(7,24,105,36,'#211421');
  const lines=BILLBOARD_LINES[Math.floor(frame/2)];
  const longest=Math.max(...lines.map(line=>line.length));
  g.font='bold '+(longest>13?11:12)+'px monospace';
  const firstLine=46-(lines.length-1)*5;
  lines.forEach((line,index)=>{
   const y=firstLine+index*11;
   g.fillStyle='#8b3840';
   g.fillText(line,11,y+1);
   g.fillStyle='#fff0b5';
   g.fillText(line,10,y);
  });
 }else if(key==='palm'){
  p('#563d43',40,128,31,128,32,105,38,78,43,42,39,32,49,32,50,51,45,79,41,104);p('#d49966',33,125,35,103,41,76,46,48,47,36,49,47,44,78,39,106,38,127);
  for(let i=0;i<6;i++)r(36+i,107-i*11,6,2,'#966447');
  p('#23593e',43,37,28,25,11,25,1,32,11,18,22,13,34,16,43,25,36,13,23,4,39,4,50,18,53,10,67,8,76,12,68,16,56,23,70,22,77,35,60,28,50,32,64,37,66,47,71,57,59,52,53,42,47,40,39,48,26,52,22,47,28,39,39,33);
  p('#58ae64',4,27,18,17,30,18,41,27,30,23,14,23);p('#8ace75',25,5,39,7,49,21,40,17);p('#6cbf67',49,28,60,13,72,12,64,16,56,25);p('#489b60',49,32,61,37,67,50,59,45,54,37);
 }else if(key==='cactus'){
  p('#305b49',23,100,23,62,9,59,4,52,4,29,8,24,13,26,15,31,15,48,24,49,24,8,29,2,36,2,41,8,41,43,47,40,47,24,52,20,58,25,58,45,52,53,41,57,41,100);
  p('#61a15e',27,100,27,8,31,4,35,5,34,100);r(7,29,3,22,'#7db66a');r(50,27,3,17,'#80ba6b');
  for(let i=0;i<9;i++)r(36,10+i*9,2,3,'#b3c17c');
 }else if(key==='orchard'){
  p('#593741',34,105,40,65,33,53,43,52,47,67,56,51,63,53,51,78,54,105);
  p('#244c44',5,69,1,49,9,29,19,24,24,11,37,6,50,12,62,4,76,12,81,24,90,34,89,57,80,72,64,77,50,70,33,79,19,75);
  p('#46865a',5,51,13,34,26,29,29,15,43,11,54,20,64,9,76,17,78,29,87,38,82,56,68,62,53,55,43,65,27,57,14,64);
  p('#79ae60',10,45,23,34,34,32,36,17,46,16,59,28,68,17,76,21,78,36,66,41,55,38,39,48,27,43,16,51);
  const a=rng(87);for(let i=0;i<23;i++){let x=12+a()*67|0,y=28+a()*38|0;r(x,y,4,3,'#d62e58');r(x,y,2,1,'#ff858e')}
 }else if(key==='lamp'){
  r(17,14,7,105,'#231930');r(18,14,2,104,'#a278a6');r(14,112,13,7,'#624367');p('#2e223b',16,18,16,9,23,3,41,3,45,8,44,14,23,14,22,20);
  r(25,8,18,5,'#ffbee4');r(28,9,12,2,'#fff3dc');p('#594264',20,15,43,15,46,22,16,21);
 }else if(key==='horse'){
  p('#422638',16,50,23,42,43,41,56,48,59,62,54,69,58,80,52,85,46,80,44,69,30,71,24,81,18,82,19,64);
  p('#a76148',20,49,29,43,44,44,52,49,54,61,47,68,29,68,22,63);p('#d78d60',24,50,33,45,43,45,50,50,48,57,34,63,23,58);
  p('#5d363c',31,56,39,53,41,65,37,74,28,78,28,74,34,68);p('#26394c',15,50,21,42,46,42,53,50,48,56,22,54);
  p('#663a40',25,37,24,25,28,17,41,16,46,25,44,39,52,44,48,51,39,48,35,42,30,44,23,50,17,48,19,42);
  p('#ec9e74',27,25,32,20,40,22,42,30,41,36,29,35);p('#df5966',24,31,44,31,47,40,39,43,30,41,22,43);
  p('#623e42',17,21,18,16,26,14,27,6,33,3,43,5,46,14,55,16,56,21,42,24,26,23);p('#e1a564',18,17,28,15,29,7,34,5,42,7,44,15,54,17,50,20,25,21);
  if(frame===ASSETS.horse.frames-1){p('#a76148',22,57,15,66,3,63,1,69,17,74,27,65);p('#a76148',49,58,55,65,66,61,69,67,55,74,44,65)}
 }else if(key==='jumpSign'){
  r(75,40,14,27,'#48304d');
  r(77,44,3,23,'#a87285');
  r(0,0,164,48,'#210d27');
  r(2,2,160,44,'#ffe38e');
  r(5,5,154,38,'#4a183b');
  for(let x=8;x<153;x+=12)p('#dd5c65',x,5,x+6,5,x+1,10,x-5,10);
  g.font='bold 14px monospace';g.fillStyle='#fff0bd';g.fillText('NIGHTFALL JUMP',22,26);
  g.font='bold 10px monospace';g.fillStyle='#ffcb71';g.fillText('C4 BOOST REQUIRED',31,39);
 }else if(key==='finish'){
  r(0,0,164,40,ink);r(3,3,158,34,'#983252');for(let i=0;i<20;i++)for(let j=0;j<4;j++)if((i+j)%2===0)r(2+i*8,4+j*8,8,8,'#fff0cc');
  r(37,8,90,23,ink);g.fillStyle='#ffb584';g.font='bold 17px monospace';g.fillText('FINISH',51,26);
 }
 return c;
}
export const art={};
for(const [k,a] of Object.entries(ASSETS)){
 art[k]=Array.from({length:a.frames},(_,i)=>sprite(k,i));
 if(!a.src)continue;
 const img=new Image();
 img.onload=()=>{
  if(!a.crop&&(img.width!==a.width*a.frames||img.height!==a.height))return;
  art[k]=art[k].map((_,i)=>{
   const c=sheet(a.width,a.height),ctx=c.getContext('2d');
   ctx.imageSmoothingEnabled=!!a.crop;
   const box=a.crop||[i*a.width,0,a.width,a.height];
   ctx.drawImage(img,...box,0,0,a.width,a.height);
   return c;
  });
  if(k==='can'&&!ASSETS.billboard.src){
   art.billboard=art.billboard.map((_,frame)=>sprite('billboard',frame));
  }
 };
 img.src=a.src;
}
const PW=768;
export function landscape(zone,night=false){
 const z=ZONES[zone], far=sheet(PW,100),near=sheet(PW,100), sky=sheet(640,200),g=sky.getContext('2d'),a=rng(zone*14+92);
 const grad=g.createLinearGradient(0,0,0,135);grad.addColorStop(0,night?'#170f39':z.sky[0]);grad.addColorStop(1,night?'#6b355e':z.sky[1]);g.fillStyle=grad;g.fillRect(0,0,640,200);
 if(zone===3||zone===1){g.fillStyle=night?'#f4b6bd':'#ffdd9f';for(let y=-22;y<=22;y++){const dx=Math.floor(Math.sqrt(23*23-y*y));if(y<7||y%4!==0)g.fillRect(486-dx,77+y,dx*2,1)}}
 for(let i=0;i<23;i++){const x=a()*640|0,y=7+a()*85|0;g.fillStyle=night?'#a982ae':zone===0?'#e0fff3a0':'#ffe0d480';if(night)g.fillRect(x,y,1+i%2,1);else{const w=8+a()*50|0;g.fillRect(x,y,w,2);g.fillRect(x+6,y-2,w*.6,2);g.fillRect(x-6,y+2,w*.87,1)}}
 const f=far.getContext('2d'),n=near.getContext('2d');
 const peak=(ctx,k,base,amp,frequency,steps)=>{let p=[0,100];for(let x=0;x<=PW;x+=steps){const u=x/PW*2*Math.PI;p.push(x,base-amp*(.48+.23*Math.sin(u*frequency)+.21*Math.sin(u*frequency*2+1)+.09*Math.sin(u*frequency*5-.3)))}p.push(PW,100);poly(ctx,k,...p)};
 if(zone===3){
  for(let l=0;l<2;l++){const q=l?n:f;for(let x=0;x<PW-10;){const w=8+a()*28|0,h=10+a()*(l?65:46)|0,t=100-h;q.fillStyle=l?(night?'#251e48':'#50305d'):'#835179';q.fillRect(x,t,w,h);if(w>18){q.fillRect(x+4,t-4,w-8,4);q.fillRect(x+8,t-10,1,8)}for(let i=3;i<w-2;i+=5)for(let y=t+6;y<99;y+=5)if(a()>.49){q.fillStyle=a()>.78?'#ffbd86':l?'#aa65ae':'#b76c87';q.fillRect(x+i,y,2,2)}x+=w+2+(a()*6|0)}}
 }else if(zone===1){
  peak(f,z.far,91,57,3,12);for(let i=0;i<12;i++){const x=20+i*62, h=13+a()*40|0,y=99-h,w=23+a()*17|0;poly(n,z.near,x-18,100,x-7,y+13,x,y+10,x+5,y,x+w-7,y,x+w,y+8,x+w+7,y+10,x+w+18,100);poly(n,'#d98568',x-6,y+16,x+w+7,y+16,x+w+10,y+19,x-8,y+19)}
 }else if(zone===0){
  peak(f,z.far,81,42,2,12);peak(f,'#4fa9bf',95,35,3,8);n.fillStyle=z.near;n.fillRect(0,78,PW,22);for(let i=0;i<93;i++){n.fillStyle=i%3?'#6cddd1':'#208ba7';n.fillRect(a()*750|0,79+a()*21|0,3+a()*14|0,1)}
 }else{
  peak(f,z.far,87,61,3,10);peak(f,'#829baf',96,43,2,8);peak(n,z.near,102,53,4,8);peak(n,'#5b9473',110,40,3,8);
 }
 return {sky,far,near};
}
