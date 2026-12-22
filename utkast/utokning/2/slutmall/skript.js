/* SLUTMALLEN. All räkning sker i motor/motor.js. Här bor scenen, texterna, vyerna och rutorna.
   Ordning: 1 hjälpare, 2 fasta texter, 3 valet, 4 tornet, 5 tjänster, 6 allt som följer valet, 7 delar som byter plats, 8 vyer och rutor, 9 listen. */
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
  var ORD = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv", "tretton", "fjorton", "femton", "sexton", "sjutton", "arton", "nitton", "tjugo"];
  function ord(n) { return ORD[n] || String(n); }

  /* Rätt ord per modell. "ny" saknas när modellen inte går att bygga ut förbi taket. */
  var TORN = { ditt: "ditt torn", best: "tornet", ny: "ett torn till", utan: "utan torn" };
  var STACK = { ditt: "din stack", best: "stacken", ny: "en stack till", utan: "utan stack" };
  var STAPEL = { ditt: "ditt batteri", best: "stapeln", ny: "en stapel till", utan: "utan stapel" };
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

  /* Rasmus står likadant i alla vyer. Bara raden under namnet skiljer. */
  $$("[data-rasmus]").forEach(function (e, i) {
    if (i) e.innerHTML = $("[data-rasmus]").innerHTML;
    $(".bi", e).textContent = e.getAttribute("data-rasmus");
  });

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
  $$("input", val).forEach(function (x) { x.disabled = +x.value > O.max; });      // fler får inte plats i batteriet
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
    b.onerror = function () {                                            // saknas bilden: tomt garage, aldrig en trasig ikon
      b.remove(); delete lager[n];
      if (n === nu) satt("scentext", "");
    };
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
    for (var k = 1; k <= Math.min(O.max, nu + 1); k++) if (y >= topp[k - 1]) return O.moduler(k);
  });
  ["pointerenter", "focusin", "touchstart"].forEach(function (h) {      // resten av bilderna hämtas när kunden närmar sig valet
    [torn, val].forEach(function (e) { e.addEventListener(h, hamtaAlla, { once: true, passive: true }); });
  });

  function rita(r, orsak) {
    var fore = nu; nu = O.max ? r.n : m.max;
    hamta(nu); hamta(nu + 1);
    Object.keys(lager).forEach(function (k) {
      lager[k].className = "torn__bild" + (+k === nu ? " ar-pa" : +k === nu + 1 && nu < O.max ? " ar-nasta" : "");
    });
    torn.setAttribute("aria-label", antal(nu) + " " + m.namn + " i ett garage");
    plus.hidden = nu >= O.max;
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
  /* Kortare visningstexter än i data.js. Saknas en här visas datans egen. */
  var TEXT = {
    spotlight: "Material och montering ingår.",
    termostat: "Styr golvvärmen efter schema i appen.",
    dimmer: "Dimra i appen eller med knappen på väggen.",
    vridimmer: "Vit dimmer från Schneider Electric, monterad och inkopplad.",
    arbetstimme: "För småfix: ett uttag som sitter fel eller en lampa som ska upp.",
    adax: "Elelement som du styr i appen.",
    "laddboxpkg-4450": "11 kW.",
    "laddboxpkg-5740": "11 kW, lastbalansering och kabelhållare.",
    "laddboxpkg-9170": "22 kW, lastbalansering, laddkabel på 5 meter och kabelhållare.",
    "elcentralpkg-5900": "26 modulplatser.",
    "elcentralpkg-9750": "52 modulplatser.",
    "elcentralpkg-17250": "72 modulplatser."
  };
  satt("tjanster", D.tillval.map(function (t) {
    var namn = esc(t.namn), text = TEXT[t.id] || t.text;
    var stega = '<span class="stega" hidden><button type="button" data-steg="-1" aria-label="Färre: ' + namn + '">\u2212</button><output>0</output>' +
      '<button type="button" data-steg="1" aria-label="Fler: ' + namn + '">+</button></span>';
    return '<li data-id="' + t.id + '">' +
      (t.bild ? '<img src="' + O.bild(t.bild) + '" alt="" width="64" height="64" loading="lazy">' : "<i></i>") +
      "<div><b>" + namn + "</b>" + (text ? '<p class="bi">' + esc(text) + "</p>" : "") + "</div>" +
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

  /* Samma kvitto överallt. Modulerna står före avdrag, tjänsterna efter, och raderna går alltid ihop till priset. */
  function kvitto(r, forsta, sista) {
    return rad(forsta, O.kr(r.brutto)) + rad(r.avdragNamn, "\u2212" + O.kr(r.avdrag)) +
      r.rader.map(function (x) {
        return rad(esc(x.namn) + (x.antal > 1 ? ", " + x.antal + " st" : "") + (x.id === "_tak" ? "" : ", efter avdrag"), O.kr(x.pris));
      }).join("") +
      (r.elavtal ? rad("Rabatt med elavtal från Greenely", "\u2212" + O.kr(r.rabatt)) : "") +
      rad(sista, O.kr(r.attBetala), "kvitto__tot") +
      (r.elavtal ? rad("Utan signerat elavtal", O.kr(r.total), "kvitto__utan") : "");
  }

  function stor(x) { return x.charAt(0).toUpperCase() + x.slice(1); }

  function omTornet(r) {
    var nya = r.n === 1 ? "den nya modulen" : "de " + ord(r.n) + " nya modulerna", staplar = "";
    var du = r.har && "u har " + ord(r.har), rymmer = hem.best + " rymmer " + ord(m.mest);
    for (var k = 1; r.har && k <= Math.max(m.mest, r.blir); k++) {
      staplar += '<i class="' + (k <= r.har ? "ar-gammal" : k <= r.blir ? "ar-ny" : "") + (k > m.mest ? " ar-over" : "") + '"></i>';
    }
    satt("staplar", staplar);
    satt("scentext", "Bilden visar " + (r.har ? nya : r.n === 1 ? "bara den nya modulen" : "bara de nya modulerna") + (r.har ? '.<span class="bred"> D' + du + (r.har === 1 ? " modul" : " moduler") + " i dag.</span>" : "."));
    satt("har", r.lage !== "ryms" || O.max < m.max ? "" : '<div class="staplar" aria-hidden="true">' + staplar + "</div><p>D" + du + (r.har === 1 ? " modul" : " moduler") +
      " i dag. Med " + ord(r.n) + " till blir det " + ord(r.blir) + ", och " + rymmer + ".</p>");
    satt("varning", r.lage === "torn" ? "Med " + ord(r.n) + " till blir det " + ord(r.blir) + " moduler. " + stor(rymmer) + ", så " + hem.ny + " behövs." :
      r.har && O.max < m.max ? stor(rymmer) + " moduler. D" + du + ", så du kan lägga till " + ord(O.max) + "." : "");
    satt("fullt", stor(rymmer) + " moduler, och du har redan " + ord(r.har) + ". Ring, så hittar vi en annan lösning.");
  }

  /* Ligger fler moduler i valet än tornet rymmer gäller priset bara modulerna. Då går det att fråga, inte att acceptera. */
  function omPriset(r) {
    var harRot = r.rader.some(function (x) { return x.avdrag === "rot"; }), torn = r.lage === "torn";
    var utan = "Priset gäller modulerna. " + stor(hem.ny || "") + " ingår inte.";
    satt("nytta", r.har ? "Ditt batteri går från " + O.kwh(r.harKwh).replace("\u00a0kWh", "") + " till " + O.kwh(r.blirKwh) + "." : "Du får " + O.kwh(r.kwh) + " mer lagring.");
    // ROT-tjänsterna ligger redan efter avdrag i motorn. Därför stryks inget pris när en sådan är vald.
    satt("fore", r.elavtal ? O.kr(r.total) + " utan elavtal från Greenely" : harRot ? "Priset är efter avdrag." :
      (r.rader.length ? "" : O.kr(r.perkwh) + " per kWh, ") + '<span class="hel"><s>' + O.kr(r.totalBrutto) + "</s> före avdrag</span>");
    satt("ingarpris", torn ? utan : "Arbete och material ingår i priset.");
    satt("ingarinte", torn ? utan : "");
    satt("tak", r.takBiter ? "Avdraget är högst " + O.kr(m.pott) + " per år för två personer i hushållet." :
      r.tvaPersoner ? "Räknat på två personer i hushållet." : "");
    satt("listtext", '<span class="hel">' + antal(r.n) + '</span><span class="far-plats">' +
      (torn ? ", " + hem.utan : r.rader.length ? " och tjänster" : r.elavtal ? ", med elavtal" : ", efter avdrag") + "</span>");
    $$("[data-acceptera]").forEach(function (b) {
      b.innerHTML = torn ? '<span>Be om pris<span class="for-antal"> för ' + antal(r.n) + "</span></span>" : "Acceptera offert";
    });
    $("#bestallning").hidden = torn;
  }

  /* Vanligare ord än i data.js. Vet vi att det behövs ett torn till står det inget "om". */
  function kostnad(x, torn) {
    if (torn) x = x.replace(/, om modulerna inte ryms[^,]*$/, "");
    return x.replace("DC-kablar och brytare", "Kablar och brytare")
      .replace("Brandavskiljning eller flytt av batteriet, om placeringen kräver det", "Brandskydd runt batteriet, eller flytt av det, om platsen kräver det");
  }

  function omBatteriet(r) {
    var brand = /större än 20 kWh/, tid = /sex månader/, punkter = m.info.punkter, torn = r.lage === "torn";
    var over = "Ditt batteri blir större än 20 kWh. Då finns särskilda krav på brandskydd, så vi kontrollerar också var det står.";
    // Det som alltid gäller står öppet. Ett "om" får bara stå när vi inte vet.
    var ryms = r.lage === "ryms" ? "Modulerna ryms i " + hem.ditt + "." : "";
    satt("obs", (r.over20 === "ja" ? stycke((ryms + " " + over).trim()) : ryms && stycke(ryms)) + punkter.filter(function (x) { return tid.test(x); }).map(stycke).join(""));
    satt("tillkomma", r.kanTillkomma.map(function (x) { return li(kostnad(x, torn)); }).join(""));
    satt("veta", m.info.stycken.concat(punkter.filter(function (x) { return !tid.test(x) && (!brand.test(x) || r.over20 === "kanske"); }))
      .map(function (x) { return stycke(x.replace(/((?:Ryms de inte bygger vi|Vill du ha fler bygger vi|Fler än så ställs|Blir stacken högre) [^.]*\.)/, "$1 Det kostar extra, och du får priset först.")); }).join(""));
    satt("ingar", [antal(r.n) + " " + m.namn + ", " + O.kwh(r.kwh)].concat(torn ? [] : m.ingar.jobb[0].split(",")[0],
      "Driftsättning, test och frakt", "Anmälan till ditt nätbolag när den behövs").map(li).join(""));
    satt("vara", antal(r.n) + " " + esc(m.namn));
    satt("varaKwh", O.kwh(r.kwh) + " mer lagring");
    // Miniatyren: tornet självt ryms i 72 x 72 och står mitt i rutan, oavsett antal moduler.
    var mini = $("#miniatyr"), ovan = topp[r.n - 1] || 0, h = Math.min(118, 7200 / (FOT - ovan));
    mini.style.visibility = ""; mini.onerror = function () { mini.style.visibility = "hidden"; };
    mini.src = fil(r.n);
    mini.style.height = h + "px";
    mini.style.top = 36 - h * (FOT + ovan) / 200 + "px";
  }

  function omTjansterna(r) {
    satt("tjanstsumma", r.rader.length ? "Ditt pris med det du valt är <b>" + O.kr(r.attBetala) + '</b>. <a class="ilank" href="#summering">Till summeringen</a>' : "");
    $$(".tjanster li").forEach(function (e) {
      var a = O.antal(e.getAttribute("data-id")), stega = $(".stega", e), valj = $("[data-valj]", e);
      if (stega) { stega.hidden = !a; $("output", stega).textContent = a; valj.hidden = !!a; }
      else { valj.setAttribute("aria-pressed", !!a); valj.textContent = a ? "Ta bort" : "Välj"; }
    });
  }

  var rost = $("#rost"), lage;
  O.pa(function (r, orsak) {
    // Väljs elavtalet på tacksidan byter kortet form. Då hålls det kvar på samma plats i fönstret.
    var byter = orsak === "elavtal" && rot.dataset.vy === "tack" && r.elavtal;
    var plats = byter && $("#tackEjVald").getBoundingClientRect().top;
    $$('[name="antal"]').forEach(function (x) { x.checked = +x.value === r.n; });
    var vara = antal(r.n) + " " + esc(m.namn);
    lage = r.lage; rot.dataset.lage = lage;
    satt("kvitto", kvitto(r, vara, "Ditt pris med moms"));
    satt("kvittoruta", kvitto(r, "Pris före avdrag", "Du betalar, med moms"));       // rutan visar redan namnet ovanför
    satt("kvittoklart", kvitto(r, vara, "Du betalar, med moms"));
    satt("angrat", rad("Namn", esc(D.kund)) + rad("Offert", esc(D.offertnr)) + rad("Köp", vara) + rad("Belopp", O.kr(r.attBetala)));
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

  /* ---------- 7. Formen: två delar byter plats, aldrig dubbletter ---------- */
  /* Stående iPad: priset och Acceptera står kvar under bilden. Mobil: omdömet kommer före elavtalet. Mått som i stil.css. */
  function flytta(fraga, vad, hem, bort) {
    var q = matchMedia(fraga), plats = document.createComment(vad.className);
    hem = hem || vad.parentNode; hem.insertBefore(plats, vad);
    function stall() {
      var f = document.activeElement;
      if (q.matches) bort(vad); else plats.after(vad);
      if (vad.contains(f)) f.focus({ preventScroll: true });
    }
    q.addEventListener("change", stall); stall();
  }
  flytta("(min-width: 768px) and (max-width: 1099px) and (min-height: 900px) and (orientation: portrait)", $(".kop"), null, function (e) { $(".vanster").append(e); });
  if ($(".omdome")) flytta("(max-width: 767px), (max-height: 599px)", $(".omdome"), null, function (e) { $("#kortet").before(e); });

  /* ---------- 8. Vyer och rutor ---------- */
  history.scrollRestoration = "manual";                                  // annars öppnas tacket där kunden stod när rutan stängs

  /* PROTOTYP: inget lämnar sidan. I skarp drift byts funktionen mot ett anrop till CRM:et.
     Den ska bara lösas när servern har svarat ja, för först då visar sidan "har fått din fråga" och "accepterad".
     id: bekrafta, fraga, avboj, behall, angra. data: allt kunden såg när hen tryckte. */
  function skicka(id, data) { return Promise.resolve(data); }
  function underlag(mer) {
    var r = O.rakna(), tillval = {};
    r.rader.forEach(function (x) { if (O.antal(x.id)) tillval[x.id] = x.antal; });
    return Object.assign({ offertnr: D.offertnr, modell: m.id, antal: r.n, tillval: tillval, elavtal: r.elavtal, attBetala: r.attBetala }, mer);
  }
  var INTE = "Det gick inte att skicka. Ring 010-265\u00a079\u00a079, så hjälper vi dig.";
  function dag(d) { return d.toLocaleDateString("sv-SE", { day: "numeric", month: "long" }); }

  function vy(v, fokus) {
    if (!O.max && v !== "tack" && v !== "angrad") v = "fullt";
    rot.dataset.vy = v;
    if (fokus) {
      scrollTo({ top: 0, behavior: "instant" });
      var h = $('[data-vy-bara="' + v + '"] h1');
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    }
    listen();
  }

  /* Dubbeltryck. Det andra trycket får varken svara i en ruta som just öppnats eller träffa sidan bakom en som just stängts. */
  var oppnad = 0, stangd = -400;
  document.addEventListener("click", function (e) {
    if (e.detail && performance.now() - stangd < 400) { e.preventDefault(); e.stopPropagation(); }      // detail är 0 för tangentbord
  }, true);
  function oppna(id) {
    if (id === "bekrafta" && lage === "torn") return fraga("Jag vill ha pris på " + antal(O.rakna().n) + ".");
    var d = $("#" + id);
    d.showModal(); d.scrollTop = 0; oppnad = performance.now();
    history.pushState({ ruta: id }, "");                                  // bakåt stänger rutan i stället för att lämna offerten
  }
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (performance.now() - oppnad < 400) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.target === d || e.target.closest("[data-stang]")) d.close();
    }, true);
    d.addEventListener("close", function () { stangd = performance.now(); if (history.state && history.state.ruta) history.back(); });
  });
  addEventListener("popstate", function () { $$("dialog[open]").forEach(function (d) { d.close(); }); });

  $$("[data-acceptera]").forEach(function (b) { b.addEventListener("click", function () { oppna("bekrafta"); }); });
  $$("[data-ruta]").forEach(function (b) {
    var id = b.getAttribute("data-ruta");
    b.addEventListener("click", function () { if (id === "fraga") fraga(""); else oppna(id); });
  });

  /* Ett svar: skicka, spara, stäng rutan och byt vy. */
  function svara(id, nytt, felplats, mer) {
    return skicka(id, underlag(mer)).then(function () {
      O.svar(nytt); $("#" + id).close(); vy(nytt.split(" ")[0], true);
    }, function () { felplats.textContent = INTE; });
  }
  $("#ja").addEventListener("click", function () { if (lage !== "torn") svara("bekrafta", "tack", $("#bekraftaSvar")); });

  /* Nej. Den som bara vill vänta får veta att det inte behövs något svar. */
  $("#avboj form").addEventListener("change", function (e) {
    var vanta = e.target.value === "vanta";
    $("#vantaText").textContent = vanta ? "Då behöver du inte avböja. Offerten gäller till och med " + D.exempel.giltig_till + "." : "";
    $("#behall").hidden = !vanta;
  });
  $("#behall").addEventListener("click", function () { skicka("behall", underlag({ skal: "vanta" })); $("#avboj").close(); });
  $("#avboj form").addEventListener("submit", function (e) {
    e.preventDefault();
    var skal = $('[name="skal"]:checked');
    svara("avboj", "avbojd", $("#avbojSvar"), { skal: skal ? skal.value : null });
  });
  $("#visaOfferten").addEventListener("click", function () { rot.dataset.last = ""; vy("offert", true); });     // går att läsa, inte acceptera

  /* Ångra. Tiden sparas ihop med svaret, så att kvittensen är densamma efter en omladdning. */
  function kvittens(ms) {
    var d = new Date(+ms || Date.now());
    satt("mottaget", dag(d) + " " + d.getFullYear() + " klockan " + d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }).replace(":", "."));
  }
  $("#angra form").addEventListener("submit", function (e) {
    e.preventDefault();
    var nu = Date.now(); kvittens(nu);
    svara("angra", "angrad " + nu, $("#angraSvar"));
  });

  /* Frågan. Rutan byter innehåll när den är skickad, och en rad under Acceptera visar att den gick iväg. */
  function fraga(text) {
    $("#fraga form").hidden = false; $("#fragaKlar").hidden = true; $("#fragaSvar").textContent = "";
    var t = $("#fragaText");
    if (text || /^Jag vill ha pris på \d+ modul(er)?\.$/.test(t.value)) t.value = text;                          // det kunden själv skrivit rörs inte
    oppna("fraga"); t.setSelectionRange(t.value.length, t.value.length);
  }
  $("#fraga form").addEventListener("submit", function (e) {
    e.preventDefault();
    var t = $("#fragaText"), ut = $("#fragaSvar");
    if (!t.value.trim()) { ut.textContent = "Skriv din fråga först."; t.focus(); return; }
    skicka("fraga", underlag({ text: t.value.trim() })).then(function () {
      t.value = "";
      $("#fraga form").hidden = true; $("#fragaKlar").hidden = false; $("#fragaKlar h2").focus();
      satt("skickad", "Din fråga är skickad " + dag(new Date()) + ".");
    }, function () { ut.textContent = INTE; });
  });

  /* "Kopierad" skrivs bara när det är sant. Annars visas länken, så att den går att kopiera för hand. */
  function kopiera(adress, ut) {
    var p = navigator.clipboard ? navigator.clipboard.writeText(adress) : Promise.reject();
    return p.then(function () { ut.textContent = "Länken är kopierad."; }, function () { ut.textContent = "Kopiera länken: " + adress; });
  }
  $$("[data-dela]").forEach(function (b) {
    b.addEventListener("click", function () {
      var adress = O.lank(), ut = $("[data-delasvar]", b.closest(".kop, .tank"));
      if (!navigator.share) return kopiera(adress, ut);
      navigator.share({ title: "Offert från Ampy", url: adress }).catch(function (f) { if (f.name !== "AbortError") kopiera(adress, ut); });
    });
  });
  $("#tipsa").hidden = !D.inbjudan;                                       // [GAP] kundens egen inbjudningslänk finns inte i data än
  $("#tipsa").addEventListener("click", function () { kopiera(D.inbjudan, $("#tipsaSvar")); });

  /* ---------- 9. Listen syns bara när ingen riktig Acceptera syns, och aldrig över slutfotot eller foten ---------- */
  var list = $("#list"), knappar = new Set(), slut = new Set();
  function listen() {
    var bort = rot.dataset.vy !== "offert" || "last" in rot.dataset || knappar.size + slut.size > 0;
    list.classList.toggle("ar-borta", bort); list.inert = bort;
  }
  function vakta(mangd, andel, delar) {
    var vakt = new IntersectionObserver(function (poster) {
      poster.forEach(function (p) { if (p.isIntersecting) mangd.add(p.target); else mangd.delete(p.target); });
      listen();
    }, { threshold: andel });
    delar.forEach(function (d) { vakt.observe(d); });
  }
  vakta(knappar, .6, $$("main [data-acceptera]"));
  vakta(slut, 0, [$(".slutfoto img"), $(".fot")]);

  /* ?vy= i adressen går före det sparade svaret. */
  var onskad = (new URLSearchParams(location.search).get("vy") || O.svar() || "").split(" ");
  kvittens(onskad[1]);
  vy(["tack", "avbojd", "angrad"].indexOf(onskad[0]) < 0 ? "offert" : onskad[0]);
  rot.setAttribute("data-klar", "");
})();
