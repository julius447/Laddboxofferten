(function(){
  "use strict";
  var kr=function(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g," ")+" kr"; };
  var $=function(i){ return document.getElementById(i); };
  var val=function(n){ var e=document.querySelector('input[name="'+n+'"]:checked'); return e?e.value:"0"; };
  var MODELL={"id": "dyness-stack100-pro", "namn": "Dyness Stack100 Pro", "modul_kwh": 5.12, "modul_brutto": 8144, "max": 5, "forval": 1};
  var POTT=100000;
  var PERSONER=2;
  var GRANNRABATT=3000;
  var CEN={"5900": "Byte av elcentral, liten central", "9750": "Byte av elcentral, medel central", "17250": "Byte av elcentral, stor central"};
  var LBP={"4450": "Laddbox Bas, Zaptec Go", "5740": "Laddbox Plus, Zaptec Go", "9170": "Laddbox Premium, Zaptec Go"};
  function netto(b){ return b - Math.min(Math.floor(b/2), POTT); }
  function kwh(v){ return String(Math.round(v*100)/100).replace(".",","); }
  function modOrd(n){ return n+(n===1?" modul":" moduler"); }
  function antalModuler(){
    var e=document.querySelector('input[name="moduler"]:checked');
    return e ? (+e.getAttribute("data-moduler") || MODELL.forval) : MODELL.forval;
  }
  function rader(){ return [].slice.call(document.querySelectorAll(".o-rad")); }
  function radAntal(r){ var a=r.querySelector("[data-antal]"); return a ? +a.value : 1; }
  function radVarde(r){
    var i=r.querySelector("input.add");
    var styck=i.getAttribute("data-styck");
    if(styck) return (+styck)*radAntal(r);
    var s=r.querySelector(".o-variant");
    return s ? +s.value : +i.value;
  }
  function radNamn(r){
    var i=r.querySelector("input.add");
    var n=i.getAttribute("data-name");
    if(i.getAttribute("data-styck")){ var an=radAntal(r); return n+", "+an+" "+(an===1?"styck":"stycken"); }
    var s=r.querySelector(".o-variant");
    return s ? n+", "+s.options[s.selectedIndex].text : n;
  }
  function render(){
    var _o=document.querySelector('.offer'); if(_o) _o.classList.add('js-redo');
    var n=antalModuler(), modBrutto=n*MODELL.modul_brutto;
    var cenInp=document.querySelector('input[name="elcentralpkg"]:checked');
    var cen=cenInp?+cenInp.value:0, lb=+val("laddboxpkg");
    var gtBrutto=modBrutto + 2*lb, rot=cen, rotNamn=[], valda=[];
    if(cenInp) rotNamn.push(CEN[String(cen)]);
    rader().forEach(function(r){
      var inp=r.querySelector("input.add"); if(!inp) return;
      r.classList.toggle("vald", inp.checked);
      var pr=r.querySelector(".o-radpris");
      if(pr && !inp.disabled) pr.textContent="+"+kr(radVarde(r));
      if(!inp.checked) return;
      var v=radVarde(r), namn=radNamn(r), arRot=inp.hasAttribute("data-rot");
      var bru=+inp.getAttribute("data-brutto");
      if(!arRot && !bru) throw new Error("tillaggsraden "+inp.getAttribute("data-grupp")+" saknar data-brutto");
      valda.push({namn:namn, pris:v, rot:arRot, brutto:bru});
      if(arRot){ rot+=v; rotNamn.push(namn); } else { gtBrutto+=bru; }
    });
    var harRot=rotNamn.length>0;
    var gtAvdrag=Math.min(Math.floor(gtBrutto/2), POTT);
    var gtNetto=gtBrutto-gtAvdrag;
    var takBiter=gtAvdrag<Math.floor(gtBrutto/2);
    var total=gtNetto+rot;
    $("prodSpec").textContent="+"+modOrd(n)+", +"+kwh(n*MODELL.modul_kwh)+" kWh";
    var valdRad=document.querySelector('input[name="moduler"]:checked');
    if(valdRad) $("prodKwh").textContent=kr(+valdRad.getAttribute("data-kwhpris"))+" per kWh, monterat";
    $("calcModNamn").textContent="Moduler och montering, +"+modOrd(n);
    $("incSpec").textContent=n+" st \u00e0 "+kwh(MODELL.modul_kwh)+" kWh";
    $("calcGross").textContent=kr(modBrutto);
    var ovrigtGt=gtBrutto-modBrutto;
    $("calcGtRad").classList.toggle("dold", ovrigtGt<=0);
    $("calcGt").textContent=kr(ovrigtGt);
    $("calcDedNamn").textContent = takBiter ? "Avdrag för grön teknik" : "50 % avdrag för grön teknik";
    $("calcDed").textContent="−"+kr(gtAvdrag);
    $("calcCenRad").classList.toggle("dold", !harRot);
    if(harRot){
      $("calcCenNamn").textContent = rotNamn.length===1 ? rotNamn[0] : "Tjänster med ROT";
      $("calcCen").textContent=kr(rot);
    }
    $("calcNet").textContent=kr(total);
    var gtRader=netto(modBrutto);
    var rows='<div class="o-sumrow"><span>'+MODELL.namn+', +'+modOrd(n)+' (+'+kwh(n*MODELL.modul_kwh)+' kWh)</span><span class="kr">'+kr(netto(modBrutto))+'</span></div>';
    valda.forEach(function(v){
      var p = v.rot ? v.pris : netto(v.brutto);
      if(!v.rot) gtRader += p;
      rows+='<div class="o-sumrow sub"><span>'+v.namn+'</span><span class="kr">'+kr(p)+'</span></div>';
    });
    if(lb){ gtRader += netto(2*lb);
      rows+='<div class="o-sumrow sub"><span>'+LBP[String(lb)]+'</span><span class="kr">'+kr(netto(2*lb))+'</span></div>'; }
    if(cen) rows+='<div class="o-sumrow sub"><span>'+CEN[String(cen)]+'</span><span class="kr">'+kr(cen)+'</span></div>';
    var takTillagg = gtNetto - gtRader;
    if(takTillagg > 0) rows+='<div class="o-sumrow sub"><span>Del utan grön teknik-avdrag</span><span class="kr">'+kr(takTillagg)+'</span></div>';
    if(takBiter) rows+='<div class="o-sumnote">Räknat på '+(PERSONER===1?'en person':'två personer')+' i hushållet.</div>';
    $("sumRows").innerHTML=rows;
    $("sumPott").textContent=window.ampyPottext("grön teknik", harRot);
    $("barPott").textContent=window.ampyPottsvans("grön teknik", harRot);
    $("sumTotal").textContent=kr(total);
    $("sumBrutto").textContent=kr(gtBrutto+rot);
    $("barTotal").textContent=kr(total);
    $("barBrutto").textContent=kr(gtBrutto+rot);
    if(document.querySelector(".offer.o-b")){
      ["calcNet","sumTotal"].forEach(function(id){
        var el=$(id), t=el.textContent.replace(/ kr$/,"");
        el.textContent=t+" "; var k=document.createElement("small"); k.textContent="kr"; el.appendChild(k);
      });
    }
    rensningsknappar();
  }
  document.querySelectorAll('input[name="moduler"], input[name="elcentralpkg"], input[name="laddboxpkg"], input.add').forEach(function(i){
    i.addEventListener("change", render);
  });
  function rensningsknappar(){
    document.querySelectorAll("[data-rensa]").forEach(function(b){
      b.hidden = !document.querySelector('input[name="'+b.getAttribute("data-rensa")+'"]:checked');
    });
  }
  document.querySelectorAll("[data-rensa]").forEach(function(b){
    b.addEventListener("click", function(){
      var n=this.getAttribute("data-rensa");
      var inp=[].slice.call(document.querySelectorAll('input[name="'+n+'"]'));
      inp.forEach(function(i){ i.checked=false; });
      render();
      if(inp[0]){ try{ inp[0].focus({preventScroll:true}); }catch(_){} }
    });
  });
  document.querySelectorAll("[data-antal]").forEach(function(sel){
    sel.addEventListener("change", function(){
      var i=this.closest(".o-rad").querySelector("input.add");
      if(!i.disabled) i.checked=true;
      render();
    });
    sel.addEventListener("click", function(e){ e.stopPropagation(); });
  });
  document.querySelectorAll(".o-variant").forEach(function(s){
    s.addEventListener("change", function(){
      var i=this.closest(".o-rad").querySelector("input.add");
      if(!i.disabled) i.checked=true;
      render();
    });
    s.addEventListener("click", function(e){ e.stopPropagation(); });
  });
  document.addEventListener("pointerdown", function(e){
    var lab=e.target.closest && e.target.closest("label.o-opt, label.o-rad, label.o-pkg");
    if(!lab) return;
    var i=lab.querySelector("input");
    if(i && !i.disabled){ try{ i.focus({preventScroll:true}); }catch(_){} }
  }, true);
  var mjukt = !window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function scrollTill(el,block){ if(el) el.scrollIntoView(mjukt?{behavior:"smooth",block:block||"start"}:{block:block||"start"}); }
  function panel(btnId,panelId,other){
    var b=$(btnId), p=$(panelId);
    b.addEventListener("click", function(){
      var open=p.hidden; p.hidden=!open; b.setAttribute("aria-expanded", open?"true":"false");
      if(open&&other) $(other).hidden=true;
      if(open){ var ta=p.querySelector("textarea"); if(ta) ta.focus(); }
    });
  }
  panel("fraga","fragaPanel","avbojPanel");
  panel("avboj","avbojPanel","fragaPanel");
  function visaSkarm(id){
    var sk=$(id);
    if(!sk) return;
    document.querySelector(".offer").classList.add("visarSkarm");
    sk.hidden=false; sk.classList.add("syns");
    if(id==="skarmAccept"){
      var kv=$("oaKvitto");
      if(kv){
        var n=antalModuler();
        $("oaTotal").textContent=$("sumTotal").textContent;
        $("oaPaket").textContent=MODELL.namn+", +"+modOrd(n)+", +"+kwh(n*MODELL.modul_kwh)+" kWh";
        kv.hidden=false;
      }
      document.querySelectorAll('input[name="skal"]:checked').forEach(function(e){ e.checked=false; });
    }
    sk.setAttribute("tabindex","-1");
    if(!sk.getAttribute("role")) sk.setAttribute("role","status");
    try{ sk.focus({preventScroll:true}); }catch(e){ try{ sk.focus(); }catch(e2){} }
    var sc=document.scrollingElement;
    if(sc) sc.scrollTop=0; else window.scrollTo(0,0);
  }
  $("avbojSend").addEventListener("click", function(){ visaSkarm("skarmAvboj"); });
  $("acceptBtn").addEventListener("click", function(){ visaSkarm("skarmAccept"); });
  $("fragaSend").addEventListener("click", function(){
    var ta=$("fragaText"), h=$("fragaHint");
    if(!ta.value.trim()){ h.textContent="Skriv din fråga i rutan först."; ta.focus(); return; }
    h.textContent="Frågan är mottagen.";
    this.disabled=true; ta.readOnly=true;
  });
  $("barGo").addEventListener("click", function(){ scrollTill($("summering")); });
  (function(){
    var fore=[];
    function oppna(){
      if(fore.length) return;
      fore=[].slice.call(document.querySelectorAll("details"));
      fore.forEach(function(e){ e.dataset.varOppen=e.open?"1":"0"; e.open=true; });
    }
    function aterstall(){
      fore.forEach(function(e){ e.open=e.dataset.varOppen==="1"; delete e.dataset.varOppen; });
      fore=[];
    }
    window.addEventListener("beforeprint", oppna);
    window.addEventListener("afterprint", aterstall);
    if(window.matchMedia){
      var mq=window.matchMedia("print");
      var lyssna=mq.addEventListener?mq.addEventListener.bind(mq,"change"):null;
      if(lyssna) lyssna(function(e){ e.matches?oppna():aterstall(); });
    }
  })();
  window.__render = render;
  window.__pott = POTT;
  render();
})();
