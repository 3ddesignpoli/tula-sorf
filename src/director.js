// Record simulation samples, not screen video. The same ocean and avatar
// are rendered again from the drone without advancing the session clock.
(() => {
  const {min,max,sin,cos}=Math;
  const fields=['t','x','y','z','d','speed','turn','heading','spin','air','lift','stroke','pump','trim','palm','stand','crouch','since','curl','elapsed','score','combo','tubeTime'];
  function create(){
    let set=-1,current=null,last=null,best=null,frame=0,clip=null;
    const player={position:0,length:0,speed:1,paused:false,kind:'',points:0};
    function reset(){
      current=last=best=clip=null;set=-1;frame=0;
    }
    function record(s){
      if(!s.started||s.lesson)return;
      if(s.set!==set){
        set=s.set;frame=0;
        current={frames:[],points:0,valid:false,initial:s.points,set};
      }
      if(['end','wipe','miss'].includes(s.mode))return;
      if(frame++%4)return;
      current.frames.push({...s});
      if(s.mode==='ride'||s.mode==='air'){
        current.valid=true;
        current.points=Math.floor(s.points-current.initial);
        last=current;
        if(!best||current.points>=best.points)best=current;
      }
    }
    function available(){return {last:!!last,best:!!best&&last!==best};}
    function begin(which){
      clip=which==='best'?best:last;
      if(!clip)return false;
      Object.assign(player,{position:0,length:(clip.frames.length-1)/30,speed:1,paused:false,
        kind:which==='best'?'En iyi sürüş':'Son sürüş',points:clip.points});
      return true;
    }
    function sample(dt){
      if(!player.paused)player.position+=dt*player.speed;
      if(player.position>=player.length){player.position=player.length;player.paused=true;}
      const pos=player.position*30;
      const i=min(clip.frames.length-1,Math.floor(pos)),a=clip.frames[i],b=clip.frames[i+1]||a;
      const q=pos-i,out={...a};
      for(const key of fields){
        if(key==='since'&&a.mode!==b.mode)continue;
        if(key==='spin'&&Math.abs(a.spin-b.spin)>Math.PI)continue;
        out[key]=a[key]+(b[key]-a[key])*q;
      }
      return out;
    }
    function toggle(){
      if(player.position>=player.length)player.position=0;
      player.paused=!player.paused;
    }
    function seek(time){player.position=max(0,min(player.length,time));}
    return {record,reset,available,begin,player,sample,toggle,seek};
  }
  const views=['Takip','Sörfçünün gözünden','Su hizası','Drone','Sahile doğru'];
  function cameras(camera,rider){
    const eye=new THREE.Vector3();
    let yaw=0,down=0,bank=0;
    return (s,view,dt,reset,replay)=>{
      const pov=view===1 && s.mode!=='wipe' && s.mode!=='miss';
      rider.eye(pov,eye);
      if(view===0)return;
      const aspect=camera.aspect;
      const air=s.lift,heading=s.heading;
      let fov=54;
      if(pov){
        // Physical eye anchor and stabilized horizon. The avatar's body,
        // paddling arms and board remain visible below the line of sight.
        const prone=s.mode==='paddle'||s.mode==='glide'||s.mode==='push';
        const a=reset?1:1-Math.exp(-8*dt);
        yaw+=a*((prone?heading:heading*.75+.045)-yaw);
        down+=a*((prone?.29:.47-.15*s.barrel+.13*min(1,air)) - down);
        bank+=a*(s.turn*.15-bank);
        camera.position.copy(eye);
        camera.position.y=max(eye.y,Ocean.height(eye.x,eye.z,s.t)+.23);
        camera.lookAt(eye.x+cos(yaw),camera.position.y-down,eye.z+sin(yaw));
        camera.rotateZ(-bank);
        fov=prone?89:93;
      }else if(view===2){
        const dist=aspect<.9?1.44:1;
        const x=s.x-(2.45+.24*air)*dist,z=s.z+(3.8+.21*air)*dist;
        const y=max(Ocean.height(x,z,s.t)+.66,s.y+.87-.28*air);
        camera.position.set(x,y,z);
        camera.lookAt(s.x+.45,s.y+.67,s.z);
        fov=46;
      }else{
        const scale=aspect<.9?1.2:1;
        const progress=replay?replay.position/max(1,replay.length):0;
        const angle=replay?.72+1.16*sin(progress*5.8-.45):view===4?-.96:.62;
        const radius=scale*(replay?10+3*cos(progress*6.28):10);
        const dx=-cos(angle)*radius,dz=sin(angle)*radius;
        const height=replay?6+4.5*(.5+.5*cos(progress*9)) : view===4?10:7.7;
        const x=s.x+dx,z=s.z+dz;
        camera.position.set(x,max(s.y+height-.45*air,Ocean.height(x,z,s.t)+3),z);
        camera.lookAt(s.x+1.3,s.y+.5,s.z+.15);
        fov=replay?43:47;
      }
      camera.fov=fov+(aspect<.85?8:0);
      camera.updateProjectionMatrix();
    };
  }
  window.Director={create,cameras,views};
})();
