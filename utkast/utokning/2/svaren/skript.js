/* Svaren. Äger bara form och text, aldrig en egen räkning: allt kommer ur Offert (../motor/motor.js). */
(function () {
  "use strict";
  var O = window.Offert, D = O.data, m = O.m, $ = function (s) { return document.querySelector(s); }, alla = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var el = function (tagg, klass, text) { var e = document.createElement(tagg); if (klass) e.className = klass; if (text !== undefined) e.textContent = text; return e; };
  var antalOrd = function (n) { return n + (n === 1 ? " modul" : " moduler"); };
  var GRANNLANK = "https://ampy.se/granne/exempel"; // [GAP] kundens egen länk kommer från CRM:et

  // Text som gäller hela offerten
  var T = { kund: D.kund, offertnr: D.offertnr, giltig: D.exempel.giltig_till, tidigast: D.exempel.tidigast, bokare: D.bokare.namn, fornamn: D.bokare.fornamn };
  alla("[data-t]").forEach(function (e) { e.textContent = T[e.getAttribute("data-t")]; });
  alla("[data-tel]").forEach(function (e) { e.textContent = D.telefon; e.href = "tel:+46" + D.telefon.replace(/\D/g, "").slice(1); });
  alla("[data-villkor]").forEach(function (e) { e.href = D.villkor; e.target = "_blank"; e.rel = "noopener"; });
  alla("[data-rasmus]").forEach(function (e) { e.src = O.bild(D.bokare.bild); });
  alla(".grann").forEach(function (e) { e.textContent = O.kr(D.grannrabatt); });

  // Text som följer modellen
  var brand = m.info.punkter.filter(function (p) { return /20 kWh/.test(p); })[0], avdrag = m.info.punkter.filter(function (p) { return /avdraget/i.test(p); })[0];
  var egen = m.info.punkter.filter(function (p) { return p !== brand && p !== avdrag; });
  $("#passar-modell").textContent = egen[egen.length - 1] || "";
  var pb = $("#passar-bild"); pb.src = O.bild(m.bilder.hjalte); pb.alt = m.bilder.alt;
  m.kan_tillkomma.rader.forEach(function (t) { $("#tillkomma").append(el("li", "", t)); });
  $("#tillkomma-not").textContent = (brand ? brand.split(". ")[0] + ". " : "") + m.kan_tillkomma.not;
  var ing = [el("li")].concat(m.ingar.jobb.map(function (t) { return el("li", "", t); })); ing.forEach(function (li) { $("#ingar").append(li); });
  (function () { var b = $("#batteri"), f = el("dl", "fakta");
    m.info.fakta.forEach(function (x) { var d = el("div"); d.append(el("dt", "", x.tal), el("dd", "", x.text)); f.append(d); }); b.append(f);
    m.info.stycken.concat(egen, [brand, avdrag]).forEach(function (t) { if (t) b.append(el("p", "d__text", t)); }); })();

  // Omdömena, ordagrant. Utdraget måste finnas i originalet, annars visas hela.
  var shad = D.omdomen.filter(function (o) { return o.namn === "Shad Kadir"; })[0];
  var utdrag = "Vid ett tillfälle trodde jag att ett fel hemma berodde på batteriet. Ampy var på plats inom 30 minuter, och det visade sig att felet låg i spisen inte i batterisystemet.";
  $("#shad").textContent = "”" + (shad.text.indexOf(utdrag) > -1 ? utdrag : shad.text) + "”"; $("#shad-namn").textContent = shad.namn;
  [shad].concat(D.omdomen.filter(function (o) { return o !== shad; })).forEach(function (o) { var q = el("blockquote"); q.append(el("p", "", o.text), el("footer", "", o.namn)); $("#omdomen").append(q); });

  // Tornet: alla lägen ligger i samma ruta och tonas
  // Hur stor del av bildens höjd modellens högsta torn fyller, mätt i bilderna (900 x 1180).
  var DEL = { "dyness-stack100": .917, "eway-7600": .837, "eway-7600-pro": .814, "eway-9200": .764, "huawei-luna-e0": .58, "huawei-luna-e1": .793, "pylontech-force": .846, "saj-hs2": .667, "saj-hs3": .86 };
  $("#torn").style.setProperty("--del", DEL[m.id] || .942);
  var bas = "../bilder/torn/" + m.id + "-";
  for (var n = 1; n <= m.max; n++) { var i = el("img"); i.alt = ""; i.width = 900; i.height = 1180; i.src = bas + n + ".webp"; i.dataset.n = n; $("#torn").append(i); }

  // Valet: riktiga radioknappar
  for (n = 1; n <= m.max; n++) (function (n) { var r = O.rakna(n), l = el("label", "ruta"), x = el("input"); x.type = "radio"; x.name = "antal"; x.value = n;
    x.addEventListener("change", function () { O.moduler(n); });
    l.append(x, el("span", "ruta__kwh", "+" + O.kwh(r.kwh)), el("span", "ruta__n", antalOrd(n)), el("span", "ruta__pris", O.kr(r.netto)), el("span", "ampy-bock")); $("#val").append(l); })(n);
  $("#val").style.setProperty("--antal", m.max);
  alla("[data-steg]").forEach(function (b) { b.addEventListener("click", function () { O.moduler(O.rakna().n + +b.getAttribute("data-steg")); }); });

  // Övriga tjänster
  var rutor = D.tillval.map(function (t) {
    var e = el("div", "tj"), g = el("div", "tj__gor"), pic = el(t.bild ? "img" : "span", "tj__bild"); if (t.bild) { pic.src = O.bild(t.bild); pic.alt = ""; pic.loading = "lazy"; pic.width = pic.height = 64; }
    var ord = el("p", "tj__ord"); ord.append(el("b", "", t.namn), el("span", "", O.kr(t.pris) + (t.antal ? " per styck" : "")));
    var lagg = el("button", "tj__knapp", "Lägg till"); lagg.type = "button"; lagg.setAttribute("aria-label", "Lägg till " + t.namn);
    var steg = el("div", "tj__steg"), ner = el("button", "", "\u2212"), upp = el("button", "", "+"), tal = el("span"); ner.type = upp.type = "button"; ner.setAttribute("aria-label", "Färre " + t.namn); upp.setAttribute("aria-label", "Fler " + t.namn); steg.append(ner, tal, upp);
    lagg.addEventListener("click", function () { O.tillval(t.id, O.antal(t.id) ? 0 : 1); if (t.antal) upp.focus(); });
    ner.addEventListener("click", function () { var a = O.antal(t.id) - 1; O.tillval(t.id, a); if (a < 1) lagg.focus(); }); upp.addEventListener("click", function () { O.tillval(t.id, O.antal(t.id) + 1); });
    g.append(lagg, steg); e.append(pic, ord, g); $("#tillval").append(e);
    return function () { var a = O.antal(t.id); e.classList.toggle("vald", !!a); tal.textContent = a; steg.hidden = !(t.antal && a); lagg.hidden = !!(t.antal && a); lagg.textContent = a ? "Ta bort" : "Lägg till"; lagg.setAttribute("aria-label", (a ? "Ta bort " : "Lägg till ") + t.namn); };
  });

  function rad(dl, namn, tal) { var d = el("div"); d.append(el("dt", "", namn), el("dd", "", tal)); dl.append(d); }
  function tillval(dl, r) { r.rader.forEach(function (x) { rad(dl, x.id === "_tak" ? "Del som inte ryms i avdraget" : x.namn + (x.antal > 1 ? ", " + x.antal + " st" : ""), O.kr(x.pris)); }); if (r.elavtal) rad(dl, "Rabatt med elavtal från " + D.elavtal.partner, "\u2212" + O.kr(r.rabatt)); }

  O.pa(function (r) {
    $("#antal-svar").textContent = antalOrd(r.n) + ", " + O.kwh(r.kwh) + " mer.";
    alla("#val input").forEach(function (x) { x.checked = +x.value === r.n; });
    alla("#torn img").forEach(function (x) { x.classList.toggle("syns", +x.dataset.n === r.n); });
    $('[data-steg="-1"]').disabled = r.n <= 1; $('[data-steg="1"]').disabled = r.n >= m.max;
    ing[0].textContent = r.n + " " + (r.n === 1 ? m.ingar.hard.replace(/^Batterimoduler/, "batterimodul") : m.ingar.hard.replace(/^B/, "b")) + ", " + O.kwh(r.kwh);
    var dl = $("#rakning"); dl.textContent = ""; rad(dl, "Före avdrag", O.kr(r.brutto)); rad(dl, "50 % avdrag för grön teknik", "\u2212" + O.kr(r.avdrag)); tillval(dl, r);
    var ja = $("#ja-rader"); ja.textContent = ""; rad(ja, m.namn + ", " + antalOrd(r.n) + ", " + O.kwh(r.kwh), O.kr(r.netto)); tillval(ja, r);
    $("#ja-elavtal").textContent = r.elavtal ? "Rabatten gäller när du har signerat elavtalet. Annars betalar du " + O.kr(r.total) + "." : "";
    $("#utan").hidden = !r.elavtal;
    var tak = $("#tak"), per = r.rader.reduce(function (a, x) { return a + (x.avdrag === "gt" ? x.pris : 0); }, r.avdrag) > m.pott / D.personer; tak.hidden = !(per || r.takBiter);
    tak.textContent = r.takBiter ? "Avdraget är högst " + O.kr(m.pott) + " per år för två personer." : "Räknat på två personer i hushållet.";
    rutor.forEach(function (f) { f(); });
    var a = r.rader.filter(function (x) { return x.id !== "_tak"; }).length; $("#tjanster-rad").textContent = a ? (a === 1 ? "1 tjänst tillagd" : a + " tjänster tillagda") : "Laddbox, elcentral, spotlights och annat du kan lägga till";
  });

  // Dialoger: webbläsarens egna, så att Esc och fokus fungerar
  document.addEventListener("click", function (e) { var o = e.target.closest("[data-oppna]"), s = e.target.closest("[data-stang]");
    if (o) { var d = document.getElementById(o.getAttribute("data-oppna")); d.showModal(); d.scrollTop = 0; } else if (s) s.closest("dialog").close(); else if (e.target.tagName === "DIALOG") e.target.close(); });
  $("#f-fraga").addEventListener("submit", function (e) { e.preventDefault(); var f = $("#fraga"); if (!f.value.trim()) { $("#fraga-fel").textContent = "Skriv din fråga först."; f.setAttribute("aria-invalid", "true"); f.focus(); return; }
    this.textContent = ""; var h = el("h2", "", "Tack, " + D.bokare.fornamn + " har fått din fråga"); h.tabIndex = -1; var g = el("div", "d__knappar"), b = el("button", "ampy-knapp", "Tillbaka till offerten"); b.type = "button"; b.setAttribute("data-stang", ""); g.append(b); this.append(h, el("p", "d__text", "Offerten ligger kvar medan du väntar på svar."), g); h.focus(); });
  $("#f-nej").addEventListener("submit", function (e) { e.preventDefault(); $("#d-nej").close(); vy("avbojd"); });
  $("#ja").addEventListener("click", function () { $("#d-ja").close(); vy("tack"); });
  $("#tillbaka").addEventListener("click", function () { vy("offert"); });
  $("#dela").addEventListener("click", function () { var klar = function () { $("#dela-svar").textContent = "Länken är kopierad."; }; try { navigator.clipboard.writeText(GRANNLANK).then(klar, klar); } catch (_) { klar(); } });

  var nu = "offert";
  function vy(v, direkt) { nu = v; ["offert", "tack", "avbojd"].forEach(function (x) { document.getElementById(x).hidden = x !== v; });
    if (v === "tack") { var r = O.rakna(), t = $("#tack-rader"); t.textContent = ""; rad(t, m.namn + ", " + antalOrd(r.n) + ", " + O.kwh(r.kwh), O.kr(r.netto)); tillval(t, r); $("#tack-pris").textContent = O.tal(r.attBetala); $("#tack-greenely").hidden = !r.elavtal;
      $("#tack-villkor").textContent = r.elavtal ? "När du har signerat elavtalet. Annars " + O.kr(r.total) + "." : "Med moms, efter avdrag för grön teknik."; }
    lista(); scrollTo({ top: 0, behavior: "instant" }); if (!direkt && v !== "offert") document.querySelector("#" + v + " h1").focus({ preventScroll: true }); }

  // Listen nedtill visas bara när den riktiga knappen är utom synhåll. Rutan på dator hålls inom fönstret.
  var synlig = true; function lista() { $("#list").hidden = synlig || nu !== "offert"; document.body.classList.toggle("har-list", !$("#list").hidden); }
  new IntersectionObserver(function (x) { synlig = x[x.length - 1].isIntersecting; lista(); }, { threshold: .6 }).observe($("#acceptera"));
  var plats = function () { var b = $("#beslut"); b.style.setProperty("--topp", Math.min(24, innerHeight - b.offsetHeight - 24) + "px"); };
  new ResizeObserver(plats).observe($("#beslut")); addEventListener("resize", plats);
  var v0 = new URLSearchParams(location.search).get("vy"); if (v0 === "tack" || v0 === "avbojd") vy(v0, true);
})();
