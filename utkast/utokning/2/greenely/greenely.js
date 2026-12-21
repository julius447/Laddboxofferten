/* AMPY x GREENELY. Kraver motor/motor.js. <div data-greenely="kort|rad|val|tack"></div>
   Rabatten ar aldrig forvald. Villkoret star alltid i samma behallare som beloppet.
   LANKEN: kundens egen, skapas av CRM:et vid ja (slumpad referens, se greenely-integration/01-integration-spec.md §3).
   Tills den finns pekar knappen pa data-lank, annars ingenstans. */
(function () {
  "use strict";
  var O = window.Offert, L = (document.currentScript.getAttribute("data-varumarke") || "../varumarke/") + "logotyp/";
  var bock = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.4 4.7 9 10 3.4"/></svg>', pil = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12M10 4l5 5-5 5"/></svg>';
  function par(ton) { return '<div class="gx__par" role="img" aria-label="Ampy och Greenely i samarbete"><img class="gx-ampy" src="' + L + 'ampy-logotyp-' + ton + '.svg" alt="" width="105" height="28"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11"/></svg><img class="gx-green" src="' + L + 'greenely-' + ton + '.webp" alt="" width="189" height="34"></div>'; }
  var R = O.kr(O.data.elavtal.rabatt), T = O.tal(O.data.elavtal.rabatt);
  var villkor = "Rabatten gäller när du har signerat elavtalet. Annars betalar du ordinarie pris.";
  var mer = '<details><summary>Så fungerar elavtalet</summary><ul><li><b>Priset</b> följer elbörsen kvart för kvart, plus Greenelys påslag.</li><li><b>Månadsavgiften</b> är 0 kr och avtalet har ingen bindningstid.</li><li><b>Du signerar själv</b> med BankID, efter att du har accepterat offerten. Greenely sköter bytet.</li><li><b>Går avtalet inte igenom</b>, eller ångrar du det, gäller priset utan rabatt.</li><li><b>Gäller dig</b> som inte redan är kund hos Greenely.</li></ul></details>';
  var mall = {
    kort: function () { return ['gx--skog gx-kort', '<div class="gx__yta">' + par("sno") + '<div class="gx__erbj"><p class="gx__tal">' + T + ' <small>kr</small></p><h2 class="gx__rubrik">lägre pris när du byter elavtal</h2></div><div class="gx__gor"><button type="button" class="gx__knapp" data-gx-knapp aria-pressed="false"></button><p class="gx__fin gx__dampad" data-gx-villkor></p></div>' + mer + '</div>']; },
    rad: function () { return ['gx--ljus gx-rad', '<div class="gx__yta">' + par("skog") + '<label class="gx__val"><span><span class="gx__namn">Byt elavtal, få ' + R + ' rabatt</span><span class="gx__fin" style="display:block">' + villkor + '</span></span><input type="checkbox" role="switch" data-gx-ruta><span class="gx__reglage" aria-hidden="true"></span></label>' + mer + '</div>']; },
    val: function (i) { var r = function (v, n, d) { return '<label><input type="radio" name="gx' + i + '" value="' + v + '"><span class="gx__ruta"><span class="gx-n">' + n + '</span><span class="gx-p" data-o="' + d + '"></span><span class="gx-b">' + bock + '</span></span></label>'; };
      return ['gx--ljus gx-val', '<div class="gx__yta">' + par("skog") + '<h2 class="gx__rubrik">Byt elavtal och få lägre pris</h2><div class="gx__par2" role="radiogroup" aria-label="Med eller utan elavtal">' + r(1, "Med elavtal från Greenely", "medElavtal") + r(0, "Jag behåller mitt elavtal", "utanElavtal") + '</div><p class="gx__fin gx__dampad">' + villkor + '</p>' + mer + '</div>']; },
    tack: function () { return ['gx--skog gx-tack', '<div class="gx__yta">' + par("sno") + '<div><h2 class="gx__rubrik">Teckna elavtalet, så drar vi av rabatten</h2><p class="gx__text gx__dampad" style="margin-top:12px">Det här är din egen länk. Fyll i dina uppgifter och signera med BankID, så blir ditt pris <b style="font-weight:500;color:var(--gx-text)" data-o="medElavtal"></b>.</p></div><a class="gx__knapp" data-gx-lank>Teckna elavtalet ' + pil + '</a><p class="gx__fin gx__dampad">Den som står på ert nätavtal behöver signera. ' + villkor + '</p></div>']; }
  };
  var alla = [].slice.call(document.querySelectorAll("[data-greenely]"));
  alla.forEach(function (e, i) { var m = mall[e.getAttribute("data-greenely")](i); e.className = (e.className + " gx " + m[0]).trim(); e.innerHTML = m[1];
    var k = e.querySelector("[data-gx-knapp]"), r = e.querySelector("[data-gx-ruta]"), l = e.querySelector("[data-gx-lank]");
    if (k) k.addEventListener("click", function () { O.elavtal(k.getAttribute("aria-pressed") !== "true"); });
    if (r) r.addEventListener("change", function () { O.elavtal(r.checked); });
    if (l && e.getAttribute("data-lank")) { l.href = e.getAttribute("data-lank"); }
    [].forEach.call(e.querySelectorAll('input[type=radio]'), function (x) { x.addEventListener("change", function () { O.elavtal(x.value === "1"); }); }); });
  O.pa(function (r) { alla.forEach(function (e) { e.setAttribute("data-vald", r.elavtal ? "1" : "0");
    var k = e.querySelector("[data-gx-knapp]"), c = e.querySelector("[data-gx-ruta]"), v = e.querySelector("[data-gx-villkor]");
    if (v) v.textContent = r.elavtal ? "Du får din egen länk när du har accepterat offerten. Rabatten gäller när du har signerat elavtalet." : villkor;
    if (k) { k.setAttribute("aria-pressed", r.elavtal); k.innerHTML = r.elavtal ? bock + "Rabatten är vald" : "Ja, jag vill byta elavtal"; }
    if (c) c.checked = r.elavtal;
    [].forEach.call(e.querySelectorAll('input[type=radio]'), function (x) { x.checked = (x.value === "1") === r.elavtal; }); }); });
})();
