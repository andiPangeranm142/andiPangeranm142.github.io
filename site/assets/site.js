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
/* accent tiles */
document.querySelectorAll(".tile").forEach(function(t){
  t.addEventListener("click",function(){
    document.querySelectorAll(".tile").forEach(function(x){x.setAttribute("aria-pressed","false");});
    t.setAttribute("aria-pressed","true");
    document.documentElement.style.setProperty("--accent",t.getAttribute("data-accent"));
  });
});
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
  var chips=document.querySelectorAll(".glass-chip"),portrait=document.querySelector(".portrait");
  window.addEventListener("pointermove",function(e){
    var x=e.clientX/window.innerWidth-.5,y=e.clientY/window.innerHeight-.5;
    chips.forEach(function(c,i){var d=(i+1)*9;c.style.transform="translate3d("+(x*d)+"px,"+(y*d)+"px,0) rotateY("+(x*8)+"deg) rotateX("+(-y*8)+"deg)";});
    if(portrait)portrait.style.transform="translate3d("+(x*-14)+"px,"+(y*-8)+"px,0)";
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
    {hue:"255,190,90",w:120,a:.16,sp:.00016,ph:0,amp:.16,y:.30},
    {hue:"255,122,60",w:80,a:.13,sp:.00011,ph:2.1,amp:.20,y:.46},
    {hue:"126,240,201",w:46,a:.07,sp:.0002,ph:4.2,amp:.13,y:.62},
    {hue:"255,223,158",w:26,a:.20,sp:.00024,ph:1.2,amp:.10,y:.38}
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
      ctx.fillStyle="rgba(255,223,158,"+(.5*tw)+")";ctx.fill();
    });
    ctx.globalCompositeOperation="source-over";
    if(!reduced)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
})();
