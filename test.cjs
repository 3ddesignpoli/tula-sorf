// Node-only checks for Tula Sörf. Use the same fixed timestep as the browser.
const assert = require('node:assert/strict');
global.window = globalThis;
require('./src/ocean.js');
require('./src/physics.js');
const step = (s,input) => Physics.step(s,{x:0,y:0,held:false,space:false,...input},1/120);
const lesson=Physics.train();
function hold(n,x=0,y=0,held=false){
  for(let i=0;i<n;i++)step(lesson,{x,y,held,space:held&&i===0});
}
hold(350,0,1);
assert.equal(lesson.lesson.stage,1);
for(const dir of [-1,1,-1,1])hold(90,dir);
assert.equal(lesson.lesson.stage,2);
for(let i=0;i<2;i++){hold(90,0,-1);hold(90);}
assert.equal(lesson.lesson.stage,3);
hold(8,0,0,true);hold(150);
assert.equal(lesson.lesson.reps,0);
for(let i=0;i<2;i++){hold(48,0,0,true);hold(165);}
assert.equal(lesson.lesson.stage,4);
assert.equal(lesson.elapsed,0);
function run(control){
  const s=Physics.create(),events=[];
  let held=false;
  for(let i=0;i<4200;i++){
    const serial=s.serial;
    const u={y:1,held:s.mode==='glide'&&s.since>.4||s.mode==='push'&&s.push<.42,...control(s,i)};
    u.space=u.space||u.held&&!held;
    held=u.held;
    step(s,u);
    if(s.serial!==serial)events.push(s.event);
    for(const k of ['x','y','z','speed','score','air','spin','match','heading'])assert.ok(Number.isFinite(s[k]),k);
    assert.ok(s.combo>=1&&s.combo<=5);
    assert.ok(s.y>Ocean.height(s.x,s.z,s.t)+.019);
  }
  if(s.started){assert.equal(s.mode,'end');assert.equal(s.elapsed,35);}
  return {...s,events};
}
assert.equal(run(()=>({y:0})).elapsed,0);
assert.equal(run(()=>({held:false})).score,0);
assert.equal(run(()=>({x:1})).caught,0);
assert.equal(run(s=>({held:s.mode==='glide'})).caught,0);
assert.equal(run(()=>({held:true})).caught,0);
const basic=run(()=>({}));
assert.ok(basic.tubeTime>0 && basic.bestCombo>1 && basic.caught===1);
const jump=run(s=>({x:s.t>4&&s.t<5.2?-1:0,space:s.mode==='ride'&&s.ready}));
assert.ok(jump.events.includes('land')&&jump.jumps>0);
const carve=run(s=>({x:s.t>4&&s.t<4.97?-1:s.t>=4.97&&s.t<5.9?1:0}));
assert.ok(carve.events.includes('carve'));
const reset=run(s=>({x:s.elapsed>4&&s.elapsed<6?1:0}));
assert.ok(reset.wipes&&reset.caught>1);
let seed=631;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
for(let trial=0;trial<100;trial++){
  let x=0,y=1;
  run((s,i)=>{
    if(s.mode!=='ride'&&s.mode!=='air')return {};
    if(i%60===0){x=Math.floor(rand()*3)-1;y=Math.floor(rand()*3)-1;}
    return {x,y,space:s.ready&&rand()<.04};
  });
}
console.log('Training, 9 scripted sessions and 100 random sessions passed.');
