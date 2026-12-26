// Canvas rendering: sunset harbour, extruded landmarks, ferry, bridge, plane and particles.
/* ---------- 绘制工具 ---------- */
function poly(pts,fill,stroke,lw){
  ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);
  ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||2;ctx.stroke();}
}
function label(x,y,text,en,color){
  ctx.font='600 15px "PingFang SC","Microsoft YaHei",sans-serif';
  const w1=ctx.measureText(text).width;
  ctx.font='11px sans-serif';const w2=en?ctx.measureText(en).width:0;
  const bw=Math.max(w1,w2)+20,bh=en?40:26;
  const bx=x-bw/2,by=y-bh-16;
  ctx.fillStyle='rgba(8,32,46,.78)';
  ctx.beginPath();ctx.roundRect(bx,by,bw,bh,9);ctx.fill();
  ctx.strokeStyle=color||'rgba(255,205,120,.55)';ctx.lineWidth=1;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x,by+bh);ctx.lineTo(x-5,by+bh+8);ctx.lineTo(x+5,by+bh+8);ctx.closePath();
  ctx.fillStyle='rgba(8,32,46,.78)';ctx.fill();
  ctx.textAlign='center';
  ctx.fillStyle='#ffe9c4';ctx.font='600 15px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(text,x,by+19);
  if(en){ctx.fillStyle='rgba(190,220,235,.9)';ctx.font='11px sans-serif';ctx.fillText(en,x,by+34);}
  ctx.fillStyle='#ffd479';ctx.beginPath();ctx.arc(x,y,3.5,0,6.29);ctx.fill();
}
function extrude(x,y,w,d,h,roof,side){
  const ox=-h*0.34,oy=-h;
  poly([[x-w/2,y+d/2],[x+w/2,y+d/2],[x+w/2+ox,y+d/2+oy],[x-w/2+ox,y+d/2+oy]],side);
  poly([[x+w/2,y-d/2],[x+w/2,y+d/2],[x+w/2+ox,y+d/2+oy],[x+w/2+ox,y-d/2+oy]],shade(side,-18));
  ctx.fillStyle=roof;ctx.fillRect(x-w/2+ox,y-d/2+oy,w,d);
  ctx.strokeStyle='rgba(20,40,55,.25)';ctx.lineWidth=1;ctx.strokeRect(x-w/2+ox,y-d/2+oy,w,d);
  return {ox,oy};
}
function shade(hex,amt){
  const n=parseInt(hex.slice(1),16);
  const r=clamp((n>>16)+amt,0,255),g=clamp((n>>8&255)+amt,0,255),b=clamp((n&255)+amt,0,255);
  return `rgb(${r},${g},${b})`;
}

