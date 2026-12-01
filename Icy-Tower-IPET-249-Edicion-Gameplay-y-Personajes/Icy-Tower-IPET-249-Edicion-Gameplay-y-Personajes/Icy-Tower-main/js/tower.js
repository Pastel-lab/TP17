
(() => {
  const canvas = document.getElementById('myCanvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score-span');
  const modal = document.getElementById('over-modal');
  const musicModal = document.getElementById('agree-to-sound');
  const heroPath = sessionStorage.getItem('hero') || '../image/hero1_2.png';
  const hero = new Image(); hero.src = heroPath;
  const platformImgs = ['../image/first_block.png','../image/second-block.png','../image/third-block.png'].map(src => { const i=new Image(); i.src=src; return i; });
  const music = {
    bg: new Audio('../audio/happy-day-113985.mp3'),
    win: new Audio('../audio/game-bonus-144751.mp3'),
    fail: new Audio('../audio/wah-wah-sad-trombone-6347.mp3')
  };
  music.bg.loop = true; music.bg.volume = .25;
  let soundOn = false, running = true, score = 0, camera = 0, lastTime = 0;
  const keys = {left:false,right:false};
  const W=540,H=760;
  canvas.width=W; canvas.height=H;
  const params = new URLSearchParams(location.search);
  const level=params.get('level') || 'beginner';
  const difficulty = level==='champions' ? 1.25 : level==='advanced' ? 1.1 : 1;
  const player={x:W/2-31,y:H-170,w:62,h:92,vx:0,vy:0,grounded:false,face:1};
  let platforms=[];
  const rand=(a,b)=>Math.random()*(b-a)+a;
  const platformHeight=22;
  function makePlatform(y, first=false) {
    const width=first?190:rand(112,176);
    return {x:first?W/2-width/2:rand(18,W-width-18),y,w:width,h:platformHeight,
      moving:score>12 && Math.random()<.38,dir:Math.random()<.5?-1:1,passed:false};
  }
  platforms.push(makePlatform(H-65,true));
  for(let i=1;i<9;i++) platforms.push(makePlatform(H-65-i*rand(88,112)));
  player.y=H-65-player.h;
  player.vy=-12.8;
  function setScore(n){score=n; scoreEl.textContent=score;}
  function fitCanvas(){
    const maxH=Math.min(window.innerHeight-34,760);
    const maxW=Math.min(window.innerWidth-28,540);
    const scale=Math.min(maxW/W,maxH/H);
    canvas.style.width=(W*scale)+'px'; canvas.style.height=(H*scale)+'px';
  }
  window.addEventListener('resize',fitCanvas); fitCanvas();
  function roundedRect(x,y,w,h,r,fill,stroke){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke();}
  }
  function drawBackground(){
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#132b55');g.addColorStop(1,'#07152f');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    // classroom grid and soft chalkboard glow
    ctx.fillStyle='rgba(102,190,255,.08)';for(let y=30;y<H;y+=54)ctx.fillRect(0,y,W,1);
    ctx.fillStyle='rgba(255,210,80,.10)';ctx.fillRect(20,22,W-40,5);
    ctx.fillStyle='rgba(255,255,255,.13)';ctx.font='bold 15px Nunito, sans-serif';ctx.fillText('IPET 249  •  AULA EN ALTURA',24,48);
    for(let i=0;i<7;i++){ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.arc(30+i*80,90+(i%2)*28,2,0,Math.PI*2);ctx.fill();}
  }
  function drawPlatforms(){
    platforms.forEach((p,i)=>{
      const im=platformImgs[Math.min(2,Math.floor(score/18))];
      if(im.complete&&im.naturalWidth){ctx.drawImage(im,p.x,p.y-7,p.w,p.h+13);}
      else {roundedRect(p.x,p.y,p.w,p.h,7,'#e5a52e','#fff0a6');}
      ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(p.x+10,p.y-2,p.w-20,3);
    });
  }
  function drawPlayer(){
    if(hero.complete&&hero.naturalWidth){
      ctx.save(); if(player.face<0){ctx.translate(player.x+player.w,0);ctx.scale(-1,1);ctx.drawImage(hero,0,player.y,player.w,player.h);}else ctx.drawImage(hero,player.x,player.y,player.w,player.h);ctx.restore();
    }else{roundedRect(player.x,player.y,player.w,player.h,18,'#e91e63','#fff');}
  }
  function draw(){
    drawBackground();drawPlatforms();drawPlayer();
    // small progress marker
    roundedRect(W-22,72,8,H-150,4,'rgba(255,255,255,.14)');
    roundedRect(W-22,Math.max(72,H-78-score*2.4),8,Math.min(H-150,score*2.4+8),4,'#ffcf45');
  }
  function endGame(){
    if(!running)return;running=false;
    let achievedRecord=false;
    if(soundOn){music.bg.pause();music.fail.play().catch(()=>{});}
    const user=JSON.parse(sessionStorage.getItem('currentUser')||'null');
    if(user){
      const old=user.highScore||0, second=user.secondScore||0;
      achievedRecord=score>old;
      if(score>old){user.secondScore=old;user.highScore=score;}
      else if(score>second)user.secondScore=score;
      const stored=JSON.parse(localStorage.getItem(user.userName)||'{}');
      stored.highScore=user.highScore;stored.secondScore=user.secondScore;
      localStorage.setItem(user.userName,JSON.stringify(stored));
      sessionStorage.setItem('currentUser',JSON.stringify(user));
    }
    document.getElementById('final-score').textContent=score;
    document.getElementById('game-over-hero').src=heroPath;
    document.getElementById('record-note').textContent=achievedRecord?'¡Nuevo récord escolar!':'¡Buen intento! Cada salto te acerca más alto.';
    modal.classList.add('show');
  }
  function update(dt){
    const step=Math.min(dt/16.67,2);
    if(keys.left){player.vx-=.72*step;player.face=-1;}
    if(keys.right){player.vx+=.72*step;player.face=1;}
    player.vx=Math.max(-6.2,Math.min(6.2,player.vx));
    if(!keys.left&&!keys.right)player.vx*=Math.pow(.84,step);
    const oldBottom=player.y+player.h;
    player.x+=player.vx*step;
    if(player.x<-player.w*.35)player.x=W-player.w*.65;
    if(player.x>W-player.w*.65)player.x=-player.w*.35;
    player.vy+=.48*step*difficulty;
    player.y+=player.vy*step;
    platforms.forEach(p=>{
      if(p.moving){p.x+=p.dir*1.25*step*difficulty;if(p.x<8||p.x+p.w>W-8)p.dir*=-1;}
      // narrow inset foot hitbox; only land while descending through the top surface
      const inset=player.w*.22, left=player.x+inset, right=player.x+player.w-inset;
      if(player.vy>0 && oldBottom<=p.y+5 && player.y+player.h>=p.y &&
         right>p.x+7 && left<p.x+p.w-7){
        player.y=p.y-player.h;player.vy=-13.4*difficulty;player.grounded=true;
        if(!p.passed){p.passed=true;setScore(score+1);}
      }
    });
    if(player.y< H*.38 && player.vy<0){
      const shift=H*.38-player.y;player.y+=shift;camera+=shift;
      platforms.forEach(p=>p.y+=shift);
    }
    platforms=platforms.filter(p=>p.y<H+45);
    while(platforms.length<9){
      const top=Math.min(...platforms.map(p=>p.y));
      platforms.push(makePlatform(top-rand(88,112)));
    }
    if(player.y>H+20)endGame();
  }
  function frame(t){
    if(!running)return;
    const dt=lastTime?Math.min(t-lastTime,34):16.67;lastTime=t;
    update(dt);draw();requestAnimationFrame(frame);
  }
  function key(e,down){
    const k=e.key.toLowerCase();
    if(['arrowleft','arrowright',' ','arrowup','a','d','w'].includes(k))e.preventDefault();
    if(k==='arrowleft'||k==='a')keys.left=down;
    if(k==='arrowright'||k==='d')keys.right=down;
    if(down&&(k===' '||k==='arrowup'||k==='w')&&running&&player.vy>-2)player.vy=-13.8*difficulty;
  }
  document.addEventListener('keydown',e=>key(e,true));
  document.addEventListener('keyup',e=>key(e,false));
  let touchX=null;
  canvas.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX;},{passive:true});
  canvas.addEventListener('touchmove',e=>{if(touchX===null)return;const dx=e.touches[0].clientX-touchX;keys.left=dx<-12;keys.right=dx>12;},{passive:true});
  canvas.addEventListener('touchend',()=>{keys.left=false;keys.right=false;touchX=null;});
  document.getElementById('restart-game').addEventListener('click',()=>location.reload());
  document.getElementById('close-modal').addEventListener('click',()=>modal.classList.remove('show'));
  document.querySelectorAll('#agree-to-sound button').forEach(b=>b.addEventListener('click',()=>{
    musicModal.classList.remove('show');
    if(b.classList.contains('btn-agree')){soundOn=true;music.bg.play().catch(()=>{});}
  }));
  musicModal.classList.add('show');
  draw();requestAnimationFrame(frame);
})();
