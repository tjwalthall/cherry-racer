// Turbo Thrill soundtrack with synthesized engine and arcade effects.
const TRACK_URL=new URL('../assets/turbo-thrill.mp3',import.meta.url);

export class ArcadeAudio {
 constructor(){
  this.muted=false;
 }
 createTrack(){
  if(!this.track){
   this.track=new Audio(TRACK_URL.href);
   this.track.loop=true;
   this.track.preload='auto';
   this.track.volume=.34;
   this.track.muted=this.muted;
  }
  return this.track;
 }

 async unlock(){
  const track=this.createTrack();
  if(!this.ctx){
   const AudioContext=window.AudioContext||window.webkitAudioContext;
   if(!AudioContext)return;
   const ctx=this.ctx=new AudioContext();
   this.bus=ctx.createGain();
   this.bus.gain.value=this.muted?0:.82;
   const mix=ctx.createDynamicsCompressor();
   mix.threshold.value=-12;
   this.bus.connect(mix).connect(ctx.destination);
   ctx.createMediaElementSource(track).connect(this.bus);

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
  if(this.track)this.track.currentTime=0;
 }

 async setMusic(active){
  if(!active){
   this.track?.pause();
   return;
  }
  const track=this.createTrack();
  if(track.paused){
   try{await track.play()}catch{}
  }
 }

 mute(muted){
  this.muted=muted;
  if(this.track)this.track.muted=muted;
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

 tick(active,speed,boost,paused=false){
  if(!this.ctx||this.ctx.state!=='running')return;
  const time=this.ctx.currentTime;
  this.engine.frequency.setTargetAtTime(32+speed*76,time,.04);
  this.filter.frequency.setTargetAtTime(90+speed*290+boost*35,time,.04);
  this.motor.gain.setTargetAtTime(active&&!paused?.032+speed*.043:0,time,.08);
 }
}
