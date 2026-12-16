// Distances are in metres. The playable surface is a height field. The returning
// lip has its own parametric surface so it can pass above the board.
(() => {
  const {sin, cos, min, max, floor} = Math;
  function smooth(a,b,x) {
    const k = min(1,max(0,(x-a)/(b-a)));
    return k*k*(3-2*k);
  }
  function crest(x,t) {
    return 2*t + .45*sin(.1*x-.4*t) + .25*sin(.23*x+.5*t);
  }
  // Keep the original break as preset zero. The other sets change only
  // how far the lip folds over and how long a section stays hollow.
  const styles=[[.02,.93,1],[.17,1,.48],[-.48,.73,1]];
  let style=styles[0];
  function setStyle(i){style=styles[i]||styles[0];}
  function curl(x,t) {
    return style[2]*smooth(style[0],style[1],cos(.33*(t-7.5)+.041*(x-57.5))) * smooth(3,4,t);
  }
  function height(x,z,t) {
    const d = z-crest(x,t), u = d/(d>=0 ? 1.77 : 5.4);
    const amp = (1.5+3.1*smooth(0,3.5,t))*(1+.049*sin(.32*x-.9*t));
    const small = .086*sin(.68*z+.24*x-1.9*t) + .065*sin(1.4*z-.41*x-2.6*t)
                + .034*sin(1.92*z+.86*x-3.05*t);
    const phase = .32*z-.9*t+.48*sin(.092*x+.3*t);
    const swell = .5+.5*sin(phase);
    return (amp/(1+u*u) + small + smooth(6,13,Math.abs(d))*
           (.84*swell**5-.13))*(1-smooth(73,82,z));
  }

  // Tileable, packed ripple slopes, turbulent density and Voronoi cell edges.
  // Generating this once lets hardware mipmaps filter distant surface detail.
  function rippleMap() {
    let seed=678;
    const rand = () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const N=256, data=new Uint8Array(4*N*N);
    const grid=Float32Array.from({length:N*N},rand);
    function noise(x,y,n) {
      const a=floor(x), b=floor(y), s=smooth(0,1,x-a), t=smooth(0,1,y-b);
      const x0=a&(n-1),x1=(a+1)&(n-1),y0=(b&(n-1))*N,y1=((b+1)&(n-1))*N;
      return (1-t)*((1-s)*grid[x0+y0]+s*grid[x1+y0])
               + t*((1-s)*grid[x0+y1]+s*grid[x1+y1]);
    }
    const n=new Float32Array(N*N);
    for(let y=0; y<N; y++) for(let x=0; x<N; x++){
      const i=x+y*N;
      for(let k=4;k<256;k*=2) n[i]+=2/k * noise(k*x/N,k*y/N,k);
      let nearest=10, next=10;
      const u=x/16,v=y/16;
      for(let b=floor(v)-1;b<=floor(v)+1;b++) for(let a=floor(u)-1;a<=floor(u)+1;a++){
        const idx=(a&15)+(b&15)*16;
        const sq=(a+grid[idx]-u)**2+(b+grid[idx+512]-v)**2;
        next=min(next,max(sq,nearest)); nearest=min(nearest,sq);
      }
      data[4*i+2]=n[i]*255;
      data[4*i+3]=255*(1-smooth(0,.29,Math.sqrt(next)-Math.sqrt(nearest)));
    }
    const pack=k=>min(255,max(0,128+2600*k));
    for(let y=0; y<N; y++) for(let x=0; x<N; x++){
      const i=x+y*N;
      data[4*i]=pack(n[((x+1)&255)+y*N]-n[((x-1)&255)+y*N]);
      data[4*i+1]=pack(n[x+((y+1)&255)*N]-n[x+((y-1)&255)*N]);
    }
    const map=new THREE.DataTexture(data,N,N);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.generateMipmaps=true;
    map.magFilter=THREE.LinearFilter;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.needsUpdate=true;
    return map;
  }

  const profile = `
    uniform float time, focusX, visualTime; uniform vec3 breakStyle;
    float crest(float x) {
      return 2.*time+.45*sin(.1*x-.4*time)+.25*sin(.23*x+.5*time);
    }
    float curl(float x) {
      return breakStyle.z*smoothstep(breakStyle.x,breakStyle.y,cos(.33*(time-7.5)+.041*(x-57.5))) * smoothstep(3.,4.,time);
    }
    float chop(float x,float z) {
      return .086*sin(.68*z+.24*x-1.9*time)+.065*sin(1.4*z-.41*x-2.6*time)
             +.034*sin(1.92*z+.86*x-3.05*time);
    }
    float amplitude(float x) {
      return (1.5+3.1*smoothstep(0.,3.5,time))*(1.+.049*sin(.32*x-.9*time));
    }
    float swell(float x,float z) {
      return .5+.5*sin(.32*z-.9*time+.48*sin(.092*x+.3*time));
    }
    vec3 oceanPoint(float x, float d) {
      float z=crest(x)+d;
      float u=d/(d>=0.?1.77:5.4);
      float s=swell(x,z);
      float y=amplitude(x)/(1.+u*u)+chop(x,z)+smoothstep(6.,13.,abs(d))*(.84*s*s*s*s*s-.13);
      return vec3(x,y*(1.-smoothstep(73.,82.,z)),z);
    }
    // u runs from the crest to the plunging edge. The leading sheet moves
    // out over the trough then accelerates down as the wave pitches forward.
    vec3 barrelPoint(float x,float u) {
      float c=curl(x);
      vec3 p=oceanPoint(x,0.);
      float k=.5-.5*cos(3.14159*u);
      float ragged=.115*sin(4.2*x-4.3*visualTime)+.09*sin(10.2*x+2.5*visualTime);
      p.y+=c*(1.20*sin(3.14159*u)-1.99*c*u*u*u*u
                +.11*sin(x*1.6+u*4.-visualTime*4.)*k+ragged*u*u*u);
      p.z+=c*(5.82*k+.08*u+.118*sin(.7*x-visualTime)*u+.28*ragged*u*u);
      return p;
    }
  `;

  const varying = `
    varying vec3 world, norm;
    varying vec4 meta;
  `;
  const vertex = profile + varying + `
    void main() {
      float x=position.x+focusX;
      float d=position.y;
      float c=curl(x);
      #ifdef LIP
        world=barrelPoint(x,d);
        vec3 dx=barrelPoint(x+.025,d)-world;
        vec3 dz=barrelPoint(x,d+.002)-world;
        meta=vec4(d,c,0.,-d*8.);
      #else
        world=oceanPoint(x,d);
        vec3 dx=oceanPoint(x+.025,d)-world;
        vec3 dz=oceanPoint(x,d+.02)-world;
        meta=vec4(d,c,swell(x,world.z),d+(amplitude(x)-world.y)*smoothstep(-2.,0.,d));
      #endif
      norm=normalize(cross(dz,dx)+vec3(0.,1.e-12,0.));
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }
  `;
  const fragment = varying + `
    uniform float visualTime;
    uniform sampler2D field;
    uniform vec4 hull; uniform float overhead;
    uniform vec2 trail[11];
    const vec3 sun=normalize(vec3(1.,.105,.19));
    void main() {
      vec3 eye=cameraPosition-world;
      float dist=length(eye);
      vec3 V=eye/dist;
      float d=meta.x, c=meta.y;
      float shoal=smoothstep(59.,80.,world.z);
      float shore=smoothstep(72.,80.,world.z);
      float wall=1.-smoothstep(4.,12.,abs(d));
      float climb=smoothstep(.05,4.9,world.y);
      float time=visualTime;
      vec2 p=vec2(world.x,mix(world.z-2.*time,meta.w,wall));
      vec2 st=p+vec2(-.45,.48)*time;
      vec4 flow=texture2D(field,st*vec2(.066,.114));
      vec2 warp=vec2(flow.b,.5*flow.r+.5*flow.g)-.5;
      vec4 ripple=texture2D(field,st*vec2(.21,.34)+vec2(.04,-.09)*time+warp*.047);
      vec4 fine=texture2D(field,st*vec2(.48,.83)+vec2(-.12,.014)*time+warp*.13);
      vec2 streakUV=mat2(.8,-.6,.6,.8)*(p*vec2(.37,.064)+vec2(-.026,.19)*time+warp*.099);
      vec4 streak=texture2D(field,streakUV);
      vec2 slope=(flow.rg-.5)*.27+(ripple.rg-.5)*.19+(fine.rg-.5)*.125;
      slope.x+=wall*(streak.g-.5)*.28;
      vec3 N=normalize(norm);
      vec3 T=normalize(cross(N,vec3(1.,0.,0.)));
      N=normalize(N+vec3(slope.x,0.,0.)-T*slope.y);
      if (dot(N,V)<0.) N=-N;
      vec3 R=reflect(-V,N);
      vec3 B=refract(-V,N,.7519);
      float F=pow(max(0.,1.-dot(V,N)),4.);
      // Project the refracted ray to the sand. Shallow areas reveal moving
      // flecks of warm sand and focused light through the water column.
      float depth=mix(7.,.26,shoal)+max(world.y,0.);
      float path=depth/max(.18,-B.y);
      vec2 floorUV=(world.xz+B.xz*path)*.088;
      vec4 bed=texture2D(field,floorUV+vec2(.06,.015)*time);
      vec3 sand=vec3(.90,.69,.42)*(.65+.48*bed.b);
      float edge=bed.a*ripple.a;
      float shade=clamp(.47+.45*N.y+.7*N.x+.32*warp.x,0.,1.);
      vec3 deep=mix(vec3(.015,.155,.236),vec3(.025,.53,.556),shade);
      vec3 glass=mix(vec3(.014,.321,.426),vec3(.09,.888,.784),climb+.18*warp.x);
      vec3 water=mix(deep,glass,wall*(.37+.6*climb));
      water+=vec3(.04,.11,.09)*(bed.b-.3+edge*.55);
      water=mix(water,sand+edge*vec3(.33,.34,.2),.77*exp(-path*.72));
      float sky=smoothstep(-.06,.17,R.y);
      vec3 air=mix(vec3(.96,.62,.51),vec3(.345,.49,.70),smoothstep(.05,.54,R.y));
      vec3 refl=mix(vec3(.012,.255,.351),air,sky);
      float alignment=max(0.,dot(R,sun));
      float glint=pow(alignment,1150.);
      float bloom=pow(alignment,72.);
      float gold=pow(max(0.,dot(-V,sun)),55.);
      vec3 color=mix(water,refl,(.13+.73*F)*(1.-.36*wall));
      color+=vec3(1.,.42,.15)*(bloom*.48+gold*(.10+.3*F));
      color+=vec3(1.,.77,.44)*(glint*2.45+pow(alignment,310.)*.53);
      // The thin lip transmits low sunlight. Deeper in the barrel, the
      // overhang shadows both diffuse skylight and its reflected highlights.
      float foam;
      float alpha=1.;
      #ifdef LIP
        float glow=.45+.55*smoothstep(-.85,.9,-V.x);
        color=mix(color,vec3(.10,.78,.73),.24*glow);
        color+=vec3(.12,.17,.08)*(flow.b+ripple.b-.62);
        foam=.08+.91*smoothstep(.62,1.,d+.16*warp.x);
        alpha=.91-.15*d;
      #else
        float hollow=(1.-smoothstep(3.8,6.6,d))*c*wall;
        color*=1.-hollow*.21*(1.-climb);
        foam=(1.-.89*c)*(1.-smoothstep(.05,1.34,abs(d-.08)))*.93;
        foam+=smoothstep(.87,1.,meta.z)*(.28+.58*shoal)*(1.-wall);
        foam+=smoothstep(.24,.96,shore+.25*warp.x)*.88;
        foam+=.21*wall*smoothstep(2.4,5.9,d);
        float impact=abs(d-6.15+.23*sin(world.x*1.8-time*3.)+.6*warp.x);
        foam+=.69*smoothstep(.78,1.,c)*(1.-smoothstep(.12,1.05,impact));
        // Interpolate a history of the board's track, advected with the
        // crest. The wake inherits the actual displacement of the surface.
        float back=hull.x-world.x;
        if(back>-.68 && back<6.){
          float age=clamp(back/.6,0.,9.999);
          int id=int(age);
          vec2 path=mix(trail[id],trail[id+1],fract(age));
          float center=mix(hull.y-back*hull.z,path.x,smoothstep(.18,1.46,back));
          float across=abs(world.z-center+(.11+max(back,0.)*.22)*(warp.x+fine.g*.24-.12));
          float width=.31+.205*back;
          float q=abs(across-width)/(.115+.12*max(0.,back));
          float track=smoothstep(-.6,.1,back)*(1.-smoothstep(.32,6.,back))*path.y;
          float rail=1.-smoothstep(.12,1.53,q);
          float centerline=(1.-smoothstep(.1,width+.35,across))*smoothstep(.32,1.,back);
          float wake=track*(.63*rail+.30*centerline);
          foam+=wake*(.71+.66*fine.b);
          color=mix(color,vec3(.65,.97,.98),min(1.,wake)*(.42+.48*ripple.a));
        }
      #endif
      float filaments=streak.b+.096*streak.a+.24*ripple.b;
      color+=vec3(.23,.39,.40)*wall*(filaments-.65)*(.45+.85*climb);
      float detail=.42*flow.b+.30*ripple.b+.28*fine.b;
      float lace=.46*ripple.a+.54*fine.a;
      float white=smoothstep(.80,.99,foam*.67+detail*.85+lace*.26);
      white=max(white,.68*wall*smoothstep(.94,1.1,filaments+fine.b*.095));
      vec3 froth=mix(vec3(.64,.85,.90),vec3(1.,.977,.875),clamp(shade*.5+detail+.25*lace,0.,1.));
      color=mix(color,froth,white);
      float haze=1.-exp(-.005*max(dist-18.,0.));
      color=mix(color,vec3(.98,.685,.537),haze);
      alpha=mix(alpha,1.,white);
      #ifdef LIP
        alpha*=1.-smoothstep(.82,1.,d+.12*(streak.b-.27)+.06*warp.x);
        // Keep the athlete visible through the spray from high cameras.
        if(overhead>.5){
          vec2 rayToHull=cameraPosition.xz-hull.xy;
          float f=clamp((world.y-hull.w)/max(.05,cameraPosition.y-hull.w),0.,1.);
          float proximity=distance(world.xz,hull.xy+rayToHull*f);
          alpha*=mix(.055,1.,smoothstep(.68,2.2,proximity));
        }
        if(alpha<.05) discard;
      #endif
      gl_FragColor=vec4(color,alpha);
    }
  `;

  function whitewater(scene,uniforms) {
    // A strip of spindrift follows the moving break. Wrap only at its far
    // ends, so that individual droplets are anchored to the swell in x.
    const count=11300, g=new THREE.BufferGeometry();
    const a=new Float32Array(count*3);
    let seed=111;
    for(let i=0;i<a.length;i++) a[i]=(seed=Math.imul(seed,16807)>>>0)/4294967296;
    g.setAttribute('position',new THREE.BufferAttribute(a,3));
    const m=new THREE.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,
      vertexShader:profile+`
        varying float opacity;
        void main() {
          float x=mod(position.x*56.-focusX+15.,56.)+focusX-15.;
          float c=curl(x);
          float size=position.z;
          float age=fract(visualTime*(1.1+.5*size)+position.y);
          float drift=fract(position.y*73.12);
          vec3 p=barrelPoint(x,1.);
          p.z+=(.25+.45*drift)*age;
          p.x+=.42*age*(drift-.5);
          p.y+=age*(drift*1.92-2.1*c-2.83*age);
          float life=(1.-age*age)*smoothstep(0.,.08,age);
          if (position.z<.31) {
            // Wind carries the spray over the back of the crest.
            p=barrelPoint(x,.28);
            p.z-=age*(.7+drift);
            p.y+=age*(2.+drift-3.*age);
            life*=.55;
          } else if (position.z>.81) {
            // A falling sheet strikes the trough below the leading edge.
            p=oceanPoint(x,6.08+drift-.5);
            p.z+=age*.63;
            p.y+=age*(3.+1.8*drift-4.9*age);
            life*=smoothstep(.8,1.,c);
          }
          vec4 mv=viewMatrix*vec4(p,1.);
          opacity=life*mix(.66,.11,smoothstep(.41,1.,size))*smoothstep(.78,1.95,-mv.z);
          gl_PointSize=clamp((4.+73.*size*size)*projectionMatrix[1][1]/max(.25,-mv.z),1.,58.);
          gl_Position=projectionMatrix*mv;
        }
      `,
      fragmentShader:`
        varying float opacity;
        uniform sampler2D field;
        void main() {
          vec2 p=gl_PointCoord-.5;
          float mist=texture2D(field,p*.86).b;
          gl_FragColor=vec4(1.,.969,.898,opacity*(1.-smoothstep(.002,.22,dot(p,p)+.16*(mist-.5))));
        }
      `
    });
    const spray=new THREE.Points(g,m);
    spray.frustumCulled=false;
    spray.renderOrder=1;
    scene.add(spray);
  }

  function create(scene) {
    const trail=Array.from({length:11},()=>new THREE.Vector2());
    const hull=new THREE.Vector4();
    const uniforms={breakStyle:{value:new THREE.Vector3()},overhead:{value:0},time:{value:0},visualTime:{value:0},focusX:{value:0},field:{value:rippleMap()},
      hull:{value:hull},trail:{value:trail}};
    const xs=[],ds=[];
    // Higher sampling density immediately around the player and the peak.
    for(let i=32;i>0;i--) xs.push(-16-i*.25-i*i*.38);
    for(let i=-64;i<128;i++) xs.push(i*.25);
    for(let i=0;i<=64;i++) xs.push(32+i*.25+i*i*.106);
    for(let i=40;i>0;i--) ds.push(-9-i*.2-i*i*.24);
    for(let i=-60;i<80;i++) ds.push(i*.15);
    for(let i=0;i<=54;i++) ds.push(12+i*.18+i*i*.043);
    function sheet(rows,lip) {
      const g=new THREE.PlaneGeometry(1,1,xs.length-1,rows.length-1);
      let idx=0;
      for(const y of rows) for(const x of xs) g.attributes.position.setXYZ(idx++,x,y,0);
      const material=new THREE.ShaderMaterial({
        vertexShader:vertex,fragmentShader:fragment,uniforms,
        side:THREE.DoubleSide,transparent:lip,depthWrite:!lip,defines:lip?{LIP:1}:{}
      });
      material.forceSinglePass=true;
      const mesh=new THREE.Mesh(g,material);
      mesh.frustumCulled=false;
      scene.add(mesh);
    }
    sheet(ds,false);
    sheet(Array.from({length:41},(_,i)=>i/40),true);
    whitewater(scene,uniforms);
    let lastX=0,lastTime=0;
    return {update(t,x,z,visualTime=t,s,menu=false,overhead=false) {
      const slope=Math.tan(s.heading);
      const weight=s.mode==='ride'||s.mode==='paddle'?min(1,s.speed/8):0;
      const dt=t-lastTime, dx=(x-lastX)/.6;
      hull.set(x,z,slope,s.y+.67);
      uniforms.overhead.value=overhead?1:0;
      uniforms.breakStyle.value.fromArray(style);
      for(let i=10;i>0;i--){
        const k=max(0,i-dx),a=floor(k);
        if(menu||t<lastTime||x<lastX||!t){
          trail[i].set(z-.6*i*slope,weight);
        }else{
          trail[i].lerpVectors(trail[a],trail[min(10,a+1)],k-a);
          trail[i].x+=dt*2;
          trail[i].y*=Math.exp(-dt*.45);
        }
      }
      trail[0].set(z,weight);
      lastTime=t;lastX=x;
      uniforms.time.value=t;
      uniforms.visualTime.value=visualTime;
      uniforms.focusX.value=Math.round(x*4)*.25;
    }};
  }
  window.Ocean={create,height,crest,curl,setStyle};
})();
