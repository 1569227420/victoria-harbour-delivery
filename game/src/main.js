// Game state, flight controls, checkpoint scoring and the main loop.
/* ---------- 游戏状态 ---------- */
const plane={x:1180,y:960,ang:0,speed:150,alt:0.9,bank:0};
let state='ready';           // ready | playing | paused | done
let cpIndex=0, elapsed=0, msg='', msgT=0, shake=0, simT=0;
let score=0, lastCpAt=0;
const particles=[], popups=[], trail=[];
const keys={};let mouse={down:false,x:0,y:0};
const cam={x:plane.x,y:plane.y};

function reset(){
  plane.x=1180;plane.y=960;plane.ang=0;plane.speed=150;plane.alt=0.9;plane.bank=0;
  cpIndex=0;elapsed=0;msg='';score=0;lastCpAt=0;particles.length=0;popups.length=0;trail.length=0;cam.x=plane.x;cam.y=plane.y;
}
addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
  keys[e.key.toLowerCase()]=true;
  if(e.key==='Enter'){if(state==='ready'||state==='done'){reset();state='playing';}}
  if(e.key.toLowerCase()==='p'||e.key==='Escape'){if(state==='playing')state='paused';else if(state==='paused')state='playing';}
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
cv.addEventListener('mousedown',e=>{mouse.down=true;mouse.x=e.clientX;mouse.y=e.clientY;
  if(state==='ready'||state==='done'){reset();state='playing';}});
addEventListener('mouseup',()=>mouse.down=false);
addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;});
addEventListener('wheel',e=>{plane.alt=clamp(plane.alt-Math.sign(e.deltaY)*0.07,0.35,1.7);},{passive:true});

/* 截图预设 ?shot=1/2/3 */
const shot=new URLSearchParams(location.search).get('shot');
if(shot){
  state='playing';
  const presets={
    '1':{x:1310,y:975,ang:-0.06,alt:0.95,cp:1,t:24},
    '2':{x:1080,y:955,ang:3.05,alt:1.1,cp:5,t:96},
    '3':{x:1275,y:1380,ang:-0.52,alt:1.25,cp:4,t:78},
    '4':{x:2260,y:880,ang:0.12,alt:1.0,cp:3,t:57},
  };
  const p=presets[shot]||presets['1'];
  plane.x=p.x;plane.y=p.y;plane.ang=p.ang;plane.alt=p.alt;plane.speed=185;cpIndex=p.cp;simT=p.t;elapsed=p.t;
  score=p.cp*150;lastCpAt=p.t-14;
  cam.x=plane.x+Math.cos(plane.ang)*130;cam.y=plane.y+Math.sin(plane.ang)*130;
  for(let i=0;i<46;i++)trail.push({x:plane.x-Math.cos(plane.ang)*i*7,y:plane.y-Math.sin(plane.ang)*i*7,a:1-i/46});
  spawnBurst(route[p.cp].x,route[p.cp].y-70);
}

