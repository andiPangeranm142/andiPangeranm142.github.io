(function(){
"use strict";
var canvas=document.getElementById("gl");
if(!canvas||typeof THREE==="undefined")return;
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var renderer;
try{
  renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
}catch(e){return;}
if(!renderer.getContext())return;
document.body.classList.add("gl-on");

var DPR=Math.min(window.devicePixelRatio||1,1.75);
renderer.setPixelRatio(DPR);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;

var scene=new THREE.Scene();
scene.background=new THREE.Color(0x010806);
scene.fog=new THREE.FogExp2(0x010806,0.028);
var camera=new THREE.PerspectiveCamera(55,1,0.1,80);
camera.position.set(0,0.4,10.5);

var world=new THREE.Group();scene.add(world);

/* aurora back wall */
var wall=new THREE.Mesh(
  new THREE.PlaneGeometry(80,48),
  new THREE.ShaderMaterial({
    depthWrite:false,
    uniforms:{uT:{value:0},uBg:{value:new THREE.Color(0x010806)},uC1:{value:new THREE.Color(0x58ee79)},uC2:{value:new THREE.Color(0x18a856)},uC3:{value:new THREE.Color(0xe7f8dd)}},
    vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:[
      "varying vec2 vUv;uniform float uT;uniform vec3 uBg;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;",
      "float band(vec2 p,float y,float w){return exp(-pow((p.y-y)/w,2.0));}",
      "void main(){",
      " vec2 p=vUv;",
      " vec3 col=mix(uBg,uC2*0.16,p.y);",
      " float w1=sin(p.x*4.0+uT*0.045)*0.08+sin(p.x*9.0-uT*0.03)*0.035;",
      " float swirl=sin((p.x-0.72)*6.0+(p.y-0.55)*5.0+uT*0.05)*0.06;",
      " col+=uC1*band(p,0.62+w1+swirl,0.15)*0.20;",
      " col+=uC2*band(p,0.44-w1,0.20)*0.18;",
      " col+=uC3*band(p,0.78+w1*0.6,0.07)*0.10;",
      " float horizon=0.30+0.20*pow(abs(p.x-0.5)*2.0,2.0);",
      " col+=uC3*exp(-pow((p.y-horizon)/0.022,2.0))*0.42;",
      " col+=uC1*exp(-pow((p.y-horizon)/0.09,2.0))*0.14;",
      " float grain=fract(sin(dot(p*vec2(1234.5,987.6),vec2(12.9898,78.233)))*43758.5453); col+=(grain-0.5)*0.035;"," float vig=smoothstep(1.05,0.25,distance(p,vec2(0.5,0.55)));",
      " gl_FragColor=vec4(col*(0.35+0.85*vig),1.0);",
      "}"
    ].join("\n")
  })
);
wall.position.set(0,7,-22);world.add(wall);

/* lights */
var amb=new THREE.AmbientLight(0x9fe8b4,0.7);scene.add(amb);
var key=new THREE.PointLight(0x58ee79,60,40);key.position.set(-7,6,4);scene.add(key);
var rim=new THREE.PointLight(0x18a856,45,40);rim.position.set(8,4,-2);scene.add(rim);
var top=new THREE.PointLight(0xe7f8dd,36,40);top.position.set(0,9,-6);scene.add(top);

/* builds */
var builds=[
  {n:"Airlock",img:"assets/work/airlock.webp",x:0,y:4.8,z:-3.4,w:6.8,ry:0,c:0x58ee79},
  {n:"FareLine",img:"assets/work/fareline.webp",x:-4.6,y:3.4,z:-5.4,w:4.8,ry:0.52,c:0x18a856},
  {n:"Tauway",img:"assets/work/tauway.webp",x:4.6,y:3.7,z:-5.4,w:4.8,ry:-0.52,c:0x2fbf71},
  {n:"SealedBureau",img:"assets/work/sealedbureau.webp",x:-5.6,y:6.7,z:-8.6,w:4.2,ry:0.62,c:0x18a856},
  {n:"Unjam",img:"assets/work/unjam.webp",x:5.6,y:7.0,z:-8.6,w:4.2,ry:-0.62,c:0x58ee79},
  {n:"FEARLESS BOARD",img:"assets/work/fearless-board.webp",x:-3.1,y:1.6,z:-8.2,w:3.9,ry:0.4,c:0x58ee79},
  {n:"SIGHTLINE",img:"assets/work/sightline.webp",x:3.2,y:1.7,z:-8.2,w:3.9,ry:-0.4,c:0x0e7a44},
  {n:"Evidence Desk",img:"assets/work/evidence-desk.webp",x:-6.8,y:4.1,z:-12,w:4.4,ry:0.7,c:0xe7f8dd},
  {n:"Already Solved",img:"assets/work/already-solved.webp",x:6.8,y:4.3,z:-12,w:4.4,ry:-0.7,c:0x006236},
  {n:"PULSEFIELD",img:"assets/work/pulsefield.webp",x:0,y:8.6,z:-11.5,w:5.4,ry:0,c:0x9dffb0}
];

function rounded(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
var panelAccent="#58ee79";var panelDrawers=[];
function panelTexture(b,idx){
  var c=document.createElement("canvas");c.width=1024;c.height=620;
  var ctx=c.getContext("2d");
  var tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  function draw(img){
    ctx.clearRect(0,0,1024,620);
    rounded(ctx,4,4,1016,612,44);ctx.save();ctx.clip();
    ctx.fillStyle="#05070d";ctx.fillRect(0,0,1024,620);
    if(img){
      var s=Math.max(1024/img.width,620/img.height);
      var w=img.width*s,h=img.height*s;
      ctx.drawImage(img,(1024-w)/2,Math.min(0,(620-h)/3),w,h);
    }
    var g=ctx.createLinearGradient(0,300,0,620);
    g.addColorStop(0,"rgba(1,8,6,0)");g.addColorStop(1,"rgba(1,8,6,0.92)");
    ctx.fillStyle="rgba(0,0,0,0.30)";ctx.fillRect(0,0,1024,620);
    ctx.fillStyle=g;ctx.fillRect(0,300,1024,320);
    var sheen=ctx.createLinearGradient(0,0,1024,620);
    sheen.addColorStop(0,"rgba(255,255,255,0.14)");sheen.addColorStop(0.35,"rgba(255,255,255,0)");
    ctx.fillStyle=sheen;ctx.fillRect(0,0,1024,620);
    ctx.fillStyle=panelAccent;
    ctx.font="700 30px Manrope, sans-serif";
    ctx.fillText(("0"+(idx+1)).slice(-2),44,548);
    ctx.fillStyle="#ffffff";
    ctx.font="italic 500 58px Fraunces, serif";
    ctx.fillText(b.n,44,604);
    ctx.restore();
    rounded(ctx,4,4,1016,612,44);
    ctx.strokeStyle=panelAccent;ctx.globalAlpha=0.55;ctx.lineWidth=3;ctx.stroke();ctx.globalAlpha=1;
    tex.needsUpdate=true;
  }
  draw(null);
  panelDrawers.push(function(){draw(img.complete&&img.naturalWidth?img:null);});
  var img=new Image();
  img.onload=function(){draw(img);};
  img.src=b.img;
  return tex;
}

var panels=[];var glows=[];
var mirror=new THREE.Group();
builds.forEach(function(b,i){
  var h=b.w*620/1024;
  var mat=new THREE.MeshBasicMaterial({map:panelTexture(b,i),transparent:true,side:THREE.DoubleSide});
  var m=new THREE.Mesh(new THREE.PlaneGeometry(b.w,h),mat);
  m.position.set(b.x,b.y,b.z);m.rotation.y=b.ry;
  m.userData={baseY:b.y,phase:i*0.9,name:b.n,tScale:1,tOpacity:1};
  world.add(m);panels.push(m);
  /* glow frame behind */
  var glow=new THREE.Mesh(
    new THREE.PlaneGeometry(b.w*1.06,h*1.1),
    new THREE.MeshBasicMaterial({color:b.c,transparent:true,opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false})
  );
  glow.position.set(b.x,b.y,b.z-0.06);glow.rotation.y=b.ry;
  world.add(glow);glows.push(glow);
  /* floor reflection */
  var ref=new THREE.Mesh(new THREE.PlaneGeometry(b.w,h),
    new THREE.MeshBasicMaterial({map:mat.map,transparent:true,opacity:0.20,side:THREE.DoubleSide,depthWrite:false}));
  ref.position.set(b.x,-4.6-b.y+ (b.y-(-2.3))*0 - (b.y+2.3)*2 + b.y*0,b.z);
  ref.position.y=-2.3-(b.y+2.3);
  ref.rotation.y=b.ry;ref.scale.y=-1;
  mirror.add(ref);
});
world.add(mirror);

/* reflective dark floor */
var floor=new THREE.Mesh(
  new THREE.PlaneGeometry(60,34),
  new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{uT:{value:0},uC:{value:new THREE.Color(0x58ee79)},uBg:{value:new THREE.Color(0x010806)}},
    vertexShader:"varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:[
      "varying vec2 vUv;varying vec3 vW;uniform float uT;uniform vec3 uC;uniform vec3 uBg;",
      "void main(){",
      " float d=distance(vW.xz,vec2(0.0,-4.0));",
      " vec3 col=mix(uBg*1.6,uBg,smoothstep(2.0,20.0,d));",
      " float ring=smoothstep(0.06,0.0,abs(fract(d*0.55-uT*0.018)-0.5)-0.44);",
      " col+=uC*ring*0.12*exp(-d*0.14);",
      " float a=mix(0.86,0.97,smoothstep(3.0,18.0,d));",
      " gl_FragColor=vec4(col,a);",
      "}"
    ].join("\n")
  })
);
floor.rotation.x=-Math.PI/2;floor.position.set(0,-2.3,-6);world.add(floor);

