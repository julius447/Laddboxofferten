/* OFFERTMOTORN, gemensam for alla riktningar i Offertmallen 2.0.
   Raknar exakt som dagens mall (offerter/utokning/skript.js). Bevis: verktyg/paritet.mjs.
   En riktning ager sin egen markup och sin egen form men ALDRIG en egen rakning.

   Adressen: ?m=<modell-id>  (forval eway-9200)  &n=<antal moduler>

   Offert.m           vald modell (namn, modul_kwh, max, info, kan_tillkomma, ingar, bilder)
   Offert.data        offertniva (kund, bokare, tillval, omdomen, telefon ...)
   Offert.rakna(n?)   { n, kwh, brutto, avdrag, netto, perkwh, takBiter, rader:[{id,namn,antal,pris,avdrag}],
                        total, totalBrutto }   rader = tillvalen, efter avdrag
                      avdragNamn (utan "50 %" nar taket ar natt), tvaPersoner, over20 "ja|kanske|nej",
                      har, blir, ryms, harKwh, blirKwh (null nar saljaren inte fyllt i hur manga moduler kunden har, eller antalet inte passar)
                      lage "okant|ryms|torn|gar-inte|fullt": torn = ett torn till behovs och ingar INTE i priset, sa priset far inte accepteras
                      kanTillkomma [text] utan det vi vet inte galler
   Offert.max         flest moduler kunden kan valja (0 = batteriet ar fullt och gar inte att bygga ut)
                      perkwh galler ORDINARIE pris: skriv "utan elavtalet" intill nar det ar valt
   Offert.moduler(n)  valjer antal        Offert.tillval(id, antal)  0 = bort
   Offert.elavtal(true/false)  Greenely: 1 000 kr lagre pris. total = ORDINARIE pris (det offerten sparar),
                      attBetala = det kunden ser som sitt pris. Visa alltid attBetala, och bada nar elavtalet ar valt.
   Offert.pa(fn)      fn(r, orsak) vid varje andring, och en gang direkt
   Offert.kr(14046)   "14 046 kr" med harda mellanslag       Offert.tal(14046) "14 046"
   Offert.kwh(18.44)  "18,44 kWh"
   Offert.bild(sok)   ratt sokvag till en bild i assets/
   data-o="attBetala|medElavtal|utanElavtal|rabatt|total|brutto|avdrag|netto|kwh|n|perkwh|totalBrutto|modell"  fylls automatiskt; data-o-form="tal" utan kr
   Valet sparas i localStorage per offertnummer: 42 % av jaen kommer efter dag tre, i en ny flik. */
