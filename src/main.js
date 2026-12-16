(() => {
  'use strict';
  const T=THREE, canvas=document.getElementById('game');
  let renderer;
  try {
    renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  } catch {
    document.getElementById('ui').innerHTML='<section id="overlay"><div class="panel"><h2>WebGL kullanılamıyor</h2>WebGL ve donanım hızlandırmayı etkinleştir.</div></section>';
    return;
  }
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.045,900);
  const coast=Coast.create(scene),ocean=Ocean.create(scene),rider=Rider.create(scene),wake=Wake.create(scene);
  const audio=AudioEngine.create();
  const keys=new Set(),input={x:0,y:0,space:false,held:false};
  const step=1/120;
  const reel=Director.create(),setCamera=Director.cameras(camera,rider);
  const session={duration:0,style:0,view:0,reel};
  let previousScreen='play',cameraCut=true;
  function bestKey(){return 'best.'+session.duration+'.'+session.style;}
  function getBest(){try{return Number(localStorage.getItem('tulaSurf.'+bestKey()))||0;}catch{return 0;}}
  let screen='menu',s=Physics.create(),muted=false,best=0,space=false;
  let last=0,acc=0,clock=0,quality=1,slow=0,fast=0,reset=true;
  try {
    for(const [key,options] of Object.entries({duration:[0,35,120,300],style:[0,1,2]})){
      const value=Number(localStorage.getItem('tulaSurf.'+key));
      if(options.includes(value))session[key]=value;
    }
    best=getBest();
    muted=localStorage.getItem('tulaSurf.mute')==='1';
  } catch {}
  function store(name,value){try{localStorage.setItem('tulaSurf.'+name,value)}catch{}}
  function change(next){
    screen=next;dirty=true;
    acc=0;space=false;
    if(next!=='play')keys.clear();
    ui.update(screen,s,muted,best);
  }
  function start(training=false){
    audio.unlock();reel.reset();Ocean.setStyle(training?0:session.style);
    s=training?Physics.train():Physics.create(session.duration);reset=cameraCut=true;clock=0;
    ui.input.space=false;change('play');
  }
  function home(){Ocean.setStyle(0);reel.reset();reset=true;clock=0;s=Physics.create();change('menu');}
  function pause(){if(screen==='play')change('paused');else if(screen==='replay')reel.player.paused=true;}
  function resume(){if(screen==='paused'){audio.unlock();change('play');}}
  function mute(){muted=!muted;audio.unlock();store('mute',muted?'1':'0');ui.update(screen,s,muted,best);}
  function choose(id){
    rider.select(id);ui.showPlayer(id);store('player',String(id));
  }
  function configure(key,value){
    session[key]=Number(value);store(key,value);best=getBest();
  }
  function cycle(){
    if(screen!=='play'||s.lesson)return;
    session.view=(session.view+1)%Director.views.length;cameraCut=true;
    ui.cameraName(Director.views[session.view]);
  }
  function replay(which='last'){
    if(!['play','paused','end'].includes(screen)||!reel.begin(which))return;
    previousScreen=screen;
    reset=cameraCut=true;change('replay');
  }
  function leave(){
    if(screen!=='replay')return;
    reset=cameraCut=true;change(previousScreen);
  }
  function finish(){
    if(s.lesson)return;
    if(s.score>best){best=s.score;store(bestKey(),best);}
    change('end');
  }
  const ui=UI.create({session,configure,cycle,finish,leave,replay:()=>replay(),bestRide:()=>replay('best'),
    playClip:()=>reel.toggle(),slow:()=>reel.player.speed=reel.player.speed===1?.5:1,
    scrub:value=>{reel.seek(value);reset=true;},choose,start:()=>start(),restart:()=>start(!!s.lesson),train:()=>start(true),pause,resume,home,mute});
  let selected=0;
  try{selected=localStorage.getItem('tulaSurf.player')==='1'?1:0;}catch{}
  rider.portraits(renderer,ui.portraits);
  rider.select(selected);ui.showPlayer(selected);
  ui.update(screen,s,muted,best);
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.code;
    if(screen==='replay'){
      if(e.code==='Escape'||e.code==='KeyV')leave();
      else if(e.code==='Space'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)reel.toggle();}
      else if(e.code==='KeyM'&&!e.repeat)mute();
      return;
    }
    if(!e.repeat&&k==='KeyC'){cycle();return;}
    if(!e.repeat&&k==='KeyV'){replay();return;}
    if(screen==='menu'&&['Digit1','Digit2','ArrowLeft','ArrowRight'].includes(k)){
      e.preventDefault();choose(k==='Digit1'||k==='ArrowLeft'?0:1);return;
    }
    if(!/^(Key[WASDRMP]|Arrow(Up|Down|Left|Right)|Space|Enter|Escape)$/.test(k))return;
    e.preventDefault();
    if(e.repeat)return;
    keys.add(k);
    if(k==='KeyM')mute();
    else if(k==='KeyR')start(!!s.lesson);
    else if(k==='Escape'||k==='KeyP'){
      if(screen==='paused')resume();else if(screen==='end')home();else pause();
    } else if(k==='Space'||k==='Enter'){
      if(screen==='menu'||screen==='end')start(screen==='menu');
      else if(screen==='paused')resume();
      else if(s.lesson?.stage===4)start();else if(k==='Space')space=true;
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{keys.clear();pause();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pause();audio.update(screen,s,true,0);}
    last=0;
  });
  function resize(){
    const w=innerWidth,h=innerHeight;
    camera.aspect=w/h;
    const cap=Math.sqrt(2400000/(w*h));
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,cap)*quality);
    renderer.setSize(w,h,false);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',resize);resize();
  function adapt(ms){
    if(ms>34){slow++;fast=0;}else if(ms<20){fast++;slow=Math.max(0,slow-1);}
    if(slow>22&&quality>.56){quality=Math.max(.56,quality-.11);resize();slow=0;}
    if(fast>260&&quality<1){quality=Math.min(1,quality+.055);resize();fast=0;}
  }
  function simulate(dt){
    const has=(a,b)=>keys.has(a)||keys.has(b);
    input.x=ui.input.x || +has('KeyD','ArrowRight')-has('KeyA','ArrowLeft');
    input.y=ui.input.y || +has('KeyW','ArrowUp')-has('KeyS','ArrowDown');
    if(s.lesson?.stage===4 && ui.input.space){start();return;}
    input.held=keys.has('Space')||ui.input.held;
    acc+=dt;
    while(acc>=step){
      input.space=space||ui.input.space;
      space=ui.input.space=false;
      const before=s.t;
      Physics.step(s,input,step);
      reel.record(s);
      if(s.t<before)reset=cameraCut=true;
      acc-=step;
      if(s.mode==='end'){
        finish();break;
      }
    }
  }
  const {sin,cos,max,min}=Math,lerp=(a,b,f)=>a+(b-a)*f;
  let zoom=0,level=2,side=0,yaw=0;
  function follow(dt){
    const blend=reset?1:1-Math.exp(-6*dt);
    const air=Math.max(0,s.lift);
    const tube=s.barrel?1:0;
    zoom=lerp(zoom,tube,blend);
    const offset=4.56+.085*s.speed+.45*air-.86*zoom;
    const camX=s.x-offset;
    // Follow the curvature of the moving wall. Keep the lens on the
    // shoreward side of the rider and under the edge of a returning lip.
    const desired=Math.max(s.d+.68-.49*zoom-.28*s.turn,4.1);
    side=lerp(side,desired,blend);
    const camZ=Ocean.crest(camX,s.t)+side;
    const deck=s.y-.25*air;
    const curl=Ocean.curl(camX,s.t);
    const targetY=deck+2.16-.76*zoom+.21*air;
    const ceiling=2.06+max(0,1-curl)*4.6;
    level=lerp(level,min(ceiling,targetY),reset?1:1-Math.exp(-8*dt));
    level=max(level,Ocean.height(camX,camZ,s.t)+.77);
    yaw=lerp(yaw,s.turn*.095,blend);
    camera.position.set(camX,level,camZ);
    camera.lookAt(s.x,s.y+.84+air*.02,s.z+.14+yaw*offset);
    camera.fov=56-4*zoom+Math.min(7,air*1.7)+(camera.aspect<1?10:0);
    camera.updateProjectionMatrix();
  }
  function attract(){
    const t=6,x=43,d=4.64,z=Ocean.crest(x,t)+d;
    Object.assign(s,{x,z,t,d,y:Ocean.height(x,z,t)+.085,speed:10,turn:.57,mode:'ride',since:4,heading:.42});
    const compact=camera.aspect<=1.1;
    const dist=compact?5.1:4.35;
    const cz=z+(compact?.07:.24);
    camera.fov=compact?70:56;
    const pan=Math.min(.45,camera.aspect*.169);
    camera.position.set(x-dist,2.64+.034*sin(clock*.75),cz);
    camera.lookAt(x,compact?2.38:1.93,cz-pan*dist);
    camera.updateProjectionMatrix();
  }
  function draw(dt,state){
    const s=state,clip=screen==='replay';
    const view=clip?3:s.lesson||screen==='menu'?0:session.view;
    const menu=screen==='menu';
    if(menu)attract();
    else if(s.lesson){
      const prone=s.lesson.stage>=3;
      const dist=Math.max(1,1.02/camera.aspect);
      camera.position.set(s.x-2.95*dist,s.y+1.53+.32*dist,s.z+2.15*dist);
      camera.lookAt(s.x,s.y+(prone?.67:.91),s.z);
      camera.fov=40;
      camera.updateProjectionMatrix();
    }else if(!view)follow(dt);
    const visual=menu||s.lesson||!s.started?s.t+clock*.52:s.t;
    coast(visual,s.x,s.z,menu);
    ocean.update(s.t,s.x,s.z,visual,s,menu,view>=3);
    rider.update(s,reset?.5:dt,clip?s.t:clock);
    setCamera(s,view,dt,reset||cameraCut,clip?reel.player:null);
    cameraCut=false;
    if(reset){
      wake(s,-1,menu,canvas.height);
      if(menu)for(let i=0;i<30;i++)wake(s,1/60,true,canvas.height);
    }
    if(!s.lesson)wake(s,dt,menu,canvas.height);
    renderer.render(scene,camera);
    reset=false;
  }
  let dirty=true;
  window.addEventListener('resize',()=>dirty=true);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();});
  canvas.addEventListener('webglcontextrestored',()=>dirty=true);
  function frame(now){
    const elapsed=last?now-last:16.67;
    last=now;
    const dt=min(.2,elapsed*.001);
    const active=screen==='play'||screen==='menu';
    if(active){
      adapt(elapsed);
      clock+=dt;
      if(screen==='play')simulate(dt);
    }
    const clip=screen==='replay';
    const state=clip?reel.sample(dt):s;
    if(active||dirty||clip){
      draw(clip?(reel.player.paused?0:dt*reel.player.speed):active?dt:0,state);
      dirty=false;
    }
    ui.update(screen,s,muted,best);
    audio.update(clip?'play':screen,state,muted||document.hidden,dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

