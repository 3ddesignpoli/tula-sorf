(() => {
  const brand='<a class="brand" href="https://tulasurf.com/tula" target="_blank" rel="noopener noreferrer" aria-label="Tula Sörf sitesini aç"><img src="tula.png" alt="Tula"><svg viewBox="0 0 420 212" aria-label="Sörf" role="img"><g transform="translate(44 14) skewX(-16)" fill="#ffbd43"><path d="M95 67C87 55 114 37 106 31C98 24 42 43 53 59C64 75 137 75 131 111C124 152 24 171 3 137C-8 120 19 98 53 103C43 106 29 116 33 122C39 131 101 122 92 111C82 98 17 99 14 65C11 34 64 -3 111 1C151 5 149 46 114 64Q107 69 95 67Z"/><path fill-rule="evenodd" d="M182 54C248 47 227 148 166 147C115 147 126 60 182 54M185 74C168 74 151 126 170 126C184 126 201 74 185 74Z"/><circle cx="170" cy="32" r="13"/><circle cx="205" cy="32" r="13"/><path d="M222 145L231 57L258 54L258 75Q279 45 296 54L290 84Q255 77 253 143ZM289 173L299 79L283 79L287 61L301 60Q302 6 345 3Q381 3 358 39Q332 33 331 60L358 59L351 77L328 78L319 168Z"/><path d="M20 176Q90 148 288 154Q132 164 13 190L24 183L8 185Z"/></g></svg></a>';
  const lessons=[
    ['Omuz çevirme','Kollarınla iki geniş daire çiz.',2],
    ['Gövde dönüşü','Ayakların sabit kalsın. Omuzlarını sırayla iki yana çevir.',4],
    ['Çömelme','Kalçanı geriye al, dizlerini bük ve tekrar doğrul.',2],
    ['Tahtaya kalkış','Eller göğüs hizasında. İt, ayaklarını altına çek ve dizlerini esnek tut.',2],
    ['Suya hazırsın','Kürek çek. Dalga seni taşımaya başlayınca burada çalıştığın kalkışı yap.',0]
  ];
  const glyphs = {
    sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15.5 9q3 3 0 6M18.5 5.8q6.2 6.2 0 12.4"/>',
    silent:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
    pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
    close:'<path d="M5 5l14 14M19 5L5 19"/>',
    play:'<path d="M5 3.7Q5 2 6.6 3L21 11Q22.5 12 21 13L6.6 21Q5 22 5 20.3Z" fill="currentColor" stroke="none"/>',
    restart:'<path d="M3 11a9 9 0 1 1 1.5 6M3 5v6h6"/>',
    pad:'<path d="M7 5h10c4 0 5 8 5.5 11.5S20 21 17 18l-2-2H9l-2 2c-3 3-6 2-5.5-1.5S3 5 7 5ZM5.5 10.5h4M7.5 8.5v4M15 11.5h.3M18 9h.3"/>',
    arrow:'<path d="m5 12 7-7 7 7m-7-6v14"/>',
    sun:'<path d="M2 16h20M5 19h14M9 22h6M6 16a6 6 0 0 1 12 0M12 2v3M4 6l2 2m14-2-2 2M1 11l2 1m20-1-2 1"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
  const round = (action, name, label) => `<button class="round" data-action="${action}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
  const primary = (action, name, label) => `<button class="primary" data-action="${action}">${icon(name)}${label}</button>`;
  const actions = ['w','a','s','d'];
  function create(callbacks) {
    const root = document.getElementById('ui');
    const byId = id => root.querySelector('#' + id);
    const touch = matchMedia('(any-pointer: coarse)').matches;
    const input = {x:0,y:0,space:false,held:false};
    root.classList.toggle('touch',touch);
    root.innerHTML = `
      <section id="menu" hidden>
        <div id="branding">
          <div class="location">${icon('sun')}Malibu, Kaliforniya</div>
          <h1 aria-label="Tula Sörf">${brand}</h1>
          <div id="players" role="group" aria-label="Sörfçünü seç">
            <div class="eyebrow">Sörfçünü seç</div>
            <div class="choices">
              <button data-player="0" aria-pressed="false" aria-label="Lacivert kıyafetli sörfçü"><canvas width="176" height="176"></canvas>Lacivert</button>
              <button data-player="1" aria-pressed="false" aria-label="Sarı tişörtlü sörfçü"><canvas width="176" height="176"></canvas>Sarı</button>
            </div>
          </div>
          <div id="actions">
            ${primary('train','play','Eğitime başla')}
            <button data-action="start" class="free">Serbest sörf</button>
          </div>
        </div>
        <div class="footlinks">
          <button data-action="help" class="help">${icon('pad')}Nasıl oynanır?</button>
          <a href="https://tulasurf.com/tula" target="_blank" rel="noopener noreferrer">tulasurf.com ↗</a>
        </div>
      </section>
      <section id="hud" hidden>
        <aside id="lesson" hidden>
          <div class="eyebrow" id="lessonTag"></div><h2 id="drill"></h2><p id="tip"></p>
          <div id="reps"></div><button data-action="start" id="skip">Suya geç →</button>
        </aside>
        <div id="stats">
          <div class="eyebrow">Puan</div>
          <div id="points"><span id="score">0</span><span id="combo">×1.0</span></div>
        </div>
        <div id="clock">${icon('clock')}<span id="time"></span></div>
        <div id="toast" role="status"></div>
        <div id="takeoff" hidden><div id="phase"></div><div id="track"><i></i><b></b></div></div>
        <div id="hint"></div>
        <div id="mobile">
          <div id="dpad">${actions.map((key,i)=>`<button data-key="${key}" aria-label="${['Kürek','Sol','Yavaşla','Sağ'][i]}">${icon('arrow')}</button>`).join('')}</div>
          <button id="jump" data-key="space">Pop up</button>
        </div>
      </section>
      <section id="overlay" hidden>
        <div class="panel">
          <div class="eyebrow">${icon('sun')}Tula Sörf</div>
          <h2 id="summary"></h2>
          <div id="results"><strong id="final-score"></strong>
            <div class="numbers">
              <div><b id="best"></b>Rekor</div><div><b id="takeoffs"></b>Kalkış</div><div><b id="tube"></b>Tüpte</div><div><b id="jumps"></b>Sıçrama</div>
            </div>
          </div>
          <div id="resume">${primary('resume','play','Devam et')}</div>
          ${primary('restart','restart','Yeniden başla')}
          <div class="secondary"><button data-action="home">Ana menü</button><button data-action="help">Nasıl oynanır?</button></div>
        </div>
      </section>
      <div id="tools">
        ${round('restart','restart','Yeniden başla (R)')}
        ${round('pause','pause','Duraklat (Esc)')}
        ${round('mute','sound','Sesi kapat (M)')}
      </div>
      <dialog id="guide" aria-labelledby="guideTitle" class="panel">
        ${round('close','close','Kapat')}
        <h2 id="guideTitle">Nasıl oynanır?</h2>
        <p>35 saniyede en yüksek puanı topla. Süre ilk kürekle başlar. Düşersen yeni dalgayı dene.</p>
        <div class="steps">
          <div><kbd>${touch?'↑':'W'}</kbd>Kürek çekmek için basılı tut. Kaymaya başlayınca kalkışa hazırlan.</div>
          <div><kbd>${touch?'Kalk':'Boşluk'}</kbd>Basılı tut, gösterge yeşil alandayken bırak.</div>
          <div><kbd>${touch?'← →':'A / D'}</kbd>Dalga yüzünde yüksel veya alçal. Tüpün içinde kalıp çarpanı artır.</div>
          <div><kbd>${touch?'↑ ↓':'W / S'}</kbd>Öne yüklen veya ağırlığını arkaya verip yavaşla.</div>
          <div><kbd>${touch?'Atla':'Boşluk'}</kbd>Hızla açık tepeye tırmanırken sıçra. Havadayken yön ver.</div>
        </div>
        ${touch?'':'<p class="note">Yön tuşları da çalışır. Esc ile duraklat.</p>'}
        <button data-action="close" class="primary">Anladım</button>
      </dialog>`;
    const guide = byId('guide'), mute = root.querySelector('[data-action="mute"]');
    root.addEventListener('click', event => {
      const button = event.target.closest('button');
      if(!button) return;
      if(button.hasAttribute('data-player')){
        button.blur();
        callbacks.choose(Number(button.dataset.player));
        return;
      }
      const action = button.dataset.action;
      if(action==='help') { button.blur(); guide.showModal(); return; }
      if(action==='close') { guide.close(); return; }
      if(action) { button.blur(); callbacks[action](); }
    });
    window.addEventListener('keydown', e => {
      if(guide.open) {
        e.stopImmediatePropagation();
      } else if(e.target.matches("button,a") && (e.code==='Space'||e.code==='Enter')) {
        e.stopImmediatePropagation();
      }
    },true);

    // Pointer capture keeps steering and the jump button independent.
    const held = new Map();
    const steering = () => {
      const keys = new Set(held.values());
      input.x = +keys.has('d') - +keys.has('a');
      input.held = keys.has('space');
      input.y = +keys.has('w') - +keys.has('s');
      root.querySelectorAll('[data-key]').forEach(el=>el.classList.toggle('held',keys.has(el.dataset.key)));
    };
    const controls = byId('mobile');
    controls.addEventListener('pointerdown',e => {
      const el = e.target.closest('[data-key]');
      if(!el)return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      held.set(e.pointerId, el.dataset.key);
      if(el.dataset.key==='space') input.space=true;
      steering();
    });
    controls.addEventListener('pointermove',e=>{
      if(!held.has(e.pointerId) || held.get(e.pointerId)==='space')return;
      const key = document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]')?.dataset.key;
      held.set(e.pointerId,actions.includes(key)?key:null);
      steering();
    });
    controls.addEventListener('lostpointercapture', e=>{ held.delete(e.pointerId); steering(); });
    const text = (id,value) => {
      const el=byId(id);
      if(el.textContent!==value)el.textContent=value;
    };
    const points = n=>Math.floor(n || 0).toLocaleString('tr-TR');
    const touchLabels={W:'↑',S:'↓',A:'←',D:'→'};
    let previous, lastMute, serial, hint;
    function update(screen,s,muted,best) {
      if(previous!==screen){
        held.clear(); steering(); input.space=false;
        previous=screen; serial=undefined; hint=undefined;
        if(guide.open)guide.close();
        root.dataset.screen=screen;
        byId('menu').hidden=screen!=='menu';
        byId('hud').hidden=screen!=='play';
        byId('overlay').hidden=screen!=='paused'&&screen!=='end';
        byId('summary').textContent=screen==='paused'?'Duraklatıldı':'Seans bitti';
        byId('resume').hidden=screen!=='paused';
        byId('results').hidden=screen!=='end';
        if(screen==='end'){
          text('final-score',points(s.score));
          text('best',points(Math.max(s.score,best||0)));
          text('takeoffs',String(s.caught));text('tube',(s.tubeTime||0).toFixed(1).replace('.',',')+' sn');
          text('jumps',String(s.jumps||0));
        }
      }
      if(lastMute!==muted){
        lastMute=muted;
        mute.innerHTML=icon(muted?'silent':'sound');
        mute.title=muted?'Sesi aç (M)':'Sesi kapat (M)';
        mute.setAttribute('aria-label',mute.title);
      }
      if(screen!=='play')return;
      const b=s.lesson;
      byId('lesson').hidden=!b;
      byId('stats').hidden=byId('clock').hidden=!!b;
      if(b){
        const [title,tip,total]=lessons[b.stage];
        text('lessonTag',total?'Kumda eğitim · 0'+(b.stage+1)+' / 04':'Kumda eğitim · Tamamlandı');
        text('drill',title);text('tip',tip);
        text('skip',total?'Eğitimi atla →':'Suya gir →');
        text('reps',total?b.reps+' / '+total:'✓');
        byId('lesson').style.setProperty('--progress',b.progress*100+'%');
      }
      const meter=byId('takeoff'),paddle=s.mode==='paddle';
      const push=s.mode==='push'||b?.stage===3&&!b.rising;
      meter.hidden=!(paddle||push||s.mode==='glide');
      if(!meter.hidden){
        const v=paddle?Math.min(1,s.match):Math.min(1,s.push/1.12);
        meter.classList.toggle('paddling',paddle);
        meter.style.setProperty('--mark',v*100+'%');
        text('phase',paddle?'Dalga hızına uyum':s.push?(s.ready?'Bırak':'İt'):'Kalkış zamanlaması');
      }
      text('score',points(s.score));
      text('combo','×'+s.combo.toFixed(1).replace('.',','));
      text('time','0:'+String(Math.max(0,Math.ceil(35-s.elapsed))).padStart(2,'0'));
      byId('clock').classList.toggle('urgent',s.elapsed>=30);
      byId('combo').classList.toggle('tube',!!s.barrel);
      const jump=b?.stage===4?'Suya gir':s.mode==='ride'||s.mode==='air'?'Atla':'Kalk';
      text('jump',jump);
      byId('jump').classList.toggle('ready',!!s.ready);
      byId('jump').hidden=!!b&&b.stage<3;
      if(hint!==s.hint){
        hint=s.hint;
        const message=byId('hint');
        message.replaceChildren();
        for(const phrase of (hint||'').split(/\b(SPACE|A|D|S|W)\b/)){
          if(/^(SPACE|A|D|S|W)$/.test(phrase)){
            const key=document.createElement('kbd');
            key.textContent=touch?(touchLabels[phrase]||jump):phrase==='SPACE'?'Boşluk':phrase;
            message.append(key);
          }else if(phrase)message.append(phrase);
        }
        message.hidden=!hint;
      }
      const toast=byId('toast');
      text('toast',s.toast||'');
      if(serial!==s.serial){
        serial=s.serial;
        toast.classList.toggle('bad',['wipe','miss','early'].includes(s.event));
        if(s.toast)toast.animate([{transform:'scale(.8)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:200,easing:'ease-out'});
      }
    }
    function showPlayer(id){
      root.querySelectorAll('[data-player]').forEach((button,i)=>{
        button.setAttribute('aria-pressed',String(i===id));
      });
    }
    return {update,input,showPlayer,portraits:root.querySelectorAll('[data-player] canvas')};
  }
  window.UI={create};
})();


