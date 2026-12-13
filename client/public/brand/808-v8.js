// V8 preview: ROI calculator + unobtrusive mobile sticky CTA. Illustrative only.
(function(){
  function num(id){var el=document.getElementById(id);var v=el?parseFloat(el.value):NaN;return {el:el,v:v};}
  var money=function(n){return "$"+Math.round(n).toLocaleString("en-US");};
  var used=false;
  function calc(){
    var c=num("roi-calls"),r=num("roi-conv"),a=num("roi-rev"),m=num("roi-margin"),bad=false;
    [[c,0,1e6],[r,0,100],[a,0,1e7],[m,0,100]].forEach(function(x){var ok=isFinite(x[0].v)&&x[0].v>=x[1]&&x[0].v<=x[2];if(x[0].el)x[0].el.setAttribute("aria-invalid",ok?"false":"true");if(!ok)bad=true;});
    var out=function(id,t){var e=document.getElementById(id);if(e)e.textContent=t;};
    if(bad){["roi-out-rev","roi-out-gp","roi-out-be500","roi-out-be750"].forEach(function(id){out(id,"—");});out("roi-msg","Enter numbers of zero or more (percentages from 0 to 100) to see an estimate. Illustrative only; no guarantee of recovered revenue or profit.");return;}
    var rev=c.v*(r.v/100)*a.v, gp=rev*(m.v/100), gpc=a.v*(m.v/100);
    out("roi-out-rev",money(rev));out("roi-out-gp",money(gp));
    out("roi-out-be500",gpc>0?Math.ceil(500/gpc)+" customer"+(Math.ceil(500/gpc)===1?"":"s"):"—");
    out("roi-out-be750",gpc>0?Math.ceil(750/gpc)+" customer"+(Math.ceil(750/gpc)===1?"":"s"):"—");
    out("roi-msg",(gpc>0?"":"Break-even can't be calculated when revenue or margin is zero. ")+"Illustrative only. These figures use your own estimates and do not guarantee recovered revenue or profit. Break-even covers the monthly fee only. The 6-month plan also has a $2,800 one-time setup fee.");
    if(!used&&document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#v8-roi")){used=true;try{window.umami&&window.umami.track("roi_calculator_used");}catch(e){}window.dataLayer&&window.dataLayer.push({event:"roi_calculator_used"});(window.__v8Events=window.__v8Events||[]).push("roi_calculator_used");}
  }
  document.addEventListener("input",function(e){if(e.target&&e.target.closest&&e.target.closest("#v8-roi"))calc();});
  calc();
  var s=document.querySelector(".v8-sticky"),hero=document.querySelector(".v8-hero"),fin=document.getElementById("booking");
  if(s&&"IntersectionObserver" in window){var heroVis=true,finVis=false;var upd=function(){s.classList.toggle("is-on",!heroVis&&!finVis);};
    new IntersectionObserver(function(es){heroVis=es[0].isIntersecting;upd();}).observe(hero);
    if(fin)new IntersectionObserver(function(es){finVis=es[0].isIntersecting;upd();}).observe(fin);}
  window.__v8calc=calc;
})();
