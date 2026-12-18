// Original 140 BPM arcade score and synthesized effects. No audio downloads.
const STEP = 60 / 140 / 4;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const PROGRESSION = [
 {bass:33, chord:[57,60,64,71]},
 {bass:29, chord:[57,60,65,67]},
 {bass:36, chord:[55,60,64,67]},
 {bass:31, chord:[55,59,62,69]}
];
const BASS = [0,0,12,0, 7,0,0,12, 0,0,12,0, 7,12,0,7];
// Each tuple gives a sixteenth-note position, MIDI pitch and duration in steps.
const MELODY = [
 [[0,76,3],[4,79,2],[7,81,4],[12,84,2],[14,83,2]],
 [[0,81,3],[3,77,2],[7,76,3],[11,72,2],[14,74,2]],
 [[0,76,2],[3,79,2],[6,84,4],[11,86,2],[14,88,2]],
 [[0,86,3],[4,83,2],[7,81,4],[12,79,2],[14,74,2]],
 [[0,81,3],[4,84,2],[7,88,4],[12,91,2],[14,88,2]],
 [[0,89,3],[3,84,2],[7,81,4],[12,84,2],[14,86,2]],
 [[0,88,3],[4,91,2],[7,86,2],[10,84,3],[14,79,2]],
 [[0,83,3],[4,81,2],[7,79,3],[11,74,2],[14,76,2]]
];