/* ---------- 主绘制 ---------- */
function draw(){
  /* 黄昏天空底（地图外） */
  const sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,'#f7b267');sky.addColorStop(.45,'#e8836b');sky.addColorStop(1,'#31556e');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);

  const shx=shake?(Math.random()-.5)*shake:0, shy=shake?(Math.random()-.5)*shake:0;
  ctx.save();
  ctx.translate(W/2-cam.x+shx,H/2-cam.y+shy);
  const vx=cam.x-W/2-80,vy=cam.y-H/2-80,vw=W+160,vh=H+160;
  const inView=(x,y,m=120)=>x>vx-m&&x<vx+vw+m&&y>vy-m&&y<vy+vh+m;

  /* 海水 */
  const sea=ctx.createLinearGradient(0,520,0,1500);
  sea.addColorStop(0,'#1d6f83');sea.addColorStop(.5,'#14586e');sea.addColorStop(1,'#0d4258');
  ctx.fillStyle=sea;ctx.fillRect(0,0,WORLD.w,WORLD.h);
  /* 夕阳水面光带 */
  const glow=ctx.createRadialGradient(1650,940,60,1650,940,900);
  glow.addColorStop(0,'rgba(255,190,110,.34)');glow.addColorStop(1,'rgba(255,190,110,0)');
  ctx.fillStyle=glow;ctx.fillRect(600,300,2200,1300);
  /* 落日与光晕（西边海面） */
  const sunX=430,sunY=1010;
  const sunGlow=ctx.createRadialGradient(sunX,sunY,10,sunX,sunY,520);
  sunGlow.addColorStop(0,'rgba(255,214,150,.85)');sunGlow.addColorStop(.18,'rgba(255,170,95,.42)');sunGlow.addColorStop(1,'rgba(255,150,80,0)');
  ctx.fillStyle=sunGlow;ctx.fillRect(sunX-540,sunY-540,1080,1080);
  ctx.fillStyle='#fff0c8';ctx.beginPath();ctx.arc(sunX,sunY,44,0,6.29);ctx.fill();
  ctx.fillStyle='rgba(255,190,110,.9)';ctx.beginPath();ctx.arc(sunX,sunY,36,0,6.29);ctx.fill();
  /* 地标倒影光柱 */
  for(const [rx,rw,rc] of [[1635,64,'255,215,150'],[1090,54,'255,225,180'],[2075,90,'190,230,240'],[1585,34,'255,230,190']]){
    for(let i=0;i<9;i++){const yy=1030+i*26+Math.sin(simT*2+i)*3;
      ctx.strokeStyle=`rgba(${rc},${.20-i*.018})`;ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(rx-rw/2+Math.sin(simT*1.7+i*2.1)*7,yy);ctx.lineTo(rx+rw/2+Math.cos(simT*1.5+i)*7,yy);ctx.stroke();}
  }
  /* 波光 */
  ctx.lineCap='round';
  for(const s of sparkles){
    if(!inView(s.x,s.y,40))continue;
    const a=.10+.16*Math.abs(Math.sin(simT*1.4+s.p));
    ctx.strokeStyle=`rgba(255,225,170,${a})`;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+s.l,s.y);ctx.stroke();
  }
  /* 航道虚线 */
  ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=2;ctx.setLineDash([14,16]);
  ctx.beginPath();ctx.moveTo(120,955);ctx.quadraticCurveTo(1700,880,3300,940);ctx.stroke();
  ctx.setLineDash([]);

  /* 陆地 */
  const landGrad=ctx.createLinearGradient(0,0,0,WORLD.h);
  landGrad.addColorStop(0,'#7d9b6a');landGrad.addColorStop(.5,'#6d8f63');landGrad.addColorStop(1,'#55784f');
  for(const land of [KOWLOON,HKISLAND,LANTAU,TSINGYI]){
    poly(land,landGrad,'rgba(246,222,170,.9)',5);
    poly(land,null,'rgba(255,255,255,.35)',1.5);
  }
  for(const t of trees){if(!inView(t.x,t.y,30))continue;
    ctx.fillStyle=`rgba(38,84,44,${t.a})`;ctx.beginPath();ctx.arc(t.x,t.y,t.r,0,6.29);ctx.fill();}
  /* 城区地面 */
  for(const d of districts){
    ctx.fillStyle='rgba(214,196,160,.55)';
    ctx.beginPath();ctx.roundRect(d.x-24,d.y-24,d.w+48,d.h+48,36);ctx.fill();
  }
  /* 太平山等高线 */
  for(let i=7;i>=1;i--){
    ctx.beginPath();
    ctx.ellipse(1470,1560,i*62,i*40,-0.25,0,6.29);
    ctx.fillStyle=`rgba(${86-i*5},${128-i*6},${74-i*4},.55)`;ctx.fill();
    ctx.strokeStyle='rgba(240,255,220,.18)';ctx.lineWidth=1.5;ctx.stroke();
  }
  /* 山顶缆车线 */
  ctx.strokeStyle='rgba(255,240,200,.75)';ctx.lineWidth=2.5;ctx.setLineDash([7,6]);
  ctx.beginPath();ctx.moveTo(1560,1240);ctx.quadraticCurveTo(1500,1400,1470,1535);ctx.stroke();ctx.setLineDash([]);
  /* 其他山丘 */
  for(const [hx,hy,hs] of [[420,300,1],[2920,300,.9],[2700,1620,1.1],[420,1500,1.2],[2250,1750,.8]]){
    for(let i=5;i>=1;i--){ctx.beginPath();ctx.ellipse(hx,hy,i*54*hs,i*34*hs,.3,0,6.29);
      ctx.fillStyle=`rgba(80,120,70,${.16+.07*(6-i)})`;ctx.fill();}
  }
  /* 道路 */
  ctx.strokeStyle='rgba(255,244,214,.5)';ctx.lineWidth=5;ctx.lineCap='round';
  const roads=[[[200,640],[1200,700],[2200,660],[3250,560]],[[900,1180],[1800,1150],[2700,1170],[3350,1200]],
               [[1500,120],[1560,700]],[[2400,140],[2420,700]],[[1000,1300],[1400,1750],[2200,1950]]];
  for(const r of roads){ctx.beginPath();ctx.moveTo(r[0][0],r[0][1]);
    for(let i=1;i<r.length;i++)ctx.lineTo(r[i][0],r[i][1]);ctx.stroke();}

  /* 启德跑道 */
  ctx.save();ctx.translate(2560,735);ctx.rotate(-0.06);
  ctx.fillStyle='#5b6670';ctx.fillRect(-230,-26,460,52);
  ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.setLineDash([26,20]);
  ctx.beginPath();ctx.moveTo(-215,0);ctx.lineTo(215,0);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle='#fff';ctx.font='700 20px sans-serif';ctx.textAlign='center';ctx.fillText('13',-195,7);ctx.fillText('31',195,7);
  for(let i=0;i<=10;i++){const lx=-220+i*44,blink=.55+.45*Math.sin(simT*4-i);
    ctx.fillStyle=`rgba(255,214,120,${blink})`;
    ctx.beginPath();ctx.arc(lx,-30,3,0,6.29);ctx.arc(lx,30,3,0,6.29);ctx.fill();}
  ctx.restore();

  /* 青马大桥 */
  drawBridge();
  /* 普通建筑 */
  for(const b of buildings){
    if(!inView(b.x,b.y,140))continue;
    /* 黄昏长影（朝东拖出） */
    ctx.fillStyle='rgba(24,44,58,.20)';
    poly([[b.x-b.w/2,b.y+b.d/2],[b.x+b.w/2,b.y+b.d/2],[b.x+b.w/2+b.h*.85,b.y+b.d/2+b.h*.34],[b.x-b.w/2+b.h*.85,b.y+b.d/2+b.h*.34]],'rgba(24,44,58,.20)');
    const {ox,oy}=extrude(b.x,b.y,b.w,b.d,b.h,shade(b.c,26),b.c);
    if(b.h>48){ /* 窗灯 */
      ctx.fillStyle='rgba(255,224,150,.85)';
      for(let wy=0;wy<4;wy++)for(let wx=0;wx<3;wx++)
        if(((b.win*97+wy*7+wx*13)%1)>.45)ctx.fillRect(b.x-b.w/2+ox+4+wx*(b.w-8)/3,b.y+oy+8+wy*(b.h-14)/4,3,4);
    }
  }
  /* 地标建筑 */
  drawIFC();drawBOC();drawICC();drawConvention();drawClockTower();drawPeakTower();drawWheel();drawTram();
  /* 船与天星小轮 */
  for(const b of boats)if(inView(b.x,b.lane,90))drawBoat(b.x,b.lane,b.v>0?0:Math.PI,b.c,b.s);
  const ferryT=(Math.sin(simT*0.16)+1)/2;
  const fx=lerp(1560,1588,ferryT), fy=lerp(1010,828,ferryT);
  drawFerry(fx,fy,Math.cos(simT*0.16)>0?-Math.PI/2:Math.PI/2);
  /* 送货路线（地面投影） */
  ctx.strokeStyle='rgba(255,205,100,.4)';ctx.lineWidth=3;ctx.setLineDash([4,12]);
  ctx.beginPath();
  route.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.setLineDash([]);
  route.forEach((p,i)=>{
    ctx.fillStyle=i<cpIndex?'#7ee2a0':(i===cpIndex?'#ffd479':'rgba(255,255,255,.55)');
    ctx.beginPath();ctx.arc(p.x,p.y,i===cpIndex?7:5,0,6.29);ctx.fill();
  });
  /* 当前金圈 */
  const cp=route[cpIndex];
  if(cp&&(state==='playing'||state==='paused'))drawRing(cp);
  /* 地标标签 */
  for(const lm of landmarks){
    if(!inView(lm.x,lm.y,60))continue;
    if(cp&&dist(lm.x,lm.y,cp.x,cp.y)<70)continue; /* 与当前金圈同名地标不重复标 */
    label(lm.x+(lm.dx||0),lm.y+(lm.dy!==undefined?lm.dy:-(lm.name.includes('太平山')?35:lm.name.includes('青马')?70:150)),lm.name,lm.en);
  }
  if(inView(fx,fy,60))label(fx-100,fy-30,'天星小轮','Star Ferry','rgba(140,230,190,.6)');
  /* 海鸥 */
  ctx.strokeStyle='rgba(255,250,240,.85)';ctx.lineWidth=2.2;ctx.lineCap='round';
  for(const bd of birds){
    const a=simT*bd.v/bd.r+bd.p,bx=bd.cx+Math.cos(a)*bd.r,by=bd.cy+Math.sin(a)*bd.r*.42;
    if(!inView(bx,by,40))continue;
    const flap=Math.sin(simT*9+bd.p*7)*5;
    ctx.beginPath();ctx.moveTo(bx-9,by-flap);ctx.quadraticCurveTo(bx-3,by+2,bx,by);
    ctx.quadraticCurveTo(bx+3,by+2,bx+9,by-flap);ctx.stroke();
  }
  /* 飞机影子 + 飞机 */
  drawPlane();
  /* 庆祝粒子与得分飘字 */
  for(const q of particles){ctx.globalAlpha=Math.max(0,Math.min(1,q.life));
    ctx.fillStyle=q.c;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,6.29);ctx.fill();}
  ctx.globalAlpha=1;
  ctx.textAlign='center';ctx.font='700 26px "PingFang SC","Microsoft YaHei",sans-serif';
  for(const q of popups){ctx.globalAlpha=Math.max(0,Math.min(1,q.life));
    ctx.fillStyle='#ffe9a8';ctx.strokeStyle='rgba(90,50,10,.65)';ctx.lineWidth=4;
    ctx.strokeText(q.text,q.x,q.y);ctx.fillText(q.text,q.x,q.y);}
  ctx.globalAlpha=1;
  /* 云（在飞机上方飘过） */
  for(const c of clouds){
    if(!inView(c.x,c.y,320))continue;
    ctx.fillStyle=`rgba(255,244,230,${c.a})`;
    for(const [dx,dy,rx,ry] of [[0,0,120,34],[-80,10,80,26],[85,8,90,28],[0,-22,76,28]]){
      ctx.beginPath();ctx.ellipse(c.x+dx*c.s,c.y+dy*c.s,rx*c.s,ry*c.s,0,0,6.29);ctx.fill();
    }
  }
  ctx.restore();

  /* 夕阳氛围 + 暗角 */
  const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.78);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,20,40,.34)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
  drawHUD(cp);
  if(state==='ready')drawStart();
  if(state==='paused')drawCenter('暂停中','按 P 继续飞');
  if(state==='done')drawDone();
}

