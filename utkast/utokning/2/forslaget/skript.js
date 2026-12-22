/* FÖRSLAGET. En mening som är en offert. All räkning ligger i motor/motor.js. */
(function () {
  "use strict";
  var O = window.Offert, D = O.data, m = O.m, nb = "\u00a0";
  var ett = function (s) { return document.querySelector(s); }, alla = function (s, i) { return [].slice.call((i || document).querySelectorAll(s)); };
  var ORD = ["", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio"];
  var ord = function (n) { return ORD[n] || String(n); }, stor = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var modulord = function (n) { return ord(n) + nb + (n === 1 ? "modul" : "moduler"); };
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); };

  /* "ditt Eway-torn", "din Dyness-stack", "ditt Huawei-batteri": orden läses ur modellens egen text. */
  var hit = /(ditt|din) befintliga ([a-zåäö]+)/i.exec(m.ingar.jobb.join(" ")) || [0, "ditt", "batteri"];
  var platsen = hit[1] + ' <span class="hel">' + esc(m.namn.split(" ")[0] + "-" + hit[2]) + "</span>";

  var satt = function (namn, text, html) { alla('[data-t="' + namn + '"]').forEach(function (e) { if (html) e.innerHTML = text; else if (e.textContent !== text) e.textContent = text; }); };
  var shad = D.omdomen.filter(function (o) { return /13 olika förslag/.test(o.text); })[0] || D.omdomen[0];
  var fran = Math.max(0, shad.text.indexOf("Efter att ha begärt")), till = shad.text.indexOf("helhetslösning.", fran);

  satt("offertnr", D.offertnr); satt("giltig", D.exempel.giltig_till); satt("kund", D.kund); satt("platsen", platsen, true);
  satt("bokare", D.bokare.namn); satt("fornamn", D.bokare.fornamn); satt("tidigast", D.exempel.tidigast); satt("granne", O.kr(D.grannrabatt));
  satt("citat", till > 0 ? shad.text.slice(fran, till + 15) : shad.text); satt("citatnamn", shad.namn);
  satt("brand", (m.info.punkter.filter(function (p) { return /brandskydd/.test(p); })[0] || "").split(". ")[0].replace(/([^.])$/, "$1."));
  satt("braattveta", m.info.stycken.concat(m.info.punkter).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
    '<p>' + m.info.fakta.map(function (f) { return '<span class="hel">' + esc(f.tal) + "</span> " + esc(f.text); }).join(". ").replace(/\. (.)/g, function (_, c) { return ". " + c.toUpperCase(); }) + ".</p>", true);
  satt("tillkomma", "<p>" + esc(m.kan_tillkomma.ingress) + '</p><ul class="punkter">' + m.kan_tillkomma.rader.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") +
    "</ul><p>" + esc(m.kan_tillkomma.not) + "</p><h3>" + esc(m.info.kontroll_rubrik) + "</h3><p>" + esc(m.info.kontroll) + "</p>", true);
  alla("[data-bokare]").forEach(function (i) { i.src = O.bild(D.bokare.bild); i.alt = D.bokare.namn; });
  alla("[data-asset]").forEach(function (i) { i.src = O.bild(i.getAttribute("data-asset")); });
  alla("[data-tel]").forEach(function (a) { a.href = "tel:+46" + D.telefon.replace(/\D/g, "").replace(/^0/, ""); a.textContent = D.telefon; });
  alla("[data-villkor]").forEach(function (a) { a.href = D.villkor; });
  ett("#allaomdomen").innerHTML = [shad].concat(D.omdomen.filter(function (o) { return o !== shad; })).map(function (o) { return "<blockquote><p>" + esc(o.text) + "</p><footer>" + esc(o.namn) + "</footer></blockquote>"; }).join("");

  /* Valet i meningen */
  var knapp = ett("#valknapp"), blad = ett("#valblad"), valen = ett("#valen");
  blad.style.setProperty("--antal", m.max);
  for (var i = 1; i <= m.max; i++) valen.insertAdjacentHTML("beforeend", '<label class="alt"><input type="radio" name="antal" value="' + i + '"><i></i><span class="alt__n">' + stor(modulord(i)) + '</span><span class="alt__p"></span><span class="alt__k">' + O.kwh(i * m.modul_kwh) + "</span></label>");
  function oppna(ja, fokus) {
    if (ja === !blad.hidden) return;
    blad.hidden = !ja; knapp.setAttribute("aria-expanded", ja);
    if (ja) { var v = valen.querySelector(":checked"); if (v) v.focus({ preventScroll: true }); } else if (fokus) knapp.focus({ preventScroll: true });
  }
  knapp.addEventListener("click", function () { oppna(blad.hidden, true); });
  valen.addEventListener("change", function (e) { O.moduler(+e.target.value); });
  /* Tryck med finger eller mus: välj och stäng. Piltangenter: prova fritt, Enter eller Esc stänger. */
  valen.addEventListener("click", function (e) { if (e.detail > 0 && e.target.closest("label")) setTimeout(function () { oppna(false, true); }, 220); });
  blad.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); oppna(false, true); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") oppna(false, true); });
  document.addEventListener("pointerdown", function (e) { if (!blad.hidden && !e.target.closest("#valblad, #valknapp")) oppna(false); });
  blad.addEventListener("focusout", function (e) { if (e.relatedTarget && !blad.contains(e.relatedTarget) && e.relatedTarget !== knapp) oppna(false); });

  /* Tornet: varje läge är en egen bild med samma fot. Saknas en bild ligger den förra kvar. */
  var torn = alla(".torn").map(function (e) { return { e: e, b: {} }; });
  function visaTorn(n) { torn.forEach(function (t) {
    if (!t.b[n]) { var b = new Image(); b.alt = ""; b.width = 900; b.height = 1180; b.src = "../bilder/torn/" + m.id + "-" + n + ".webp"; t.b[n] = b; t.e.appendChild(b); }
    var byt = function () { if (O.rakna().n !== n) return; Object.keys(t.b).forEach(function (k) { t.b[k].classList.toggle("syns", +k === n); }); };
    if (t.b[n].complete && t.b[n].naturalWidth) byt(); else t.b[n].onload = byt;
  }); }

  /* Tillvalen */
  var lista = ett("#tillvalslista");
  D.tillval.forEach(function (t) {
    var st = t.antal ? '<span class="steg"><button type="button" data-d="-1" aria-label="Ta bort en, ' + esc(t.namn) + '">\u2212</button><output>0</output><button type="button" data-d="1" aria-label="Lägg till en, ' + esc(t.namn) + '">+</button></span>' : '<button type="button" class="lagg" aria-pressed="false">Lägg till</button>';
    lista.insertAdjacentHTML("beforeend", '<li data-id="' + t.id + '">' + (t.bild ? '<img loading="lazy" src="' + O.bild(t.bild) + '" alt="" width="64" height="64">' : '<span></span>') + '<p><b>' + esc(t.namn) + "</b><span>" + O.kr(t.pris) + (t.antal ? " per styck" : "") + "</span></p>" + st + "</li>");
  });
  lista.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var id = b.closest("li").getAttribute("data-id"), nu = O.antal(id);
    O.tillval(id, b.hasAttribute("data-d") ? Math.max(0, nu + +b.getAttribute("data-d")) : nu ? 0 : 1);
  });

  /* Allt som följer valet */
  var rad = function (a, b, k) { return '<div' + (k ? ' class="' + k + '"' : "") + "><dt>" + a + "</dt><dd>" + b + "</dd></div>"; };
  O.pa(function (r, orsak) {
    var av = r.rader.filter(function (x) { return x.id !== "_tak"; }), st = av.reduce(function (s, x) { return s + x.antal; }, 0);
    satt("antalord", modulord(r.n)); satt("antalordStor", stor(modulord(r.n)));
    satt("tillvalsled", st ? " och " + (st === 1 ? "ett" : ord(st)) + " tillval" : "");
    satt("ingar", stor(modulord(r.n)) + " " + m.namn + ". " + m.ingar.jobb.join(". ") + ".");
    satt("bildtext", (r.n === 1 ? "En ny modul" : stor(ord(r.n)) + " nya moduler") + " " + m.namn + ".");
    var k = rad(stor(modulord(r.n)) + " " + esc(m.namn) + ", före avdrag", O.kr(r.brutto)) + rad("50" + nb + "% avdrag för grön teknik", "\u2212" + O.kr(r.avdrag));
    r.rader.forEach(function (x) { k += rad(esc(x.namn) + (x.antal > 1 ? ", " + x.antal + " st" : ""), O.kr(x.pris)); });
    if (r.elavtal) k += rad("Ordinarie pris", O.kr(r.total)) + rad("Rabatt med elavtal från Greenely", "\u2212" + O.kr(r.rabatt));
    k += rad("Ditt pris", O.kr(r.attBetala), "summa");
    alla("[data-kalkyl]").forEach(function (e) { e.innerHTML = k; });
    var not = r.takBiter ? "Avdraget är högst " + O.kr(m.pott) + " per år för två personer. Därför kostar det sista mer." : r.avdrag > 50000 ? "Avdraget är räknat på två personer i hushållet." : "";
    alla("[data-notis]").forEach(function (e) { e.textContent = not; e.hidden = !not; });
    satt("bekraftaMer", r.elavtal ? "Ordinarie pris är " + O.kr(r.total) + ". Rabatten på " + O.kr(r.rabatt) + " gäller när du har signerat elavtalet med Greenely." : ""); alla('[data-t="bekraftaMer"]').forEach(function (e) { e.hidden = !r.elavtal; });
    alla(".alt").forEach(function (l, j) { l.querySelector(".alt__p").textContent = O.kr(O.rakna(j + 1).attBetala); l.querySelector("input").checked = j + 1 === r.n; });
    alla("li[data-id]", lista).forEach(function (l) { var a = O.antal(l.getAttribute("data-id")), o = l.querySelector("output"), g = l.querySelector(".lagg"); if (o) { o.textContent = a; l.querySelector('[data-d="-1"]').disabled = !a; } if (g) { g.setAttribute("aria-pressed", !!a); g.textContent = a ? "Ta bort" : "Lägg till"; } });
    ett("#tackGreenely").hidden = !r.elavtal;
    visaTorn(r.n);
    if (orsak !== "start") ett("#upplast").textContent = stor(modulord(r.n)) + ", ditt pris är " + O.kr(r.attBetala) + ".";
  });

  /* Bladen */
  var klick = function (s, f) { alla(s).forEach(function (e) { e.addEventListener("click", function (h) { f(e, h); }); }); };
  klick("[data-oppna]", function (e) { oppna(false); var d = ett("#" + e.getAttribute("data-oppna")); d.showModal(); d.scrollTop = 0; var r = d.querySelector("h2[tabindex]"); if (r) r.focus(); });
  klick("[data-stang]", function (e) { e.closest("dialog").close(); });
  klick("dialog", function (d, h) { if (h.target === d) d.close(); });
  function visa(vy, fokus) {
    document.documentElement.setAttribute("data-vy", vy);
    alla("[data-visa]").forEach(function (e) { e.hidden = e.getAttribute("data-visa") !== vy; });
    alla("dialog[open]").forEach(function (d) { d.close(); });
    if (fokus) { scrollTo(0, 0); var h = ett('[data-visa="' + vy + '"] h1'); if (h) h.focus({ preventScroll: true }); }
  }
  ett("#ja").addEventListener("click", function () { visa("tack", true); });
  klick("[data-till]", function (e) { visa(e.getAttribute("data-till"), true); });
  ett("#avboj form").addEventListener("submit", function (e) { e.preventDefault(); visa("avbojd", true); });
  ett("#fraga form").addEventListener("submit", function (e) {
    e.preventDefault(); var t = ett("#fragetext");
    if (!t.value.trim()) { ett("#fragefel").textContent = "Skriv din fråga först."; t.focus(); return; }
    ett("#fragefel").textContent = ""; this.hidden = true; var k = ett("#fraga .klart"); k.hidden = false; k.querySelector("h2").focus();
  });
  ett("#fraga").addEventListener("close", function () { ett("#fraga form").hidden = false; ett("#fraga .klart").hidden = true; });
  ett("#lankTillkomma").addEventListener("click", function () { ett("#tillkomma").open = true; });
  ett("#kopiera").addEventListener("click", function () {
    var sag = function (t) { ett("#kopierad").textContent = t; }, l = "https://ampy.se/granne/a7f3c2"; /* exempel, kundens länk skapas av CRM:et */
    if (navigator.clipboard) navigator.clipboard.writeText(l).then(function () { sag("Länken är kopierad."); }, function () { sag(l); }); else sag(l);
  });
  var vy = new URLSearchParams(location.search).get("vy"); if (vy === "tack" || vy === "avbojd") visa(vy);
})();
