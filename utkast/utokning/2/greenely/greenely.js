/* AMPY x GREENELY, Kortet. Global del i alla offertmallar. Kraver motor/motor.js (window.Offert).
   <div data-greenely="kort"></div>                           i offerten, efter priset och fore summeringen
   <div data-greenely="tack" data-lank="https://..."></div>   efter ja, bara nar elavtalet ar valt
   Rabatten ar aldrig forvald. Villkoret star alltid i samma behallare som beloppet.
   LANKEN: kundens egen, skapas av CRM:et vid ja (greenely-integration/01-integration-spec.md §3).
   Tills den finns pekar knappen ingenstans.
   RESTEN AV SIDAN: varje synligt data-o="attBetala" utanfor en upplasningsyta byter siffra for siffra, samtidigt som kortet.
   data-las="0|1" laser ett kort i ett lage. Bara for provsidan. */
(function () {
  "use strict";
  var O = window.Offert; if (!O) return;
  var L = (document.currentScript.getAttribute("data-varumarke") || "../varumarke/") + "logotyp/";
  var bock = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 9.6 7.3 13.2 14.6 5.4"/></svg>';
  var pil = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12M10 4l5 5-5 5"/></svg>';
  var par = '<div class="gx__par" role="img" aria-label="Ampy och Greenely i samarbete">' +
    '<img class="gx-ampy" src="' + L + 'ampy-logotyp-sno.svg" alt="" width="105" height="28">' +
    '<span class="gx__kryss"><i></i><svg viewBox="0 0 16 16"><path vector-effect="non-scaling-stroke" d="M1 1l14 14M15 1 1 15"/></svg></span>' +
    '<img class="gx-green" src="' + L + 'greenely-sno.webp" alt="" width="189" height="34"></div>';
  var mer = '<details><summary>Så fungerar elavtalet</summary><dl>' + [
    ["Bytet", "När du har accepterat offerten får du en egen länk och signerar med BankID. Avtalet är mellan dig och Greenely, som sköter bytet. Den som står på nätavtalet måste signera."],
    ["Elpriset", "Följer elbörsen kvart för kvart och går upp och ned, plus Greenelys påslag. Månadsavgiften är 0 kr och du har ingen bindningstid."],
    ["Har du fast pris i dag?", "Se när avtalet löper ut innan du signerar. Det kan kosta att bryta i förtid."],
    ["Om avtalet inte blir av", "Du har 14 dagars ångerrätt hos Greenely. Ångrar du dig, eller går avtalet inte igenom, gäller priset utan rabatt."]
  ].map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>"; }).join("") + "</dl></details>";

  function kort() {
    return '<div class="gx__yta">' + par + '<div class="gx__erbj">' +
      '<h2 class="gx__rubrik"><span class="gx__tal"></span> <span class="gx__mening"></span></h2>' +
      '<button type="button" class="gx__knapp" aria-pressed="false"></button>' +
      '<p class="gx__fin"></p></div>' + mer + "</div>";
  }
  function tack() {
    return '<div class="gx__yta">' + par + '<div class="gx__erbj">' +
      '<h2 class="gx__rubrik"><span class="gx__mening">Nu återstår elavtalet</span></h2>' +
      '<p class="gx__text">Din beställning är klar. Signera med BankID hos elbolaget Greenely, så blir ditt pris <b data-o="medElavtal"></b>.</p>' +
      '<a class="gx__knapp">Teckna elavtalet ' + pil + "</a>" +
      '<p class="gx__fin">Den som står på nätavtalet måste signera. Utan signerat avtal: <b data-o="utanElavtal"></b>.</p></div></div>';
  }

  /* Siffra for siffra: texten ar hela tiden den nya, och blir vanlig text igen efterat. */
  function rulla(e, fore) {
    var ny = e.textContent; if (fore === ny || (e.checkVisibility && !e.checkVisibility())) return;
    var ned = +fore.replace(/\D/g, "") > +ny.replace(/\D/g, ""), skift = fore.length - ny.length, del = document.createDocumentFragment();
    for (var i = 0; i < ny.length; i++) {
      var g = fore[i + skift] || "";
      if (g === ny[i]) { del.appendChild(document.createTextNode(ny[i])); continue; }
      var h = document.createElement("span"), s = document.createElement("span");
      h.className = "gx-hjul" + (ned ? "" : " gx-hjul--upp"); s.setAttribute("data-fore", g); s.textContent = ny[i]; h.appendChild(s); del.appendChild(h);
    }
    e.textContent = ""; e.appendChild(del);
    setTimeout(function () { if (e.querySelector(".gx-hjul") && e.textContent === ny) e.textContent = ny; }, 280);
  }

  function visa(e, r, orsak) {
    var las = e.getAttribute("data-las"), ja = las === null ? r.elavtal : las === "1";
    e.setAttribute("data-vald", ja ? "1" : "0");
    var k = e.querySelector("button.gx__knapp"); if (!k) return;
    var tal = e.querySelector(".gx__tal"), rubrik = e.querySelector(".gx__rubrik"), n = ja ? r.total - r.rabatt : r.rabatt;
    tal.innerHTML = O.tal(n) + " <small>kr</small>"; tal.toggleAttribute("data-langt", n > 99999);
    e.querySelector(".gx__mening").textContent = (ja ? "ditt" : "lägre") + " pris när du byter elavtal";
    // Bada texterna ligger i samma ruta, sa hojden ar densamma i bada lagena oavsett bredd och belopp.
    e.querySelector(".gx__fin").innerHTML =
      '<span data-nar="0"' + (ja ? ' aria-hidden="true"' : "") + "><b>Du tecknar inget elavtal här.</b> Rabatten gäller nya kunder hos elbolaget Greenely, när avtalet är signerat. Annars: <b>" + O.kr(r.total) + "</b>.</span>" +
      '<span data-nar="1"' + (ja ? "" : ' aria-hidden="true"') + ">Du får din egen länk när du har accepterat, och signerar med BankID. Utan signerat avtal: <b>" + O.kr(r.total) + "</b>.</span>";
    k.setAttribute("aria-pressed", ja ? "true" : "false");
    k.setAttribute("aria-label", ja ? "Rabatten är vald. Ta bort" : "Ja, jag vill byta elavtal");
    k.innerHTML = ja ? bock + "Rabatten är vald <u>Ta bort</u>" : "Ja, jag vill byta elavtal";
    rubrik.classList.remove("gx__byt"); if (orsak === "elavtal") { void rubrik.offsetWidth; rubrik.classList.add("gx__byt"); }
  }

  var alla = [].slice.call(document.querySelectorAll("[data-greenely]")), senast = 0, fore = null, rost, klocka;
  if (!alla.length) return;
  alla.forEach(function (e) {
    var typ = e.getAttribute("data-greenely") === "tack" ? "tack" : "kort";
    e.classList.add("gx", "gx-" + typ); e.innerHTML = typ === "tack" ? tack() : kort();
    var k = e.querySelector(".gx__knapp");
    if (typ === "tack") { if (e.getAttribute("data-lank")) k.href = e.getAttribute("data-lank"); return; }
    k.addEventListener("keydown", function (h) { if (h.repeat) h.preventDefault(); });   // Enter som halls nere trycker en gang
    k.addEventListener("click", function () {
      var nu = Date.now(); if (nu - senast < 350) return; senast = nu;                    // dubbelklick ar ett ja, inte ja och nej
      O.elavtal(k.getAttribute("aria-pressed") !== "true");
    });
  });

  /* Priset lases upp en gang. Gor sidan det redan sjalv tiger kortet. */
  var LIVE = '[aria-live]:not([aria-live="off"]),[role="status"],[role="alert"]';
  rost = document.createElement("p"); rost.className = "gx-osynlig"; rost.setAttribute("role", "status"); document.body.appendChild(rost);
  function las(r) {
    rost.textContent = ""; clearTimeout(klocka);
    klocka = setTimeout(function () {
      if ([].some.call(document.querySelectorAll(LIVE), function (e) { return e.textContent.indexOf(O.tal(r.attBetala)) > -1; })) return;
      rost.textContent = (r.elavtal ? "Rabatten är vald. Ditt pris är nu " : "Rabatten är borttagen. Ditt pris är ") + O.kr(r.attBetala) + ".";
    }, 60);
  }
  O.pa(function (r, orsak) {
    alla.forEach(function (e) { visa(e, r, orsak); });
    if (orsak === "elavtal") {
      [].forEach.call(document.querySelectorAll('[data-o="attBetala"]'), function (e) {
        if (!e.closest(LIVE)) rulla(e, e.getAttribute("data-o-form") === "tal" ? O.tal(fore) : O.kr(fore));
      });
      las(r);
    }
    fore = r.attBetala;
  });
})();
