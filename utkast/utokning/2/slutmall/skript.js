/* SLUTMALLEN. All räkning sker i motor/motor.js. Här bor scenen, texterna, vyerna och rutorna.
   Ordning: 1 hjälpare, 2 fasta texter, 3 valet, 4 tornet, 5 tjänster, 6 allt som följer valet, 7 vyer och rutor, 8 listen. */
(function () {
  "use strict";
  var O = window.Offert, D = O.data, m = O.m, rot = document.documentElement;

  /* ---------- 1. Hjälpare ---------- */
  function $(s, e) { return (e || document).querySelector(s); }
  function $$(s, e) { return [].slice.call((e || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/(\d) (kWh|kg|mm|°C|kr|W)\b/g, "$1\u00a0$2");          // talet och enheten bryts aldrig isär
  }
  function satt(namn, html) {
    $$('[data-s="' + namn + '"]').forEach(function (e) { if (e.innerHTML !== html) e.innerHTML = html; });
  }
  function li(x) { return "<li>" + esc(x) + "</li>"; }
  function stycke(x) { return "<p>" + esc(x) + "</p>"; }
  function antal(n) { return n + (n === 1 ? " modul" : " moduler"); }
  var ORD = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"];
  function ord(n) { return ORD[n] || String(n); }

  /* Rätt ord per modell. "ny" saknas när modellen inte går att bygga ut förbi taket. */
  var TORN = { ditt: "ditt torn", best: "tornet", ny: "ett torn till" };
  var STACK = { ditt: "din stack", best: "stacken", ny: "en stack till" };
  var STAPEL = { ditt: "ditt batteri", best: "stapeln", ny: "en stapel till" };
  var BATTERI = { ditt: "ditt batteri", best: "batteriet" };
  var hem = { "dyness-stack100": STACK, "dyness-stack100-pro": STACK, "huawei-luna-e0": STAPEL, "huawei-luna-e1": STAPEL,
    "saj-hs3": STAPEL, "saj-hs2": BATTERI, "saj-hs5-ek70": BATTERI }[m.id] || TORN;

  /* ---------- 2. Fasta texter ur data ---------- */
  var fast = {
    kund: D.kund, offertnr: D.offertnr, modell: m.namn, giltig: D.exempel.giltig_till, tidigast: D.exempel.tidigast,
    bokare: D.bokare.namn, fornamn: D.bokare.fornamn, grann: O.kr(D.grannrabatt),
    idag: new Date().toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" })
  };
  $$("[data-t]").forEach(function (e) { e.textContent = fast[e.getAttribute("data-t")]; });

  satt("tillkomma", m.kan_tillkomma.rader.map(li).join(""));
  satt("fakta", m.info.fakta.map(function (f) { return "<div><dt>" + esc(f.tal) + "</dt><dd>" + esc(f.text) + "</dd></div>"; }).join(""));

  /* Omdömet är ett ordagrant utdrag ur data. Hittas inte orden visas hela texten. */
  var shad = D.omdomen.filter(function (o) { return o.namn === "Shad Kadir"; })[0];
  if (shad) {
    var fran = shad.text.indexOf("Vid ett tillfälle"), till = shad.text.indexOf(" Jag är mycket nöjd");
    satt("omdome", esc(fran > 0 && till > fran ? shad.text.slice(fran, till) : shad.text));
  } else $(".omdome").remove();

  /* ---------- 3. Valet: riktiga radioknappar ---------- */
  var val = $("#antal"), rutor = "";
  for (var i = 1; i <= m.max; i++) {
    rutor += '<label class="modul"><input type="radio" name="antal" value="' + i + '"><span class="modul__ruta"><b>' +
      O.kwh(O.rakna(i).kwh).replace("\u00a0kWh", "\u00a0<small>kWh</small>") + "</b><span>" + antal(i) + "</span></span></label>";
  }
  val.innerHTML = rutor;
  val.setAttribute("data-antal", m.max);
  val.addEventListener("change", function (e) { O.moduler(+e.target.value); });

  /* ---------- 4. Tornet ---------- */
  var FOT = 92.4, topp = (window.TORN_TOPP || {})[m.id] || [], torn = $("#torn"), lager = {}, nu = 0;
  rot.style.setProperty("--hogst", (FOT - (topp[m.max - 1] || 0)) / 100);

  function fil(n) { return "../bilder/torn/" + m.id + "-" + n + ".webp"; }
  function hamta(n) {
    if (lager[n] || n < 1 || n > m.max) return;
    var b = new Image(900, 1180);
    b.alt = ""; b.decoding = "async"; b.className = "torn__bild"; b.src = fil(n);
    torn.appendChild(b); lager[n] = b;
  }
  function hamtaAlla() { for (var k = 1; k <= m.max; k++) hamta(k); }

  var plus = document.createElement("button");
  plus.type = "button"; plus.className = "plus";
  plus.innerHTML = '<i aria-hidden="true"></i><span></span>';
  plus.addEventListener("click", function () {
    O.moduler(nu + 1);
    if (plus.hidden) $('[name="antal"]:checked').focus();              // sista modulen: fokus till valet, aldrig ingenstans
  });
  torn.appendChild(plus);

  /* Ett tryck på en modul i bilden väljer så många. Radioknapparna gör samma sak för tangentbord. */
  torn.addEventListener("click", function (e) {
    if (e.target.closest(".plus") || rot.dataset.vy !== "offert") return;
    var r = torn.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * 100;
    for (var k = 1; k <= Math.min(m.max, nu + 1); k++) if (y >= topp[k - 1]) return O.moduler(k);
  });
  ["pointerenter", "focusin", "touchstart"].forEach(function (h) {      // resten av bilderna hämtas när kunden närmar sig valet
    [torn, val].forEach(function (e) { e.addEventListener(h, hamtaAlla, { once: true, passive: true }); });
  });

  function rita(r, orsak) {
    var fore = nu; nu = r.n;
    hamta(nu); hamta(nu + 1);
    Object.keys(lager).forEach(function (k) {
      lager[k].className = "torn__bild" + (+k === nu ? " ar-pa" : +k === nu + 1 ? " ar-nasta" : "");
    });
    torn.setAttribute("aria-label", antal(nu) + " " + m.namn + " i ett garage");
    plus.hidden = nu >= m.max;
    if (!plus.hidden) {
      plus.style.top = (topp[nu] + topp[nu - 1]) / 2 + 1 + "%";
      $("span", plus).innerHTML = "<b>+" + O.kr(O.rakna(nu + 1).netto - r.netto) + "</b> <span>en modul till</span>";
    }
    if (orsak === "moduler" && fore) landa(fore, nu);
  }

  /* Den nya modulen landar uppifrån, den bortvalda lyfts av. 240 ms, bara opacity och transform. */
  function landa(fore, nytt) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !torn.animate) return;
    var upp = nytt > fore, storst = lager[Math.max(fore, nytt)], minst = lager[Math.min(fore, nytt)], mal = lager[nytt];
    if (!storst || !minst || !storst.complete || !minst.complete) return;
    var under = minst.cloneNode(), fall = storst.cloneNode();
    under.className = fall.className = "torn__bild torn__fall";
    fall.style.clipPath = "inset(0 0 " + (100 - topp[Math.min(fore, nytt) - 1] - 2.4) + "% 0)";
    torn.appendChild(under); torn.appendChild(fall);
    mal.style.visibility = "hidden";
    var uppe = { opacity: 0, transform: "translateY(-5%)" }, nere = { opacity: 1, transform: "none" };
    function klar() { mal.style.visibility = ""; under.remove(); fall.remove(); }
    fall.animate(upp ? [uppe, nere] : [nere, uppe], { duration: 240, easing: "cubic-bezier(.2,0,0,1)", fill: "both" }).onfinish = klar;
    setTimeout(klar, 400);
  }

  /* ---------- 5. Övriga tjänster ---------- */
  satt("tjanster", D.tillval.map(function (t) {
    var namn = esc(t.namn);
    var stega = '<span class="stega" hidden><button type="button" data-steg="-1" aria-label="En färre ' + namn + '">\u2212</button><output>0</output>' +
      '<button type="button" data-steg="1" aria-label="En till ' + namn + '">+</button></span>';
    return '<li data-id="' + t.id + '">' +
      (t.bild ? '<img src="' + O.bild(t.bild) + '" alt="" width="64" height="64" loading="lazy">' : "<i></i>") +
      "<div><b>" + namn + "</b>" + (t.text ? '<p class="bi">' + esc(t.text) + "</p>" : "") + "</div>" +
      '<div class="tjanster__gor"><span>' + O.kr(t.pris) + (t.antal ? " styck" : "") + "</span>" + (t.antal ? stega : "") +
      '<button type="button" class="ampy-knapp ampy-knapp--ram" data-valj aria-label="Välj ' + namn + '">Välj</button></div></li>';
  }).join(""));
  $$(".tjanster li").forEach(function (rad) {
    var id = rad.getAttribute("data-id"), stega = $(".stega", rad), valj = $("[data-valj]", rad);
    valj.addEventListener("click", function () {
      O.tillval(id, O.antal(id) ? 0 : 1);
      if (stega) $('[data-steg="1"]', rad).focus();
    });
    if (stega) stega.addEventListener("click", function (e) {
      var steg = +e.target.getAttribute("data-steg");
      if (!steg) return;
      O.tillval(id, Math.max(0, Math.min(99, O.antal(id) + steg)));
      if (!O.antal(id)) valj.focus();
    });
  });

  /* ---------- 6. Allt som följer valet ---------- */
  function rad(a, b, klass) { return "<div" + (klass ? ' class="' + klass + '"' : "") + "><dt>" + a + "</dt><dd>" + b + "</dd></div>"; }

  /* Samma kvitto i summeringen, bekräftelsen och tacket. Raderna går alltid ihop till priset. */
  function kvitto(r, forsta) {
    return rad(forsta, O.kr(r.brutto)) + rad(r.avdragNamn, "\u2212" + O.kr(r.avdrag)) +
      r.rader.map(function (x) { return rad(esc(x.namn) + (x.antal > 1 ? ", " + x.antal + " st" : ""), O.kr(x.pris)); }).join("") +
      (r.elavtal ? rad("Rabatt med elavtal från Greenely", "\u2212" + O.kr(r.rabatt)) : "") +
      rad("Ditt pris med moms", O.kr(r.attBetala), "kvitto__tot") +
      (r.elavtal ? rad("Utan signerat elavtal", O.kr(r.total), "kvitto__utan") : "");
  }

  function omTornet(r) {
    var nya = r.n === 1 ? "den nya modulen" : "de " + ord(r.n) + " nya modulerna", staplar = "";
    var idag = r.har && "Du har " + ord(r.har) + (r.har === 1 ? " modul" : " moduler") + " i dag.";
    var rymmer = hem.best + " rymmer " + ord(m.mest);
    for (var k = 1; r.har && k <= Math.max(m.mest, r.blir); k++) {
      staplar += '<i class="' + (k <= r.har ? "ar-gammal" : k <= r.blir ? "ar-ny" : "") + (k > m.mest ? " ar-over" : "") + '"></i>';
    }
    satt("staplar", staplar);
    satt("scentext", "Bilden visar " + nya + (r.har ? '.<span class="bred"> ' + idag + "</span>" : ", inte hela " + hem.ditt + "."));
    satt("har", r.ryms ? '<div class="staplar" aria-hidden="true">' + staplar + "</div><p>" + idag + " Med " + ord(r.n) + " till blir det " + ord(r.blir) + ", och " + rymmer + ".</p>" : "");
    satt("ryms", r.ryms !== false ? "" : rymmer.charAt(0).toUpperCase() + rymmer.slice(1) + ". " +
      (hem.ny ? "Då behövs " + hem.ny + ", och det kostar extra. Du får priset först." : "Fråga oss innan du väljer så här många."));
  }

  function omPriset(r) {
    var harRot = r.rader.some(function (x) { return x.avdrag === "rot"; });
    satt("nytta", "Du får " + O.kwh(r.kwh) + " mer lagring, till " + O.kr(r.perkwh) + " per kWh" + (r.elavtal ? " utan elavtalet." : "."));
    // ROT-tjänsterna ligger redan efter avdrag i motorn. Därför stryks inget pris när en sådan är vald.
    satt("fore", r.elavtal ? O.kr(r.total) + " utan elavtal från Greenely" : harRot ? "Priset är efter avdrag." : "<s>" + O.kr(r.totalBrutto) + "</s> före avdrag");
    satt("tak", r.takBiter ? "Avdraget är högst " + O.kr(m.pott) + " per år för två personer i hushållet." :
      r.tvaPersoner ? "Räknat på två personer i hushållet." : "");
    satt("listtext", (r.n === 1 ? "1 modul" : r.n + " moduler") + (r.rader.length ? " och tjänster" : r.elavtal ? ", med elavtal" : ", efter avdrag"));
  }

  function omBatteriet(r) {
    var brand = /större än 20 kWh/, tid = /sex månader/;
    var stor = "Ditt batteri blir större än 20 kWh. Då finns särskilda krav på brandskydd, så vi kontrollerar var det står innan vi beställer.";
    var punkter = m.info.punkter;
    // Det som alltid gäller står öppet. Ett "om" får bara stå när vi inte vet.
    satt("obs", (r.over20 === "ja" ? stycke(stor) : "") + punkter.filter(function (x) { return tid.test(x); }).map(stycke).join(""));
    satt("veta", m.info.stycken.concat(punkter.filter(function (x) { return !tid.test(x) && (!brand.test(x) || r.over20 === "kanske"); }))
      .map(function (x) { return stycke(x.replace(/(Ryms de inte bygger vi [^.]*\.)/, "$1 Det kostar extra, och du får priset först.")); }).join(""));
    satt("ingar", [antal(r.n) + " " + m.namn + ", " + O.kwh(r.kwh), m.ingar.jobb[0].split(",")[0], "Driftsättning, test och frakt", "Anmälan till ditt nätbolag när den behövs"].map(li).join(""));
    satt("vara", antal(r.n) + " " + esc(m.namn));
    satt("varaKwh", O.kwh(r.kwh) + " mer lagring");
    // Miniatyren: tornet fyller rutan (72 px), oavsett antal moduler.
    var mini = $("#miniatyr"), h = Math.min(108, 72 / ((FOT - (topp[r.n - 1] || 0)) / 100));
    mini.src = fil(r.n);
    mini.style.height = h + "px";
    mini.style.bottom = -(100 - FOT) / 100 * h + "px";
  }

  function omTjansterna(r) {
    satt("tjanstsumma", r.rader.length ? "Ditt pris med det du valt är <b>" + O.kr(r.attBetala) + '</b>. <a class="ilank" href="#summering">Till summeringen</a>' : "");
    $$(".tjanster li").forEach(function (e) {
      var a = O.antal(e.getAttribute("data-id")), stega = $(".stega", e), valj = $("[data-valj]", e);
      if (stega) { stega.hidden = !a; $("output", stega).textContent = a; valj.hidden = !!a; }
      else { valj.setAttribute("aria-pressed", !!a); valj.textContent = a ? "Ta bort" : "Välj"; }
    });
  }

  var rost = $("#rost");
  O.pa(function (r, orsak) {
    // Väljs elavtalet på tacksidan byter kortet form. Då hålls det kvar på samma plats i fönstret.
    var byter = orsak === "elavtal" && rot.dataset.vy === "tack" && r.elavtal;
    var plats = byter && $("#tackEjVald").getBoundingClientRect().top;
    $$('[name="antal"]').forEach(function (x) { x.checked = +x.value === r.n; });
    satt("kvitto", kvitto(r, antal(r.n) + " " + esc(m.namn)));
    satt("kvittoruta", kvitto(r, "Pris före avdrag"));                    // rutan visar redan namnet ovanför
    omTornet(r); omPriset(r); omBatteriet(r); omTjansterna(r); rita(r, orsak);
    $("#tackVald").hidden = !r.elavtal;
    $("#tackEjVald").hidden = r.elavtal;
    if (byter) {
      $("#tackVald").focus({ preventScroll: true });
      scrollBy({ top: $("#tackVald").getBoundingClientRect().top - plats, behavior: "instant" });
    }
    // Greenely-kortet tiger om priset redan står i en uppläsningsyta. Därför töms vår när elavtalet ändras.
    rost.textContent = orsak === "moduler" || orsak === "tillval" ? antal(r.n) + ". Ditt pris är " + O.kr(r.attBetala) + "." : "";
  });

  /* ---------- 7. Vyer och rutor ---------- */
  /* PROTOTYP: inget lämnar sidan. I skarp drift byts funktionen mot ett anrop till CRM:et.
     Den ska bara lösas när servern har svarat ja, för först då visar sidan "har fått din fråga" och "accepterad". */
  function skicka() { return Promise.resolve(); }
  var INTE = "Det gick inte att skicka. Ring 010-265\u00a079\u00a079, så hjälper vi dig.";

  function vy(v, fokus) {
    rot.dataset.vy = v;
    if (fokus) {
      scrollTo({ top: 0, behavior: "instant" });
      var h = $('[data-vy-bara="' + v + '"] h1');
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    listen();
  }

  var oppnad = 0;
  function oppna(id) {
    var d = $("#" + id);
    d.showModal(); d.scrollTop = 0; oppnad = performance.now();
    history.pushState({ ruta: id }, "");                                  // bakåt stänger rutan i stället för att lämna offerten
  }
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (performance.now() - oppnad < 400) { e.preventDefault(); e.stopPropagation(); return; }   // dubbeltryck
      if (e.target === d || e.target.closest("[data-stang]")) d.close();
    }, true);
    d.addEventListener("close", function () { if (history.state && history.state.ruta) history.back(); });
  });
  addEventListener("popstate", function () { $$("dialog[open]").forEach(function (d) { d.close(); }); });

  $$("[data-acceptera]").forEach(function (b) { b.addEventListener("click", function () { oppna("bekrafta"); }); });
  $$("[data-ruta]").forEach(function (b) { b.addEventListener("click", function () { oppna(b.getAttribute("data-ruta")); }); });

  /* Ett svar: skicka, spara, stäng rutan och byt vy. */
  function svara(id, nytt, felplats) {
    return skicka(id).then(function () {
      O.svar(nytt); $("#" + id).close(); vy(nytt || "offert", true);
    }, function () { if (felplats) felplats.textContent = INTE; });
  }
  $("#ja").addEventListener("click", function () { svara("bekrafta", "tack", $("#bekraftaSvar")); });
  $("#avboj form").addEventListener("submit", function (e) { e.preventDefault(); svara("avboj", "avbojd", $("#avbojSvar")); });
  $("#tillOfferten").addEventListener("click", function () { O.svar(""); vy("offert", true); });
  $("#angra form").addEventListener("submit", function (e) {
    e.preventDefault();
    skicka("angra").then(function () { $("#angraSvar").textContent = "Vi har tagit emot att du ångrar köpet."; }, function () { $("#angraSvar").textContent = INTE; });
  });
  $("#fraga form").addEventListener("submit", function (e) {
    e.preventDefault();
    var t = $("#fragaText"), ut = $("#fragaSvar");
    if (!t.value.trim()) { ut.textContent = "Skriv din fråga först."; t.focus(); return; }
    skicka("fraga").then(function () { ut.textContent = "Tack, " + D.bokare.fornamn + " har fått din fråga."; t.value = ""; }, function () { ut.textContent = INTE; });
  });

  /* "Kopierad" skrivs bara när det är sant. Annars visas länken, så att den går att kopiera för hand. */
  function kopiera(adress, ut) {
    var p = navigator.clipboard ? navigator.clipboard.writeText(adress) : Promise.reject();
    return p.then(function () { ut.textContent = "Länken är kopierad."; }, function () { ut.textContent = "Kopiera länken: " + adress; });
  }
  $("#dela").addEventListener("click", function () {
    var adress = O.lank(), ut = $("#delaSvar");
    if (!navigator.share) return kopiera(adress, ut);
    navigator.share({ title: "Offert från Ampy", url: adress }).catch(function (f) { if (f.name !== "AbortError") kopiera(adress, ut); });
  });
  $("#tipsa").addEventListener("click", function () {
    var adress = D.inbjudan;                                              // [GAP] kundens egen inbjudningslänk finns inte i data än
    if (adress) kopiera(adress, $("#tipsaSvar")); else $("#tipsaSvar").textContent = "Ring 010-265\u00a079\u00a079, så ordnar vi din länk.";
  });

  /* ---------- 8. Listen syns bara när ingen riktig Acceptera syns ---------- */
  var list = $("#list"), syns = new Set();
  function listen() {
    var bort = rot.dataset.vy !== "offert" || syns.size > 0;
    list.classList.toggle("ar-borta", bort); list.inert = bort;
  }
  var vakt = new IntersectionObserver(function (poster) {
    poster.forEach(function (p) { if (p.isIntersecting) syns.add(p.target); else syns.delete(p.target); });
    listen();
  }, { threshold: .6 });
  $$("main [data-acceptera]").forEach(function (b) { vakt.observe(b); });

  /* ?vy= i adressen går före det sparade svaret. */
  var onskad = new URLSearchParams(location.search).get("vy") || O.svar();
  vy(["tack", "avbojd"].indexOf(onskad) < 0 ? "offert" : onskad);
  rot.setAttribute("data-klar", "");
})();
