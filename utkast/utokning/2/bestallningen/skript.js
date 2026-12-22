/* Riktning D, Beställningen. All räkning sker i motor/motor.js. Här ritas bara raderna. */
(function () {
  "use strict";
  var O = window.Offert, D = O.data, m = O.m;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var HEL = "\u00a0", tel = "tel:+46" + D.telefon.replace(/\D/g, "").slice(1);
  var bock = '<svg class="bock" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.4 4.7 9 10 3.4"/></svg>';
  var ikon = { plus: "M3 8h10M8 3v10", minus: "M3 8h10", kryss: "M4 4l8 8M12 4l-8 8" };
  var svg = function (n) { return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + ikon[n] + '"/></svg>'; };
  var stor = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var kortKwh = function (v) { return O.kwh(v).split(HEL)[0]; };

  /* ---------- Fasta uppgifter ---------- */
  var T = { nr: D.offertnr, kund: D.kund, giltig: D.exempel.giltig_till, tidigast: D.exempel.tidigast, saljare: D.bokare.namn, fornamn: D.bokare.fornamn, telefon: D.telefon, grann: O.kr(D.grannrabatt) };
  $$("[data-t]").forEach(function (e) { e.textContent = T[e.getAttribute("data-t")]; });
  $$("[data-tel]").forEach(function (a) { a.href = tel; if (!a.classList.contains("ihop")) a.setAttribute("aria-label", "Ring " + D.telefon); });
  $$("[data-rasmus]").forEach(function (i) { i.src = O.bild(D.bokare.bild); });
  $$("[data-villkor]").forEach(function (a) { a.href = D.villkor; a.target = "_blank"; a.rel = "noopener"; });

  var li = function (a) { return a.map(function (t) { return "<li>" + t + "</li>"; }).join(""); };
  $("[data-kan]").innerHTML = "<p>" + m.kan_tillkomma.ingress + "</p><ul>" + li(m.kan_tillkomma.rader) + "</ul><p>" + m.kan_tillkomma.not + "</p>";
  $("[data-kontrollrubrik]").textContent = m.info.kontroll_rubrik;
  $("[data-kontroll]").textContent = m.info.kontroll;
  $("[data-veta]").innerHTML = m.info.stycken.map(function (s) { return "<p>" + s + "</p>"; }).join("") + "<ul>" + li(m.info.punkter) + "</ul>";
  $("[data-fakta]").innerHTML = m.info.fakta.map(function (f) { return "<div><dt>" + stor(f.text) + "</dt><dd>" + f.tal + "</dd></div>"; }).join("");

  /* ---------- Omdömen: ordagrant, den stora visar en hel mening ur texten ---------- */
  (function () {
    var hitta = function (n) { return D.omdomen.filter(function (o) { return o.namn === n; })[0]; };
    var s = hitta("Shad Kadir"), del = s.text.split(/(?<=[.!?]) /).filter(function (x) { return /^(Det som verkligen skiljer|Jag får alltid snabb)/.test(x); }).join(" ") || s.text;
    var liten = [hitta("Mathias Franzen")].filter(Boolean);
    $("[data-omdomen]").innerHTML =
      '<figure class="omd-stor"><blockquote>' + del + '</blockquote><figcaption>' + s.namn + '</figcaption><details class="vik"><summary>Läs hela</summary><p>' + s.text + '</p></details></figure>' +
      '<div class="omd-sma">' + liten.map(function (o) { return '<figure><blockquote>' + o.text + '</blockquote><figcaption>' + o.namn + '</figcaption></figure>'; }).join("") + '</div>';
  })();

  $("[data-marken]").innerHTML = [["cert-elsakerhetsverket.webp", "Registrerat elinstallationsföretag hos Elsäkerhetsverket", 158, 140, 48], ["cert-installatorsforetagen.svg", "Medlem i Installatörsföretagen", 200, 48, 32], ["cert-id06.webp", "ID06", 234, 86, 32], ["cert-trygg-hansa.webp", "Försäkrat hos Trygg-Hansa", 294, 56, 24]]
    .map(function (c) { return '<li><img src="' + O.bild("assets/img/" + c[0]) + '" alt="' + c[1] + '" width="' + c[2] + '" height="' + c[3] + '" style="height:' + c[4] + 'px" loading="lazy"></li>'; }).join("");

  $("[data-skal]").innerHTML = ["Priset passade inte", "Jag vill vänta", "Jag valde en annan firma", "Jag är osäker på om det passar mitt batteri", "Jag behöver inte fler moduler"]
    .map(function (t, i) { return '<label><input type="radio" name="skal" value="' + i + '"><span class="ring-val">' + bock + '</span>' + t + '</label>'; }).join("");

  /* ---------- Antalsvalet ---------- */
  var antal = $("[data-antal]"); antal.parentNode.style.setProperty("--max", Math.max(4, m.max)); antal.parentNode.setAttribute("data-max", m.max);
  for (var n = 1, h = ""; n <= m.max; n++) h += '<label class="val"><input type="radio" name="antal" value="' + n + '"><span class="val-ruta"><b>' + kortKwh(n * m.modul_kwh) + '<i>' + HEL + 'kWh</i></b><span>' + n + (n === 1 ? " modul" : " moduler") + '</span>' + bock + '</span></label>';
  antal.innerHTML = h;
  antal.addEventListener("change", function (e) { O.moduler(+e.target.value); });
  $$("[data-steg]").forEach(function (b) { b.addEventListener("click", function () { if (b.getAttribute("aria-disabled") !== "true") O.moduler(O.rakna().n + +b.getAttribute("data-steg")); }); });

  /* ---------- Tornet: foten står stilla, bara höjden ändras ---------- */
  var torn = function (n) { return "../bilder/torn/" + m.id + "-" + n + ".webp"; };
  for (var p = 1; p <= m.max; p++) (new Image()).src = torn(p);
  var visat = 0, lugn = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ritaTorn(n) {
    if (n === visat) return; var vaxer = n > visat, forsta = !visat; visat = n;
    $$("[data-scen]").forEach(function (s) {
      var gamla = $$(".scen-torn", s), ny = document.createElement("img");
      ny.className = "scen-torn"; ny.width = 900; ny.height = 1180; ny.src = torn(n);
      ny.alt = m.namn + ", " + n + (n === 1 ? " ny modul" : " nya moduler");
      if (forsta || lugn) { gamla.forEach(function (g) { g.remove(); }); s.appendChild(ny); return; }
      gamla.forEach(function (g) { g.alt = ""; setTimeout(function () { g.remove(); }, 280); });
      if (vaxer) { ny.classList.add("ar-dold"); s.appendChild(ny); void ny.offsetWidth; ny.classList.remove("ar-dold"); }
      else { s.insertBefore(ny, gamla[0] || null); void ny.offsetWidth; gamla.forEach(function (g) { g.classList.add("ar-dold"); }); }
    });
  }

  /* ---------- Övriga tjänster ---------- */
  var kort = { spotlight: "Per styck, material och montering ingår.", termostat: "Styr golvvärmen efter schema.", dimmer: "Styrs i appen eller med tryckknapp.", vridimmer: "Vit, från Schneider Electric.", arbetstimme: "För småfix, som ett uttag som sitter fel.", adax: "Elelement som du styr i appen." };
  var paket = {
    "laddboxpkg-4450": { n: "Bas", r: ["Zaptec Go, 11 kW"] },
    "laddboxpkg-5740": { n: "Plus", r: ["Zaptec Go, 11 kW", "Lastbalansering, Zaptec Sense", "Kabelhållare"] },
    "laddboxpkg-9170": { n: "Premium", r: ["Zaptec Go, 22 kW", "Lastbalansering, Perific Max", "Kabelhållare", "Laddkabel, 5 meter"] },
    "elcentralpkg-5900": { n: "Liten", r: ["26 modulplatser"] }, "elcentralpkg-9750": { n: "Medel", r: ["52 modulplatser"] }, "elcentralpkg-17250": { n: "Stor", r: ["72 modulplatser"] } };
  var bildAv = function (t) { return t.bild ? O.bild(t.bild) : "bild/arbetstimme.webp"; };
  var laggKnapp = function (t) { return '<button type="button" class="lagg" data-lagg="' + t.id + '" aria-label="Lägg till ' + t.namn + '"></button>'; };
  var grupp = function (g) { return D.tillval.filter(function (t) { return (t.grupp || "") === g; }); };
  var fold = function (namn, a, inne) { return '<details class="grp" open><summary><h3>' + namn + '</h3><span>från ' + O.kr(Math.min.apply(null, a.map(function (t) { return t.pris; }))) + '</span></summary>' + inne + '</details>'; };
  var lb = grupp("laddboxpkg"), ec = grupp("elcentralpkg"), sj = grupp("");
  $("[data-tillagg]").innerHTML =
    fold("Laddbox", lb, '<ul class="paket">' + lb.map(function (t) { var k = paket[t.id];
      return '<li class="pkt" data-till="' + t.id + '"><img src="' + bildAv(t) + '" alt="" width="830" height="510" loading="lazy"><div class="pkt-namn"><h4>' + k.n + '</h4><p>' + O.kr(t.pris) + '</p></div><ul>' + li(k.r) + '</ul>' + laggKnapp(t) + '</li>'; }).join("") + '</ul>') +
    fold("Byte av elcentral", ec, '<div class="centraler" role="group" aria-label="Storlek på elcentralen">' + ec.map(function (t) { var k = paket[t.id];
      return '<div data-till="' + t.id + '"><button type="button" class="ctr" data-lagg="' + t.id + '"><span><b>' + k.n + '</b><span>' + k.r[0] + '</span><span class="ctr-pris">' + O.kr(t.pris) + '</span></span><img src="' + bildAv(t) + '" alt="" width="1200" height="1600" loading="lazy"><i>' + svg("plus") + bock + '</i></button></div>'; }).join("") + '</div>') +
    fold("Småjobb", sj, '<ul class="smajobb">' + sj.map(function (t) {
      return '<li class="sma" data-till="' + t.id + '"><img src="' + bildAv(t) + '" alt="" width="340" height="340" loading="lazy"' + (t.bild ? "" : ' class="foto"') + '><div class="sma-text"><h4>' + t.namn.replace(/, 600 W$/, "") + '</h4><p>' + kort[t.id] + '</p><div class="sma-gor"><span>' + O.kr(t.pris) + '</span>' + laggKnapp(t) + (t.antal ? '<span class="stegare stegare--ljus" hidden><button type="button" data-till-steg="-1" aria-label="En mindre, ' + t.namn + '">' + svg("minus") + '</button><output></output><button type="button" data-till-steg="1" aria-label="En till, ' + t.namn + '">' + svg("plus") + '</button></span>' : "") + '</div></div></li>'; }).join("") + '</ul>');
  /* På telefon ligger tilläggen hopfällda. På större skärm är de alltid öppna. */
  var bred = matchMedia("(min-width: 768px)"), grp = $$(".grp");
  function vikning() { grp.forEach(function (g) { g.open = bred.matches; $("summary", g).tabIndex = bred.matches ? -1 : 0; }); }
  grp.forEach(function (g) { $("summary", g).addEventListener("click", function (e) { if (bred.matches) e.preventDefault(); }); });
  bred.addEventListener("change", vikning); vikning();
  $("[data-tillagg]").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var rad = b.closest("[data-till]"), id = rad.getAttribute("data-till"), nu = O.antal(id);
    if (b.hasAttribute("data-lagg")) { O.tillval(id, nu ? 0 : 1); if (!nu) { var st = $(".stegare", rad); if (st) $("[data-till-steg='1']", st).focus({ preventScroll: true }); } }
    else { var ny = Math.max(0, Math.min(25, nu + +b.getAttribute("data-till-steg"))); O.tillval(id, ny); if (!ny) $("[data-lagg]", rad).focus({ preventScroll: true }); }
  });
  function ritaTillval() {
    $$("[data-till]").forEach(function (rad) {
      var id = rad.getAttribute("data-till"), a = O.antal(id), b = $("[data-lagg]", rad), st = $(".stegare", rad);
      rad.classList.toggle("ar-vald", !!a);
      if (st) { b.hidden = !!a; st.hidden = !a; $("output", st).textContent = a || ""; }
      else { b.setAttribute("aria-pressed", !!a); if (b.className === "lagg") b.innerHTML = a ? bock + "Tillagd" : "Lägg till"; }
      if (st) b.textContent = "Lägg till";
    });
  }

  /* ---------- Följesedeln: raden som ändrades blinkar till, resten står still ---------- */
  var poster = $("[data-poster]"), rabattRad = $('[data-id="rabatt"]'), minne = {}, dyn = {};
  function blink(e) { if (lugn) return; e.classList.remove("ar-ny"); void e.offsetWidth; e.classList.add("ar-ny"); }
  function post(r) { return (r.antal > 1 ? r.antal + " " : "") + (r.id === "_tak" ? "Del som inte ryms i avdraget" : r.namn.replace(/, 600 W$/, "")); }
  function avdragsnamn(r) { return r.takBiter ? "Avdrag för grön teknik" : "50" + HEL + "% avdrag för grön teknik"; }
  $("[data-bort-elavtal]").addEventListener("click", function () { O.elavtal(false); $("#sum-rubrik").focus({ preventScroll: true }); });
  function ritaPoster(r, orsak) {
    var kvar = {};
    r.rader.forEach(function (x) {
      kvar[x.id] = 1; var e = dyn[x.id];
      if (!e) {
        e = dyn[x.id] = document.createElement("li"); e.className = "post post--till"; e.setAttribute("data-id", x.id);
        e.innerHTML = '<span class="post-namn"></span>' + (x.id === "_tak" ? "" : '<button type="button" class="bort" aria-label="Ta bort ' + x.namn + '">' + svg("kryss") + '</button>') + '<span class="post-pris"></span>';
        var b = $(".bort", e); if (b) b.addEventListener("click", function () { O.tillval(x.id, 0); $("#sum-rubrik").focus({ preventScroll: true }); });
      }
      $(".post-namn", e).textContent = post(x); $(".post-pris", e).textContent = O.kr(x.pris); poster.insertBefore(e, rabattRad);
    });
    Object.keys(dyn).forEach(function (id) { if (!kvar[id]) { dyn[id].remove(); delete dyn[id]; delete minne[id]; } });
    rabattRad.hidden = !r.elavtal;
    $("[data-avdragsnamn]").textContent = avdragsnamn(r);
    var gt = r.totalBrutto - r.total, not = $("[data-avdragsnot]");
    not.hidden = gt <= m.pott / 2;
    not.textContent = r.takBiter ? "Högst " + O.kr(m.pott) + " per år för två personer" : "Räknat på två personer i hushållet";
    $$(".post", poster).forEach(function (e) { var id = e.getAttribute("data-id"), s = e.hidden ? "" : e.textContent; if (orsak !== "start" && s && minne[id] !== s) blink(e); minne[id] = s; });
  }

  /* ---------- Allt som följer valet ---------- */
  var forra = null;
  O.pa(function (r, orsak) {
    ritaTorn(r.n);
    $$("input", antal).forEach(function (i) { i.checked = +i.value === r.n; });
    $$("[data-steg]").forEach(function (b) { b.setAttribute("aria-disabled", +b.getAttribute("data-steg") < 0 ? r.n <= 1 : r.n >= m.max); });
    $("[data-ingar]").innerHTML = [(r.n === 1 ? "1 batterimodul" : r.n + " batterimoduler") + ", " + O.kwh(r.kwh)].concat(m.ingar.jobb).map(function (t) { return "<li>" + bock + "<span>" + t + "</span></li>"; }).join("");
    $("[data-skillnad]").textContent = r.n < m.max ? "+" + O.kr(O.rakna(r.n + 1).netto - r.netto) + " för en modul till" : "Vill du ha fler? Fråga " + D.bokare.fornamn;
    ritaTillval(); ritaPoster(r, orsak);
    $$("[data-om-elavtal],[data-ordinarie]").forEach(function (e) { e.hidden = !r.elavtal; });
    /* Bekräftelsen och kvittot */
    $("[data-ja-bild]").src = torn(r.n);
    var x = r.rader.filter(function (y) { return y.id !== "_tak"; }), jt = $("[data-ja-till]"); jt.hidden = !x.length; jt.innerHTML = x.map(function (y) { return "<i>+ " + post(y) + "</i>"; }).join("");
    var k = function (a, b, c) { return '<li class="post"><span class="post-namn">' + a + '</span><span class="post-pris">' + b + '</span>' + (c ? '<span class="post-under">' + c + '</span>' : "") + '</li>'; };
    $("[data-kvitto]").innerHTML = k(m.namn, O.kr(r.brutto), (r.n === 1 ? "1 modul" : r.n + " moduler") + ", " + O.kwh(r.kwh)) + k(avdragsnamn(r), "\u2212" + O.kr(r.avdrag)) + r.rader.map(function (y) { return k(post(y), O.kr(y.pris)); }).join("") + (r.elavtal ? k("Rabatt med elavtal från Greenely", "\u2212" + O.kr(r.rabatt)) : "") + k("Accepterad", new Date().toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" }));
    if (orsak !== "start" && forra !== r.attBetala) $("[data-live]").textContent = "Ditt pris är nu " + O.kr(r.attBetala);
    forra = r.attBetala; passa();
  });

  /* Är sedeln högre än skärmen fästs den i nederkanten i stället, så att knappen alltid syns. */
  function passa() { $$(".sedel").forEach(function (s) { s.style.setProperty("--fast", Math.min(0, innerHeight - s.offsetHeight) + "px"); }); }
  addEventListener("resize", passa); if (document.fonts) document.fonts.ready.then(passa);

  /* ---------- Listen på mobil: visar Acceptera tills en riktig Acceptera syns ---------- */
  var list = $("[data-list]"), syns = new Set();
  var obs = new IntersectionObserver(function (a) { a.forEach(function (e) { e.isIntersecting ? syns.add(e.target) : syns.delete(e.target); }); visaList(); }, { rootMargin: "0px 0px -24px 0px" });
  $$("[data-riktig]").forEach(function (b) { obs.observe(b); });
  function visaList() { var ja = vy === "offert" && !syns.size; list.hidden = vy !== "offert"; list.classList.toggle("ar-uppe", ja); list.inert = !ja; }

  /* ---------- Vyer och dialoger ---------- */
  var vy = "offert";
  function visa(v, start) {
    vy = v; ["offert", "tack", "avbojd"].forEach(function (x) { $("#vy-" + x).hidden = x !== v; });
    document.body.setAttribute("data-vy", v); visaList(); passa();
    if (!start) { scrollTo(0, 0); var f = $("#vy-" + v + " [data-fokus]"); if (f) f.focus({ preventScroll: true }); }
  }
  var oppna = function (id) { return function () { var d = $(id); $$("[data-klar]", d).forEach(function (k) { k.hidden = true; }); $$("form", d).forEach(function (f) { f.hidden = false; }); d.showModal(); }; };
  $$("[data-acceptera]").forEach(function (b) { b.addEventListener("click", oppna("#dia-ja")); });
  $$("[data-fraga]").forEach(function (b) { b.addEventListener("click", oppna("#dia-fraga")); });
  $("[data-avboj]").addEventListener("click", oppna("#dia-nej"));
  $$("dialog").forEach(function (d) { d.addEventListener("click", function (e) { if (e.target === d || e.target.closest("[data-stang]")) d.close(); }); });
  $("[data-ja]").addEventListener("click", function () { $("#dia-ja").close(); visa("tack"); });
  $("[data-tillbaka]").addEventListener("click", function () { visa("offert"); });
  $('[data-form="nej"]').addEventListener("submit", function (e) { e.preventDefault(); $("#dia-nej").close(); visa("avbojd"); });
  $('[data-form="fraga"]').addEventListener("submit", function (e) {
    e.preventDefault(); var t = $("textarea", this), tom = !t.value.trim(); $("em", this).hidden = !tom; t.setAttribute("aria-invalid", tom);
    if (tom) return t.focus(); t.value = ""; this.hidden = true; var k = $("#dia-fraga [data-klar]"); k.hidden = false; $("h2", k).focus();
  });
  $("[data-kopiera]").addEventListener("click", function () { this.innerHTML = bock + "Länken är kopierad"; });

  var v = new URLSearchParams(location.search).get("vy"); visa(v === "tack" || v === "avbojd" ? v : "offert", true);
})();
