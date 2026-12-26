
(function (R) {
  "use strict";
  R.utokning = function (D, val) {
    val = val || {};
    var steg = D.steg.filter(function (s) { return s.id === "moduler"; })[0], modul = D.modul, torn = D.torn, ord = D.ord, valda = val.tjanster || {}, k;
    function avdraget(brutto) { return Math.min(Math.floor(brutto / 2), D.pott); }
    function netto(brutto) { return brutto - avdraget(brutto); }
    function kwh(antal) { return Math.round(antal * modul.kwh * 100) / 100; }
    function text(tal) { return String(tal).replace(".", ","); }
    var har = +(val.harModuler === undefined ? D.harModuler : val.harModuler);
    var slut = !!torn.system && har === torn.system; if (slut) har = torn.mest;
    har = har % 1 === 0 && har >= torn.minst && har <= torn.mest ? har : null;
    var mest = slut ? 0 : har && !torn.utbygg ? Math.min(steg.max, torn.mest - har) : steg.max;
    var n = Math.max(1, Math.min(steg.max, Math.round(+val.moduler) || steg.forval));
    var ryms = har ? har + n <= torn.mest : null;
    var lage = !har ? "okant" : !mest ? "fullt" : ryms ? "ryms" : torn.utbygg ? "torn" : "gar-inte";
    var modulBrutto = n * modul.brutto, gron = modulBrutto, rot = 0, harRot = false;
    var rader = [{ id: "moduler", namn: D.produkt.namn + ", +" + n + (n === 1 ? " modul" : " moduler") + " (+" + text(kwh(n)) + " kWh)",
      antal: 1, pris: netto(modulBrutto), avdrag: "gt" }];
    D.tjanster.forEach(function (t) {
      var v = valda[t.id], antal = 1, vara = t, namn = t.namn;
      if (!v) return;
      if (t.varianter) {
        vara = t.varianter.filter(function (x) { return x.id === v; })[0];
        if (!vara) return;
        namn = vara.radnamn;
      } else {
        antal = Math.min(t.max, Math.floor(+v) || 0);
        if (antal < 1) return;
      }
      if (t.avdrag === "rot") { rot += antal * vara.pris; harRot = true; } else gron += antal * vara.brutto;
      rader.push({ id: "tjanster." + t.id, namn: namn, antal: antal, avdrag: t.avdrag,
        pris: t.avdrag === "rot" ? antal * vara.pris : netto(antal * vara.brutto) });
    });
    var total = netto(gron) + rot, summa = rader.reduce(function (s, x) { return s + x.pris; }, 0);
    var takBiter = avdraget(gron) < Math.floor(gron / 2);
    if (total > summa) rader.push({ id: "tak", namn: ord.utanAvdrag, antal: 1, pris: total - summa, avdrag: null });
    var las = {};
    for (k = mest + 1; k <= steg.max; k++) las["moduler." + k] = ord.inteRum;
    var staplar = [];
    for (k = 1; har && k <= Math.max(torn.mest, har + n); k++) staplar.push(k <= har ? "gammal" : k > har + n ? "ledig" : k > torn.mest ? "over" : "ny");
    var over20 = kwh((har || torn.minst) + n) > D.brandgransKwh ? "ja" : har ? "nej" : "kanske";
    var kan = { torn: !ryms, bas: !har || har + n > torn.forstarktOver, over20: over20 !== "nej" };
    function gallande(lista, nar) { return lista.filter(function (_, i) { return !nar[i] || kan[nar[i]]; }); }
    return {
      total: total,
      brutto: harRot ? null : gron,
      bruttoNamn: ord.brutto,
      avdrag: [{ id: "gt", namn: takBiter ? ord.avdragTak : ord.avdrag, belopp: avdraget(gron) }],
      rader: rader,
      las: las,
      takBiter: takBiter,
      not: avdraget(gron) > 50000 ? ord.personer : null,
      prisnot: harRot ? ord.prisnotRot : ord.prisnot,
      foreGronTeknik: gron + rot,
      harRot: harRot,
      tvaPersoner: avdraget(gron) > 50000,
      moduler: n, maxModuler: mest, kwh: kwh(n), perkwh: Math.floor(netto(modulBrutto) / (n * modul.kwh) + 0.5),
      harModuler: har, blirModuler: har && har + n, harKwh: har && kwh(har), blirKwh: har && kwh(har + n),
      lage: lage,
      kanAccepteras: lage === "okant" || lage === "ryms",
      staplar: staplar,
      over20: over20,
      ingar: [D.ingar[0] + ", " + n + " st à " + text(modul.kwh) + " kWh"].concat(D.ingar.slice(1)),
      tillkomma: gallande(D.tillkomma, D.tillkommaNar),
      veta: gallande(D.braAttVeta.punkter, D.braAttVeta.nar)
    };
  };
})(globalThis.Rakna = globalThis.Rakna || {});
(function () {
  "use strict";
  var rot = document.documentElement, kalla = document.getElementById("offert"), D;
  try { D = JSON.parse(kalla.textContent); } catch (_) {}
  var rakna = D && window.Rakna && window.Rakna[D.familj];
  if (!rakna) { rot.setAttribute("data-fel", ""); return; }
  if (!window.HTMLDialogElement) return;
  function $(s, e) { return (e || document).querySelector(s); }
  function $$(s, e) { return [].slice.call((e || document).querySelectorAll(s)); }
  function tal(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); }
  function kr(n) { return tal(n) + "\u00a0kr"; }
  function minus(n) { return "\u2212" + kr(n); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/(\d) (kWh|kW|kr|st|m|meter|mm|A)\b/g, "$1\u00a0$2"); }
  function kopia(x) { return JSON.parse(JSON.stringify(x)); }
  var steg = {}, q = new URLSearchParams(location.search), nyckel = "offert3-" + D.offertnr + "-" + D.id;
  D.steg.forEach(function (s) { steg[s.id] = s; if (s.typ === "antal") s.typ = "ett"; });
  if (D.tjanster && D.tjanster.length) steg.tjanster = { id: "tjanster", typ: "flera", val: D.tjanster };
  function forval() {
    var v = { elavtal: false };
    Object.keys(steg).forEach(function (k) { var s = steg[k]; v[k] = s.typ === "ett" ? String(s.forval != null ? s.forval : s.val[0].id) : kopia(s.forval || {}); });
    return v;
  }
  function finns(s, id) { return s.val.filter(function (x) { return String(x.id) === String(id); })[0]; }
  function rena(x, n) {
    if (x.varianter) { if (!n || n === "0") return 0; var y = x.varianter.filter(function (z) { return z.id === n; })[0]; return y ? y.id : +n === 1 ? x.varianter[0].id : 0; }
    return Math.max(0, Math.min(x.max || 1, Math.floor(+n) || 0));
  }
  function giltig(v) {
    var ut = forval(); ut.elavtal = !!v.elavtal;
    Object.keys(steg).forEach(function (k) {
      var s = steg[k]; if (v[k] == null) return;
      if (s.typ === "ett") { if (finns(s, v[k])) ut[k] = String(v[k]); return; }
      ut[k] = {}; var ig = {}; Object.keys(v[k]).forEach(function (id) {
        var x = finns(s, id), n = x && rena(x, v[k][id]); if (!n) return;
        if (x.grupp) { delete ut[k][ig[x.grupp]]; ig[x.grupp] = id; }
        ut[k][id] = n;
      });
    });
    return ut;
  }
  function lasLank(s) {
    var v = {}; s.split(",").forEach(function (x) {
      var d = x.split(":"), p = d[0].split("."), t = steg.hasOwnProperty(p[0]) && steg[p[0]];
      if (p[0] === "elavtal") v.elavtal = d[1] === "1";
      else if (t && t.typ === "ett" && !p[1]) v[p[0]] = d[1];
      else if (t && t.typ !== "ett" && p[1]) (v[p[0]] = v[p[0]] || {})[p[1]] = d[1];
    });
    return v;
  }
  function skrivLank() {
    var ut = []; Object.keys(steg).forEach(function (k) { if (steg[k].typ === "ett") ut.push(k + ":" + val[k]); else Object.keys(val[k]).forEach(function (id) { ut.push(k + "." + id + ":" + val[k][id]); }); });
    if (val.elavtal) ut.push("elavtal:1"); return ut.join(",");
  }
  var spar = {}; try { spar = JSON.parse(localStorage.getItem(nyckel)) || {}; } catch (_) {}
  var lank = q.get("val") || q.get("v") || "", settLank = [].concat(spar.lankar || []), minns = !!spar.val && (!lank || settLank.indexOf(lank) >= 0);
  var val = giltig(minns ? spar.val : lank ? lasLank(lank) : {});
  function minne(x) { var ut = {}; if (minns && x) Object.keys(x).forEach(function (k) { var p = k.split("."); if (steg.hasOwnProperty(p[0]) && steg[p[0]].typ !== "ett" && finns(steg[p[0]], p[1])) ut[k] = x[k]; }); return ut; }
  var r, lyss = [], undan = minne(spar.undan), innan = minne(spar.innan), iPaketet = minne(spar.iPaketet);
  function berakna() {
    r = rakna(kopia(D), kopia(val)); r.las = r.las || {}; r.avdrag = r.avdrag || [];
    var om = false;
    Object.keys(r.las).forEach(function (k) { var p = k.split("."); if (steg[p[0]] && steg[p[0]].typ !== "ett" && val[p[0]][p[1]]) { undan[k] = val[p[0]][p[1]]; delete val[p[0]][p[1]]; om = true; } });
    Object.keys(undan).forEach(function (k) {
      if (r.las[k]) return; var p = k.split("."), s = steg[p[0]], x = finns(s, p[1]), v = undan[k]; delete undan[k];
      if (!x || val[p[0]][p[1]] || (x.grupp && s.val.some(function (y) { return y.grupp === x.grupp && val[p[0]][y.id]; }))) return;
      val[p[0]][p[1]] = v; om = true;
    });
    if (om) return berakna();
    r.undan = Object.keys(undan);
    r.rabatt = D.greenely ? D.greenely.rabatt : 0;
    r.elavtal = val.elavtal && r.rabatt > 0;
    r.attBetala = r.total - (r.elavtal ? r.rabatt : 0);
    r.medElavtal = r.total - r.rabatt; r.utanElavtal = r.total;
    r.avdragSumma = r.avdrag.reduce(function (a, x) { return a + x.belopp; }, 0);
    r.gronTeknik = r.avdrag.reduce(function (a, x) { return a + (x.id === "gt" ? x.belopp : 0); }, 0);
    if (r.intresse && r.intresse.length) { var vem = D.saljare && D.saljare.fornamn; r.hor = (vem || "Vi") + " räknar på ett solcellsbatteri till dig."; }
    if (r.not) r.not = r.not.replace(/^Räknat på /, "Avdrag för ");
    r.enPerson = null;
    if (r.not && r.gronTeknik > 50000) {
      var ensam = kopia(D), en = kopia(val); if (steg.personer) en.personer = String(steg.personer.val[0].id); else ensam.pott = 50000;
      en = rakna(ensam, en).total - (r.elavtal ? r.rabatt : 0); if (en > r.attBetala) r.enPerson = en;
    }
    if (D.tjanster && D.tjanster.length) {
      var med = function (andra) { var v = kopia(val); andra(v.tjanster); return rakna(kopia(D), v).total; };
      r.tjansterSumma = r.total - med(function (t) { Object.keys(t).forEach(function (k) { delete t[k]; }); });
      if (D.pott || steg.personer) { r.priser = r.priser || {}; D.tjanster.forEach(function (t) {
        if (!t.varianter || (t.avdrag || t.varianter[0].avdrag) !== "gt") return; var bas = med(function (x) { delete x[t.id]; });
        t.varianter.forEach(function (v) { r.priser["tjanster." + t.id + "." + v.id] = med(function (x) { x[t.id] = v.id; }) - bas; });
      }); }
    }
    return r;
  }
  function stammer(villkor) {
    return villkor.split("|").some(function (grupp) {
      return grupp.trim().split(/\s+/).every(function (x) {
        var inte = x[0] === "!"; if (inte) x = x.slice(1);
        var d = x.split("="), p = d[0].split("."), v = d[0] === "elavtal" ? r.elavtal : p[1] && steg[p[0]] ? (val[p[0]] || {})[p[1]] : steg[p[0]] ? val[p[0]] : r[p[0]];
        var ja = d.length > 1 ? String(v) === d[1] : !!v && v !== "0"; return inte ? !ja : ja;
      });
    });
  }
  function slaUpp(s) {
    if (s.indexOf("valt.") === 0) { var p = s.split("."), x = finns(steg[p[1]], val[p[1]]); return x ? x[p[2] || "namn"] : ""; }
    return s.split(".").reduce(function (a, k) { return a == null ? a : a[k]; }, r);
  }
  var KRONOR = /^(enPerson|attBetala|total|brutto|avdragSumma|gronTeknik|rabatt|medElavtal|utanElavtal|perkwh)$|pris$|brutto$|belopp$/;
  function rad(a, b, klass) { return '<div class="kvitto__rad' + (klass ? " " + klass : "") + '"><dt>' + a + "</dt><dd>" + b + "</dd></div>"; }
  function kvitto(sort) {
    var ut = r.rader.map(function (x) { return rad(esc(x.namn) + (x.antal > 1 ? ", " + x.antal + " st" : ""), x.pris === 0 ? "Ingår" : x.pris < 0 ? minus(-x.pris) : kr(x.pris), x.klass); }).join("");
    var t = steg.tid && finns(steg.tid, val.tid); if (t && !t.pris) ut += rad(esc(t.rad || t.namn + ", " + t.text), "Ingår");
    if (r.elavtal) ut += rad("Rabatt med elavtal", minus(r.rabatt));
    return ut + rad(D.exmoms ? "Pris exklusive moms" : "Ditt pris", kr(r.attBetala), "kvitto__tot") + (r.elavtal && sort !== "kort" ? rad("Utan signerat elavtal", kr(r.total), "kvitto__utan") : "");
  }
  function fyll() {
    var hade = document.activeElement; if (hade && !(hade !== document.body && hade.matches(":focus-visible"))) hade = null;
    $$("input[type=radio]").forEach(function (e) { if (steg[e.name] && steg[e.name].typ === "ett") { e.checked = String(val[e.name]) === e.value; var l = r.las[e.name + "." + e.value]; e.disabled = !!l; } });
    $$("[data-lagg]").forEach(function (e) {
      var k = e.getAttribute("data-lagg").split("."), n = (val[k[0]] || {})[k[1]] || 0, l = r.las[k[0] + "." + k[1]];
      e.setAttribute("aria-pressed", (k[2] ? n === k[2] : !!n) ? "true" : "false"); e.disabled = !!l;
    });
    $$("[data-rad]").forEach(function (e) {
      var k = e.getAttribute("data-rad").split("."), l = r.las[k.join(".")], n = steg[k[0]].typ === "ett" ? +(String(val[k[0]]) === k[1]) : val[k[0]][k[1]] || 0;
      e.toggleAttribute("data-vald", !!n); e.toggleAttribute("data-last", !!l); e.style.setProperty("--n", n);
      var t = $("[data-lastext]", e); if (t) t.textContent = l || "";
    });
    $$("[data-antal]").forEach(function (e) { var k = e.getAttribute("data-antal").split("."); e.textContent = (val[k[0]] || {})[k[1]] || 0; });
    $$("[data-fler],[data-farre]").forEach(function (e) {
      var upp = e.hasAttribute("data-fler"), k = (e.getAttribute("data-fler") || e.getAttribute("data-farre")).split("."), s = steg[k[0]];
      if (s.typ === "ett") { var i = s.val.map(function (x) { return String(x.id); }).indexOf(String(val[k[0]])), m = i + (upp ? 1 : -1); e.disabled = m < 0 || m >= s.val.length || !!r.las[k[0] + "." + s.val[m].id]; }
      else { var n = val[k[0]][k[1]] || 0; if (typeof n === "string") n = 1; e.disabled = upp ? n >= Math.min(finns(s, k[1]).max || 1, (r.mest || {})[k.join(".")] || Infinity) : n <= 0; }
    });
    $$("[data-prisfor]").forEach(function (e) { var k = e.getAttribute("data-prisfor"), p = r.priser && r.priser[k]; if (p != null) satt(e, e.getAttribute("data-form") === "tal" ? tal(p) : (e.getAttribute("data-form") === "plus" ? (p < 0 ? "\u2212" : "+") + kr(Math.abs(p)) : kr(p))); });
    $$("[data-ut]").forEach(function (e) {
      var n = e.getAttribute("data-ut"), v = slaUpp(n); if (v == null) v = "";
      if (typeof v === "number") v = e.getAttribute("data-form") === "tal" ? tal(v) : e.getAttribute("data-form") === "minus" ? minus(v) : KRONOR.test(n) ? kr(v) : String(v).replace(".", ",");
      satt(e, v);
    });
    $$("[data-om]").forEach(function (e) { e.hidden = !stammer(e.getAttribute("data-om")); });
    $$("[data-omej]").forEach(function (e) { e.hidden = stammer(e.getAttribute("data-omej")); });
    $$("[data-kvitto]").forEach(function (e) { var h = kvitto(e.getAttribute("data-kvitto")); if (e.innerHTML !== h) e.innerHTML = h; });
    Object.keys(steg).forEach(function (k) { if (steg[k].typ === "ett") rot.setAttribute("data-v-" + k, val[k]); else rot.setAttribute("data-v-" + k, Object.keys(val[k]).join(" ")); });
    rot.toggleAttribute("data-elavtal", r.elavtal);
    if (hade && (hade.disabled || !hade.getClientRects().length || getComputedStyle(hade).visibility === "hidden")) {
      var ram = hade.closest("[data-rad],.stegare,li,fieldset"), nasta = ram && $$("button,input", ram).filter(function (x) { return x !== hade && !x.disabled && x.getClientRects().length && getComputedStyle(x).visibility !== "hidden"; })[0];
      if (nasta) nasta.focus({ preventScroll: true });
    }
  }
  function satt(e, t) { if (e.textContent !== String(t)) e.textContent = t; }
  var rost, klocka;
  function ut(orsak) {
    berakna(); fyll();
    if (orsak) try { if (lank && settLank.indexOf(lank) < 0) settLank.push(lank); localStorage.setItem(nyckel, JSON.stringify({ lankar: settLank, val: val, undan: undan, innan: innan, iPaketet: iPaketet })); } catch (_) {}
    lyss.forEach(function (f) { f(r, orsak); });
    if (orsak && rost) { clearTimeout(klocka); klocka = setTimeout(function () { rost.textContent = "Ditt pris är " + kr(r.attBetala) + (D.exmoms ? " exklusive moms." : "."); }, 500); }
  }
  function sattVal(s, id) {
    if (!steg[s] || !finns(steg[s], id) || r.las[s + "." + id] || String(val[s]) === String(id)) return;
    var bar = r.ingarNu || {}, forr = kopia(val), nu; val[s] = String(id); berakna(); nu = r.ingarNu || {};
    Object.keys(nu).forEach(function (k) { if (!(k in bar)) { var p = k.split("."); innan[k] = (forr[p[0]] || {})[p[1]] || 0; if (!innan[k] && iPaketet[k]) val[p[0]][p[1]] = iPaketet[k]; } });
    Object.keys(bar).forEach(function (k) { if (k in nu) return; var p = k.split("."); iPaketet[k] = val[p[0]][p[1]] || 0; if (innan[k]) val[p[0]][p[1]] = innan[k]; else delete val[p[0]][p[1]]; delete innan[k]; });
    ut(s);
  }
  function antal(s, id, n) {
    if (n === undefined) return (val[s] || {})[id] || 0;
    var x = finns(steg[s], id), k = s + "." + id; if (!x) return;
    if (r.las[k]) { if (!n && undan[k]) { delete undan[k]; ut(s); } return; }
    n = rena(x, n);
    if (n && x.grupp) steg[s].val.forEach(function (y) { if (y.grupp === x.grupp) delete val[s][y.id]; });
    if (n) val[s][id] = n; else delete val[s][id]; ut(s);
  }
  function still(t, gor) { var y = t.getBoundingClientRect().top; gor(); var d = t.getClientRects().length ? t.getBoundingClientRect().top - y : 0; if (Math.abs(d) > 1 && !t.closest("dialog")) scrollBy({ top: d, behavior: "instant" }); }
  document.addEventListener("change", function (e) { var t = e.target; if (t.type === "radio" && steg[t.name]) still(t, function () { sattVal(t.name, t.value); }); });
  document.addEventListener("click", function (e) { var t = e.target.closest("[data-lagg],[data-fler],[data-farre]"); if (t && !t.disabled) still(t, function () { tryck(t); }); });
  function tryck(t) {
    var k = (t.getAttribute("data-lagg") || t.getAttribute("data-fler") || t.getAttribute("data-farre")).split("."), s = steg[k[0]], upp = t.hasAttribute("data-fler");
    if (t.hasAttribute("data-lagg")) { var nu = antal(k[0], k[1]), vill = k[2] || 1; return antal(k[0], k[1], k[2] ? (nu === k[2] ? 0 : k[2]) : nu ? 0 : vill); }
    if (s.typ === "ett") { var i = s.val.map(function (x) { return String(x.id); }).indexOf(String(val[k[0]])); var m = s.val[i + (upp ? 1 : -1)]; if (m) sattVal(k[0], m.id); return; }
    var harNu = antal(k[0], k[1]); if (typeof harNu === "string") return antal(k[0], k[1], upp ? harNu : 0);
    antal(k[0], k[1], harNu + (upp ? 1 : -1));
  }
  history.scrollRestoration = "manual";
  function skicka(id, data) { return Promise.resolve(data); }
  var bilagor = [];
  function underlag(mer) { return Object.assign({ offertnr: D.offertnr, id: D.id, val: kopia(val), attBetala: r.attBetala }, bilagor.length ? { bilagor: bilagor } : null, mer); }
  var RING = "Ring " + (D.saljare && D.saljare.tel || "010-265 79 79").replace(/ /g, "\u00a0") + ", så hjälper vi dig.";
  function vy(v, fokus) {
    rot.dataset.vy = v; if (v === "tack" || v === "avbojd" || v === "angrad") rot.setAttribute("data-svarat", "");
    if (fokus) { scrollTo({ top: 0, behavior: "instant" }); var h = $('[data-vy-bara~="' + v + '"] h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    listen(); lyss.forEach(function (f) { f(r, "vy"); });
  }
  var egetSteg = 0, stegTid, oppnad = 0, stangd = -400;
  document.addEventListener("click", function (e) { if (e.detail && performance.now() - stangd < 400) { e.preventDefault(); e.stopPropagation(); } }, true);
  function oppna(id) { var d = document.getElementById("ruta-" + id); if (!d || d.open) return; d.showModal(); d.scrollTop = 0; oppnad = performance.now(); history.pushState({ ruta: id }, ""); }
  function stang(id) { var d = document.getElementById("ruta-" + id); if (d && d.open) d.close(); }
  function utanfor(d, x, y) { var k = d.getBoundingClientRect(); return x < k.left || x > k.right || y < k.top || y > k.bottom; }
  function starta() {
    rost = document.createElement("p"); rost.className = "dold"; rost.setAttribute("role", "status"); document.body.appendChild(rost);
    $$("dialog").forEach(function (d) {
      d.addEventListener("click", function (e) {
        if ((e.detail && performance.now() - oppnad < 600) || (pagar && e.target.closest("[data-stang]"))) { e.preventDefault(); e.stopPropagation(); return; }
        if (!pagar && ((e.target === d && e.detail && utanfor(d, e.clientX, e.clientY)) || e.target.closest("[data-stang]"))) d.close();
      }, true);
      d.addEventListener("cancel", function (e) { if (pagar) e.preventDefault(); });
      d.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.repeat) e.preventDefault(); }, true);
      d.addEventListener("touchmove", function (e) { var t = e.touches[0], a = document.activeElement; if (e.touches.length > 1 || (a && a.tagName === "TEXTAREA")) return; if (d.scrollHeight <= d.clientHeight || utanfor(d, t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
      d.addEventListener("close", function () { stangd = performance.now(); if (history.state && history.state.ruta) { egetSteg++; clearTimeout(stegTid); stegTid = setTimeout(function () { egetSteg = 0; }, 3000); history.back(); } });
    });
    addEventListener("popstate", function () { if (egetSteg) {
      if (!--egetSteg) clearTimeout(stegTid); var o = $("dialog[open]"); if (o && !(history.state && history.state.ruta)) history.pushState({ ruta: o.id.replace("ruta-", "") }, ""); return; }
      $$("dialog[open]").forEach(function (d) { d.close(); }); });
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-acceptera],[data-ruta],[data-dela],[data-vy-till],[data-svar]"); if (!t) return;
      if (t.hasAttribute("data-acceptera")) return oppna("acceptera");
      if (t.hasAttribute("data-ruta")) return oppna(t.getAttribute("data-ruta"));
      if (t.hasAttribute("data-dela")) return dela(t);
      if (t.hasAttribute("data-vy-till")) return vy(t.getAttribute("data-vy-till"), true);
      if (t.getAttribute("data-svar") === "ja") svara("acceptera", null, landa("acceptera", "tack"));
    });
    $$("dialog form").forEach(function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault(); var id = f.closest("dialog").id.replace("ruta-", ""), falt = {}; new FormData(f).forEach(function (v, k) { falt[k] = v; });
        if (id === "avboj") svara(id, falt, landa(id, "avbojd"));
        else if (id === "angra") svara(id, falt, landa(id, "angrad"));
        else if (id === "fraga") {
          var t = $("textarea", f), svar = $("[data-svarsrad]", f);
          var tom = !t.value.trim(); t.setAttribute("aria-invalid", String(tom)); if (tom) { svar.textContent = "Skriv din fråga först."; t.focus(); return; }
          svara(id, falt, function () { t.value = ""; f.hidden = true; var k = $("[data-klar]", f.parentNode); k.hidden = false; $("h2", k).focus(); rot.setAttribute("data-fragat", ""); });
        }
      });
    });
    $("#ruta-fraga") && $("#ruta-fraga").addEventListener("close", function () { var f = $("form", this), k = $("[data-klar]", this); f.hidden = false; k.hidden = true; $("[data-svarsrad]", f).textContent = ""; });
    var delar = $$(".steg"); if (delar.length && "IntersectionObserver" in window) {
      var vag = function () { var mitt = innerHeight * .45, nu = -1; delar.forEach(function (s, i) { if (s.getBoundingClientRect().top < mitt) nu = i; }); delar.forEach(function (s, i) { s.toggleAttribute("data-nu", i === nu); s.toggleAttribute("data-klart", i < nu); }); rot.setAttribute("data-steg", nu + 1); };
      addEventListener("scroll", vag, { passive: true }); addEventListener("resize", vag); vag();
    }
    var oppnade = [];
    addEventListener("beforeprint", function () { oppnade = $$("main details:not([open])"); oppnade.forEach(function (d) { d.open = true; }); });
    addEventListener("afterprint", function () { oppnade.forEach(function (d) { d.open = false; }); });
    vakta(synliga, .5, $$("main [data-acceptera]")); vakta(slut, 0, $$("[data-listslut]"));
    $$("input[type=radio]:checked").forEach(function (e) { if (!e.defaultChecked && steg[e.name] && steg[e.name].typ === "ett") sattVal(e.name, e.value); });
    ut(); var o = q.get("vy"); visaTid(Date.now()); vy(["tack", "avbojd", "angrad"].indexOf(o) < 0 || !$('[data-vy-bara~="' + o + '"]') ? "offert" : o);
    rot.setAttribute("data-klar", "");
    if (history.state && history.state.ruta) history.replaceState(null, "");
    var plats = "plats-" + nyckel, nav = (performance.getEntriesByType("navigation") || [])[0];
    try { if (nav && nav.type !== "navigate" && rot.dataset.vy === "offert") scrollTo({ top: +sessionStorage.getItem(plats) || 0, behavior: "instant" }); } catch (_) {}
    addEventListener("pagehide", function () { try { sessionStorage.setItem(plats, rot.dataset.vy === "offert" ? Math.round(scrollY) : 0); } catch (_) {} });
    if (window.tidigt) { var t0 = window.tidigt; window.tidigt = null; t0.click(); }
  }
  var pagar = false;
  function svara(id, mer, sen) {
    if (pagar) return; pagar = true;
    var ruta = $("#ruta-" + id), rad = $("[data-svarsrad]", ruta), knapp = $(".knapp", ruta), landat = false; if (rad) rad.textContent = ""; if (knapp) knapp.setAttribute("aria-busy", "true");
    function slapp(text) { pagar = false; clearTimeout(tyst); if (knapp) knapp.removeAttribute("aria-busy"); if (rad) rad.textContent = text || ""; }
    var tyst = setTimeout(function () { slapp("Vi fick inget svar. " + RING); }, 10000);
    return skicka(id, underlag(mer)).then(function (s) { if (landat || rot.hasAttribute("data-svarat") && id === "acceptera") return; landat = true; slapp(); sen(s); }, function () { slapp("Det gick inte att skicka. " + RING); });
  }
  function landa(id, nytt) { return function (s) { visaTid(s && s.at || Date.now()); stang(id); vy(nytt, true); }; }
  function visaTid(ms) { var d = new Date(ms), t = d.toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" }); $$("[data-idag]").forEach(function (e) { e.textContent = t; }); $$("[data-klockan]").forEach(function (e) { e.textContent = d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" }).replace(":", "."); }); }
  function egenLank() { var u = new URL(location.href); u.searchParams.delete("vy"); u.searchParams.delete("v"); u.searchParams.set("val", skrivLank()); u.hash = ""; return u.href; }
  function dela(knapp) {
    var adress = knapp.getAttribute("data-dela") || egenLank(), vara = (r.produkt || D.produkt || D.jobb || {}).namn, kvar = knapp.kvar = knapp.kvar || knapp.innerHTML;
    function kopiera() { (navigator.clipboard ? navigator.clipboard.writeText(adress) : Promise.reject()).then(function () { knapp.textContent = rost.textContent = "Länken är kopierad"; clearTimeout(knapp.klocka); knapp.klocka = setTimeout(function () { knapp.innerHTML = kvar; rost.textContent = ""; }, 5000); }, function () { prompt("Kopiera länken:", adress); }); }
    if (navigator.share && matchMedia("(pointer: coarse)").matches) navigator.share({ title: knapp.getAttribute("data-dela-titel") || "Offert från Ampy" + (vara ? ": " + vara : ""), url: adress }).catch(function (f) { if (f.name !== "AbortError") kopiera(); }); else kopiera();
  }
  var synliga = new Set(), slut = new Set(), BRED = matchMedia("(min-width: 1100px)"), TVAR = matchMedia("(orientation: landscape) and (max-height: 480px)");
  function listen() {
    var l = $(".list"), forsta = $("main [data-acceptera]"); if (!l) return;
    var bort = rot.dataset.vy !== "offert" || rot.hasAttribute("data-svarat") || synliga.size + slut.size > 0 || !forsta || (forsta.getBoundingClientRect().bottom > 0 && !(TVAR.matches && forsta.getBoundingClientRect().top > innerHeight)) || (BRED.matches && $$("[data-listslut]").some(function (e) { return e.getBoundingClientRect().bottom < 0; }));
    l.toggleAttribute("data-borta", bort); l.inert = bort;
  }
  TVAR.addEventListener && TVAR.addEventListener("change", listen);
  function vakta(mangd, andel, delar) { var v = new IntersectionObserver(function (p) { p.forEach(function (x) { if (x.isIntersecting) mangd.add(x.target); else mangd.delete(x.target); }); listen(); }, { threshold: andel }); delar.forEach(function (d) { v.observe(d); }); }
  var vill = {}, syns = {};
  function visa(grupp, lager, ny) {
    vill[grupp] = ny;
    function byt() {
      if (vill[grupp] !== ny) return; var gammal = syns[grupp]; if (gammal && gammal === ny) return; syns[grupp] = ny;
      var vaxer = !gammal || lager.indexOf(ny) > lager.indexOf(gammal);
      lager.forEach(function (l) { if (l !== ny && l !== gammal) { l.setAttribute("data-av", ""); l.removeAttribute("data-kvar"); } });
      if (ny) { ny.toggleAttribute("data-direkt", !!gammal && !vaxer); ny.removeAttribute("data-av"); }
      if (gammal) { if (vaxer && ny) { gammal.setAttribute("data-kvar", ""); setTimeout(function () { gammal.removeAttribute("data-kvar"); }, 260); } gammal.setAttribute("data-av", ""); }
    }
    if (!ny || (ny.complete && ny.naturalWidth) || !ny.decode) byt(); else ny.decode().then(byt, byt);
  }
  try { berakna(); } catch (_) { rot.setAttribute("data-fel", ""); return; }
  window.Offert = { still: still, bilaga: function (fil) { bilagor = fil ? [fil] : []; }, D: D, lank: skrivLank, get val() { return val; }, get r() { return r; }, steg: steg, pa: function (f) { lyss.push(f); if (r) f(r); }, satt: sattVal, antal: antal,
    elavtal: function (ja) { ja = !!ja; if (ja !== val.elavtal) { val.elavtal = ja; ut("elavtal"); } }, kr: kr, tal: tal, minus: minus, esc: esc, vy: vy, oppna: oppna, stang: stang, dela: dela, visa: visa, $: $, $$: $$ };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", starta); else starta();
})();
(function () {
  "use strict";
  var O = window.Offert, rad = O && O.$("[data-kop-med]"); if (!rad) return;
  var jobb = O.D.jobb ? [O.D.jobb.namn].concat(O.D.jobb.rader || []).join(" ") : "";
  function gemen(s) { return /^(Plejd|Adax)/.test(s) ? s : s[0].toLowerCase() + s.slice(1); }
  function namn(t, n) {
    var v = (t.varianter || []).filter(function (x) { return x.id === n; })[0]; if (v) return gemen(v.kvitto || t.namn + ", " + v.namn);
    if (t.id === "spotlight") return n + (n > 1 ? " spotlights" : " spotlight") + (/spotlight/i.test(jobb) ? " till" : "");
    return gemen((t.rad || t.namn).replace(/, \d+ W$/, "")) + (n > 1 ? ", " + n + " st" : "");
  }
  O.pa(function () {
    var val = O.val.tjanster || {}, lagt = O.D.tjanster.filter(function (t) { return val[t.id] && !t.intresse; });
    var ord = lagt.length > 1 ? "Med " + lagt.length + " tillägg" : lagt[0] ? "Med " + namn(lagt[0], val[lagt[0].id]) : "";
    if (rad.textContent !== ord) rad.textContent = ord; rad.hidden = !ord;
  });
})();
(function () {
  if (!window.Offert) return;
  var O = window.Offert, rot = O.$(".fallor"); if (!rot) return;
  var ingar = O.$('[data-fallor="ingar"] ul', rot), kostnader = O.$$("[data-text]:not([data-om])", rot), summa = O.$(".fallor__summa", rot), tjanst = O.$("[data-fallor-tjanst]", rot);
  function ren(s) { return s.replace(/\u00a0/g, " "); }
  O.pa(function (r) {
    if (ingar && r.ingar) { var h = r.ingar.map(function (t) { return "<li>" + O.esc(t) + "</li>"; }).join(""); if (ingar.innerHTML !== h) ingar.innerHTML = h; }
    if (tjanst) { var h2 = (O.D.tjanster || []).map(function (t) { var v = (t.varianter || []).filter(function (x) { return x.id === O.val.tjanster[t.id]; })[0]; return v && v.ingar ? "<p>" + O.esc(v.kvitto || v.radnamn || v.rad || t.namn + ", " + v.namn) + '</p><ul class="bockar">' + v.ingar.map(function (x) { return "<li>" + O.esc(x) + "</li>"; }).join("") + "</ul>" : ""; }).join(""); if (tjanst.innerHTML !== h2) tjanst.innerHTML = h2; tjanst.className = h2 ? "fallor__del" : ""; }
    if (r.tillkomma) { var finns = r.tillkomma.map(ren); kostnader.forEach(function (li) { li.hidden = finns.indexOf(ren(li.getAttribute("data-text"))) < 0; }); }
    O.$$("[data-fallor-tak]", rot).forEach(function (e) {
      var t = O.D.tjanster.filter(function (x) { return x.id === e.getAttribute("data-fallor-tak"); })[0], mer = t.varianter.map(function (v) { return ((r.priser || {})["tjanster." + t.id + "." + v.id] || v.pris) / v.pris; });
      e.hidden = !mer.some(function (m) { return m > 1.001; }); e.textContent = mer.every(function (m) { return m > 1.999; }) ? "Avdraget är slut" : "Avdraget räcker inte till allt";
    });
    if (!summa) return;
    var kr = r.tjansterSumma || 0;
    var fragat = O.$$("[data-lagg^='tjanster.batteri'][aria-pressed='true']", rot).length;
    var t = kr ? "+" + O.kr(kr) : fragat ? "Batteri" : ""; if (summa.textContent !== t) summa.textContent = t;
  });
})();
(function () {
  "use strict";
  var O = window.Offert, k = document.querySelector(".greenely__knapp"), senast = 0; if (!O || !k) return;
  k.addEventListener("keydown", function (h) { if (h.repeat) h.preventDefault(); });
  k.addEventListener("click", function () {
    var nu = Date.now(); if (nu - senast < 350) return; senast = nu;
    O.still(k, function () { O.elavtal(!O.r.elavtal); });
  });
  O.pa(function (r) { k.setAttribute("aria-checked", r.elavtal ? "true" : "false"); });
})();
(function () {
  "use strict";
  var O = window.Offert; if (!O) return;
  var ordning = O.D.steg.map(function (s) { return s.id; }); if (ordning[0] === "tid") ordning.unshift("tjanster"); else ordning.push("tjanster");
  function plats(x) { return x.id === "tak" ? 99 : ordning.indexOf(x.id.split(".")[0]); }
  function valt(k) { var s = O.steg[k]; return s && s.val.filter(function (y) { return String(y.id) === String(O.val[k]); })[0]; }
  function tid(v) { return v.text ? v.namn + ", " + v.text : v.namn; }
  function plats2(v) { return "Montering " + v.namn.toLowerCase(); }
  function tidFran() { var e = O.$$("[data-tid-fran]").filter(function (x) { return !x.hidden; })[0]; return e && e.getAttribute("data-tid-fran"); }
  function jobbet(id) { var t = (O.D.tjanster || []).filter(function (x) { return "tjanster." + x.id === id; })[0], v = t && (t.varianter || []).filter(function (x) { return x.id === O.val.tjanster[t.id]; })[0]; return v && v.kvitto; }
  function utanTak(alla) {
    var tak = alla.filter(function (x) { return x.id === "tak"; })[0]; if (!tak) return alla;
    var rest = tak.pris, ut = alla.filter(function (x) { return x !== tak; }).map(function (x) { return { id: x.id, namn: x.namn, antal: x.antal, pris: x.pris, avdrag: x.avdrag }; });
    for (var i = ut.length - 1; i > 0 && rest; i--) if (ut[i].avdrag === "gt") { var mer = Math.min(rest, ut[i].pris); ut[i].pris += mer; rest -= mer; }
    ut[0].pris += rest; return ut;
  }
  function medByte(alla) {
    var s = O.steg.tillagg, bytt = s && s.val.filter(function (v) { return v.blir && O.antal("tillagg", v.id); })[0], minus = bytt && alla.filter(function (x) { return x.id === "tillagg." + bytt.id; })[0]; if (!minus) return alla;
    return alla.filter(function (x) { return x !== minus; }).map(function (x) { return x.id !== "paket" ? x : { id: x.id, namn: bytt.blir.namn + ", " + valt("paket").namn, antal: 1, pris: x.pris + minus.pris, avdrag: x.avdrag }; });
  }
  function rader() {
    var ut = medByte(utanTak(O.r.rader)).map(function (x) {
      var namn = x.namn.replace(/ \(\+[\d,]+ kWh\)$/, ""), v = valt(x.id);
      if (x.id === "tid") namn = tid(v);
      namn = jobbet(x.id) || namn;
      if (x.id === "placering") namn = plats2(v);
      if (x.id === "storlek" && O.D.familj === "batteri") namn = O.D.produkt.namn + ", " + v.namn;
      var delar = x.id === "storlek" && O.D.familj === "batteri" ? namn.match(/^(.*), (\d+ modul(?:er)?)$/) : null;
      return { id: x.id, namn: delar ? delar[1] : namn + (x.antal > 1 ? ", " + x.antal + " st" : ""), under: x.id === "tid" ? tidFran() : delar && delar[2], pris: x.pris };
    });
    var fri = { placering: plats2, tid: tid };
    Object.keys(fri).forEach(function (k) { var v = valt(k); if (v && !v.pris) ut.push({ id: k, namn: fri[k](v), under: k === "tid" && tidFran() }); });
    if (O.D.familj === "batteri" && O.$('input[name="plats"]') && !O.antal("tillagg", "voltguard")) ut.push({ id: "tillagg", namn: "Montering inomhus" });
    ut.sort(function (a, b) { return plats(a) - plats(b); });
    if (O.r.elavtal) ut.push({ id: "elavtal", namn: "Rabatt med elavtal", pris: -O.r.rabatt });
    return ut;
  }
  function kr(n) { return (n < 0 ? "\u2212" : "") + O.tal(Math.abs(n)) + '<span class="summering__kr">\u00a0kr</span>'; }
  function tidrad(x) { return x.id === "tid" ? " summering__tid" : ""; }
  function rad(klass, namn, belopp, under) { return '<div class="kvitto__rad' + klass + '"><dt>' + O.esc(namn) + (under ? '<span class="liten summering__antal">' + O.esc(under) + "</span>" : "") + "</dt><dd>" + belopp + "</dd></div>"; }
  O.pa(function () {
    var h = rader().map(function (x) { return x.pris == null ? rad(" summering__ingar" + tidrad(x), x.namn, "Ingår", x.under) : rad(tidrad(x), x.namn, kr(x.pris), x.under); }).join("") + rad(" kvitto__tot", "Ditt pris", kr(O.r.attBetala));
    O.$$(".summering__kvitto").forEach(function (dl) { dl.innerHTML = h; });
  });
  var omslag = O.$("main .scen"), ramar = O.$$(".summering__bild"), matt = {}; if (!omslag || !ramar.length) return;
  if (O.$(".lager, .torn img", omslag)) ramar.forEach(function (ram) { ram.hidden = false; });
  function kanter(b) {
    if (matt[b.src]) return matt[b.src];
    var n = 60, l = n, t = n, r = 0, u = 0, d = document.createElement("canvas"), c = d.getContext("2d"); d.width = d.height = n;
    try {
      c.drawImage(b, 0, 0, n, n); var p = c.getImageData(0, 0, n, n).data;
      for (var i = 0; i < n * n; i++) if (p[i * 4 + 3] > 60) { var x = i % n, y = i / n | 0; l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); u = Math.max(u, y + 1); }
    } catch (_) {}
    return matt[b.src] = r ? [l / n, t / n, r / n, u / n] : [0, 0, 1, 1];
  }
  function synlig(e) { return !e.hidden && !e.hasAttribute("data-av"); }
  function satt(e, varden) { Object.keys(varden).forEach(function (n) { e.style.setProperty("--" + n, varden[n].toFixed(4)); }); }
  function ny(src, klass) { var b = new Image(); b.src = src; b.alt = ""; b.className = klass; return b; }
  function spegla() {
    var tavla = O.$$(".scen__tavla", omslag).filter(synlig).pop(), T = tavla && tavla.getBoundingClientRect(); if (!T || !T.width) return;
    var l = 1, t = 1, r = 0, u = 0, foto = O.$(".scen__foto", tavla), delar = [], klar = true;
    O.$$(".lager", tavla).filter(synlig).concat(O.$$(".torn img[data-syns]", omslag)).forEach(function (b) {
      if (!b.naturalWidth) { klar = false; b.addEventListener("load", spegla, { once: true }); return; }
      var B = b.getBoundingClientRect(), k = kanter(b), w = B.width / T.width, h = B.height / T.height, x = (B.left - T.left) / T.width, y = (B.top - T.top) / T.height;
      l = Math.min(l, x + w * k[0]); r = Math.max(r, x + w * k[2]); t = Math.min(t, y + h * k[1]); u = Math.max(u, y + h * k[3]);
      var e = ny(b.src, "lager pa-vagg"); satt(e, { x: (x + w / 2) * 100, y: (y + h / 2) * 100, b: w * 100 }); delar.push(e);
    });
    if (!klar || r <= l || !foto) return;
    ramar.forEach(function (ram) {
      var k = document.createElement("div"); k.className = "scen__tavla"; k.appendChild(ny(foto.currentSrc || foto.src, "scen__foto"));
      delar.forEach(function (e) { k.appendChild(e.cloneNode()); }); satt(k, { fx: (l + r) / 2, fy: (t + u) / 2, pb: r - l, ph: u - t });
      ram.replaceChildren(k); ram.hidden = false;
    });
  }
  var vantar; function snart() { clearTimeout(vantar); vantar = setTimeout(spegla, 320); }
  snart(); new MutationObserver(snart).observe(omslag, { subtree: true, childList: true, attributes: true });
})();
(function () {
  "use strict";
  var rot = document.querySelector(".omdomen"), rad = rot && rot.querySelector(".omdomen__rad"); if (!rad) return;
  var pilar = [].slice.call(rot.querySelectorAll(".omdomen__pilar button")), status = rot.querySelector("[role=status]"), forst = [].slice.call(rad.children), bladdrat = false, lugn = matchMedia("(prefers-reduced-motion: reduce)");
  function kort() { return [].slice.call(rad.children); }
  function kant() { return rad.getBoundingClientRect().left + (parseFloat(getComputedStyle(rad).scrollPaddingLeft) || 0); }
  function x(k) { return k.getBoundingClientRect().left; }
  function synliga() {
    var hoger = Math.min(rad.getBoundingClientRect().right, document.documentElement.clientWidth), k = kort(), v = kant(), s = k.filter(function (e) { var r = e.getBoundingClientRect(); return r.left > v - 4 && r.right < hoger + 4; });
    return s.length ? s : [k.reduce(function (a, b) { return Math.abs(x(b) - v) < Math.abs(x(a) - v) ? b : a; })];
  }
  function stall() { var max = rad.scrollWidth - rad.clientWidth - 2; if (rad.scrollLeft > 2) bladdrat = true; pilar.forEach(function (p) { p.setAttribute("aria-disabled", String(p.dataset.omdomen < 0 ? rad.scrollLeft <= 2 : rad.scrollLeft >= max)); }); }
  function ga(steg) {
    var k = kort(), s = synliga(), v = kant(), mal;
    if (steg > 0) mal = k[Math.min(k.indexOf(s[s.length - 1]) + 1, k.length - 1)];
    else { var i = k.indexOf(s[0]), bredd = rad.clientWidth - 2 * (v - rad.getBoundingClientRect().left), j = Math.max(0, i - 1); while (j > 0 && k[i - 1].getBoundingClientRect().right - x(k[j - 1]) <= bredd + 1) j--; mal = k[j]; }
    bladdrat = true; rad.scrollBy({ left: x(mal) - v, behavior: lugn.matches ? "auto" : "smooth" });
    if (status) status.textContent = mal.querySelector("figcaption").textContent + ": " + mal.querySelector("blockquote").firstChild.textContent;
  }
  pilar.forEach(function (p) { p.addEventListener("click", function () { if (p.getAttribute("aria-disabled") !== "true") ga(+p.dataset.omdomen); }); });
  rad.addEventListener("keydown", function (e) { if (e.target === rad && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); ga(e.key === "ArrowRight" ? 1 : -1); } });
  var ram; rad.addEventListener("scroll", function () { cancelAnimationFrame(ram); ram = requestAnimationFrame(stall); }, { passive: true });
  addEventListener("resize", stall); stall();
  if (window.Offert && rad.querySelector("[data-liknar]")) window.Offert.pa(function () {
    if (bladdrat) return;
    var lik = forst.filter(function (f) { var v = (f.dataset.liknar || "").split("="); return v[1] && document.documentElement.getAttribute("data-v-" + v[0]) === v[1]; });
    var ny = lik.concat(forst.filter(function (f) { return lik.indexOf(f) < 0; }));
    if (ny[0] !== rad.children[0]) { rad.append.apply(rad, ny); rad.scrollLeft = 0; stall(); }
  });
})();
(function () {
  "use strict";
  document.querySelectorAll(".rekommendera").forEach(function (b) {
    var knapp = b.querySelector("[data-rekommendera]"), rad = b.querySelector("[data-rekommendera-lank]"), status = b.querySelector("[role=status]"), lank = knapp.getAttribute("data-rekommendera"), klockor = {};
    var delar = !!navigator.share && matchMedia("(pointer: coarse)").matches;
    if (!delar) { b.setAttribute("data-kopiera", ""); knapp.setAttribute("aria-label", "Kopiera länken"); }
    function klart(namn) { b.setAttribute(namn, ""); status.textContent = "Länken är kopierad"; clearTimeout(klockor[namn]); klockor[namn] = setTimeout(function () { b.removeAttribute(namn); status.textContent = ""; }, 2600); }
    function kopiera(namn) { (navigator.clipboard ? navigator.clipboard.writeText(lank) : Promise.reject()).then(function () { klart(namn); }, function () { prompt("Kopiera länken:", lank); }); }
    knapp.addEventListener("click", function () {
      if (!delar) return kopiera("data-klart");
      navigator.share({ text: knapp.getAttribute("data-sms").replace(/\u00a0/g, " ") + "\n" + lank }).catch(function (f) { if (f.name !== "AbortError") kopiera("data-klart"); });
    });
    rad.addEventListener("click", function () { kopiera("data-lank-klar"); });
    b.addEventListener("touchstart", function () {}, { passive: true });
  });
})();
(function () {
  "use strict";
  var $ = Offert.$, $$ = Offert.$$, rot = document.documentElement;
  function kanter(b) {
    var n = 60, l = n, t = n, r = 0, u = 0, d = document.createElement("canvas"), c = d.getContext("2d"); d.width = d.height = n;
    try {
      c.drawImage(b, 0, 0, n, n); var p = c.getImageData(0, 0, n, n).data;
      for (var i = 0; i < n * n; i++) if (p[i * 4 + 3] > 60) { var x = i % n, y = i / n | 0; l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); u = Math.max(u, y + 1); }
    } catch (_) {}
    return r ? [l / n, t / n, r / n, u / n] : [0, 0, 1, 1];
  }
  function bilden(ruta) {
    var scen = $('main[data-vy-bara="offert"] .scen'); if (!scen || !$(".scen__foto", scen)) return;
    var kopia = scen.cloneNode(true); $$("[data-av], [hidden], .scen__text, .scen__betyg", kopia).forEach(function (e) { e.remove(); });
    ruta.style.removeProperty("--nara"); ruta.replaceChildren(kopia); ruta.hidden = false;
    if ($(".torn", kopia)) return ruta.style.setProperty("--vill", "160px");
    var tavla = $$(".scen__tavla", kopia).pop(), varor = tavla ? $$(".lager", tavla) : []; if (!varor.length) return;
    Promise.all(varor.map(function (b) { return b.decode ? b.decode().catch(function () {}) : 0; })).then(function () {
      var T = tavla.getBoundingClientRect(), l = 1, t = 1, r = 0, u = 0;
      varor.forEach(function (b) {
        var B = b.getBoundingClientRect(), k = kanter(b), x = (B.left - T.left) / T.width, y = (B.top - T.top) / T.height, w = B.width / T.width, h = B.height / T.height;
        l = Math.min(l, x + w * k[0]); r = Math.max(r, x + w * k[2]); t = Math.min(t, y + h * k[1]); u = Math.max(u, y + h * k[3]);
      });
      if (!(r > l && u > t)) return;
      tavla.style.setProperty("--fx", (l + r) / 2); tavla.style.setProperty("--fy", (t + u) / 2);
      if (!(varor[0].naturalWidth > 1)) return;
      var B = ruta.offsetWidth, s = T.width, v = (u - t) * s; ruta.style.setProperty("--vill", Math.round(v / .8) + "px");
      var H = ruta.offsetHeight, minst = Math.max(B / s, H / s), nara = Math.max(minst, v > .86 * H ? .86 * H / v : Math.min(.66 * H / v, .6 * B / ((r - l) * s), 1.5));
      if (v * nara > .94 * H) tavla.style.setProperty("--fy", t + .4 * H / (s * nara));
      if (nara > 1.04 || nara < .98) ruta.style.setProperty("--nara", nara.toFixed(3));
    });
  }
  Offert.pa(function (r, orsak) {
    if (orsak !== "vy" || rot.dataset.vy !== "tack") return;
    $$(".svar--tack").forEach(function (m) { if (rot.hasAttribute("data-klar")) m.setAttribute("data-nyss", ""); bilden($(".svar__bild", m)); });
  });
})();
(function () {
  var $ = Offert.$, $$ = Offert.$$, D = Offert.D, rot = document.documentElement, scen = $(".utok"), stapel = $(".torn"), alla = $$("img", stapel), T = JSON.parse(stapel.getAttribute("data-torn"));
  var steg = Offert.steg.moduler, lugn = matchMedia("(prefers-reduced-motion: reduce)");
  var har = +new URLSearchParams(location.search).get("har") || D.harModuler || 0, slut = D.torn.system || (D.torn.utbygg ? 0 : T.mest), over = har > T.mest && !(slut && har >= slut);
  if (har) D.harModuler = slut && har >= slut ? slut : over ? T.mest : har;
  rot.toggleAttribute("data-over", over); rot.toggleAttribute("data-utkast", T.utkast);
  function hamta(b) { if (b && !b.getAttribute("src")) b.src = b.getAttribute("data-src"); return b; }
  function kopia(b, marke) { var ny = b.cloneNode(); ny.removeAttribute("src"); ny.removeAttribute("data-syns"); ny.setAttribute("data-src", b.getAttribute("data-src") + marke); return ny; }
  var X = ["--x0", "--x1", "--x2"].map(function (n) { return scen.style.getPropertyValue(n) / 10 + "%"; });
  function snitt(b, k) {
    if (!k) return "none";
    var y = T.fog[k - 1].map(function (a) { return 100 - (100 + a) * b.getAttribute("width") / b.getAttribute("height") / 10 + "%"; });
    return "polygon(0 0, 0 " + y[0] + ", " + X[0] + " " + y[0] + ", " + X[1] + " " + y[1] + ", " + X[2] + " " + y[2] + ", 100% " + y[2] + ", 100% 0)";
  }
  function torn(bilder, gamla) {
    var nu = null, vill = null, rorelse = null;
    function still(n) { bilder.forEach(function (b, i) { b.toggleAttribute("data-syns", i + 1 === n); b.style.clipPath = snitt(b, gamla); }); }
    function byt(n) {
      var fran = nu; nu = n; if (rorelse) { rorelse.onfinish = null; rorelse.cancel(); rorelse = null; }
      if (fran === null || lugn.matches) return still(n);
      var upp = n > fran, minst = Math.min(n, fran), b = bilder[Math.max(n, fran) - 1], uppe = { opacity: 0, translate: "0 -6%" }, plats = { opacity: 1, translate: "0 0" };
      still(minst); b.setAttribute("data-syns", ""); b.style.clipPath = snitt(b, Math.max(minst, gamla));
      rorelse = b.animate(upp ? [uppe, { opacity: 1, offset: .4 }, plats] : [plats, uppe], { duration: upp ? 240 : 160, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "forwards" });
      rorelse.onfinish = function () { rorelse.cancel(); rorelse = null; still(n); };
    }
    return function (n) {
      if (n === vill) return; vill = n;
      var b = hamta(bilder[n - 1]); function klar() { if (vill === n && nu !== n) byt(n); }
      if (nu === null || !b || b.complete && b.naturalWidth) klar(); else b.decode().then(klar, klar);
    };
  }
  var forr, egna, bredvid, stall, till;
  function rita(r) {
    var hogst = Math.min(T.mest, (r.harModuler || 0) + steg.max); egna = over || hogst > alla.length ? 0 : r.harModuler || 0; if (!egna) hogst = steg.max;
    bredvid = !egna ? 0 : r.lage === "fullt" ? (D.torn.system || T.mest) - T.mest : D.torn.utbygg ? Math.max(0, egna + steg.max - T.mest) : 0;
    $$(".torn__egna, .torn--till", scen).forEach(function (e) { e.remove(); }); till = null;
    scen.toggleAttribute("data-par", !!bredvid); scen.style.setProperty("--hojd", T.hojd[hogst - 1]); scen.style.setProperty("--till", bredvid ? T.hojd[bredvid - 1] : 0);
    stall = torn(alla, egna);
    if (bredvid) { var ny = document.createElement("div"); ny.className = "torn torn--till"; alla.forEach(function (b) { ny.appendChild(kopia(b, "#till")); }); stapel.before(ny); till = torn($$("img", ny), 0); }
    if (egna) { var gamla = kopia(alla[egna - 1], "#egna"); gamla.className = "torn__egna"; gamla.setAttribute("data-syns", ""); gamla.style.clipPath = ""; stapel.prepend(hamta(gamla)); }
  }
  Offert.pa(function (r, orsak) {
    if (r.lage === "gar-inte") return Offert.satt("moduler", String(r.maxModuler));
    if (forr !== r.harModuler) { forr = r.harModuler; rita(r); }
    var fullt = r.lage === "fullt", n = fullt ? 0 : r.moduler, ryms = till ? Math.min(n, T.mest - r.harModuler) : n, utan = !r.kanAccepteras || T.utkast;
    stall(ryms && egna + ryms); if (till) till(fullt ? bredvid : n - ryms);
    rot.style.setProperty("--fog", ryms ? snitt(alla[egna + ryms - 1], egna) : "none");
    rot.setAttribute("data-lage", r.lage); bepris(utan); kvittot(r, utan);
    var forst = $('[data-fallor="ingar"] li'); if (forst) forst.innerHTML = Offert.esc(r.moduler + (r.moduler > 1 ? " batterimoduler, " : " batterimodul, ") + String(D.modul.kwh).replace(".", ",") + " kWh" + (r.moduler > 1 ? " var" : ""));
    if (orsak === "moduler" && !utan && !lugn.matches) $(".kop .pris").animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 160, easing: "cubic-bezier(.2, 0, 0, 1)" });
  });
  function kvittot(r, utan) {
    var v = steg.val[r.moduler - 1], ny = D.torn.ord.ny, vem = D.saljare && D.saljare.fornamn || "Vi";
    $$(".summering__kvitto").forEach(function (dl) {
      var rad = dl.firstElementChild, summa = $(".kvitto__tot", dl); if (!rad || !summa) return;
      $("dt", rad).innerHTML = Offert.esc(D.produkt.namn + ", " + v.namn) + '<br><span class="liten">' + v.text + "</span>";
      if (!utan) return;
      if (T.utkast) $("dd", rad).textContent = "";
      summa.className = "kvitto__rad"; $("dt", summa).textContent = r.lage === "torn" && !over ? ny[0].toUpperCase() + ny.slice(1) : "Ditt pris"; $("dd", summa).textContent = vem + " räknar på det";
    });
  }
  function bepris(ja) {
    $$(ja ? "main [data-acceptera]" : "[data-bepris]").forEach(function (b) {
      if (ja) { b.setAttribute("data-bepris", b.textContent); b.textContent = "Be om pris"; b.setAttribute("data-ruta", "fraga"); } else { b.textContent = b.getAttribute("data-bepris"); b.removeAttribute("data-bepris"); b.removeAttribute("data-ruta"); }
      b.toggleAttribute("data-acceptera", !ja);
    });
  }
  var forslag = "";
  var rubrik = $("#ruta-fraga h2"), fraga = rubrik && rubrik.textContent;
  document.addEventListener("click", function (e) {
    if (rubrik && e.target.closest('[data-ruta="fraga"]')) rubrik.textContent = e.target.closest("[data-bepris]") ? "Be om pris" : fraga;
    var t = $("#ruta-fraga textarea"), r = Offert.r; if (!t || !e.target.closest("[data-bepris]") || t.value && t.value !== forslag) return;
    t.value = forslag = "Jag vill bygga ut med " + steg.val[r.moduler - 1].namn.slice(1) + ". Vad kostar det" + (r.lage === "torn" && !over ? " med " + D.torn.ord.ny : "") + "?";
  });
  addEventListener("load", function () { alla.slice(egna, egna + steg.max).forEach(hamta); $$(".torn--till img", scen).slice(0, bredvid).forEach(hamta); });
})();
