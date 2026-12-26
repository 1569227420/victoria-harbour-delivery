// Victoria Harbour world data: coastline, districts, landmarks and the six-stop delivery route.
"use strict";
/* ============================================================
   维港小飞机 Victoria Harbour Delivery
   单文件 · 离线可玩 · 无外部素材（全部代码绘制）
   操作: A/D 或 ←/→ 转向 · W/↑ 加速 · S/↓ 减速
         Q/E 或 R/F 升降高度 · 按住鼠标左键朝指针飞
         滚轮调高度 · P 暂停 · Enter 重开
   ============================================================ */
const cv=document.getElementById('game'), ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);}
addEventListener('resize',resize);resize();

const WORLD={w:3400,h:2100};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const dist=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);
function angDiff(a,b){let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;}
/* 确定性随机，保证每次打开地图长一样 */
let seed=20261226;
function rnd(){seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;}
const rr=(a,b)=>a+rnd()*(b-a);

/* ---------- 地形 ---------- */
const KOWLOON=[[0,0],[3400,0],[3400,600],[3050,660],[2720,700],[2380,760],[2050,730],[1720,790],[1400,820],[1080,780],[820,720],[520,700],[220,760],[0,800]];
const HKISLAND=[[620,1320],[900,1160],[1220,1080],[1560,1120],[1900,1060],[2260,1100],[2620,1060],[3000,1140],[3400,1080],[3400,2100],[980,2100],[720,1780],[600,1520]];
const LANTAU=[[0,1180],[300,1060],[620,1100],[820,1260],[860,1560],[640,1860],[300,1980],[0,1960]];
const TSINGYI=[[430,560],[700,520],[860,620],[820,760],[560,800],[420,700]];

/* ---------- 建筑群（种子生成） ---------- */
const districts=[
 {x:1380,y:1140,w:620,h:300,n:95,hMin:26,hMax:95},   // 中环—湾仔
 {x:2050,y:1120,w:520,h:280,n:70,hMin:20,hMax:70},   // 铜锣湾—北角
 {x:1280,y:470,w:620,h:300,n:90,hMin:24,hMax:88},    // 尖沙咀—佐敦
 {x:1960,y:430,w:560,h:290,n:72,hMin:18,hMax:64},    // 红磡—土瓜湾
 {x:2620,y:380,w:560,h:270,n:60,hMin:16,hMax:55},    // 九龙湾—观塘
 {x:520,y:240,w:560,h:280,n:55,hMin:16,hMax:58},     // 荃湾—葵涌
 {x:1060,y:1500,w:520,h:330,n:46,hMin:14,hMax:44},   // 半山—西营盘
 {x:2380,y:1420,w:560,h:340,n:44,hMin:14,hMax:46},   // 太古—筲箕湾
];
const palette=['#f2d8b3','#e8c39a','#d9e2ec','#b8c9d9','#f4e3c1','#cfe0d4','#e6b8a2','#a8bfd4'];
const buildings=[];
for(const d of districts)for(let i=0;i<d.n;i++){
  const bx=d.x+rnd()*d.w, by=d.y+rnd()*d.h;
  buildings.push({x:bx,y:by,w:rr(16,34),d:rr(14,28),h:rr(d.hMin,d.hMax)*(1-Math.abs(bx-(d.x+d.w/2))/(d.w*.85)),c:palette[(rnd()*palette.length)|0],win:rnd()});
}
for(let i=buildings.length-1;i>=0;i--){const b=buildings[i];
  const e=((b.x-1470)/440)**2+((b.y-1560)/285)**2; if(e<1)buildings.splice(i,1);}
buildings.sort((a,b)=>a.y-b.y);
/* 山林树点 */
const trees=[];for(let i=0;i<900;i++){const tx=rnd()*WORLD.w,ty=rnd()*WORLD.h;
  if((ty>1260&&tx>760)||ty<520||(tx<760&&ty>1150))trees.push({x:tx,y:ty,r:rr(3,8),a:rr(.12,.3)});}
/* 水面波光点 */
const sparkles=[];for(let i=0;i<420;i++)sparkles.push({x:rnd()*WORLD.w,y:rr(620,1400),p:rnd()*6.28,l:rr(8,30)});
/* 云 */
const clouds=[];for(let i=0;i<26;i++)clouds.push({x:rnd()*WORLD.w,y:rnd()*WORLD.h,s:rr(.7,1.9),v:rr(4,11),a:rr(.10,.24)});
/* 船 */
const boats=[];
for(let i=0;i<9;i++)boats.push({lane:rr(860,1020),x:rnd()*WORLD.w,v:rr(14,34)*(i%2?1:-1),c:['#e8eef2','#d96f4e','#4e7fa0','#e3b34c'][i%4],s:rr(.8,1.3)});

/* ---------- 地标 ---------- */
const landmarks=[
 {x:1635,y:1135,name:'国际金融中心 IFC',en:'Two IFC',dx:125,dy:-55},
 {x:1785,y:1195,name:'中银大厦',en:'Bank of China Tower',dx:95,dy:-80},
 {x:1585,y:795,name:'尖沙咀钟楼',en:'Clock Tower'},
 {x:1470,y:1560,name:'太平山',en:'Victoria Peak'},
 {x:760,y:945,name:'青马大桥',en:'Tsing Ma Bridge'},
 {x:1090,y:720,name:'西九龙 · 环球贸易广场',en:'ICC'},
 {x:2075,y:1135,name:'会展中心',en:'Convention Centre'},
 {x:2560,y:735,name:'启德跑道',en:'Kai Tak Runway'},
 {x:1448,y:1092,name:'香港摩天轮',en:'Observation Wheel',dx:-120,dy:-40},
];
/* ---------- 送货航线 ---------- */
const route=[
 {x:1545,y:1005,name:'中环码头取包裹',en:'Central Pier · Pick up',alt:0.85},
 {x:1605,y:905,name:'穿过天星小轮航线',en:'Star Ferry Crossing',alt:0.95},
 {x:1585,y:800,name:'送到尖沙咀钟楼',en:'Tsim Sha Tsui Clock Tower',alt:0.85},
 {x:2560,y:855,name:'飞越启德跑道',en:'Kai Tak Runway',alt:1.05},
 {x:2075,y:1000,name:'绕会展中心一圈',en:'Convention Centre',alt:0.9},
 {x:760,y:945,name:'终点 · 青马大桥',en:'Tsing Ma Bridge · Finish',alt:1.1},
];


/* 海鸥群（黄昏绕港飞行） */
const birds=[];
for(let i=0;i<14;i++)birds.push({x:rnd()*WORLD.w,y:rr(760,1120),v:rr(22,40),p:rnd()*6.28,r:rr(90,260),cx:rr(900,2500),cy:rr(820,1040)});