(function () {
  "use strict";
  var D = window.OFFERT, q = new URLSearchParams(location.search), rot = document.documentElement || {};
  /* Hellre inget pris an fel pris: saknas data eller ar modellen okand far <html> data-fel, och riktningen visar "Ring oss". */
  if (!D || (q.get("m") && !D.modeller.some(function (x) { return x.id === q.get("m"); }))) { if (rot.setAttribute) rot.setAttribute("data-fel", D ? "modell" : "data"); return; }
  var m = D.modeller.filter(function (x) { return x.id === q.get("m"); })[0] ||
          D.modeller.filter(function (x) { return x.id === "eway-9200"; })[0];
  var nyckel = "offert2-" + D.offertnr + "-" + m.id, spar = {};
  try { spar = JSON.parse(localStorage.getItem(nyckel)) || {}; } catch (_) {}
  /* Hur manga moduler kunden har i dag. Fylls i av saljaren (?har=4, ?har=0 = okant). Passar antalet inte modellen ar det
     okant: runda aldrig, da pastar sidan nagot om kundens hem som ingen har sagt. Okant = null, och da visas inget om det. */
  var har = q.has("har") ? +q.get("har") : (D.exempel.har || 0); har = har % 1 === 0 && har >= m.minst && har <= m.mest ? har : null;
  /* Batterier som inte gar att bygga ut forbi taket (m.utbygg false): fler an sa gar inte att valja. 0 = batteriet ar fullt. */
  var tak = har && !m.utbygg ? Math.min(m.max, m.mest - har) : m.max;
  var klamp = function (n, t) { return Math.max(1, Math.min(t || m.max, Math.round(n) || m.forval)); };
  /* ?t=spotlight:4,laddbox-bas:1  Bara tjanster som finns, hela antal, en per grupp. */
  function tjanster(s) {
    var ut = {}, grupp = {};
    s.split(",").forEach(function (x) {
      var d = x.split(":"), t = D.tillval.filter(function (y) { return y.id === d[0]; })[0], a = Math.min(99, Math.floor(+d[1]) || 0);
      if (!t || a < 1 || (t.grupp && grupp[t.grupp])) return;
      if (t.grupp) grupp[t.grupp] = 1; ut[t.id] = a;
    });
    return ut;
  }
  /* Lankens antal (?n=) ar saljarens forslag. Har kunden andrat sedan dess galler kundens val, tills en lank med ett ANNAT forslag oppnas. */
  var lank = (q.get("n") || "") + "|" + (q.get("elavtal") || "") + "|" + (q.get("t") || ""), egen = spar.lank === lank;
  var S = { lank: lank, n: klamp(egen && spar.n || +q.get("n") || spar.n || m.forval, tak), t: !egen && q.has("t") ? tjanster(q.get("t")) : spar.t || {}, e: egen ? !!spar.e : q.has("elavtal") ? q.get("elavtal") === "1" : !!spar.e };
  var lyss = [];
  var bas = document.currentScript.getAttribute("data-assets") || "../../";
  function tal(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); }
  function kr(n) { return tal(n) + "\u00a0kr"; }
  var dec = (String(m.modul_kwh).split(".")[1] || "").length;   // 9,22 och 46,10: lika manga decimaler pa alla rader
  function kwh(v) { return v.toFixed(dec).replace(".", ",") + "\u00a0kWh"; }
  function netto(b) { return b - Math.min(Math.floor(b / 2), m.pott); }
  function rakna(n) {
    n = n === undefined ? S.n : klamp(n);
    var brutto = n * m.modul_brutto, gt = brutto, rot = 0, rader = [];
    D.tillval.forEach(function (t) {
      var a = S.t[t.id]; if (!a) return;
      if (t.avdrag === "rot") rot += t.pris * a; else gt += 2 * t.pris * a;
      rader.push({ id: t.id, namn: t.namn, antal: a, pris: t.avdrag === "rot" ? t.pris * a : netto(2 * t.pris * a), avdrag: t.avdrag });
    });
    var nt = netto(brutto), k = n * m.modul_kwh, gtNetto = netto(gt);
    var summa = nt; rader.forEach(function (r) { if (r.avdrag !== "rot") summa += r.pris; });
    var utan = gtNetto - summa;
    if (utan > 0) rader.push({ id: "_tak", namn: "Del som inte ryms i avdraget", antal: 1, pris: utan, avdrag: "tak" });
    var halva = (brutto - nt) * 2 >= brutto - 1, stor = ((har || m.minst) + n) * m.modul_kwh > 20;
    return { har: har, blir: har ? har + n : null, ryms: har ? har + n <= m.mest : null,
      lage: !har ? "okant" : !tak ? "fullt" : har + n <= m.mest ? "ryms" : m.utbygg ? "torn" : "gar-inte",
      harKwh: har ? har * m.modul_kwh : null, blirKwh: har ? (har + n) * m.modul_kwh : null,
      kanTillkomma: m.kan_tillkomma.rader.filter(function (_, i) { var x = m.kan_tillkomma.nar[i];
        return !(x === "torn" && har && har + n <= m.mest) && !(x === "bas" && har && har + n <= 11); }),
      over20: stor ? "ja" : har ? "nej" : "kanske",       // ja = sant for varje kund med den har modellen, aldrig ett "om"
      avdragNamn: halva ? "50 % avdrag för grön teknik" : "Avdrag för grön teknik",
      tvaPersoner: gt - gtNetto > 50000, n: n, kwh: k, brutto: brutto, avdrag: brutto - nt, netto: nt, perkwh: Math.floor(nt / k + 0.5),
      takBiter: gt - gtNetto < Math.floor(gt / 2), rader: rader, total: gtNetto + rot, totalBrutto: gt + rot,
      elavtal: S.e, rabatt: D.elavtal.rabatt, attBetala: gtNetto + rot - (S.e ? D.elavtal.rabatt : 0) };
  }
  function fyll(r) {
    var v = { total: kr(r.total), brutto: kr(r.brutto), avdrag: "\u2212" + kr(r.avdrag), netto: kr(r.netto), kwh: kwh(r.kwh),
      n: r.n + (r.n === 1 ? " modul" : " moduler"), perkwh: kr(r.perkwh), totalBrutto: kr(r.totalBrutto), modell: m.namn, attBetala: kr(r.attBetala), rabatt: kr(r.rabatt), utanElavtal: kr(r.total), medElavtal: kr(r.total - r.rabatt) };
    document.querySelectorAll("[data-o]").forEach(function (e) {
      var t = v[e.getAttribute("data-o")]; if (t === undefined) return;
      if (e.getAttribute("data-o-form") === "tal") t = t.replace(/\u00a0kr$/, "");
      if (e.textContent !== t) e.textContent = t;
    });
  }
  function ut(orsak) {
    try { localStorage.setItem(nyckel, JSON.stringify(S)); } catch (_) {}
    var r = rakna(); fyll(r); lyss.forEach(function (f) { f(r, orsak); });
  }
  window.Offert = { data: D, m: m, kr: kr, tal: tal, kwh: kwh, rakna: rakna,
    max: tak, moduler: function (n) { n = klamp(n, tak); if (n !== S.n) { S.n = n; ut("moduler"); } },
    tillval: function (id, a) {
      var t = D.tillval.filter(function (x) { return x.id === id; })[0]; if (!t) return;
      if (t.grupp) D.tillval.forEach(function (x) { if (x.grupp === t.grupp) delete S.t[x.id]; });
      if (a) S.t[id] = a; else delete S.t[id]; ut("tillval"); },
    elavtal: function (ja) { ja = !!ja; if (ja !== S.e) { S.e = ja; ut("elavtal"); } },
    antal: function (id) { return S.t[id] || 0; },
    /* Lanken att skicka hem: samma antal och elavtal som kunden ser. Tillvalen foljer med. */
    lank: function () { var u = new URL(location.href); u.searchParams.delete("vy"); u.searchParams.set("n", S.n); if (S.e) u.searchParams.set("elavtal", "1"); else u.searchParams.delete("elavtal");
      var t = Object.keys(S.t).map(function (k) { return k + ":" + S.t[k]; }).join(","); if (t) u.searchParams.set("t", t); else u.searchParams.delete("t"); u.hash = ""; return u.href; },
    /* Svaret minns fliken (prototyp). I skarp drift avgor servern: en accepterad offert visar alltid tacket. */
    svar: function (v) { try { if (v === undefined) return sessionStorage.getItem(nyckel + "-svar"); if (v) sessionStorage.setItem(nyckel + "-svar", v); else sessionStorage.removeItem(nyckel + "-svar"); } catch (_) {} return v || null; },
    pa: function (f) { lyss.push(f); var r = rakna(); fyll(r); f(r, "start"); },
    bild: function (s) { return bas + s; } };
})();