/* light ribbons: flowing tubes through the gallery */
var ribbonMats=[];
function ribbon(points,color,radius,op){
  var curve=new THREE.CatmullRomCurve3(points.map(function(p){return new THREE.Vector3(p[0],p[1],p[2]);}));
  var mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{uT:{value:0},uC:{value:new THREE.Color(color)},uO:{value:op}},
    vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:[
      "varying vec2 vUv;uniform float uT;uniform vec3 uC;uniform float uO;",
      "void main(){",
      " float pulse=0.55+0.45*sin(vUv.x*40.0-uT*0.7);",
      " float ends=smoothstep(0.0,0.12,vUv.x)*smoothstep(1.0,0.88,vUv.x);",
      " gl_FragColor=vec4(uC*(0.7+pulse),uO*ends*(0.45+0.55*pulse));",
      "}"
    ].join("\n")
  });
  ribbonMats.push(mat);
  var mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,140,radius,8,false),mat);
  world.add(mesh);
  return mesh;
}
ribbon([[-11,-1.6,2],[-6,0.6,-2],[-1.5,2.6,-5],[3.5,1.2,-8],[9,3.4,-12]],0x58ee79,0.045,0.85);
ribbon([[11,-2,1],[6,-0.4,-3],[1,1.4,-6],[-4,3,-9],[-9.5,4.6,-13]],0x18a856,0.04,0.8);
ribbon([[-10,5.4,-4],[-4,6.4,-8],[2,5.6,-11],[8,6.8,-15]],0xe7f8dd,0.03,0.75);
ribbon([[-8,-2.1,-1],[-2,-1.9,-5],[4,-2.05,-9],[10,-1.8,-13]],0x006236,0.035,0.6);


