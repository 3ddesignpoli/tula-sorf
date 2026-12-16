// A painted sky and a single batched mesh for the coastline.
(() => {
  const T = THREE;
  function sky(scene) {
    const mat = new T.ShaderMaterial({
      side:T.BackSide, depthWrite:false, uniforms:{time:{value:0}},
      vertexShader:`
        varying vec3 ray;
        void main(){
          ray=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        }`,
      fragmentShader:`
        varying vec3 ray;
        uniform float time;
        float hash(vec2 p){
          vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        float noise(vec2 p){
          vec2 i=floor(p),f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        float fbm(vec2 p){
          return .5*noise(p)+.27*noise(p*2.03)+.15*noise(p*4.1)+.08*noise(p*8.23);
        }
        void main(){
          vec3 v=normalize(ray);
          vec3 s=normalize(vec3(1.,.105,.19));
          float h=max(0.,v.y);
          float r=length(s-v);
          vec3 col=mix(vec3(1.,.76,.52),vec3(1.,.48,.43),smoothstep(.0,.21,h));
          col=mix(col,vec3(.49,.35,.62),smoothstep(.16,.49,h));
          col=mix(col,vec3(.12,.33,.62),smoothstep(.35,.84,h));
          vec2 uv=v.xz/(h+.055)*vec2(1.6,.72)+vec2(3.,time*.014);
          float clouds=fbm(uv+fbm(uv*1.4)*.45);
          float coverage=smoothstep(.48,.72,clouds)*smoothstep(.01,.14,h);
          vec3 color=mix(vec3(1.,.75,.54),vec3(.94,.39,.52),smoothstep(.55,.8,clouds));
          col=mix(col,color,coverage*.78);
          col+=vec3(1.,.44,.08)*exp(-r*5.)*.87;
          col+=vec3(1.,.78,.28)*exp(-r*20.)*.79;
          col=mix(col,vec3(1.,1.,.87),1.-smoothstep(.053,.055,r));
          col+=(hash(gl_FragCoord.xy)-.5)*.009;
          gl_FragColor=vec4(col,1.);
        }`
    });
    const dome=new T.Mesh(new T.SphereGeometry(750,36,24),mat);
    dome.frustumCulled=false;
    dome.renderOrder=-10;
    scene.add(dome);
    return mat.uniforms.time;
  }

  function create(scene) {
    const time=sky(scene);
    scene.fog=new T.FogExp2(0xffaa87,.0056);
    scene.add(new T.HemisphereLight(0xffefd9,0xb9e5ed,1.78));
    const rim=new T.DirectionalLight(0xffb060,3.3);
    rim.position.set(8,3,2);
    const key=new T.DirectionalLight(0xffead0,1.52);
    key.position.set(-4,5,-2);
    scene.add(rim,key);
    let seed=785612;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const {sin,cos,PI}=Math, positions=[], colors=[], col=new T.Color();
    function tri(a,b,c,color,light=1){
      positions.push(...a,...b,...c);
      col.set(color).multiplyScalar(light);
      for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);
    }
    function quad(a,b,c,d,color,light=1){
      tri(a,b,c,color,light);tri(a,c,d,color,light);
    }
    function box(x,y,z,w,h,l,color){
      const a=[x-w/2,y,z-l/2],b=[x+w/2,y,z-l/2],c=[x+w/2,y,z+l/2],d=[x-w/2,y,z+l/2];
      const top=([x,y,z])=>[x,y+h,z];
      quad(a,b,top(b),top(a),color,.86);
      quad(d,a,top(a),top(d),color,.64);
      quad(b,c,top(c),top(b),color);
      quad(c,d,top(d),top(c),color,.79);
      quad(top(a),top(b),top(c),top(d),color,1.2);
    }
    function trunk(a,b,r,q,color){
      const at=(p,n,r)=>[p[0]+cos(n)*r,p[1],p[2]+sin(n)*r];
      for(let i=0;i<6;i++){
        const u=i*PI/3,v=(i+1)*PI/3;
        quad(at(a,u,r),at(a,v,r),at(b,v,q),at(b,u,q),color,.78+.28*cos(u));
      }
    }

    function palm(x,y,z,h){
      const bend=(random()-.5)*h*.42;
      const at=t=>[x+t*bend,y+h*t,z-h*t*t*.12];
      for(let i=0;i<6;i++) trunk(at(i/6),at((i+1)/6),.27-i*.02,.25-i*.02,0x613744);
      const [u,v,w]=at(1);
      const leafScale=.7+h*.022;
      for(let j=0;j<14;j++){
        const a=2.4*j+x, len=(2.8+random())*leafScale;
        const rise=4.8-j*.36;
        const leaf=j>9?0x352841:j>5?0x203747:0x465043;
        function point(t,s=0,drop=0){
          return [u+len*t*cos(a)+sin(a)*s,v+leafScale*t*(rise-3.5*t)-drop,w+len*t*sin(a)-cos(a)*s];
        }
        for(let k=0;k<9;k++){
          const p=k/9,q=(k+1)/9,r=.39*Math.pow(sin(q*PI),.6);
          for(const sign of [-1,1]){
            quad(point(p),point(q),point(q+.06,sign*r*.53,.12),point(p+.06,sign*r*.53,.12),leaf);
            tri(point(p),point(q),point(q+.065,sign*r,.3+random()*.21),leaf);
          }
        }
      }
    }
    for(let i=0;i<3;i++){
      let prev;
      for(let x=-70;x<=650;x+=4){
        const z=119+i*45+12*cos(x*.037+i)+random()*4;
        const h=(i+1)*(10+6*sin(x*.057+i)+4*cos(x*.12)+random()*3);
        const row=[[x,-2,z-17],[x,h*.57,z-9],[x,h,z],[x,h+3,z+25]];
        if(prev) for(let j=0;j<3;j++){
          const c=[0xb86455,0x894551,0x78425c][i];
          tri(prev[j],row[j],row[j+1],c,.74+random()*.55);
          tri(prev[j],row[j+1],prev[j+1],c,.63+random()*.49);
        }
        prev=row;
      }
    }
    // Project the props onto an inclined strip of sand once at load time.
    // Every triangle casts into this locally generated shadow mask.
    const propsStart=positions.length;
    for(let x=-80;x<600;x+=4){
      if(random()<.4) palm(x,1.35,87+random()*10,7+random()*13);
      if(random()<.18){
        const z=95+random()*4;
        box(x,2,z,9,3,7,0xffcf93);
        box(x,5,z,10,.42,8,0x743949);
        box(x,3,z-3.54,7,1, .2,0x463047);
      }
    }
    // Lifeguard towers, striped canvas parasols and beach chairs.
    for(let x=12;x<465;x+=53){
      for(const j of [-1,1]) for(const k of [-1,1]) box(x+j,0,86+k,.17,2.6,.17,0x884545);
      box(x,2.55,86,4,.25,3.8,0xfff5d0);
      box(x,2.8,86,2.8,1.08,2.4,0x51bdbc);
      box(x,3.88,86,2.8,.8,2.4,0x25364b);
      box(x,4.68,86,3.7,.17,3.2,0xf95336);
      box(x,4.8,86,.06,1.95,.06,0x39304a);
      tri([x,6.7,86],[x,6.05,86],[x-1.3,6.25,86],0xff4028);
      for(let j=0;j<4;j++){
        const u=x+7+random()*39,w=82+random()*5;
        box(u,0,w,.07,2.4,.07,0x654140);
        const p=i=>[u+1.23*cos(i*PI/6),2.15,w+1.23*sin(i*PI/6)];
        for(let i=0;i<12;i++)tri([u,2.65,w],p(i),p(i+1),i%2?0xfff0ce:[0xff573c,0xfb9223,0x0da8bd][j%3]);
        box(u-.5,(w-79)/6.5+.03,w,.6,.045,1.6,0xffbaa1);
      }
    }
    function pier(x,end){
      const c=0x392036;
      box(x,4,(94+end)/2,7,.65,94-end,c);
      for(let z=end;z<92;z+=4){
        for(let side of [-1,1]){
          const X=x+side*3;
          box(X,-1,z,.43,6.9,.43,c);
          box(X,5.55,z+2,.13,.14,4.2,c);
          quad([X,1,z],[X,1.5,z],[X,4,z+4],[X,3.5,z+4],c);
        }
        if((z-end)%12===0){
          box(x-3,4,z,.13,4,.13,c);
          box(x-3,7.8,z,.38,.5,.38,0xffed9c);
        }
      }
      box(x,4,end,12,.8,13,c);
      box(x,4.8,end,8,3,8,0x873c41);
      box(x-4.1,6,end,.25,1,6,0x312439);
      const p=[[x-5,7.8,end-5],[x-5,7.8,end+5],[x+5,7.8,end+5],[x+5,7.8,end-5]];
      for(let k=0;k<4;k++)tri(p[k],p[(k+1)%4],[x,10.4,end],c);
      box(x,10,end,.12,2.7,.12,c);
      tri([x,12.7,end],[x,11.7,end],[x,12,end-2.3],0xf64523);
    }
    pier(428,38);
    const courseVertices=positions.length/3;
    const mask=document.createElement('canvas');
    mask.width=4096;mask.height=256;
    const ctx=mask.getContext('2d');
    ctx.fillStyle='white';
    ctx.fillRect(0,0,mask.width,mask.height);
    ctx.fillStyle='black';
    for(let i=propsStart;i<positions.length;i+=9){
      ctx.beginPath();
      for(let j=i;j<i+9;j+=3){
        const x=positions[j],z=positions[j+2],dy=Math.max(0,positions[j+1]-(z-79)/6.5);
        ctx.lineTo((x+80-3.6*dy)*4096/680,(z-72-.68*dy)*256/33);
      }
      ctx.fill();
    }
    const shadowMap=new T.CanvasTexture(mask);
    shadowMap.flipY=false;
    const beach=new T.PlaneGeometry(680,33);
    beach.rotateX(-Math.PI/2);
    beach.translate(260,0,88.5);
    for(let i=0;i<4;i++)beach.attributes.position.setY(i,(beach.attributes.position.getZ(i)-79)/6.5);
    scene.add(new T.Mesh(beach,new T.ShaderMaterial({
      uniforms:{shade:{value:shadowMap}},
      vertexShader:`
        varying vec3 world;
        void main(){
          world=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 world;
        uniform sampler2D shade;
        void main(){
          vec2 uv=(world.xz-vec2(-80.,72.))/vec2(680.,33.);
          float light=texture2D(shade,uv).r;
          float dry=smoothstep(78.8,81.75,world.z+.34*cos(.77*world.x));
          vec3 sand=mix(vec3(.86,.49,.38),vec3(1.,.77,.49),dry);
          sand*=mix(vec3(.68,.59,.72),vec3(1.),light);
          vec3 V=cameraPosition-world;
          float shine=pow(max(0.,dot(normalize(V),normalize(vec3(-1.,.105,-.19)))),58.);
          sand+=vec3(.51,.51,.24)*light*shine*(1.-dry);
          sand+=.052*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54)-.5);
          float fog=1.-exp(-.000031*dot(V,V));
          gl_FragColor=vec4(mix(sand,vec3(1.,.68,.52),fog),1.);
        }`
    })));
    pier(190,52);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const terrain=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
    scene.add(terrain);
    const birds=[];
    for(let i=0;i<10;i++){
      const bird=new T.Group();
      for(const sign of [-1,1]){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute([0,0,0, .08,.16,sign*.47, .22,-.03,sign*.96, -.21,0,0, -.15,.11,sign*.45],3));
        g.setIndex([0,1,3,1,3,4,1,2,4]);
        const wing=new T.Mesh(g,new T.MeshBasicMaterial({color:0x422338,side:T.DoubleSide}));
        bird.add(wing);
      }
      scene.add(bird);birds.push(bird);
    }
    return (t,x,z,menu)=>{
      geo.setDrawRange(0,menu?positions.length/3:courseVertices);
      time.value=t;
      birds.forEach((b,i)=>{
        b.position.set(x+32+i*2,6+sin(i*2+t*.45)*1.5+i*.56,z+sin(i*6.45+t*.15)*24-8);
        b.children.forEach((w,j)=>w.rotation.x=(j?1:-1)*(.08+.27*sin(4*t+i)));
      });
    };
  }
  window.Coast={create};
})();

