// The shader handles the foam on the surface. This pool only draws droplets.
(() => {
  function create(scene) {
    const T=THREE, n=1550, pos=new T.BufferAttribute(new Float32Array(n*3),3);
    const props=new T.BufferAttribute(new Float32Array(n*2),2);
    const g=new T.BufferGeometry();
    g.setAttribute('position',pos);g.setAttribute('particle',props);
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{h:{value:1}},
      vertexShader:`
        attribute vec2 particle;
        varying float a;
        uniform float h;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          a=particle.y*smoothstep(.3,1.4,-p.z);
          gl_PointSize=clamp(h*particle.x*projectionMatrix[1][1]/max(.1,-p.z),1.,36.);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying float a;
        void main(){
          float r=length(gl_PointCoord-.5);
          gl_FragColor=vec4(.89,1.,1.,a*(1.-smoothstep(.14,.5,r)));
        }`
    });
    const spray=new T.Points(g,m);
    spray.frustumCulled=false;spray.renderOrder=2;scene.add(spray);
    const pool=Array.from({length:n},()=>({life:0}));
    let next=0,serial=-1;
    const rand=Math.random;
    return function(s,dt,menu,pixels){
      m.uniforms.h.value=pixels;
      if(s.serial<serial||dt<0)for(const p of pool)p.life=0;
      const impact=serial!==s.serial&&['land','wipe'].includes(s.event);
      serial=s.serial;
      const running=s.mode==='ride'||s.mode==='paddle';
      const force=Math.min(1,s.speed/9);
      const count=impact?700:running?Math.floor(1900*force*dt+rand()):0;
      for(let i=0;i<count;i++){
        const p=pool[next++%n];
        const side=rand()>.5?1:-1, angle=s.heading;
        const along=impact?rand()*1.5-.75:-.12-rand()*.87,across=side*(.21+rand()*.087);
        p.x=s.x+Math.cos(angle)*along-Math.sin(angle)*across;
        p.z=s.z+Math.sin(angle)*along+Math.cos(angle)*across;
        p.y=Ocean.height(p.x,p.z,s.t)+.033;
        p.life=p.max=(.32+rand()*.51)*(impact?1.5:1);
        p.vx=impact?(rand()-.44)*6:-rand()*1.7;
        p.vz=side*(.16+rand()*(impact?4:2.2))*force-s.turn*1.4;
        p.vy=rand()**2*(impact?6:1.92+2.14*Math.abs(s.turn))*force;
        p.size=impact?.008+rand()**3*.042:.004+rand()**3*.018;
      }
      for(let i=0;i<n;i++){
        const p=pool[i];
        if(p.life<=0){props.setXY(i,0,0);continue;}
        p.life-=dt;
        p.x+=dt*(p.vx-(menu?6:0));
        p.z+=dt*(p.vz+(menu?-6*Math.sin(s.heading):1.8));
        p.vy-=dt*9.81;
        p.y+=dt*p.vy;
        const water=Ocean.height(p.x,p.z,s.t)+.037;
        if(p.y<water)p.life=0;
        const a=Math.max(0,p.life/p.max);
        props.setXY(i,p.size*(1.45-a*.5),a*.94);
        pos.setXYZ(i,p.x,p.y,p.z);
      }
      props.needsUpdate=pos.needsUpdate=true;
    };
  }
  window.Wake={create};
})();

