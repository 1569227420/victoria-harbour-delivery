// HUD and screens: mission panel, minimap, compass, instruments, start and finish cards.
/* ---------- HUD ---------- */
function panel(x,y,w,h){
  ctx.fillStyle='rgba(7,30,44,.72)';
  ctx.beginPath();ctx.roundRect(x,y,w,h,14);ctx.fill();
  ctx.strokeStyle='rgba(255,205,120,.4)';ctx.lineWidth=1.2;ctx.stroke();
}
function drawHUD(cp){
  /* 左上任务 */
  panel(16,16,348,cp?148:96);
  ctx.textAlign='left';
  ctx.fillStyle='#ffd479';ctx.font='700 19px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('✈ 维港小飞机 · 送货航线',34,46);
  ctx.fillStyle='rgba(215,235,245,.92)';ctx.font='14px "PingFang SC","Microsoft YaHei",sans-serif';
  if(cp){
    const d=Math.round(dist(plane.x,plane.y,cp.x,cp.y));
    ctx.fillText(`第 ${cpIndex+1}/${route.length} 站：${cp.name}`,34,74);
    ctx.fillText(`距离 ${d} m · 建议高度 ${Math.round(cp.alt*300)} m`,34,96);
    const mm=(elapsed/60)|0,ss=String((elapsed%60)|0).padStart(2,'0');
    ctx.fillStyle='#ffe9c4';ctx.font='700 15px sans-serif';
    ctx.fillText(`⏱ ${mm}:${ss}    ★ 得分 ${score}`,34,120);
  }else ctx.fillText('全部送达！',34,74);
  /* 进度点 */
  route.forEach((p,i)=>{
    ctx.fillStyle=i<cpIndex?'#7ee2a0':(i===cpIndex?'#ffd479':'rgba(255,255,255,.35)');
    ctx.beginPath();ctx.arc(42+i*22,140,i===cpIndex?6:4.5,0,6.29);ctx.fill();
  });
  /* 右下仪表 */
  panel(W-216,H-108,200,92);
  ctx.fillStyle='#ffe9c4';ctx.font='700 16px sans-serif';
  ctx.fillText(`速度 ${Math.round(plane.speed*0.9)} kt`,W-198,H-76);
  ctx.fillText(`高度 ${Math.round(plane.alt*300)} m`,W-198,H-50);
  /* 高度条 */
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.roundRect(W-198,H-40,164,8,4);ctx.fill();
  ctx.fillStyle='#ffd479';ctx.beginPath();
  ctx.roundRect(W-198,H-40,164*(plane.alt-0.35)/1.35,8,4);ctx.fill();
  if(cp){ /* 建议高度刻度 */
    const gx=W-198+164*(cp.alt-0.35)/1.35;
    ctx.fillStyle='#7ee2a0';ctx.fillRect(gx-1.5,H-44,3,16);
  }
  /* 底部操作提示 */
  ctx.textAlign='center';ctx.fillStyle='rgba(235,245,250,.88)';
  ctx.font='13.5px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('A/D 转向 · W 加速 · S 减速 · Q/E 升降 · 按住鼠标朝指针飞 · 滚轮调高度 · P 暂停',W/2,H-18);
  /* 消息 */
  if(msgT>0&&msg){
    ctx.font='700 21px "PingFang SC","Microsoft YaHei",sans-serif';
    const mw=ctx.measureText(msg).width+44;
    panel(W/2-mw/2,86,mw,44);
    ctx.fillStyle='#ffe9c4';ctx.fillText(msg,W/2,115);
  }
  /* 目标方向箭头（目标在屏幕外时） */
  if(cp&&state==='playing'){
    const sx=cp.x-cam.x+W/2, sy=cp.y-cam.y+H/2;
    if(sx<40||sx>W-40||sy<40||sy>H-40){
      const a=Math.atan2(sy-H/2,sx-W/2);
      const ax=W/2+Math.cos(a)*(Math.min(W,H)/2-64), ay=H/2+Math.sin(a)*(Math.min(W,H)/2-64);
      ctx.save();ctx.translate(ax,ay);ctx.rotate(a);
      ctx.fillStyle='#ffd479';
      poly([[20,0],[-12,-12],[-5,0],[-12,12]],'#ffd479');
      ctx.restore();
      ctx.fillStyle='#ffe9c4';ctx.font='700 14px sans-serif';
      ctx.fillText(Math.round(dist(plane.x,plane.y,cp.x,cp.y))+' m',ax,ay+34);
    }
  }
  drawMinimap(cp);
  /* 顶部航向罗盘 */
  const hd=((plane.ang*180/Math.PI)+90+360)%360;
  panel(W/2-150,14,300,34);
  ctx.textAlign='center';ctx.font='700 14px sans-serif';
  for(let k=-3;k<=3;k++){const deg=Math.round((hd+k*15+360)%360);
    const name=deg===0?'北 N':deg===90?'东 E':deg===180?'南 S':deg===270?'西 W':String(deg);
    ctx.fillStyle=k===0?'#ffd479':'rgba(210,232,244,.75)';
    ctx.fillText(name,W/2+k*42,37);}
  ctx.fillStyle='#ffd479';poly([[W/2-6,14],[W/2+6,14],[W/2,23]],'#ffd479');
}
function drawMinimap(cp){
  const mw=252,mh=156,mx=W-mw-16,my=16,sx=mw/WORLD.w,sy=mh/WORLD.h;
  panel(mx-8,my-8,mw+16,mh+16);
  ctx.save();ctx.beginPath();ctx.roundRect(mx,my,mw,mh,9);ctx.clip();
  ctx.fillStyle='#14586e';ctx.fillRect(mx,my,mw,mh);
  for(const land of [KOWLOON,HKISLAND,LANTAU,TSINGYI]){
    ctx.beginPath();
    land.forEach(([x,y],i)=>i?ctx.lineTo(mx+x*sx,my+y*sy):ctx.moveTo(mx+x*sx,my+y*sy));
    ctx.closePath();ctx.fillStyle='#6d8f63';ctx.fill();
  }
  ctx.strokeStyle='rgba(255,205,100,.75)';ctx.lineWidth=1.6;ctx.setLineDash([4,4]);
  ctx.beginPath();route.forEach((p,i)=>i?ctx.lineTo(mx+p.x*sx,my+p.y*sy):ctx.moveTo(mx+p.x*sx,my+p.y*sy));
  ctx.stroke();ctx.setLineDash([]);
  route.forEach((p,i)=>{
    ctx.fillStyle=i<cpIndex?'#7ee2a0':(i===cpIndex?'#ffd479':'rgba(255,255,255,.6)');
    ctx.beginPath();ctx.arc(mx+p.x*sx,my+p.y*sy,i===cpIndex?4.5:3,0,6.29);ctx.fill();
  });
  ctx.save();ctx.translate(mx+plane.x*sx,my+plane.y*sy);ctx.rotate(plane.ang);
  poly([[8,0],[-6,-5],[-3,0],[-6,5]],'#fff');
  ctx.restore();
  ctx.restore();
  ctx.fillStyle='rgba(255,233,196,.95)';ctx.font='600 12px "PingFang SC",sans-serif';ctx.textAlign='left';
  ctx.fillText('维多利亚港',mx+8,my+17);
}
function drawCenter(title,sub){
  ctx.fillStyle='rgba(6,24,36,.55)';ctx.fillRect(0,0,W,H);
  ctx.textAlign='center';ctx.fillStyle='#ffe9c4';
  ctx.font='700 44px "PingFang SC","Microsoft YaHei",sans-serif';ctx.fillText(title,W/2,H/2-8);
  ctx.font='18px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillStyle='rgba(220,238,248,.95)';ctx.fillText(sub,W/2,H/2+34);
}
function drawStart(){
  ctx.fillStyle='rgba(6,24,36,.42)';ctx.fillRect(0,0,W,H);
  panel(W/2-330,H/2-196,660,392);
  ctx.textAlign='center';
  ctx.fillStyle='#ffd479';ctx.font='700 52px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('维港小飞机',W/2,H/2-118);
  ctx.fillStyle='rgba(200,228,242,.95)';ctx.font='17px sans-serif';
  ctx.fillText('VICTORIA HARBOUR DELIVERY',W/2,H/2-84);
  ctx.fillStyle='#eef6fa';ctx.font='19px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('开着小飞机穿越维多利亚港，把包裹送遍六站：',W/2,H/2-34);
  ctx.font='16.5px "PingFang SC","Microsoft YaHei",sans-serif';ctx.fillStyle='rgba(220,238,248,.94)';
  ctx.fillText('中环码头 → 天星小轮 → 尖沙咀钟楼 → 启德跑道 → 会展中心 → 青马大桥',W/2,H/2+2);
  ctx.fillText('A/D 转向 · W/S 加减速 · Q/E 升降 · 按住鼠标朝指针飞',W/2,H/2+42);
  ctx.fillText('穿过金色圆圈即可送达，留意建议高度哦',W/2,H/2+72);
  const bw=250,bh=56,bx=W/2-bw/2,by=H/2+102;
  const grad=ctx.createLinearGradient(bx,by,bx,by+bh);
  grad.addColorStop(0,'#ffb84d');grad.addColorStop(1,'#f07f3c');
  ctx.fillStyle=grad;ctx.beginPath();ctx.roundRect(bx,by,bw,bh,28);ctx.fill();
  ctx.fillStyle='#fff7ea';ctx.font='700 23px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('✈ 开始飞行',W/2,by+37);
  ctx.font='13px "PingFang SC",sans-serif';ctx.fillStyle='rgba(200,225,238,.8)';
  ctx.fillText('点击任意处或按 Enter 开始',W/2,by+bh+30);
}
function drawDone(){
  const t=Math.round(elapsed),mm=(t/60)|0,ss=String(t%60).padStart(2,'0');
  ctx.fillStyle='rgba(6,24,36,.5)';ctx.fillRect(0,0,W,H);
  panel(W/2-300,H/2-170,600,340);
  ctx.textAlign='center';
  ctx.font='56px sans-serif';ctx.fillText('🎉',W/2,H/2-78);
  ctx.fillStyle='#ffd479';ctx.font='700 42px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('包裹全部送达！',W/2,H/2-18);
  ctx.fillStyle='#eef6fa';ctx.font='20px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(`用时 ${mm} 分 ${ss} 秒 · 六站全通 · 得分 ${score}`,W/2,H/2+28);
  const stars=elapsed<95?3:elapsed<140?2:1;
  ctx.font='40px sans-serif';ctx.fillStyle='#ffd479';
  ctx.fillText('★'.repeat(stars)+'☆'.repeat(3-stars),W/2,H/2+72);
  ctx.font='16px "PingFang SC","Microsoft YaHei",sans-serif';ctx.fillStyle='rgba(220,238,248,.92)';
  ctx.fillText('维港的黄昏，今天也归你啦。',W/2,H/2+104);
  ctx.fillStyle='#ffd479';ctx.font='700 19px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText('按 Enter 或点击，再飞一圈',W/2,H/2+140);
}