export class ArcadeAudio {
 constructor(){
  this.muted=false;
  this.step=0;
  this.next=0;
 }
 async unlock(){
  if(!this.ctx){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return;
   const ctx=this.ctx=new Audio();
   this.bus=ctx.createGain();
   this.bus.gain.value=this.muted?0:.82;
   const mix=ctx.createDynamicsCompressor();
   mix.threshold.value=-12;
   this.bus.connect(mix).connect(ctx.destination);
   this.music=ctx.createGain();
   this.music.connect(this.bus);

   this.noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*.6,ctx.sampleRate);
   const noise=this.noiseBuffer.getChannelData(0);
   for(let i=0;i<noise.length;i++)noise[i]=Math.random()*2-1;

   this.engine=ctx.createOscillator();
   this.engine.type='sawtooth';
   this.engine.frequency.value=38;
   this.filter=ctx.createBiquadFilter();
   this.filter.type='lowpass';
   this.filter.frequency.value=135;
   this.motor=ctx.createGain();
   this.motor.gain.value=0;
   this.engine.connect(this.filter).connect(this.motor).connect(this.bus);
   this.engine.start();
  }
  if(this.ctx.state==='suspended'){
   try{await this.ctx.resume()}catch{}
  }
 }

 resetTrack(){
  this.step=0;
  this.next=this.ctx?.currentTime||0;
 }

 mute(muted){
  this.muted=muted;
  if(this.ctx)this.bus.gain.setTargetAtTime(muted?0:.82,this.ctx.currentTime,.03);
 }

 envelope(time,duration,volume,attack,output){
  const gain=this.ctx.createGain();
  gain.gain.setValueAtTime(.0001,time);
  gain.gain.linearRampToValueAtTime(volume,time+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
  gain.connect(output);
  return gain;
 }

 tone(freq,duration,volume,type,time,end=freq,cutoff=0,output=this.bus,attack=.005){
  const oscillator=this.ctx.createOscillator();
  oscillator.type=type;
  oscillator.frequency.setValueAtTime(freq,time);
  if(freq!==end)oscillator.frequency.exponentialRampToValueAtTime(end,time+duration);
  const gain=this.envelope(time,duration,volume,attack,output);
  if(cutoff){
   const filter=this.ctx.createBiquadFilter();
   filter.frequency.value=cutoff;
   oscillator.connect(filter).connect(gain);
  }else oscillator.connect(gain);
  oscillator.start(time);
  oscillator.stop(time+duration+.01);
 }

 noise(time,duration,volume,type,freq,output){
  const source=this.ctx.createBufferSource();
  source.buffer=this.noiseBuffer;
  const filter=this.ctx.createBiquadFilter();
  filter.type=type;
  filter.frequency.value=freq;
  const gain=this.envelope(time,duration,volume,.002,output);
  source.connect(filter).connect(gain);
  source.start(time);
  source.stop(time+duration+.01);
 }

 effect(key,k=1){
  if(!this.ctx||this.muted)return;
  const time=this.ctx.currentTime;
  if(key==='blast'){
   this.tone(146,.32,.35,'triangle',time,27);
   this.noise(time,.40,.5,'lowpass',1250,this.bus);
   this.noise(time,.10,.25,'highpass',2700,this.bus);
   this.noise(time+.105,.28,.19,'bandpass',640,this.bus);
   return;
  }
  const seq={
   cherry:[560+k*74,790+k*84],combo:[587,740,880,1175],
   boost:[220,440,660,880,1319],hit:[94,54],kick:[195,78,60],
   count:[392],go:[784,1047],finish:[523,659,784,1047,1319],
   record:[698,880,1047,1397,1760],near:[465,674],skid:[195,105]
  }[key];
  if(!seq)return;
  const rough=['hit','kick','skid'].includes(key);
  seq.forEach((freq,i)=>{
   const end=key==='hit'||key==='skid'?freq*.45:freq;
   this.tone(freq,rough?.21:.14,.12,rough?'sawtooth':'square',time+i*.073,end,rough?940:0);
  });
 }

 beat(time,index,boost){
  const bar=Math.floor(index/16)%16;
  const beat=index%16;
  const {bass,chord}=PROGRESSION[bar%4];
  const music=this.music;
  const tone=(f,d,v,type,off=0,end=f,cutoff=0,attack=.005)=>
   this.tone(f,d,v,type,time+off,end,cutoff,music,attack);

  // Four on the floor with a gated snare, open offbeat hats, and fills.
  if(beat%4===0){
   tone(153,.19,.41,'sine',0,39);
   this.noise(time,.028,.13,'highpass',1600,music);
  }
  if(beat===4||beat===12||(bar%4===3&&beat>=13)){
   const volume=beat===4||beat===12?.29:.14;
   this.noise(time,.145,volume,'bandpass',1700,music);
   this.noise(time+.014,.105,volume*.65,'highpass',3100,music);
   tone(182,.084,volume*.54,'triangle',0,118);
  }
  const open=beat%4===2;
  this.noise(time+(beat%2?STEP*.09:0),open?.119:.034,open?.12:.055,'highpass',6850,music);

  const bassNote=hz(bass+BASS[beat]);
  tone(bassNote,.095,beat%4===0?.10:.18,'sawtooth',0,bassNote,boost>0?1350:775);
  if(beat%2===1)tone(hz(bass-12),.095,.10,'sine');
  if(beat===0||beat===8){
   for(const note of chord){
    const freq=hz(note);
    tone(freq,STEP*7.7,.052,'sawtooth',.022,freq,820,.035);
   }
  }

  const arpNote=chord[[0,2,1,3,2,1,3,2][beat%8]]+12;
  if(beat%2===1||bar%8>=4||boost>0){
   const freq=hz(arpNote);
   tone(freq,.125,boost>0?.081:.052,'square',0,freq,2100);
  }
  const phrase=MELODY[bar%8];
  for(const [position,note,length] of phrase){
   if(position!==beat)continue;
   const freq=hz(note);
   tone(freq,STEP*length,.122,'sawtooth',0,freq,3400);
   tone(freq*1.003,STEP*length*.86,.048,'square',0,freq*1.003,2600);
   tone(freq,STEP*length*.72,.029,'triangle',STEP*3);
  }
  if(bar%4===3&&beat===15)this.noise(time,.16,.20,'highpass',4800,music);
 }

 tick(active,speed,boost,paused=false){
  if(!this.ctx||this.ctx.state!=='running')return;
  const time=this.ctx.currentTime;
  this.engine.frequency.setTargetAtTime(32+speed*76,time,.04);
  this.filter.frequency.setTargetAtTime(90+speed*290+boost*35,time,.04);
  this.motor.gain.setTargetAtTime(active&&!paused?.032+speed*.043:0,time,.08);
  const playing=active&&!paused&&!this.muted;
  this.music.gain.setTargetAtTime(playing?1:0,time,.025);
  if(!playing){
   this.next=time+.03;
   return;
  }
  if(this.next<time)this.next=time+.018;
  while(this.next<time+.10){
   this.beat(this.next,this.step,boost);
   this.step++;
   this.next+=STEP;
  }
 }
}
