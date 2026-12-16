// Board and articulated rider. Local +X points to the nose and +Z across the rails.
(() => {
  const T=THREE, V=(...p)=>new T.Vector3(...p);
  const {sin,cos,PI,max,min}=Math, up=V(0,1,0);
  const mix=(a,b,t)=>a+t*(b-a);
  const ease=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
  const materials=new Map();
  function mesh(parent,g,c){
    if(!materials.has(c)) materials.set(c,new T.MeshPhongMaterial({color:c,shininess:14,specular:0x242125}));
    const m=new T.Mesh(g,materials.get(c));
    parent.add(m);
    return m;
  }
  const sphere=new T.SphereGeometry(1,16,12);
  function ball(parent,c,x,y,z,a,b=a,d=a){
    const m=mesh(parent,sphere,c);
    m.scale.set(a,b,d);m.position.set(x,y,z);
    return m;
  }
  function group(parent){
    const g=new T.Group();parent.add(g);return g;
  }
  function segment(parent,c,r,q,cap=true){
    const m=mesh(parent,new T.CylinderGeometry(q,r,1,12),c);
    const a=ball(parent,c,0,0,0,r),b=ball(parent,c,0,0,0,q);
    b.visible=cap;
    return (p,h)=>{
      a.position.copy(p);b.position.copy(h);
      m.position.lerpVectors(p,h,.5);
      const delta=h.clone().sub(p);
      m.scale.y=delta.length();
      m.quaternion.setFromUnitVectors(up,delta.normalize());
    };
  }
  function surfboard(parent,yellow){
    // Curved rocker, narrowed tail and colored inlays follow the same loft.
    const vertices=[],colors=[],index=[],n=72;
    for(let i=0;i<=128;i++){
      const x=-1.08+2.205*i/128, r=x/1.125;
      const w=.325*Math.sqrt(max(0,1-r*r))*(.99-.15*r);
      const y=.053*r*r+.105*max(0,r)**4;
      for(let j=0;j<n;j++){
        const a=2*PI*j/n,z=w*sin(a);
        vertices.push(x,y+.059*cos(a),z);
        // Blue rails and two deck designs generated on the curved board.
        const wave=sin(16*x+28*z+2.2*sin(10*x-16*z))+.58*sin(22*x-49*z);
        let paint=yellow?(wave>.02?0xff3b30:wave>-.13?0xff7941:0x122744):
          (Math.abs(z)<.009?0xf9f2d6:Math.abs(x-.63)<.045?0x0b315d:
           Math.abs(x-.72)<.018?0xf2fbff:wave>.7?0x1693d6:0x1284cb);
        if(Math.abs(sin(a))>.88)paint=yellow?0x127fc2:0x113e91;
        if(Math.abs(sin(a))>.84&&Math.abs(sin(a))<=.88)paint=0x98e3fb;
        const color=new T.Color(paint);
        colors.push(color.r,color.g,color.b);
        if(i>0){
          const b=i*n+j, k=i*n+(j+1)%n;
          index.push(b-n,k-n,b,b,k-n,k);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(index);g.computeVertexNormals();
    parent.add(new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:65})));
    ball(parent,0x13579e,-1.08,.048,0,.052,.058,.116);
    ball(parent,0x192139,-.57,.064,0,.285,.032,.205);
    for(let i=-1;i<=1;i++){
      const shape=new T.Shape();
      shape.moveTo(.13,0);
      shape.quadraticCurveTo(.05,-.14,-.15,-.18);
      shape.quadraticCurveTo(-.07,-.11,-.095,0);
      shape.closePath();
      const fin=mesh(parent,new T.ExtrudeGeometry(shape,{depth:.013,bevelEnabled:false}),yellow?0xfff5df:0x15304a);
      fin.position.set(-.88+.18*Math.abs(i),-.021,.17*i);
    }
  }

  function strand(parent,color,radius,...points){
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),12,radius,7,false),color);
  }
  let label;
  function logoMap(){
    if(!label){
      const image=document.getElementById('shirtLogo');
      label=new T.Texture(image);
      label.colorSpace=T.SRGBColorSpace;
      if(image.complete)label.needsUpdate=true;
      else image.addEventListener('load',()=>label.needsUpdate=true,{once:true});
    }
    return label;
  }
  function build(scene,yellow){
    const ink=0x0c1a33, suit=yellow?0x1d507e:0x132952;
    const jersey=yellow?0xffbc0b:0x121f43, skin=yellow?0xdf9468:0xc67b51;
    const hair=yellow?0x352329:0x171520, lightHair=yellow?0x51302b:0x272434;
    const root=group(scene),body=group(root),board=group(root);
    surfboard(board,yellow);
    const trunk=group(body),head=group(trunk);
    ball(trunk,ink,0,0,0,.141,.137,.178);
    const shirt=mesh(trunk,new T.CylinderGeometry(.174,.148,.315,24),jersey);
    shirt.scale.z=1.16;shirt.position.y=.194;
    ball(trunk,jersey,0,.339,0,.171,.16,.222);
    ball(trunk,ink,0,.478,0,.095,.055,.121);
    ball(trunk,skin,0,.53,0,.07,.106,.07);
    if(yellow){
      ball(trunk,jersey,0,.066,0,.157,.06,.19);
    }else{
      for(const sign of [-1,1]){
        strand(trunk,0x326099,.006,V(-.068,.457,.097*sign),V(-.128,.401,.133*sign),V(-.128,.337,.147*sign),V(-.101,.225,.152*sign));
      }
      strand(trunk,0x071328,.009,V(-.099,.46,0),V(-.173,.345,0),V(-.156,.165,0),V(-.15,.09,0));
    }
    // Follow the chest and back surfaces with a curved Tula fabric patch.
    const decal=logoMap();
    for(const side of [-1,1]){
      const patch=new T.PlaneGeometry(1,1,20,12);
      const p=patch.attributes.position;
      for(let i=0;i<p.count;i++){
        const z=-side*p.getX(i)*.259, y=.318+p.getY(i)*.16;
        const torso=.171*Math.sqrt(max(0,1-(z/.222)**2-((y-.339)/.16)**2));
        const waist=.148+.026*(y-.0365)/.315;
        const fabric=y<.3515?Math.sqrt(max(0,waist*waist-(z/1.16)**2)):0;
        p.setXYZ(i,side*(.005+max(torso,fabric)),y,z);
      }
      patch.computeVertexNormals();
      trunk.add(new T.Mesh(patch,new T.MeshBasicMaterial({map:decal,side:T.DoubleSide})));
    }
    head.position.set(.031,.652,0);
    head.scale.setScalar(yellow?1.14:1.10);
    ball(head,skin,.008,.011,0,.139,.161,yellow?.141:.132);
    ball(head,skin,.14,-.018,0,.021,.019,.017);
    for(const sign of [-1,1]){
      ball(head,skin,-.015,-.006,sign*.131,.027,.039,.019);
      ball(head,0x341f24,.135,.009,sign*.056,.011,.019,.013);
      ball(head,0xfff6e9,.144,.016,sign*.058,.0042);
      strand(head,lightHair,.0065,V(.142,.046,sign*.036),V(.132,.052,sign*.062),V(.113,.045,sign*.084));
    }
    strand(head,0x843732,.0046,V(.123,-.052,-.035),V(.13,-.063,0),V(.123,-.052,.035));
    ball(head,hair,-.048,.054,0,.131,.133,.155);
    ball(head,hair,-.001,.119,0,.15,.087,.155);
    const locks=group(head);
    if(yellow){
      for(let i=0;i<17;i++){
        const a=i*2.4;
        const m=ball(head,i%3?hair:lightHair,.093*cos(a),.152+.019*sin(i*1.2),.104*sin(a),.078,.056,.066);
        m.rotation.z=.31*cos(a);
      }
      for(let i=-2;i<=2;i++){
        strand(head,i%2?hair:lightHair,.022,V(.054,.186,.048*i),V(.135,.153,.047*i+.026),V(.141,.108+.016*cos(i*2),.05*i-.013));
      }
    }else{
      // Swept-back, wet hair. The ends swing as the rider leans.
      for(let i=-3;i<=3;i++){
        const z=.042*i;
        strand(locks,i%2?hair:lightHair,.04,V(-.085,.119,z*.82),V(-.126,-.022,z),V(-.152,-.142,z*.88),V(-.164-.015*cos(i),-.255+.021*Math.abs(i),z*.73+.014));
      }
      for(const sign of [-1,1]){
        strand(head,hair,.022,V(.052,.163,.02*sign),V(.095,.12,.102*sign),V(.041,.045,.134*sign),V(.014,-.056,.136*sign));
        strand(head,lightHair,.009,V(.09,.107,.098*sign),V(.09,.04,.127*sign),V(.101,-.051,.136*sign),V(.087,-.17-.054*sign,.14*sign));
      }
    }
    const limbs=[-1,1].map(sign=>({
      shoulder:segment(body,jersey,.09,yellow?.085:.069,!yellow),
      upper:segment(body,suit,.068,.054),
      fore:segment(body,suit,.055,.035),
      hand:ball(body,skin,0,0,0,.048,.029,.092),
      thigh:segment(body,ink,.111,yellow?.101:.092,false),
      knee:segment(body,skin,.079,.069),
      shin:segment(body,skin,.069,.04),
      band:sign===1?segment(body,ink,yellow?.044:.051,yellow?.044:.049):null,
      foot:ball(body,skin,0,0,0,.061,.044,.134)
    }));
    const shadow=new T.Mesh(new T.PlaneGeometry(2.7,1.22),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.01,.08,.13,.55*(1.-smoothstep(.06,.25,dot(v-.5,v-.5))));}`
    }));
    shadow.rotation.x=-PI/2;shadow.position.y=-.047;root.add(shadow);
    let stroke=0,roll=0;
    const shade=shadow.clone();
    scene.add(shade);
    const sandBoardShade=shadow.clone();
    scene.add(sandBoardShade);
    // Four two-link chains go limp on impact. Integrate the loose endpoints
    // in world coordinates with gravity, surface drag and length constraints.
    const loose=[];
    function rag(index,anchor,mid,end,dt,s){
      const a=body.localToWorld(anchor.clone()),b=body.localToWorld(mid.clone()),c=body.localToWorld(end.clone());
      if(!loose[index]){
        const kick=()=>V(2+Math.random()*3,1+Math.random()*4,(Math.random()-.5)*5);
        loose[index]=[b,c,kick(),kick(),a.distanceTo(b),b.distanceTo(c)];
      }
      const [p,q,u,v,l,k]=loose[index];
      const count=Math.ceil(dt*120);
      for(let i=0;i<count;i++){
        const h=dt/count,oldP=p.clone(),oldQ=q.clone();
        for(const [r,vel] of [[p,u],[q,v]]){
          vel.y-=9.81*h;
          if(r.y<Ocean.height(r.x,r.z,s.t))vel.multiplyScalar(1-h*8).y+=h*13;
          r.addScaledVector(vel,h);
        }
        for(let j=0;j<5;j++){
          const d=q.clone().sub(p),correction=(d.length()-k)*.5;
          d.normalize();p.addScaledVector(d,correction);q.addScaledVector(d,-correction);
          p.sub(a).setLength(l).add(a);
        }
        u.subVectors(p,oldP).multiplyScalar(.99/h).clampLength(0,10);
        v.subVectors(q,oldQ).multiplyScalar(.99/h).clampLength(0,10);
      }
      mid.copy(body.worldToLocal(p.clone()));end.copy(body.worldToLocal(q.clone()));
    }
    function update(s,dt,clock){
      const wipe=s.mode==='wipe',w=wipe?s.since:0;
      if(!wipe)loose.length=0;
      const b=s.lesson,dry=b&&b.stage<3;
      const rising=s.mode==='rise'||b?.rising;
      const pad=dry||wipe||s.mode==='ride'||s.mode==='air'?0:1-s.stand;
      const hands=(s.palm||0)*pad;
      const bend=dry&&b.stage===2?b.phase:0;
      const twist=dry&&b.stage===1?b.phase:0;
      const circle=dry&&b.stage===0?b.phase*PI*2:0;
      const jump=sin(PI*s.air),turn=s.turn;
      const landing=s.event==='land'?1-ease(s.since/.38):0;
      const crouch=.045*s.crouch+.11*(rising?1-pad:0)+.13*jump+.055*Math.abs(turn)+.018*sin(clock*4)+.12*(s.barrel?1:0)+.105*landing;
      const dx=cos(s.heading)*.8,dz=sin(s.heading)*.8;
      const slope=(u,v)=>(Ocean.height(s.x+u,s.z+v,s.t)-Ocean.height(s.x-u,s.z-v,s.t))/1.6;
      const pitch=b?Math.atan(dz/(6.5*.8)):Math.atan(slope(dx,dz))-.029*s.trim;
      const bank=b?-Math.atan(dx/(6.5*.8)):-Math.atan(slope(-dz,dx));
      roll=mix(roll,bank,1-Math.exp(-20*dt));
      root.position.set(s.x,s.y-.04+(b?(dry?.0:.07):0),s.z);
      root.rotation.set(roll*(1-jump)-.14*turn+.36*jump,-s.heading+s.spin,
        mix(pitch,.32*cos(s.air*PI),ease(s.lift/.78)), 'YZX');
      board.rotation.set(w*3.5,-w*1.3,.19*sin(w*6));
      board.position.set(-w*.72,wipe?.36*Math.abs(sin(w*4)):0,0);
      shadow.visible=!b&&!wipe&&s.lift<.1;
      shade.visible=sandBoardShade.visible=!!b;
      if(b){
        board.position.set(0,dry?.087:0,dry?1.03:0);
        const center=board.localToWorld(V(0,0,0));
        for(const [o,x,z] of [[shade,s.x-.54,s.z-.08],[sandBoardShade,center.x,center.z]]){
          o.position.set(x,(z-79)/6.5+.016,z);
          o.rotation.set(-PI/2-Math.atan(1/6.5),0,o===shade?0:-s.heading);
        }
        shade.scale.set(.91,1,.75);
      }
      stroke=s.stroke||0;
      body.position.set(.67*w,1.85*w-2.55*w*w,w*.46);
      body.rotation.set(w*2.2,1.3*w,-w*4.1);
      trunk.position.set(mix(-.08,-.17,pad),mix(.724-crouch,.19,pad),(-.1+turn*.095)*(1-pad));
      trunk.rotation.set(mix(-roll*.59+turn*.28,0,pad),mix(-.56+.16*turn,0,pad),mix(-.32-.42*jump,-1.34,pad),'ZXY');
      head.rotation.set(0,.43*(1-pad),.21+.72*pad,'ZYX');
      if(dry){
        trunk.position.set(-.14*bend,.88-.30*bend,0);
        trunk.rotation.set(.08*twist,.69*twist,-.08-.38*bend,'YXZ');
        head.rotation.set(0,.24*twist,.1+.30*bend);
      }else{
        trunk.position.x+=.07*s.trim*(1-pad);
        trunk.position.y+=.102*hands;
        trunk.rotation.z+=.45*hands;
        head.rotation.z-=.33*hands;
      }
      locks.rotation.z=-.06-.14*turn-.12*jump-.045*sin(clock*4)-pad*.50;
      trunk.updateMatrix();
      for(let i=0;i<2;i++){
        const sign=i*2-1,L=limbs[i],a=stroke+i*PI;
        const shoulder=V(0,.405,sign*.19).applyMatrix4(trunk.matrix);
        const hip=V(0,0,sign*.092).applyMatrix4(trunk.matrix);
        const pose=(a,b)=>a.lerp(b,pad);
        const elbow=pose(shoulder.clone().add(V(-sign*.19,-.18+.12*jump,sign*.245)),V(.265-.244*cos(a),.28+.19*sin(a),sign*.372));
        const hand=pose(elbow.clone().add(V(.08-sign*.10,-.085+sign*.15*turn+.088*sin(clock*3+sign),sign*.305)),V(.255-.535*cos(a),.096+.33*sin(a),sign*.466));
        const knee=pose(V(-sign*.334+.066,.473-crouch*.53,.175+sign*.06+.6*crouch),V(-.545,.155,.086*sign));
        const foot=pose(V(-sign*.416-.016,.139,.037*sign),V(-.919,.21,.134*sign));
        if(dry){
          foot.set(.01,.078,.245*sign);
          knee.set(.09+.18*bend,.452-.114*bend,.24*sign);
          const reach=V(.21*sin(circle)+.30*bend,-.29*cos(circle)*(1-bend)-.03*bend,sign*(.146+.078*cos(circle)));
          if(b.stage===1)reach.set(.22*cos(twist)+.18*sign*sin(twist),-.14,sign*.13-.21*sin(twist));
          elbow.copy(shoulder).add(reach.clone().setLength(.33));
          hand.copy(elbow).add(reach.clone().setLength(.324));
          if(b.stage===1)hand.copy(elbow).add(V(.21,-.04,-sign*.22));
        }else if(pad){
          const rest=b||s.mode==='push'||rising?1:1-s.pump;
          const planted=hands+(1-hands)*rest*pad;
          hand.lerp(V(.175,.103,.202*sign),planted);
          elbow.lerp(V(-.033,.259+hands*.113,.286*sign),planted);
          knee.y+=sin(pad*PI)*.145;
          foot.y+=sin(pad*PI)*.155;
        }
        if(wipe){rag(i*2,shoulder,elbow,hand,dt,s);rag(i*2+1,hip,knee,foot,dt,s);}
        const cuff=shoulder.clone().lerp(elbow,.55);
        L.shoulder(shoulder,cuff); L.upper(cuff,elbow); L.fore(elbow,hand);
        L.hand.position.copy(hand).addScaledVector(hand.clone().sub(elbow).normalize(),.056);
        L.hand.quaternion.setFromUnitVectors(V(0,0,sign),hand.clone().sub(elbow).normalize());
        const hem=hip.clone().lerp(knee,yellow?.85:.65);
        L.thigh(hip,hem);L.knee(hip.clone().lerp(hem,.93),knee);L.shin(knee,foot);
        if(L.band){
          const [a,b]=yellow?[elbow,hand]:[knee,foot];
          L.band(a.clone().lerp(b,.83),a.clone().lerp(b,.91));
        }
        L.foot.position.copy(foot).add(V(.021-.1*pad,-.023,.05*(1-pad)));
        L.foot.rotation.set(0,dry?1.57-sign*.17:mix(.25-sign*.32,1.57,pad),-w*4);
        if(dry)L.foot.position.set(.052,.046,foot.z);
        if(hands>.4||b&&pad>.75){
          L.hand.rotation.set(0,1.57,0);
          L.hand.position.copy(hand).add(V(.055,0,0));
        }
      }
    }
    return {update,head};
  }

  function create(scene){
    const players=[0,1].map(id=>{
      const node=group(scene);
      return {...build(node,id===1),node};
    });
    let index=0;
    function select(id){
      index=id===1?1:0;
      players.forEach((p,i)=>{p.node.visible=i===index;p.head.visible=true;});
    }
    // Render both portraits once using the actual meshes and the existing
    // WebGL context. The reference photographs are never loaded or stored.
    function portraits(renderer,canvases){
      const studio=new T.Scene();
      const light=new T.DirectionalLight(0xffead7,2.1);
      light.position.set(3,4,1);
      studio.add(light,new T.HemisphereLight(0xfff6eb,0xd7edff,1.78));
      const cam=new T.OrthographicCamera(-.325,.325,.325,-.325,.01,8);
      renderer.setSize(176,176,false);
      players.forEach((p,i)=>{
        const s=Physics.train();
        s.heading=0;
        p.update(s,.5,0);
        p.node.visible=true;
        studio.add(p.node);
        studio.background=new T.Color(i?0xffcb67:0x65d0de);
        const target=p.head.getWorldPosition(V());
        target.y-=.077;
        cam.position.copy(target).add(V(2,.16,i?-.72:.72));
        cam.lookAt(target);
        renderer.render(studio,cam);
        const ctx=canvases[i].getContext('2d');
        ctx.drawImage(renderer.domElement,0,0,176,176);
        scene.add(p.node);
      });
      select(index);
    }
    function eye(firstPerson,target){
      const head=players[index].head;
      head.visible=!firstPerson;
      if(firstPerson)head.localToWorld(target.set(.154,.017,0));
    }
    return {select,portraits,eye,update:(...args)=>players[index].update(...args)};

  }
  window.Rider={create};
})();

