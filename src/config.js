export const W=640,H=360, SEG=180, ROAD=1700, CAM=1050, DEPTH=.89, PLAYER_Z=880, DRAW=165;
export const MAX=10200, TOP_SPEED=12500, TURBO=13800, TIME=112, FINISH=936000;
export const NIGHT_JUMP={
 start:795600, lip:810000, landing:824400, cans:797400, approach:792000,
 minimumSpeed:10500
};
export const jumpProgress=z=>Math.max(0,Math.min(1,(z-NIGHT_JUMP.lip)/(NIGHT_JUMP.landing-NIGHT_JUMP.lip)));
export const jumpArc=z=>Math.sin(Math.PI*jumpProgress(z));
export const lowRoadDrop=z=>1050*jumpArc(z)**2;
export const ZONES=[
 {name:'CHERRY COAST', sky:['#168cc3','#7fe9e3'], land:['#66955a','#75a763'], far:'#488cb2',near:'#26b0bf',edge:'#ffe4b3', prop:'palm', curve:.81},
 {name:'CHERRY CANYON',sky:['#784d97','#ffbd93'],land:['#a95648','#bb6650'],far:'#a76879',near:'#a65a55',edge:'#ffc290',prop:'cactus',curve:.93},
 {name:'CHERRY HILLS',sky:['#397cc4','#ffe1a6'],land:['#4b8662','#579765'],far:'#6c89ad',near:'#466e7d',edge:'#e7e5aa',prop:'orchard',curve:1.08},
 {name:'CHERRY CITY',sky:['#28184e','#f87d90'],land:['#302444','#3b2a4c'],far:'#713f70',near:'#452d61',edge:'#d997de',prop:'lamp',curve:1.16}
];
export const BILLBOARD_LINES=[
 ['CLASSIC FLAVOR','WITH A NEW KICK'],
 ['ENERGY WITH A','CHERRY ON TOP'],
 ['CHERRY PICKED','FLAVOR STRAIGHT','FROM THE ‘80S'],
 ['LET’S GET','FIZZICAL'],
 ['CHERRY','CHERRY GOOD'],
 ['BODACIOUS','CHERRY FLAVOR'],
 ['CHERRY COLA','TO THE MAX']
];

export const ASSETS={
 playerRoll:{src:'assets/player-rollover.png',width:144,height:136,frames:4},
 player:{src:'assets/player-testarossa.png',width:132,height:68,frames:1},
 traffic:{src:null,width:72,height:38,frames:4},
 cherry:{src:null,width:32,height:34,frames:1},
 can:{src:'assets/cherry-cola-render.png',crop:[42,33,436,816],width:27,height:43,frames:1},
 commandoJeep:{src:'assets/canmandos-jeep-turn.png',width:138,height:118,frames:3},
 horse:{src:'assets/horse-gallop.png',width:76,height:84,frames:4},
 billboard:{src:null,width:164,height:92,frames:BILLBOARD_LINES.length*2},
 palm:{src:null,width:77,height:128,frames:1},
 cactus:{src:null,width:59,height:100,frames:1},
 orchard:{src:null,width:91,height:105,frames:1},
 lamp:{src:null,width:46,height:119,frames:1},
 jumpSign:{src:null,width:164,height:67,frames:1},
 finish:{src:null,width:164,height:40,frames:1}
};
export const GAMEPAD={axis:0,deadzone:.22, left:14,right:15,up:12,down:13,gas:[0,7],brake:[1,6],start:9,select:8};
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