/* collage mosaic backdrop: dim build tiles, layered depth */
(function(){
  var texs=builds.map(function(b,i){return panels[i].material.map;});
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  for(var r=0;r<4;r++)for(var col=0;col<6;col++){
    var w=3.4+rnd()*2.2,h=w*620/1024;
    var tile=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map:texs[(r*6+col)%10],transparent:true,opacity:0.20+rnd()*0.16,depthWrite:false}));
    tile.position.set(-13+col*5.2+(rnd()-0.5)*1.6,-0.5+r*3.1+(rnd()-0.5),-16-rnd()*4);
    tile.rotation.z=(rnd()-0.5)*0.06;
    world.add(tile);
  }
})();

/* dust particles */
var N=650,pos=new Float32Array(N*3);
for(var i=0;i<N;i++){
  pos[i*3]=(Math.random()-0.5)*26;
  pos[i*3+1]=Math.random()*11-2.2;
  pos[i*3+2]=4-Math.random()*20;
}
var pgeo=new THREE.BufferGeometry();
pgeo.setAttribute("position",new THREE.BufferAttribute(pos,3));
var dust=new THREE.Points(pgeo,new THREE.PointsMaterial({
  color:0x9dffb0,size:0.055,transparent:true,opacity:0.75,
  blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true
}));
world.add(dust);


/* field themes: palette + featured panels */
var targetColors={bg:new THREE.Color(0x010806),accent:new THREE.Color(0x58ee79),second:new THREE.Color(0x18a856),light:new THREE.Color(0xe7f8dd)};
function setFieldTheme(detail){
  if(!detail||!detail.field)return;
  var pal=detail.field.palette,featured=detail.field.builds;
  targetColors.bg.set(pal.bg);targetColors.accent.set(pal.accent);
  targetColors.second.set(pal.second);targetColors.light.set(pal.light);
  panelAccent=pal.accent;
  panelDrawers.forEach(function(d){d();});
  panels.forEach(function(pn,i){
    var on=featured.indexOf(pn.userData.name)>=0;
    pn.userData.tScale=on?1.14:0.90;
    pn.userData.tOpacity=on?1:0.16;
    glows[i].material.opacity=on?0.30:0.07;
  });
}
window.addEventListener("fieldchange",function(e){setFieldTheme(e.detail);});
if(window.__FIELDS){
  var cur=document.body.getAttribute("data-field")||"agents";
  if(window.__FIELDS[cur])setFieldTheme({key:cur,field:window.__FIELDS[cur]});
}

