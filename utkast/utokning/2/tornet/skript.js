/* TORNET. All räkning sker i motor/motor.js. Här bor bara scenen, raderna och vyerna. */
(function () {
  "use strict";
  var O = window.Offert, D = O.data, m = O.m, rot = document.documentElement;
  var $ = function (s, e) { return (e || document).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || document).querySelectorAll(s)); };
  var lugn = matchMedia("(prefers-reduced-motion: reduce)");
  var esc = function (s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/(\d) (kWh|kg|mm|°C|kr|W)\b/g, "$1\u00a0$2"); };
  var antal = function (n) { return n + (n === 1 ? " modul" : " moduler"); };
  var s = function (namn) { return $$('[data-s="' + namn + '"]'); };
  var satt = function (namn, html) { s(namn).forEach(function (e) { if (e.innerHTML !== html) e.innerHTML = html; }); };

  /* Bildernas mått, uppmätta i bilder/torn: var varje torn slutar upptill, i procent av bildens höjd. Foten ligger på 92,5. */
  var FOT = 92.5, TOPP = {
    "dyness-stack100": [69.4, 54.7, 37.5, 20.1, 2.6], "dyness-stack100-pro": [68.9, 51.2, 32.7, 14.2, 0], "dyness-tower-pro": [64.6, 47.8, 23.9, 0],
    "eway-7600": [71.9, 56.8, 41.4, 25.9, 10.8], "eway-7600-pro": [66.8, 53.1, 40, 26.6, 13], "eway-9200": [68.6, 55.8, 43.2, 30.8, 18],
    "huawei-luna-e0": [62.3, 36.2], "huawei-luna-e1": [54.1, 15.1], "pylontech-force": [67.8, 50.9, 30.7, 9.7],
    "saj-hs2": [68.2, 48.5, 27.6], "saj-hs3": [68.3, 48.9, 28.9, 8.4], "saj-hs5-ek70": [61.3, 45.2, 29.7, 13.7, 0] };
  var topp = TOPP[m.id] || [];

  /* ---------- Fasta texter ur data ---------- */
  var jobb = m.ingar.jobb, hem = (/befintliga (\w+)/.exec(jobb[0]) || [0, "batteri"])[1], ditt = (/i (din|ditt) befintliga/.exec(jobb[0]) || [0, "ditt"])[1];
  var T = { kund: D.kund, offertnr: D.offertnr, modell: m.namn, giltig: D.exempel.giltig_till, tidigast: D.exempel.tidigast, bokare: D.bokare.namn, bokareFornamn: D.bokare.fornamn,
    lagger: "Det här lägger vi till i " + ditt + " " + hem, kontrollRubrik: m.info.kontroll_rubrik, kontroll: m.info.kontroll, grann: O.kr(D.grannrabatt) };
  $$("[data-t]").forEach(function (e) { var t = T[e.getAttribute("data-t")]; if (t !== undefined) e.textContent = t; });

  satt("tillkomma", "<p>" + esc(m.kan_tillkomma.ingress) + "</p><ul>" + m.kan_tillkomma.rader.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul><p>" + esc(m.kan_tillkomma.not) + "</p>");
  satt("stycken", m.info.stycken.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join(""));
  satt("punkter", m.info.punkter.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join(""));
  satt("fakta", m.info.fakta.map(function (f) { return "<div><dt>" + esc(f.tal) + "</dt><dd>" + esc(f.text) + "</dd></div>"; }).join(""));

  /* ---------- Omdömen: ordagranna utdrag, hela texten bakom "Läs hela" ---------- */
  var om = function (namn) { return D.omdomen.filter(function (o) { return o.namn.indexOf(namn) === 0; })[0]; };
  var utdrag = function (o, fran, till) { var a = o.text.indexOf(fran), b = o.text.indexOf(till); return a < 0 || b < 0 ? o.text : o.text.slice(a, b + till.length); };
  var shad = om("Shad"), kort = om("Mathias");
  if (shad) satt("stortOmdome", "<blockquote>" + esc(utdrag(shad, "Efter att ha", "helhetslösning.")) + '</blockquote><figcaption>' + esc(shad.namn) + '</figcaption><details class="mer mer--ren"><summary>Läs hela</summary><p>' + esc(shad.text) + "</p></details>");
  satt("smaOmdomen", [kort].filter(Boolean).map(function (o) { return '<figure class="omdome"><blockquote>' + esc(o.text) + "</blockquote><figcaption>" + esc(o.namn) + "</figcaption></figure>"; }).join("") +
    '<p class="google"><a class="ilank" aria-label="Läs omdömena på Google. Läs omdömena, öppnas i ny flik." target="_blank" rel="noopener" href="https://www.google.com/maps/place/Ampy/@59.3576299,17.9842061,17z/data=!3m1!4b1!4m6!3m5!1s0x2bec1ce5c4ed9ce9:0xfce1752e84a1bfee!8m2!3d59.3576272!4d17.986781!16s%2Fg%2F11ypjy9rrm">Läs omdömena på Google</a></p>');

  /* ---------- Valet: riktiga radioknappar ---------- */
  var bock = '<svg class="bock" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path d="M5.8 10.4 8.7 13.2l5.5-6.1"/></svg>';
  var rad = $("#antal"); rad.style.setProperty("--antal", m.max);
  for (var i = 1, h = ""; i <= m.max; i++) h += '<label class="modul"><input type="radio" name="antal" value="' + i + '"><span class="modul__ruta"><b>+' + O.kwh(O.rakna(i).kwh).replace("\u00a0kWh", " <small>kWh</small>") + "</b><span>" + antal(i) + "</span>" + bock + "</span></label>";
  rad.innerHTML = h; rad.classList.toggle("ar-fa", m.max < 4);
  rad.addEventListener("change", function (e) { O.moduler(+e.target.value); });

  /* ---------- Tornet ---------- */
  var torn = $("#torn"), lager = {}, nu = 0, fil = function (n) { return "../bilder/torn/" + m.id + "-" + n + ".webp"; };
  rot.style.setProperty("--hogst", (FOT - (topp[m.max - 1] || 0)) / 100);
  function bild(n) {
    if (lager[n] || n < 1 || n > m.max) return lager[n];
    var b = new Image(900, 1180); b.alt = ""; b.decoding = "async"; b.className = "torn__bild"; b.src = fil(n); torn.appendChild(b); return lager[n] = b;
  }
  var plus = document.createElement("button"); plus.type = "button"; plus.className = "plus";
  plus.innerHTML = '<i aria-hidden="true"></i><span></span>';
  plus.addEventListener("click", function () { O.moduler(nu + 1); });
  // Trycker man på en modul i bilden väljer man så många moduler. Radioknapparna gör samma sak för tangentbord.
  torn.addEventListener("click", function (e) {
    if (e.target.closest(".plus") || rot.dataset.vy !== "offert") return;
    var r = torn.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * 100;
    for (var k = 1; k <= m.max; k++) if (y >= topp[k - 1] && k <= nu + 1) return O.moduler(k);
  });
  function rita(r, orsak) {
    var n = r.n, fore = nu; nu = n;
    for (var k = 1; k <= Math.min(m.max, n + 1); k++) bild(k);
    Object.keys(lager).forEach(function (k) { k = +k; lager[k].className = "torn__bild" + (k === n ? " ar-pa" : k === n + 1 ? " ar-skugga" : ""); });
    torn.setAttribute("aria-label", antal(n) + " " + m.namn + ", staplade i ett garage");
    if (n < m.max) {
      plus.hidden = false; plus.style.top = (topp[n] + topp[n - 1]) / 2 + 1.5 + "%";
      $("span", plus).innerHTML = "<b>+" + O.kr(O.rakna(n + 1).netto - r.netto) + "</b> för en modul till";
    } else plus.hidden = true;
    // Den nya modulen landar uppifrån, den bortvalda lyfts av. 240 ms, bara opacity och transform.
    if (orsak !== "moduler" || lugn.matches || !torn.animate || !fore || rot.dataset.vy !== "offert") return;
    var upp = n > fore, stor = lager[upp ? n : fore], liten = lager[upp ? fore : n], grans = topp[(upp ? fore : n) - 1] + 2.4, kurva = "cubic-bezier(.2,0,0,1)";
    var fall = stor.cloneNode(); fall.className = "torn__bild torn__fall"; fall.style.clipPath = "inset(0 0 " + (100 - grans) + "% 0)"; torn.appendChild(fall);
    var kvar = liten.cloneNode(); kvar.className = "torn__bild torn__fall"; torn.insertBefore(kvar, fall);
    var a = upp ? [{ opacity: 0, transform: "translateY(-5%)" }, { opacity: 1, transform: "none" }] : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-5%)" }];
    lager[n].style.visibility = "hidden";
    var klar = function () { lager[n].style.visibility = ""; fall.remove(); kvar.remove(); };
    fall.animate(a, { duration: 240, easing: kurva, fill: "both" }).onfinish = klar; setTimeout(klar, 400);
  }
  torn.appendChild(plus);
  addEventListener("load", function () { for (var k = 1; k <= m.max; k++) bild(k); rita(O.rakna(), "laddad"); });

  /* ---------- Övriga tjänster ---------- */
  satt("tjanster", D.tillval.map(function (t) {
    return '<li data-id="' + t.id + '">' + (t.bild ? '<img src="' + O.bild(t.bild) + '" alt="" width="64" height="64" loading="lazy">' : "<i></i>") +
      "<div><b>" + esc(t.namn) + "</b>" + (t.text ? '<span class="liten">' + esc(t.text) + "</span>" : "") + '<span class="tjanst__pris">' + O.kr(t.pris) + (t.antal ? " styck" : "") + "</span></div>" +
      '<div class="tjanst__gor">' + (t.antal ? '<span class="stega" hidden><button type="button" data-steg="-1" aria-label="En färre ' + esc(t.namn) + '">−</button><output>0</output><button type="button" data-steg="1" aria-label="En till ' + esc(t.namn) + '">+</button></span>' : "") +
      '<button type="button" class="ampy-knapp ampy-knapp--ram tjanst__valj" aria-pressed="false" aria-label="Välj ' + esc(t.namn) + '">Välj</button></div></li>';
  }).join(""));
  $$(".tjanster li").forEach(function (li) {
    var id = li.getAttribute("data-id"), steg = $(".stega", li);
    $(".tjanst__valj", li).addEventListener("click", function () { O.tillval(id, O.antal(id) ? 0 : 1); if (steg && O.antal(id)) $("[data-steg='1']", li).focus(); });
    if (steg) steg.addEventListener("click", function (e) { var d = +e.target.getAttribute("data-steg"); if (d) { O.tillval(id, Math.max(0, Math.min(99, O.antal(id) + d))); if (!O.antal(id)) $(".tjanst__valj", li).focus(); } });
  });

  /* ---------- Allt som följer valet ---------- */
  O.pa(function (r, orsak) {
    $$('[name="antal"]').forEach(function (x) { x.checked = +x.value === r.n; });
    var harRot = r.rader.some(function (x) { return x.avdrag === "rot"; }), gron = r.totalBrutto - r.total, halva = r.avdrag * 2 >= r.brutto - 1;
    var etikett = halva ? "50 % avdrag för grön teknik" : "Avdrag för grön teknik";
    // ROT-tjänsterna ligger redan efter avdrag i motorn. Därför visas inget "före" när en sådan är vald.
    satt("fore", r.elavtal ? "<span class='hel'>" + O.kr(r.total) + "</span> utan elavtal från Greenely" : harRot ? "Priset är efter avdrag." :
      "<s>" + O.kr(r.totalBrutto) + "</s> före " + (r.totalBrutto === r.total * 2 ? "50 % avdrag för grön teknik" : "avdrag för grön teknik"));
    var post = function (a, b, k) { return "<div" + (k ? ' class="' + k + '"' : "") + "><dt>" + a + "</dt><dd>" + b + "</dd></div>"; };
    satt("rader", post(antal(r.n) + " " + esc(m.namn) + "<small>+" + O.kwh(r.kwh) + "</small>", O.kr(r.brutto)) + post(etikett, "\u2212" + O.kr(r.avdrag)) +
      r.rader.map(function (x) { return post(x.id === "_tak" ? "Del som inte ryms i avdraget" : esc(x.namn) + (x.antal > 1 ? ", " + x.antal + " st" : ""), O.kr(x.pris)); }).join("") +
      (r.elavtal ? post("Rabatt med elavtal från Greenely", "\u2212" + O.kr(r.rabatt)) : ""));
    var not = [];
    if (r.elavtal) not.push("Ordinarie pris är " + O.kr(r.total) + ". Det gäller om elavtalet inte signeras.");
    not.push("Priset är med moms. Avdraget dras direkt på fakturan.");
    if (r.takBiter || !halva) not.push("Avdraget är högst " + O.kr(m.pott) + " per år för två personer i hushållet.");
    else if (gron > 50000) not.push("Räknat på två personer i hushållet.");
    satt("tva", gron > 50000 || r.takBiter ? " Räknat på två personer." : "");
    satt("tjanstsumma", r.rader.length ? "<span>Ditt pris med det du valt: <b>" + O.kr(r.attBetala) + "</b></span><a class='ilank' href='#summering'>Till summeringen</a>" : "");
    satt("summanot", not.join(" "));
    satt("kvitto", post(antal(r.n) + " " + esc(m.namn), "+" + O.kwh(r.kwh)) + r.rader.filter(function (x) { return x.id !== "_tak"; }).map(function (x) { return post(esc(x.namn), x.antal > 1 ? x.antal + " st" : "1 st"); }).join("") +
      post("Att betala när arbetet är klart", O.kr(r.attBetala), "kvitto__tot") + (r.elavtal ? post("Utan signerat elavtal", O.kr(r.total)) : ""));
    satt("ingar", [antal(r.n) + " " + esc(m.namn) + ", " + O.kwh(r.kwh)].concat(jobb.map(esc)).map(function (x) { return "<li>" + x + "</li>"; }).join(""));
    $$('[data-t="listantal"]').forEach(function (e) { e.textContent = antal(r.n) + ", efter avdrag"; });
    s("batteribild").forEach(function (b) { var u = fil(r.n); if (b.getAttribute("src") !== u) b.src = u; });
    $$(".tjanster li").forEach(function (li) {
      var a = O.antal(li.getAttribute("data-id")), v = $(".tjanst__valj", li), st = $(".stega", li); li.classList.toggle("ar-vald", !!a);
      if (st) { st.hidden = !a; $("output", st).textContent = a; v.hidden = !!a; } else { v.setAttribute("aria-pressed", !!a); v.textContent = a ? "Ta bort" : "Välj"; }
    });
    $("#tackElavtal").hidden = !r.elavtal;
    rita(r, orsak);
  });

  /* ---------- Vyerna, bekräftelsen och panelerna. Inget skickas på riktigt. ---------- */
  var dia = $("#bekrafta");
  function vy(v) { rot.dataset.vy = v; scrollTo({ top: 0, behavior: "instant" }); var h1 = $('[data-vy-bara="' + v + '"] h1'); if (h1 && v !== "offert") h1.focus({ preventScroll: true }); listan(); }
  $$("[data-acceptera]").forEach(function (b) { b.addEventListener("click", function () { dia.showModal(); }); });
  $("#tillbaka").addEventListener("click", function () { dia.close(); });
  dia.addEventListener("click", function (e) { if (e.target === dia) dia.close(); });
  $("#ja").addEventListener("click", function () { dia.close(); vy("tack"); });
  $$("[data-till]").forEach(function (b) { b.addEventListener("click", function () { vy(b.getAttribute("data-till")); }); });
  $$("[data-panel]").forEach(function (b) { b.addEventListener("click", function () { var p = $("#" + b.getAttribute("data-panel")), opp = p.hidden; p.hidden = !opp; b.setAttribute("aria-expanded", opp); if (opp) $("textarea,input", p).focus(); }); });
  $("#fraga").addEventListener("submit", function (e) { e.preventDefault(); var t = $("#fragaText"), u = $("#fragaSvar");
    if (!t.value.trim()) { u.textContent = "Skriv din fråga först."; t.focus(); return; } u.textContent = "Tack, " + D.bokare.fornamn + " har fått din fråga."; t.value = ""; });
  $("#avboj").addEventListener("submit", function (e) { e.preventDefault(); vy("avbojd"); });
  $("#tipsaKnapp").addEventListener("click", function () { $("#tipsaSvar").textContent = "Länken är kopierad."; });

  /* ---------- Den fästa listen syns bara när ingen riktig Acceptera-knapp syns ---------- */
  var list = $("#list"), syns = new Set();
  function listan() { list.hidden = rot.dataset.vy !== "offert"; list.classList.toggle("ar-borta", syns.size > 0); list.inert = syns.size > 0; }
  if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (p) { p.forEach(function (x) { x.isIntersecting ? syns.add(x.target) : syns.delete(x.target); }); listan(); }, { threshold: .6 });
    $$("main [data-acceptera]").forEach(function (b) { io.observe(b); }); }
  listan();
})();
