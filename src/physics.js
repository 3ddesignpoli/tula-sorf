// Simulation in metres and seconds. The face coordinate d moves with the swell.
// The same Ocean surface drives rendering, displacement, rail forces and takeoffs.
(() => {
  'use strict';
  const G = 9.81, DURATION = 35, FLOAT = 0.085;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const ease = u => (u = clamp(u, 0, 1), u * u * (3 - 2 * u));
  const follow = (v, goal, rate, dt) => v + (goal - v) * -Math.expm1(-rate * dt);

  function create(duration=DURATION) {
    const x = 0, t = 0, d = 5.65, z = Ocean.crest(x, t) + d;
    return {
      x, t, d, z, duration, set:1, y: Ocean.height(x, z, t) + FLOAT,
      mode: 'paddle', since: 0, speed: 0, heading: 1.22, turn: 0, pump: 0,
      rail: 0, heave: 0, heaveV: 0, vy: 0,
      curl: 0, barrel: false, tubeTime: 0, jumps: 0, wipes: 0,
      air: 0, spin: 0, spinDir: 0, rotations: 0, lift: 0, flight: 0,
      score: 0, points: 0, combo: 1, bestCombo: 1, grace: 0,
      highLine: false, ready: false, buffer: 0,
      serial: 0, event: '', toast: '', toastTime: 0, hint: 'W ile kürek çek', elapsed:0, started:false, stroke:0, stand:0, palm:0, push:0,
      trim:0, match:0, glide:0, crouch:0, caught:0, misses:0, lastHeld:false
    };
  }

  function announce(s, event, toast) {
    s.event = event;
    s.serial++;
    s.toast = toast;
    s.toastTime = 1.05;
  }

  function enter(s, mode) {
    s.mode = mode;
    s.since = 0;
    s.ready = false;
    s.buffer = 0;
    s.hint = '';
  }

  function bonus(s, multiplier, points) {
    s.grace = 2.6;
    s.combo = Math.min(5, s.combo + multiplier);
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    const value = Math.round(points * s.combo);
    s.points += value;
    return value;
  }

  function wipe(s, reason) {
    enter(s, 'wipe');
    s.wipes++;
    s.highLine = s.barrel = false;
    s.combo = 1;
    s.rail = 0;
    s.heaveV = -0.8;
    announce(s, 'wipe', reason);
  }

  // The same pressure and release window is rehearsed on sand.
  function press(s,dt,input){
    s.push+=dt;
    s.palm=ease(s.push/.32);
    s.ready=s.push>=.24 && s.push<=.90;
    s.hint=s.ready?'Şimdi bırak':'Göğsünü kaldır · Basılı tut';
    if (s.push>.90) return -1;
    if (!input.held) return s.ready?1:-1;
    return 0;
  }

  function lesson(s,input,dt){
    const b=s.lesson;
    s.since+=dt;
    const clear=()=>{b.stage++; if(b.stage===3)s.heading=.72; b.progress=b.reps=0; b.phase=0; b.note=''; s.since=0;};
    b.wait=Math.max(0,b.wait-dt);
    if(b.stage===0){
      b.phase=Math.min(2,b.phase+Math.max(0,input.y)*dt*.72);
      b.progress=b.phase/2; b.reps=Math.floor(b.phase);
      s.hint='W basılı · Kollarını çevir';
      if(b.reps===2)clear();
    }else if(b.stage===1){
      const dir=b.reps%2?1:-1;
      b.phase=follow(b.phase,input.x,5,dt);
      s.hint=dir<0?'A ile sola dön':'D ile sağa dön';
      if(b.phase*dir>.89)b.reps++;
      b.progress=b.reps/4;
      if(b.reps===4)clear();
    }else if(b.stage===2){
      b.phase=follow(b.phase,Math.max(0,-input.y),5,dt);
      if(b.phase>.94)b.low=true;
      if(b.low && b.phase<.08){b.low=false;b.reps++;}
      s.hint=b.low?'Bırak ve doğrul':'S basılı · Dizlerini bük';
      b.progress=(b.reps+(b.low?1-b.phase*.5:b.phase*.5))/2;
      if(b.reps===2)clear();
    }else if(b.stage===3){
      if(b.rising){
        s.stand=ease((s.since-.04)/.47);s.palm=1-ease(s.since/.38);
        s.hint='Bakışın ileri, dizlerin esnek';
        if(s.since>1.25){
          b.rising=false;b.reps++;s.push=0;s.ready=false;
          if(b.reps===2)clear();else{s.stand=0;s.palm=0;}
        }
      }else if(input.space||s.push){
        const result=press(s,dt,input);
        if(result<0){b.note=s.push<.24?'Çok erken bıraktın':'Geç kaldın';b.wait=1.1;s.push=s.palm=0;s.ready=false;}
        if(result>0){b.rising=true;s.since=0;s.ready=false;}
      }else s.hint=b.wait?b.note:'SPACE basılı · Yeşilde bırak';
      b.progress=(b.reps+s.stand)/2;
    }else{s.hint='SPACE ile suya gir';b.progress=1;}
  }

  function train(){
    const s=create();
    Object.assign(s,{mode:'sand',t:28,x:114,z:81.4,heading:2.4,lesson:{stage:0,phase:0,reps:0,progress:0,wait:0},hint:'W basılı · Kollarını çevir'});
    s.y=(s.z-79)/6.5+.04;
    return s;
  }

  function miss(s,reason){
    s.misses++;
    enter(s,'miss');
    s.hint='Sıradaki dalgaya hazırlan';
    announce(s,'miss',reason);
    s.toastTime=1.55;
  }
  function nextSet(s){
    // Reposition in the lineup between attempts, preserving the session clock.
    const {elapsed,score,points,jumps,wipes,misses,caught,tubeTime,bestCombo,serial}=s;
    Object.assign(s,create(s.duration),{set:s.set+1,elapsed,score,points,jumps,wipes,misses,caught,tubeTime,bestCombo,serial,started:true});
  }
  function paddle(s,dt,thrust,input){
    const waveSpeed=(Ocean.crest(s.x,s.t)-Ocean.crest(s.x,s.t-dt))/dt;
    const slope=(Ocean.height(s.x,s.z-.13,s.t)-Ocean.height(s.x,s.z+.13,s.t))/.26;
    // Drag is quadratic. Pulse thrust on alternating arm pulls and project
    // gravity onto the sloping face. The wave overtakes a slow board.
    s.stroke+=dt*(.55+5.35*s.pump);
    const pull=s.pump*(1.18+.75*Math.sin(s.stroke)**2);
    const accel=G*Math.max(0,slope)*Math.sin(s.heading)/(1+slope*slope);
    const free=s.mode==='paddle';
    const drag=free?.72:.112;
    s.speed=clamp(s.speed+dt*((free?pull:0)+accel-drag*s.speed*s.speed),0,6);
    s.heading=follow(s.heading,(free?1.22:.99)+s.turn*.69,3.7,dt);
    s.x+=s.speed*Math.cos(s.heading)*dt;
    s.z+=s.speed*Math.sin(s.heading)*dt;
    s.d=s.z-Ocean.crest(s.x,s.t);
    s.match=clamp(s.speed*Math.sin(s.heading)/waveSpeed,0,1.25);
    if(free){
      const line=s.heading>.77 && s.heading<1.67;
      const onFace=s.d<=4.4 && s.d>=1.65 && slope>.085;
      const engaged=onFace && line && s.match>.75 && s.pump>.36;
      s.glide=clamp(s.glide+dt*(engaged?1:-2),0,.16);
      s.hint=!line?(s.heading<.77?'D ile kıyıya yönel':'A ile açını düzelt'):
        s.match<.76?'W ile kürek çek':'Küreğe devam · Dalga yaklaşıyor';
      if(s.d<1.65 || s.since>5.8)return miss(s,!line?'Açı hatası':s.d>4.4?'Dalganın önünde kaldın':'Dalga geçti');
      if(s.glide>=.16){
        enter(s,'glide');s.glide=0;s.ready=true;
        s.hint='SPACE basılı · Yeşilde bırak';
        announce(s,'glide','Dalga seni taşıyor');
      }else if(input.space){
        s.speed*=.72;announce(s,'early','Henüz kaymıyorsun');
      }
    }else{
      s.glide+=dt;
      if(s.mode==='glide'&&input.held&&!input.space)s.hint='SPACE bırak ve tekrar bas';
      if(s.mode==='glide'&&input.space){enter(s,'push');s.push=0;}
      if(s.mode==='push'){
        const result=press(s,dt,input);
        if(result<0)return miss(s,s.push<.24?'Dengen kurulmadı':'Geç kalkış');
        if(result>0){
          enter(s,'rise');s.caught++;s.heaveV=-.21;
          announce(s,'pop','Kalkış');
        }
      }
      if(s.mode==='rise'){
        s.stand=ease(s.since/.48);s.palm=1-ease(s.since/.36);
        s.heading=follow(s.heading,.35+.16*s.turn,9,dt);
        if(s.since>=.48){
          enter(s,'ride');s.stand=1;
          s.rail=s.speed*Math.sin(s.heading)-waveSpeed;
        }
      }else if(s.glide>1.95 || s.d>6.1 || s.d<1.52){
        return miss(s,s.d<1.52?'Tahtanın burnu battı':'Kalkışı kaçırdın');
      }
    }
  }

  function launchVelocity(s){
    const slope=(Ocean.height(s.x,s.z-.12,s.t)-Ocean.height(s.x,s.z+.12,s.t))/.24;
    const climb=Math.max(0,-s.rail*slope/Math.hypot(1,slope));
    return clamp(1.25+.09*s.speed+climb*.82+.48*s.crouch,2.3,5.9);
  }
  function flightTime(s) {
    const vy = launchVelocity(s);
    return (vy + Math.sqrt(vy ** 2 + 2 * G * Math.max(0, s.y - 0.9))) / G;
  }

  function launch(s) {
    enter(s, 'air');
    s.vy = launchVelocity(s);
    // Predict time to the lower face for the rotation animation. Actual
    // touchdown is determined by crossing the moving water surface.
    s.flight = flightTime(s);
    s.spinDir = s.turn > 0.15 ? -1 : 1;
    s.rotations = 0;
    s.rail = Math.max(s.rail, -2.6);
    s.highLine = false;
    announce(s, 'air', 'Havadasın');
  }

  function ride(s, dt, thrust, brake) {
    // Horizontal momentum, quadratic drag, and the exchange of potential
    // energy with forward speed as the board changes height on the face.
    const slope = (Ocean.height(s.x, s.z + 0.09, s.t) -
                   Ocean.height(s.x, s.z - 0.09, s.t)) / 0.18;
    // Wave energy is concentrated near the steep pocket. Forward trim
    // reduces drag. Rear-foot pressure tightens a turn but bleeds speed.
    const pocket = ease((7.4-s.d)/4.6);
    s.trim=follow(s.trim,thrust-brake,4.5,dt);
    s.crouch=follow(s.crouch,Math.abs(s.turn)*.7+brake*.3,6,dt);
    const drive = (.42+3.85*pocket)*(1+.18*s.trim);
    const drag=.041-.009*s.trim+.015*s.turn*s.turn+.044*brake;
    const gravity = -G * slope * s.rail / Math.max(s.speed, 4);
    s.speed = clamp(s.speed + dt * (drive - drag * s.speed ** 2 + gravity), 0, 13.5);
    // Later sections alternate between pushing the rail out to the flats
    // and drawing it back toward the pocket. Trim with short steering taps.
    const current = ease((s.t - 8.5) / 2.5) * (0.12 + 0.51 * Math.sin((s.t - 8.5) * 0.43));
    const trim = (5.9 - s.d) * 0.27 - 0.39 * thrust + 0.25 * brake + current;
    const carve = s.turn * Math.min(5.2, .55 * s.speed) * (1 + .22 * brake);
    s.rail = follow(s.rail, trim + carve, 4.9, dt);
    s.x += dt * s.speed;
    s.d += dt * s.rail;
    s.curl = Ocean.curl(s.x, s.t);
    const inTube = s.curl > 0.7 && s.d >= 3 && s.d <= Math.min(5, s.curl * 5.88);
    if (inTube) {
      if (!s.barrel) announce(s, 'barrel', 'Tüp sürüşü');
      s.tubeTime += dt;
      bonus(s, 1.1 * dt, 0);
    }
    s.barrel = inTube;
    s.points += dt * s.speed * s.combo * (inTube ? 4.5 : 1.4 + 0.32 * Math.abs(s.rail));

    // Reward a completed top-to-bottom turn, not key repeats.
    if (s.d < 2.55) s.highLine = true;
    if (s.highLine && s.d > 4.25 && s.rail > 1.2) {
      s.highLine = false;
      s.speed = Math.min(13.5, s.speed + .38 * s.crouch);
      const pts = bonus(s, 0.35, 65);
      announce(s, 'carve', 'Dönüş +' + pts);
    }

    // Look ahead through the flight arc so a closing section cannot
    // intersect a descending surfer. Allow a little steering reaction time.
    const duration = flightTime(s);
    const landingX = s.x + 7.8 * duration + (s.speed - 7.8) * -Math.expm1(-0.26 * duration) / 0.26;
    const clear = s.curl < 0.2 && Ocean.curl(landingX, s.t + duration) < 0.48;
    const backEdge = Math.min(1.8, -0.36 + 0.9 * ease(s.curl / 0.025) + 5.9 * s.curl);
    if (s.d < backEdge) return wipe(s, 'Düştün');
    if (s.speed<2.05 && s.since>1.2)return wipe(s,'Hızını kaybettin');
    if (s.d > 8.3) return wipe(s, 'Dalga kaçtı');
    s.ready = s.d <= 2.35 && clear && s.rail < -.45 && s.speed >= 5.4 && s.since >= 0.25;
    if (s.ready && s.buffer > 0) return launch(s);

    if (s.d > 6.9) s.hint = 'A ile dalgaya dön';
    else if (s.ready) s.hint = 'SPACE ile sıçra';
    else if (s.d < 3.45 && !clear) s.hint = 'D ile aşağı in';
    else if (s.speed < 4.4 && s.d<5.2) s.hint = 'W ile öne yüklen';
    else if (inTube) s.hint = 'Çizgini koru';
    else if (s.curl > 0.3 && s.d > 5) s.hint = 'A ile tüpe gir';
    else if (clear && s.d > 3 && (s.since < 4 || s.d > 5.8 || s.jumps === 0)) s.hint = 'A ile dalgaya tırman';
    else s.hint = '';
  }

  function aerial(s, dt, input) {
    s.speed = follow(s.speed, 7.8, 0.26, dt);
    s.x += dt * s.speed;
    s.rail = follow(s.rail, (4.15 - s.d) * 2.1 + 0.85 * s.turn, 4.5, dt);
    s.d += dt * s.rail;
    s.y += (s.vy - 0.5 * G * dt) * dt;
    s.vy -= G * dt;
    s.air = Math.min(1, s.since / s.flight);
    if (s.air < .16 && input.x && !s.rotations) {
      s.spinDir=input.x>0?-1:1;
      s.rotations=1;
    }
    if(s.rotations && s.air>.19 && s.air<.34 && input.x && s.flight>1.24 && s.speed>9.4)s.rotations=2;
    const twist=Math.min(1,s.rotations)*ease((s.air-.16)/.72)+
      Math.max(0,s.rotations-1)*ease((s.air-.34)/.55);
    s.spin=s.spinDir*2*Math.PI*twist;
    s.hint=s.air<.16&&!s.rotations?'A veya D ile dön':'';
    const water = Ocean.height(s.x, Ocean.crest(s.x, s.t) + s.d, s.t) + FLOAT;
    s.lift = Math.max(0, s.y - water);
    if (s.vy < 0 && s.lift === 0) {
      enter(s, 'ride');
      s.jumps++;
      s.air = s.spin = s.heave = 0;
      s.heaveV = -0.93;
      const pts = bonus(s, .35 + .25*s.rotations, 90+90*s.rotations);
      announce(s, 'land', (s.rotations === 2 ? '720°' : s.rotations ? '360°':'Temiz iniş') + ' +' + pts);
    }
  }

  function drift(s, dt) {
    s.speed = follow(s.speed, 0.8, 2.6, dt);
    s.x += dt * s.speed;
    s.d = follow(s.d, 5.4, 2.15, dt);
    s.heading = follow(s.heading, 0.18, 2.5, dt);
    if (s.since >= 1.6) nextSet(s);
  }

  function floatBoard(s, dt) {
    // The board is supported at two points. Account for rocker and avoid
    // burying the ends on concave sections. Damped heave relative to water.
    const h = Ocean.height(s.x, s.z, s.t);
    const dx = 0.76 * Math.cos(s.heading), dz = 0.76 * Math.sin(s.heading);
    const ends = (Ocean.height(s.x + dx, s.z + dz, s.t) +
                  Ocean.height(s.x - dx, s.z - dz, s.t)) * 0.5;
    const support = Math.max(0, ends - h - 0.02);
    s.heaveV += dt * (230 * (support - s.heave) - 20 * s.heaveV);
    s.heave += dt * s.heaveV;
    s.y = h + FLOAT + Math.max(support - 0.04, s.heave);
  }

  function step(s, input, dt) {
    if (s.mode === 'end') return;
    if(s.mode==='sand'){lesson(s,input,dt);return;}
    if(!s.started && input.y<=0)return;
    s.started=true;
    s.elapsed+=dt;
    const oldX = s.x, oldZ = s.z;
    s.t += dt;
    s.since += dt;
    s.toastTime -= dt;
    if (s.toastTime <= 0) s.toast = '';
    s.grace -= dt;
    if (s.grace <= 0) s.combo = Math.max(1, s.combo - 0.35 * dt);
    const thrust = Math.max(input.y, 0), brake = Math.max(-input.y, 0);
    s.turn = follow(s.turn, input.x, 11, dt);
    s.pump = follow(s.pump, thrust, 8, dt);
    s.buffer=input.space&&s.mode==='ride'?.22:Math.max(0,s.buffer-dt);
    switch (s.mode) {
      case 'paddle': case 'glide': case 'push': case 'rise': paddle(s,dt,thrust,input);break;
      case 'miss':
        s.speed*=Math.exp(-2*dt);
        s.palm=follow(s.palm,0,6,dt);
        s.d-=dt*1.3;
        if(s.since>1.6)nextSet(s);
        break;
      case 'ride': ride(s, dt, thrust, brake); break;
      case 'air': aerial(s, dt, input); break;
      case 'wipe': drift(s, dt); break;
    }
    s.z = Ocean.crest(s.x, s.t) + s.d;
    s.curl = Ocean.curl(s.x, s.t);
    if (s.mode === 'ride' || s.mode === 'air') {
      const yaw = Math.atan2(s.z - oldZ, s.x - oldX);
      s.heading = follow(s.heading, clamp(yaw, -0.68, 0.85), 10, dt);
    }
    if (s.mode !== 'air') floatBoard(s, dt);
    s.score = Math.floor(s.points);
    if(s.t>=35-1e-8 && (!s.duration || s.elapsed<s.duration-1e-8)){
      nextSet(s);
      announce(s,'set','Yeni dalga');
    }
    if (s.duration && s.elapsed >= s.duration - 1e-8) {
      s.elapsed = s.duration;
      enter(s, 'end');
      announce(s, 'end', '');
    }
  }

  window.Physics = Object.freeze({ create, train, step });
})();
