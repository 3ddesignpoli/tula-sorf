(() => {
  // All sound is made inside the graph. No streams, samples or file decoding.
  function create() {
    let ctx, output, surf, wash, rail, hiss, music, echo, reverb;
    let serial, screenBefore, beatAt, pulse;
    const chordBook = [
      [38,50,57,61,64,66], // Dmaj9
      [37,49,57,59,64,69], // Aadd9/C#
      [35,47,54,57,62,66], // Bm7
      [31,43,54,57,59,62]  // Gmaj9
    ];
    const notes=[88,90,85,83,81,86,78,85,83,78,81,78,76,78,81,85];
    const gain = (target,level=0)=>{
      const g=ctx.createGain();g.gain.value=level;g.connect(target);return g;
    };
    function filter(target,type,freq,q) {
      const f=ctx.createBiquadFilter();
      f.type=type; f.frequency.value=freq; f.Q.value=q;
      f.connect(target);
      return f;
    }
    const noise=[];
    function noiseSource(index,node) {
      const src=ctx.createBufferSource();
      src.buffer=noise[index]; src.connect(node);
      return src;
    }
    function bed(type,hz,q,i) {
      const amp=gain(output);
      const tone=filter(amp,type,hz,q);
      const src=noiseSource(i,tone);src.loop=true;src.start(0,Math.random()*4);
      return {volume:amp.gain,freq:tone.frequency};
    }
    function unlock(){
      if(!ctx) {
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        try {ctx=new Audio();}catch{return;}
        output=gain(ctx.destination);
        // White bubbles and a leaky integrated random walk for the low swell.
        for(let i=0;i<2;i++){
          const buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*6.7),ctx.sampleRate);
          const data=buf.getChannelData(0);
          let last=0;
          for(let k=0;k<data.length;k++){
            const n=Math.random()*2-1;
            last=.978*last+.175*n;
            data[k]=(i?n:last)*Math.min(1,k/600,(data.length-k)/600);
          }
          noise.push(buf);
        }
        surf=bed('lowpass',430,.55,0);
        wash=bed('bandpass',970,.47,1);
        rail=bed('bandpass',1550,.8,1);
        hiss=bed('highpass',3900,.6,1);
        music=gain(output,.64);
        // A short filtered tape echo and a stereo impulse with a soft decay.
        echo=ctx.createDelay();echo.delayTime.value=.475;
        const echoFilter=filter(music,'lowpass',1900,.5);
        echo.connect(echoFilter);
        echoFilter.connect(gain(echo,.29));
        const room=ctx.createConvolver();
        const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.7),ctx.sampleRate);
        for(let i=0;i<2;i++){
          const side=impulse.getChannelData(i);
          for(let k=0;k<side.length;k++)side[k]=(Math.random()*2-1)*Math.pow(1-k/side.length,4);
        }
        room.buffer=impulse;room.connect(music);
        reverb=gain(room,.28);
        beatAt=ctx.currentTime+.04; pulse=0;
      }
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }
    const hz = note=>440*Math.pow(2,(note-69)/12);
    function voice(note,time,level,length,attack=.018,pan=0,type='sine') {
      const tone=ctx.createOscillator();
      tone.type=type;
      tone.frequency.setValueAtTime(hz(note)*1.003,time);
      tone.frequency.exponentialRampToValueAtTime(hz(note),time+.065);
      const pos=ctx.createStereoPanner();pos.pan.value=pan;
      const envelope=gain(pos);tone.connect(envelope);
      const g=envelope.gain;
      g.setValueAtTime(0,time);g.linearRampToValueAtTime(level,time+attack);
      g.exponentialRampToValueAtTime(.00005,time+length);
      pos.connect(music);pos.connect(reverb);
      if(note>65)pos.connect(gain(echo,.29));
      tone.start(time);tone.stop(time+length+.03);
    }
    function scoreMusic(now) {
      if(beatAt<now)beatAt=now+.025;
      while(beatAt<now+.25){
        const step=pulse%8, bar=Math.floor(pulse/8), chord=chordBook[bar%4];
        if(!step)chord.forEach((n,i)=>voice(n,beatAt+i*.023,i ? .035 : .078,4.3,i ? .19 : .035,i%2?-.33:.33));
        if(step===4)voice(chord[0]+12,beatAt,.052,1.7);
        if(step===2||step===5||step===7){
          const n=chord[step===2?2:step===5?4:3]+12;
          voice(n,beatAt,.032,1.7,.012,.39,'triangle');
          voice(n+12,beatAt+.005,.006,.27);
        }
        if(step===1||step===6&&bar%2===0){
          const n=notes[(bar*2+(step===6?1:0))%notes.length]-12;
          voice(n,beatAt,.045,2.3,.02,-.29);
          voice(n+12,beatAt,.016,.87,.011,-.28);
        }
        pulse++; beatAt+=30/87;
      }
    }
    function splash(now,level,length){
      for(let i=0;i<2;i++){
        const amp=gain(output);
        const envelope=amp.gain;
        const start=now+i*.048;
        envelope.setValueAtTime(.0001,start);
        envelope.linearRampToValueAtTime(level*(i ? .49 : 1),start+.046);
        envelope.exponentialRampToValueAtTime(.0001,start+length);
        const eq=filter(amp,i?'bandpass':'lowpass',i?4300:460,.5);
        eq.frequency.exponentialRampToValueAtTime(i?650:160,start+length);
        const source=noiseSource(i,eq);
        source.start(start,Math.random()*3);source.stop(start+length);
      }
    }
    function update(screen,s,muted,dt) {
      if(!ctx)return;
      s ??= {};
      const now=ctx.currentTime, play=screen==='play';
      const target=(param,n,lag=.12)=>param.setTargetAtTime(n,now,lag);
      target(output.gain,muted?0:screen==='paused' ? .13 : .72,.035);
      const speed=play?Math.min(1,s.speed/12):0;
      const edge=play&&s.mode==='ride'?Math.abs(s.turn):0;
      const tube=play&&s.barrel?1:0;
      const spray=speed*(s.mode==='air'?0:.29+.8*edge);
      const tide=.5+.28*Math.sin(now*.85)+.21*Math.sin(now*1.6);
      target(surf.volume,.062+.068*tide+.079*tube);
      target(surf.freq,310+210*tide+310*tube);
      target(wash.volume,.028+.07*tide+.084*tube);
      target(wash.freq,720+530*tide);
      target(rail.volume,.24*spray,.055);
      target(rail.freq,800+2000*spray,.055);
      target(hiss.volume,.041*spray,.062);
      target(music.gain,.69-.27*tube);
      if(!muted&&screen!=='paused')scoreMusic(now);
      if(serial!==s.serial && !muted && (play||screen==='end') && screenBefore==='play'){
        switch(s.event){
          case 'wipe': splash(now,.57,2.1);break;
          case 'pop': splash(now,.18,.5);break;
          case 'air': splash(now,.26,.78);break;
          case 'land': splash(now,.48,1.04);break;
          case 'carve': splash(now,.15,.65);break;
          case 'barrel': splash(now,.17,1.8);break;
          case 'end': [0,2,3,4,5].forEach((i,j)=>voice(chordBook[Math.floor(Math.max(0,pulse-1)/8)%4][i]+12,now+j*.115,.072,2));break;
        }
      }
      screenBefore=screen;
      serial=s.serial;
    }
    return {unlock,update};
  }
  window.AudioEngine={create};
})();