function update(dt){
  simT+=dt;
  for(const c of clouds){c.x+=c.v*dt;if(c.x>WORLD.w+260)c.x=-260;}
  for(const b of boats){b.x+=b.v*dt;if(b.x>WORLD.w+80)b.x=-80;if(b.x<-80)b.x=WORLD.w+80;}
  for(let i=particles.length-1;i>=0;i--){const q=particles[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=46*dt;q.life-=dt;if(q.life<=0)particles.splice(i,1);}
  for(let i=popups.length-1;i>=0;i--){popups[i].y-=34*dt;popups[i].life-=dt;if(popups[i].life<=0)popups.splice(i,1);}
  if(state!=='playing')return;
  elapsed+=dt;
  trail.unshift({x:plane.x-Math.cos(plane.ang)*44,y:plane.y-Math.sin(plane.ang)*44-(plane.alt-0.35)*130,a:1});
  if(trail.length>52)trail.pop();
  trail.forEach((q,i)=>q.a=1-i/52);
  /* 转向 */
  let turn=0;
  if(keys['a']||keys['arrowleft'])turn-=1;
  if(keys['d']||keys['arrowright'])turn+=1;
  if(mouse.down){
    const wx=cam.x+(mouse.x-W/2), wy=cam.y+(mouse.y-H/2);
    const want=Math.atan2(wy-plane.y,wx-plane.x);
    turn=clamp(angDiff(plane.ang,want)*2.2,-1,1);
  }
  const turnRate=1.55*(0.65+120/Math.max(plane.speed,60));
  plane.ang+=turn*turnRate*dt;
  plane.bank=lerp(plane.bank,turn,Math.min(1,dt*6));
  /* 速度 */
  if(keys['w']||keys['arrowup'])plane.speed+=130*dt;
  if(keys['s']||keys['arrowdown'])plane.speed-=150*dt;
  plane.speed=clamp(plane.speed,55,330);
  /* 高度 */
  if(keys['q']||keys['r'])plane.alt+=0.55*dt;
  if(keys['e']||keys['f'])plane.alt-=0.55*dt;
  plane.alt=clamp(plane.alt,0.35,1.7);
  /* 移动 */
  plane.x+=Math.cos(plane.ang)*plane.speed*dt;
  plane.y+=Math.sin(plane.ang)*plane.speed*dt;
  if(plane.x<60||plane.x>WORLD.w-60||plane.y<60||plane.y>WORLD.h-60){
    plane.x=clamp(plane.x,60,WORLD.w-60);plane.y=clamp(plane.y,60,WORLD.h-60);
    say('到地图边啦，掉头回维港吧');
  }
  /* 低空擦楼（宽容处理：减速+提示，不坠毁） */
  if(plane.alt<0.52){
    for(const b of buildings){
      if(Math.abs(b.x-plane.x)<26&&Math.abs(b.y-plane.y)<26&&b.h>55){
        plane.speed=Math.max(70,plane.speed-260*dt);shake=Math.min(6,shake+dt*30);
        say('太低啦！按 Q 拉高一点');break;
      }
    }
  }
  shake=Math.max(0,shake-dt*14);
  /* 检查点 */
  const cp=route[cpIndex];
  if(cp&&dist(plane.x,plane.y,cp.x,cp.y)<100){
    if(Math.abs(plane.alt-cp.alt)<0.42){
      const leg=elapsed-lastCpAt;lastCpAt=elapsed;
      const gain=100+Math.max(0,Math.round(90-leg*2));score+=gain;
      spawnBurst(cp.x,cp.y-(cp.alt-0.35)*130);
      popups.push({x:cp.x,y:cp.y-(cp.alt-0.35)*130-96,text:'+'+gain+' 分',life:1.8});
      cpIndex++;say(cpIndex>=route.length?'送达啦！🎉':'✔ '+cp.name+' 完成');
      if(cpIndex>=route.length)state='done';
    }else say(plane.alt<cp.alt?'金圈在上方，按 Q 爬升':'金圈在下方，按 E 下降');
  }
  if(msgT>0)msgT-=dt;
  /* 相机跟随（朝飞行方向预看） */
  const look=130;
  cam.x=lerp(cam.x,plane.x+Math.cos(plane.ang)*look,Math.min(1,dt*3.2));
  cam.y=lerp(cam.y,plane.y+Math.sin(plane.ang)*look,Math.min(1,dt*3.2));
}
function say(t){if(msg!==t||msgT<=0){msg=t;msgT=2.4;}}


/* ---------- 主循环 ---------- */
let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(!shot)update(dt);draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
/* 检查点庆祝粒子 */
function spawnBurst(x,y){
  const cols=['#ffd479','#7ee2a0','#ff9d7a','#a8dcff','#fff3d6'];
  for(let i=0;i<42;i++){const a=Math.random()*6.29,v=40+Math.random()*150;
    particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,life:.9+Math.random()*.9,c:cols[i%cols.length],r:2+Math.random()*3});}
}