/* interaction: drag to look, scroll to dolly, tap panel to open portfolio */
var targetRX=0,targetRY=0,curRX=0,curRY=0,velRY=0;
var dragging=false,lastX=0,lastY=0,moved=0,downT=0;
var hero=canvas.parentElement;
hero.addEventListener("pointerdown",function(e){
  if(e.target.closest("a,button"))return;
  dragging=true;moved=0;downT=performance.now();lastX=e.clientX;lastY=e.clientY;
});
window.addEventListener("pointermove",function(e){
  if(!dragging)return;
  var dx=e.clientX-lastX,dy=e.clientY-lastY;
  lastX=e.clientX;lastY=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
  targetRY=Math.max(-0.55,Math.min(0.55,targetRY+dx*0.0022));
  targetRX=Math.max(-0.22,Math.min(0.22,targetRX+dy*0.0014));
  velRY=dx*0.0022;
},{passive:true});
window.addEventListener("pointerup",function(e){
  if(!dragging)return;dragging=false;
  if(moved<8&&performance.now()-downT<400){
    var r=canvas.getBoundingClientRect();
    var mouse=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    var ray=new THREE.Raycaster();ray.setFromCamera(mouse,camera);
    var hit=ray.intersectObjects(panels);
    if(hit.length)window.location.href="portfolio.html";
  }
});
var mx=0,my=0;
window.addEventListener("pointermove",function(e){
  mx=e.clientX/window.innerWidth-0.5;my=e.clientY/window.innerHeight-0.5;
},{passive:true});

function resize(){
  var r=hero.getBoundingClientRect();
  renderer.setSize(r.width,r.height,false);
  camera.aspect=r.width/r.height;
  camera.fov=camera.aspect<0.8?68:55;
  camera.updateProjectionMatrix();
}
resize();window.addEventListener("resize",resize);

var visible=true;
new IntersectionObserver(function(es){visible=es[0].isIntersecting;},{threshold:0.02}).observe(hero);

var t0=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  if(!visible)return;
  var t=(now-t0)/1000;
  if(!dragging){targetRY+=velRY;velRY*=0.94;targetRY*=0.995;targetRX*=0.995;}
  curRY+=(targetRY-curRY)*0.06;curRX+=(targetRX-curRX)*0.06;
  var scroll=Math.min(1,window.scrollY/Math.max(1,hero.offsetHeight));
  var sway=reduced?0:Math.sin(t*0.24)*0.35;
  camera.position.x=sway+mx*1.1+curRY*3.2;
  camera.position.y=0.55-my*0.7-curRX*2.4+scroll*1.6;
  camera.position.z=10.5-scroll*4.6;
  camera.lookAt(curRY*4,3.1-curRX*2,-6);
  world.rotation.y=curRY*0.35;
  panels.forEach(function(p,i){
    if(!reduced)p.position.y=p.userData.baseY+Math.sin(t*0.7+p.userData.phase)*0.09;
    var cs=p.scale.x+(p.userData.tScale-p.scale.x)*0.06;
    p.scale.set(cs,cs,1);
    p.material.opacity+=(p.userData.tOpacity-p.material.opacity)*0.06;
    glows[i].scale.set(cs,cs,1);
  });
  var L=0.045;
  scene.background.lerp(targetColors.bg,L);scene.fog.color.lerp(targetColors.bg,L);
  wall.material.uniforms.uBg.value.lerp(targetColors.bg,L);
  wall.material.uniforms.uC1.value.lerp(targetColors.accent,L);
  wall.material.uniforms.uC2.value.lerp(targetColors.second,L);
  wall.material.uniforms.uC3.value.lerp(targetColors.light,L);
  floor.material.uniforms.uC.value.lerp(targetColors.accent,L);
  floor.material.uniforms.uBg.value.lerp(targetColors.bg,L);
  amb.color.lerp(targetColors.light,L);key.color.lerp(targetColors.accent,L);
  rim.color.lerp(targetColors.second,L);top.color.lerp(targetColors.light,L);
  dust.material.color.lerp(targetColors.light,L);
  ribbonMats.forEach(function(m,i){m.uniforms.uC.value.lerp(i%2?targetColors.second:(i===2?targetColors.light:targetColors.accent),L);});
  glows.forEach(function(g,i){g.material.color.lerp(panels[i].userData.tOpacity>0.9?targetColors.accent:targetColors.second,L);});
  dust.rotation.y=reduced?0:t*0.004;
  wall.material.uniforms.uT.value=reduced?2:t;
  floor.material.uniforms.uT.value=reduced?2:t;
  ribbonMats.forEach(function(m){m.uniforms.uT.value=reduced?2:t;});
  renderer.render(scene,camera);
}
requestAnimationFrame(frame);
if(reduced)setTimeout(function(){renderer.render(scene,camera);},600);
})();
