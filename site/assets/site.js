(function(){
"use strict";
var reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/* menu */
var burger=document.getElementById("burger"),menu=document.getElementById("menu");
if(burger&&menu){
  burger.addEventListener("click",function(){
    var open=menu.classList.toggle("open");
    burger.setAttribute("aria-expanded",open?"true":"false");
    burger.setAttribute("aria-label",open?"Close menu":"Open menu");
    menu.setAttribute("aria-hidden",open?"false":"true");
  });
  menu.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){
    menu.classList.remove("open");burger.setAttribute("aria-expanded","false");menu.setAttribute("aria-hidden","true");
  });});
}
/* reveal */
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);}});},{threshold:.12});
document.querySelectorAll(".reveal").forEach(function(el){io.observe(el);});
/* six fields: theme, color and featured builds change together */
var FIELDS={
  agents:{name:"AI Agents",line:"Agents that check before they act.",img:"assets/work/airlock.webp",alt:"Airlock demo",builds:["Airlock","Tauway","Evidence Desk"],panels:[["assets/work/airlock.webp","Airlock"],["assets/work/tauway.webp","Tauway"],["assets/work/evidence-desk.webp","Evidence Desk"]],palette:{bg:"#010806",accent:"#58ee79",second:"#18a856",light:"#e7f8dd"}},
  web3:{name:"Web3",line:"On-chain systems people can verify.",img:"assets/work/fareline.webp",alt:"FareLine demo",builds:["FareLine","SealedBureau","Tauway"],panels:[["assets/work/fareline.webp","FareLine"],["assets/work/sealedbureau.webp","SealedBureau"],["assets/work/tauway.webp","Tauway"]],palette:{bg:"#050914",accent:"#4da3ff",second:"#1a42ac",light:"#d7ecf4"}},
  security:{name:"Security",line:"Proof first, trust second.",img:"assets/work/sealedbureau.webp",alt:"SealedBureau demo",builds:["SealedBureau","Airlock","Evidence Desk"],panels:[["assets/work/sealedbureau.webp","SealedBureau"],["assets/work/airlock.webp","Airlock"],["assets/work/evidence-desk.webp","Evidence Desk"]],palette:{bg:"#0d0210",accent:"#ff3860",second:"#902a69",light:"#ffe3ec"}},
  product:{name:"Product",line:"Tools that remove the next blocker.",img:"assets/work/unjam.webp",alt:"Unjam inside Jira",builds:["Unjam","Already Solved","Evidence Desk"],panels:[["assets/work/unjam.webp","Unjam"],["assets/work/already-solved.webp","Already Solved"],["assets/work/evidence-desk.webp","Evidence Desk"]],palette:{bg:"#0a0318",accent:"#b429ff",second:"#4b1ad3",light:"#f3e8ff"}},
  data:{name:"Data",line:"Every insight shows its sample size.",img:"assets/work/sightline.webp",alt:"SIGHTLINE demo",builds:["SIGHTLINE","FEARLESS BOARD","Evidence Desk"],panels:[["assets/work/sightline.webp","SIGHTLINE"],["assets/work/fearless-board.webp","FEARLESS BOARD"],["assets/work/evidence-desk.webp","Evidence Desk"]],palette:{bg:"#020a14",accent:"#22d3ee",second:"#2475c4",light:"#d8f5f3"}},
  motion:{name:"Motion",line:"Interfaces that move with intent.",img:"assets/work/pulsefield.webp",alt:"PULSEFIELD dashboard",builds:["PULSEFIELD","SIGHTLINE","FareLine"],panels:[["assets/work/pulsefield.webp","PULSEFIELD"],["assets/work/sightline.webp","SIGHTLINE"],["assets/work/fareline.webp","FareLine"]],palette:{bg:"#12020d",accent:"#ff5c8a",second:"#a61446",light:"#ffe8f3"}}
};
function applyField(key,announce){
  var f=FIELDS[key];if(!f)return;
  document.body.setAttribute("data-field",key);
  document.querySelectorAll(".field-card").forEach(function(c){
    c.setAttribute("aria-pressed",c.getAttribute("data-field")===key?"true":"false");
  });
  var stage=document.querySelector(".field-stage");
  var img=document.getElementById("field-img");
  if(stage&&img){
    stage.classList.add("switching");
    var next=new Image();
    next.onload=function(){
      img.src=f.img;img.alt=f.alt;
      document.getElementById("field-name").textContent=f.name;
      document.getElementById("field-line").textContent=f.line;
      document.getElementById("field-builds").textContent=f.builds.join(" · ");
      stage.classList.remove("switching");
    };
    next.onerror=function(){stage.classList.remove("switching");};
    next.src=f.img;
  }
  document.querySelectorAll(".hero-panel").forEach(function(p,i){
    var d=f.panels[i];if(!d)return;
    var im=p.querySelector("img"),label=p.querySelector("span");
    if(im){im.src=d[0];im.alt=d[1]+" demo";}
    if(label)label.textContent=d[1];
  });
  try{localStorage.setItem("apm-field",key);}catch(e){}
  if(announce!==false)window.dispatchEvent(new CustomEvent("fieldchange",{detail:{key:key,field:f}}));
}
document.querySelectorAll(".field-card").forEach(function(c){
  c.addEventListener("click",function(){applyField(c.getAttribute("data-field"));});
});
var savedField="agents";
try{savedField=localStorage.getItem("apm-field")||"agents";}catch(e){}
if(!FIELDS[savedField])savedField="agents";
applyField(savedField);
window.__applyField=applyField;window.__FIELDS=FIELDS;
/* copy discord */
document.querySelectorAll("[data-copy]").forEach(function(btn){
  btn.addEventListener("click",function(){
    var v=btn.getAttribute("data-copy"),h=btn.querySelector("[data-handle]");
    function done(){if(h){var old=h.textContent;h.textContent="Copied";setTimeout(function(){h.textContent=old;},1600);}}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(v).then(done).catch(done);}
    else{var ta=document.createElement("textarea");ta.value=v;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}ta.remove();done();}
  });
});
/* tilt panels + chips parallax */
if(!reduced){
  document.querySelectorAll(".panel").forEach(function(p){
    p.addEventListener("pointermove",function(e){
      var r=p.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      p.style.transform="rotateY("+(x*10)+"deg) rotateX("+(-y*10)+"deg) translateY(-4px)";
    });
    p.addEventListener("pointerleave",function(){p.style.transform="";});
  });
  var chips=document.querySelectorAll(".hero-panel");
  window.addEventListener("pointermove",function(e){
    var x=e.clientX/window.innerWidth-.5,y=e.clientY/window.innerHeight-.5;
    chips.forEach(function(c,i){var d=(i+1)*9;c.style.transform="translate3d("+(x*d)+"px,"+(y*d)+"px,0) rotateY("+(x*8)+"deg) rotateX("+(-y*8)+"deg)";});
  },{passive:true});
}
/* silk light ribbons canvas */
var cv=document.getElementById("silk");
if(cv&&cv.getContext){
  var ctx=cv.getContext("2d"),W=0,H=0,t0=performance.now(),mx=.7,my=.3;
  function resize(){
    var dpr=Math.min(window.devicePixelRatio||1,1.6),r=cv.parentElement.getBoundingClientRect();
    W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  resize();window.addEventListener("resize",resize);
  window.addEventListener("pointermove",function(e){mx=e.clientX/window.innerWidth;my=e.clientY/window.innerHeight;},{passive:true});
  var ribbons=[
    {hue:"88,238,121",w:120,a:.16,sp:.00005,ph:0,amp:.16,y:.30},
    {hue:"24,168,86",w:80,a:.13,sp:.000035,ph:2.1,amp:.20,y:.46},
    {hue:"231,248,221",w:46,a:.07,sp:.00006,ph:4.2,amp:.13,y:.62},
    {hue:"0,140,80",w:26,a:.20,sp:.000064,ph:1.2,amp:.10,y:.38}
  ];
  var dust=[];for(var i=0;i<70;i++)dust.push({x:Math.random(),y:Math.random(),r:Math.random()*1.7+.4,s:Math.random()*.00003+.00001,ph:Math.random()*6.28});
  function frame(now){
    var t=now-t0;ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation="lighter";
    ribbons.forEach(function(rb){
      ctx.beginPath();
      for(var x=-60;x<=W+60;x+=14){
        var u=x/W;
        var y=H*rb.y+Math.sin(u*3.1+t*rb.sp*6+rb.ph)*H*rb.amp
              +Math.sin(u*7.3-t*rb.sp*9+rb.ph*2)*H*.035
              +(my-.3)*H*.12*Math.sin(u*3.14);
        if(x===-60)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      var g=ctx.createLinearGradient(0,0,W,0);
      g.addColorStop(0,"rgba("+rb.hue+",0)");
      g.addColorStop(.35,"rgba("+rb.hue+","+rb.a+")");
      g.addColorStop(.75,"rgba("+rb.hue+","+(rb.a*.8)+")");
      g.addColorStop(1,"rgba("+rb.hue+",0)");
      ctx.strokeStyle=g;ctx.lineWidth=rb.w;ctx.lineCap="round";
      ctx.shadowColor="rgba("+rb.hue+",.55)";ctx.shadowBlur=42;
      ctx.stroke();
    });
    ctx.shadowBlur=0;
    dust.forEach(function(d){
      var y=((d.y-t*d.s)%1+1)%1;
      var tw=.35+.65*Math.abs(Math.sin(t*.001+d.ph));
      ctx.beginPath();ctx.arc(d.x*W,y*H,d.r,0,6.283);
      ctx.fillStyle="rgba(231,248,221,"+(.5*tw)+")";ctx.fill();
    });
    ctx.globalCompositeOperation="source-over";
    if(!reduced)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
})();