function drawWheel(){
  const x=1448,y=1092,R=52;
  ctx.strokeStyle='rgba(240,248,252,.95)';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(x-34,y+52);ctx.lineTo(x,y);ctx.lineTo(x+34,y+52);ctx.stroke();
  ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,R,0,6.29);ctx.stroke();
  ctx.lineWidth=1.6;ctx.strokeStyle='rgba(255,225,170,.8)';
  ctx.beginPath();ctx.arc(x,y,R-9,0,6.29);ctx.stroke();
  for(let i=0;i<12;i++){const a=simT*.14+i/12*6.29;
    const cx=x+Math.cos(a)*R,cy=y+Math.sin(a)*R;
    ctx.strokeStyle='rgba(240,248,252,.55)';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(cx,cy);ctx.stroke();
    ctx.fillStyle=i%3?'#ffd9a0':'#ff9d7a';
    ctx.beginPath();ctx.roundRect(cx-6,cy-2,12,11,3);ctx.fill();
    ctx.fillStyle='rgba(255,240,200,.95)';ctx.fillRect(cx-4,cy+1,8,4);}
  ctx.fillStyle='#fff3d6';ctx.beginPath();ctx.arc(x,y,6,0,6.29);ctx.fill();
}
function drawTram(){
  const t=(Math.sin(simT*.22)+1)/2;
  const x=lerp(1560,1472,t),y=lerp(1246,1532,t)-Math.sin(t*Math.PI)*26;
  ctx.save();ctx.translate(x,y);ctx.rotate(.98);
  ctx.fillStyle='#2e7d5b';ctx.beginPath();ctx.roundRect(-17,-8,34,16,4);ctx.fill();
  ctx.fillStyle='#fff3d6';for(let i=0;i<4;i++)ctx.fillRect(-13+i*8,-5,6,7);
  ctx.restore();
}
function drawBridge(){
  const x=760,y1=700,y2=1190;
  ctx.strokeStyle='rgba(240,246,250,.95)';ctx.lineWidth=13;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(x,y2);ctx.stroke();
  ctx.strokeStyle='rgba(90,120,140,.8)';ctx.lineWidth=2;ctx.setLineDash([16,14]);
  ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(x,y2);ctx.stroke();ctx.setLineDash([]);
  /* 桥面车流灯 */
  for(let i=0;i<10;i++){const yy=y1+((simT*66+i*53)%(y2-y1));
    ctx.fillStyle=i%2?'rgba(255,240,200,.95)':'rgba(255,120,100,.9)';
    ctx.beginPath();ctx.arc(x+(i%2?-4:4),yy,2.6,0,6.29);ctx.fill();}
  for(const ty of [835,1055]){
    ctx.fillStyle='#eef4f8';ctx.fillRect(x-9,ty-58,18,116);
    ctx.fillStyle='#c8d6e0';ctx.fillRect(x-9,ty-58,7,116);
    ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.6;
    for(let i=-5;i<=5;i++){if(!i)continue;
      ctx.beginPath();ctx.moveTo(x,ty-54);ctx.lineTo(x+(i>0?26:-26),ty+i*34);ctx.stroke();}
  }
}
function drawIFC(){
  const x=1635,y=1135,h=215;
  const {ox,oy}=extrude(x,y,54,44,h,'#dcebf5','#9db8cc');
  ctx.fillStyle='rgba(255,230,170,.9)';
  for(let i=0;i<12;i++)ctx.fillRect(x-20+ox,y+oy+16+i*16,40,3);
  ctx.strokeStyle='#eaf4fb';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.lineTo(x+ox,y+oy-34);ctx.stroke();
  ctx.fillStyle='#ff6b5e';ctx.beginPath();ctx.arc(x+ox,y+oy-36,4,0,6.29);ctx.fill();
}
function drawBOC(){
  const x=1785,y=1195,h=185,ox=-h*.34,oy=-h;
  poly([[x-30,y+22],[x+30,y+22],[x+ox,y+oy]],'#b9cddd','rgba(40,70,95,.5)',1.5);
  ctx.strokeStyle='rgba(35,65,90,.75)';ctx.lineWidth=2.4;
  for(let i=0;i<4;i++){
    const t0=i/4,t1=(i+1)/4;
    const lx0=lerp(x-30,x+ox,t0),rx0=lerp(x+30,x+ox,t0),yy0=lerp(y+22,y+oy,t0);
    const lx1=lerp(x-30,x+ox,t1),rx1=lerp(x+30,x+ox,t1),yy1=lerp(y+22,y+oy,t1);
    ctx.beginPath();ctx.moveTo(lx0,yy0);ctx.lineTo(rx1,yy1);ctx.moveTo(rx0,yy0);ctx.lineTo(lx1,yy1);ctx.stroke();
  }
  ctx.strokeStyle='#dfeaf2';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.lineTo(x+ox+8,y+oy-30);ctx.stroke();
}
function drawICC(){
  const x=1090,y=720,h=200;
  const {ox,oy}=extrude(x,y,50,42,h,'#e6ddcf','#b3a58e');
  ctx.fillStyle='rgba(255,224,160,.85)';
  for(let i=0;i<11;i++)ctx.fillRect(x-18+ox,y+oy+14+i*16,36,3);
}
function drawConvention(){
  const x=2075,y=1135;
  ctx.fillStyle='#cfe3ea';
  ctx.beginPath();ctx.ellipse(x,y-26,86,44,0,Math.PI,0);ctx.fill();
  ctx.strokeStyle='rgba(70,110,135,.65)';ctx.lineWidth=2;
  for(let i=-3;i<=3;i++){ctx.beginPath();ctx.ellipse(x,y-26,Math.abs(i)*24+8,44,0,Math.PI,0);ctx.stroke();}
  ctx.fillStyle='#9db8c6';ctx.fillRect(x-86,y-28,172,26);
}
function drawClockTower(){
  const x=1585,y=795;
  extrude(x,y,24,24,86,'#e8d9bd','#c9b28a');
  ctx.fillStyle='#fff8ea';ctx.beginPath();ctx.arc(x-29,y-72,11,0,6.29);ctx.fill();
  ctx.strokeStyle='#6b543a';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-29,y-72);ctx.lineTo(x-29,y-80);ctx.moveTo(x-29,y-72);ctx.lineTo(x-23,y-69);ctx.stroke();
}
function drawPeakTower(){
  const x=1470,y=1545;
  ctx.fillStyle='#f0e6d2';ctx.beginPath();ctx.ellipse(x,y,38,11,0,0,6.29);ctx.fill();
  ctx.fillStyle='#8a6f4d';ctx.fillRect(x-6,y,12,26);
  ctx.fillStyle='rgba(255,230,170,.95)';
  for(let i=-3;i<=3;i++)ctx.fillRect(x+i*10-3,y-5,6,6);
}
function drawBoat(x,y,ang,color,s){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);ctx.scale(s,s);
  ctx.strokeStyle='rgba(255,255,255,.4)';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(-26,0);ctx.lineTo(-50,-8);ctx.moveTo(-26,0);ctx.lineTo(-50,8);ctx.stroke();
  poly([[30,0],[12,-10],[-26,-10],[-32,0],[-26,10],[12,10]],color,'rgba(20,50,70,.4)',1.5);
  ctx.fillStyle='rgba(255,255,255,.92)';ctx.fillRect(-14,-7,24,14);
  ctx.restore();
}
function drawFerry(x,y,ang){
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(-34,0);ctx.lineTo(-86,-16);ctx.moveTo(-34,0);ctx.lineTo(-86,16);ctx.stroke();
  poly([[42,0],[20,-15],[-34,-15],[-42,0],[-34,15],[20,15]],'#1e6b4f','rgba(10,40,30,.5)',2);
  ctx.fillStyle='#f6f1e2';ctx.fillRect(-30,-11,56,22);
  ctx.fillStyle='#1e6b4f';ctx.fillRect(-30,-11,56,5);ctx.fillRect(-30,6,56,5);
  ctx.fillStyle='#33566b';
  for(let i=0;i<6;i++)ctx.fillRect(-24+i*9,-4,6,8);
  ctx.fillStyle='#222';ctx.fillRect(2,-4,10,8);
  ctx.restore();
}
function drawRing(cp){
  const pulse=1+Math.sin(simT*3.2)*0.06;
  const lift=(cp.alt-0.35)*130;
  /* 地面光柱 */
  const grad=ctx.createLinearGradient(cp.x,cp.y,cp.x,cp.y-lift-90);
  grad.addColorStop(0,'rgba(255,205,100,.30)');grad.addColorStop(1,'rgba(255,205,100,0)');
  ctx.fillStyle=grad;ctx.fillRect(cp.x-46,cp.y-lift-90,92,lift+90);
  ctx.save();ctx.translate(cp.x,cp.y-lift);
  ctx.strokeStyle='#ffd479';ctx.lineWidth=7;ctx.setLineDash([20,12]);ctx.lineDashOffset=-simT*46;
  ctx.beginPath();ctx.arc(0,0,74*pulse,0,6.29);ctx.stroke();
  ctx.setLineDash([]);ctx.strokeStyle='rgba(255,240,200,.9)';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.arc(0,0,60*pulse,0,6.29);ctx.stroke();
  ctx.font='30px sans-serif';ctx.textAlign='center';ctx.fillText('📦',0,11);
  ctx.restore();
  label(cp.x,cp.y-lift-92,cp.name,cp.en,'rgba(255,205,100,.95)');
}
function drawPlane(){
  const lift=(plane.alt-0.35)*130;
  const sx=plane.x+lift*0.55,sy=plane.y+lift*0.75;
  /* 影子 */
  ctx.save();ctx.translate(sx,sy);ctx.rotate(plane.ang);
  ctx.fillStyle=`rgba(6,30,44,${clamp(.34-plane.alt*.12,.1,.3)})`;
  ctx.beginPath();ctx.ellipse(0,0,34,10,0,0,6.29);ctx.fill();
  ctx.fillRect(-6,-34,13,68);
  ctx.restore();
  /* 尾迹云 */
  for(const q of trail){ctx.fillStyle=`rgba(255,246,232,${q.a*.30})`;
    ctx.beginPath();ctx.arc(q.x,q.y,3+(1-q.a)*11,0,6.29);ctx.fill();}
  /* 机身 */
  ctx.save();ctx.translate(plane.x,plane.y-lift);ctx.rotate(plane.ang);
  const bankScale=1-Math.abs(plane.bank)*0.22;
  ctx.scale(1,bankScale);
  /* 机翼 */
  const wing=ctx.createLinearGradient(0,-52,0,52);
  wing.addColorStop(0,'#f4f7fa');wing.addColorStop(.5,'#dbe6ee');wing.addColorStop(1,'#f4f7fa');
  ctx.fillStyle=wing;
  poly([[10,-8],[-8,-54],[-20,-54],[-14,-8]],wing,'rgba(60,90,115,.45)',1.5);
  poly([[10,8],[-8,54],[-20,54],[-14,8]],wing,'rgba(60,90,115,.45)',1.5);
  ctx.fillStyle='#e2543e';ctx.fillRect(-20,-54,12,9);ctx.fillRect(-20,45,12,9);
  /* 尾翼 */
  poly([[-30,-5],[-44,-24],[-50,-24],[-42,-4]],'#e8eff5','rgba(60,90,115,.4)',1.2);
  poly([[-30,5],[-44,24],[-50,24],[-42,4]],'#e8eff5','rgba(60,90,115,.4)',1.2);
  poly([[-34,0],[-48,-3],[-48,3]],'#e2543e');
  /* 机身 */
  const body=ctx.createLinearGradient(0,-13,0,13);
  body.addColorStop(0,'#ffffff');body.addColorStop(.55,'#eef3f7');body.addColorStop(1,'#c9d8e4');
  ctx.fillStyle=body;
  ctx.beginPath();ctx.ellipse(0,0,46,12.5,0,0,6.29);ctx.fill();
  ctx.strokeStyle='rgba(60,90,115,.5)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#e2543e';ctx.fillRect(-16,-12.5,9,25);
  /* 座舱 + 窗 */
  ctx.fillStyle='#274b63';ctx.beginPath();ctx.ellipse(20,0,13,7.5,0,0,6.29);ctx.fill();
  ctx.fillStyle='rgba(190,225,245,.95)';ctx.beginPath();ctx.ellipse(24,-2,7,4,0,0,6.29);ctx.fill();
  ctx.fillStyle='#7fa6bd';
  for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(2-i*9,-8.5,2.4,0,6.29);ctx.fill();
                      ctx.beginPath();ctx.arc(2-i*9,8.5,2.4,0,6.29);ctx.fill();}
  /* 螺旋桨 */
  ctx.save();ctx.translate(47,0);ctx.rotate(simT*42);
  ctx.fillStyle='rgba(40,55,70,.55)';
  ctx.beginPath();ctx.ellipse(0,0,3.4,27,0,0,6.29);ctx.fill();
  ctx.restore();
  ctx.fillStyle='#e2543e';ctx.beginPath();ctx.arc(47,0,4.6,0,6.29);ctx.fill();
  /* 航行灯：左红右绿尾白，闪烁 */
  const blink=(simT*1.6)%1<.62?1:.15;
  ctx.globalAlpha=blink;
  ctx.fillStyle='#ff5040';ctx.beginPath();ctx.arc(-14,-54,4.4,0,6.29);ctx.fill();
  ctx.fillStyle='#3fe07a';ctx.beginPath();ctx.arc(-14,54,4.4,0,6.29);ctx.fill();
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(-49,0,3.6,0,6.29);ctx.fill();
  ctx.globalAlpha=1;
  ctx.restore();
}

