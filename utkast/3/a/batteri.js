
(function (R) {
  const netto = (brutto, pott) => brutto - Math.min(Math.floor(brutto / 2), pott);
  const heltal = (v, max) => Math.max(0, Math.min(max || 1, Math.floor(+v || 0)));
  R.batteri = function (D, val) {
    val = val || {};
    const okant = [], steg = id => D.steg.find(s => s.id === id);
    const ett = id => {
      const s = steg(id); if (!s) return null;
      const v = val[id] == null ? null : s.val.find(x => x.id === String(val[id]));
      if (val[id] != null && !v) okant.push(id + '.' + val[id]);
      return v || s.val.find(x => x.id === s.forval);
    };
    for (const id in val) if (id !== 'tjanster' && !steg(id)) okant.push(id);
    const storlek = ett('storlek'), person = ett('personer');
    const pott = person ? person.pott : D.pott;
    const rader = [], priser = {};
    let gt = 0, rot = 0, utanAvdrag = 0;
    const rotNamn = [];
    const lagg = (id, namn, antal, v) => {
      const pris = v.avdrag === 'gt' ? netto(v.brutto * antal, pott) : v.pris * antal;
      if (v.avdrag === 'gt') gt += v.brutto * antal; else if (v.avdrag === 'utan') utanAvdrag += pris; else { rot += pris; rotNamn.push(v.styck ? namn + ', ' + antal + ' ' + D.ord.styck[antal === 1 ? 0 : 1] : namn); }
      rader.push({ id, namn, antal, pris, avdrag: v.avdrag });
    };
    lagg('storlek', storlek.namn ? D.produkt.namn + ', ' + storlek.namn : D.produkt.namn, 1, storlek);
    const las = {}, tillval = [];
    if (storlek.ryms === false) las['tillagg.voltguard'] = 'Ring oss om den här storleken';
    for (const s of D.steg.filter(s => s.typ === 'flera')) {
      const valda = val[s.id] || {};
      for (const id in valda) if (!s.val.some(v => v.id === id)) okant.push(s.id + '.' + id);
      for (const v of s.val) { const n = las[s.id + '.' + v.id] ? 0 : heltal(valda[v.id], v.max); if (n) { lagg(s.id + '.' + v.id, v.radnamn || v.namn, n, v); tillval.push(...v.ingar || []); } }
    }
    const tj = val.tjanster || {};
    for (const id in tj) if (!D.tjanster.some(t => t.id === id)) okant.push('tjanster.' + id);
    for (const t of D.tjanster) {
      if (!tj[t.id]) continue;
      if (t.varianter) {
        const v = t.varianter.find(x => x.id === String(tj[t.id]));
        if (v) lagg('tjanster.' + t.id, v.radnamn, 1, v); else okant.push('tjanster.' + t.id + '.' + tj[t.id]);
      } else { const n = heltal(tj[t.id], t.max); if (n) lagg('tjanster.' + t.id, t.namn, n, t); }
    }
    const gtNetto = netto(gt, pott), avdrag = gt - gtNetto, takBiter = avdrag < Math.floor(gt / 2), total = gtNetto + rot + utanAvdrag;
    const utan = total - rader.reduce((a, r) => a + r.pris, 0);
    if (utan) rader.push({ id: 'tak', namn: D.ord.utanAvdrag, antal: 1, pris: utan });
    for (const s of D.steg) for (const v of s.val) if (v.avdrag === 'gt') priser[s.id + '.' + v.id] = netto(v.brutto, pott);
    for (const t of D.tjanster) for (const v of t.varianter || []) if (v.avdrag === 'gt') priser['tjanster.' + t.id + '.' + v.id] = netto(v.brutto, pott);
    return {
      total, gronNetto: gtNetto,
      brutto: rot ? null : gt + utanAvdrag, bruttoNamn: D.ord.brutto,
      avdrag: [{ id: 'gt', namn: takBiter ? D.ord.avdragTak : D.ord.avdrag, belopp: avdrag }],
      rader, las, takBiter, over20: storlek.kwh ? storlek.kwh > 20 ? 'ja' : 'nej' : 'kanske',
      foreGronTeknik: gt + rot + utanAvdrag,
      rot: rot ? { namn: rotNamn.length === 1 ? rotNamn[0] : D.ord.rot, pris: rot } : null,
      prisnot: rot ? D.ord.prisnotRot : D.ord.prisnot,
      not: person && (takBiter || avdrag > 50000) ? person.text : null,
      ingar: (storlek.ingar || []).concat(tillval, D.ingar || []),
      pott, priser, okant
    };
  };
})(globalThis.Rakna = globalThis.Rakna || {});
(function (R) {
  "use strict";
  function finn(lista, f) { return (lista || []).filter(f)[0]; }
  function finns(s, id) { return finn(s.val, function (x) { return String(x.id) === String(id); }); }
  function kopia(x) { return JSON.parse(JSON.stringify(x)); }
  function har(S, id) { return Object.prototype.hasOwnProperty.call(S, id) ? S[id] : null; }
  R.steg = function (D) {
    var S = {}; D.steg.forEach(function (s) { S[s.id] = s; if (s.typ === "antal") s.typ = "ett"; });
    if (D.tjanster && D.tjanster.length) S.tjanster = { id: "tjanster", typ: "flera", val: D.tjanster };
    return S;
  };
  R.forval = function (S) {
    var v = { elavtal: false };
    Object.keys(S).forEach(function (k) { var s = S[k]; v[k] = s.typ === "ett" ? String(s.forval != null ? s.forval : s.val[0].id) : kopia(s.forval || {}); });
    return v;
  };
  R.rena = function (x, n) {
    if (x.varianter) { if (!n || n === "0") return 0; var y = finn(x.varianter, function (z) { return z.id === n; }); return y ? y.id : +n === 1 ? x.varianter[0].id : 0; }
    n = Math.floor(+n) || 0; return n < 1 ? 0 : Math.max(x.min || 1, Math.min(x.max || 1, n));
  };
  R.giltig = function (S, v) {
    var ut = R.forval(S); ut.elavtal = !!v.elavtal;
    Object.keys(S).forEach(function (k) {
      var s = S[k]; if (v[k] == null) return;
      if (s.typ === "ett") { if (!s.givet && finns(s, v[k])) ut[k] = String(v[k]); return; }
      ut[k] = {}; var ig = {}; Object.keys(v[k]).forEach(function (id) {
        var x = finns(s, id), n = x && R.rena(x, v[k][id]); if (!n) return;
        if (x.grupp) { delete ut[k][ig[x.grupp]]; ig[x.grupp] = id; }
        ut[k][id] = n;
      });
    });
    return ut;
  };
  R.las = function (S, text) {
    var v = {}; String(text || "").split(",").forEach(function (x) {
      var d = x.split(":"), p = d[0].split("."), s = har(S, p[0]);
      if (p[0] === "elavtal") v.elavtal = d[1] === "1";
      else if (s && s.typ === "ett" && !p[1]) v[p[0]] = d[1];
      else if (s && s.typ !== "ett" && p[1]) (v[p[0]] = v[p[0]] || {})[p[1]] = d[1];
    });
    return v;
  };
  R.skriv = function (S, val) {
    var ut = []; Object.keys(S).forEach(function (k) { if (S[k].typ === "ett") ut.push(k + ":" + val[k]); else Object.keys(val[k] || {}).forEach(function (id) { ut.push(k + "." + id + ":" + val[k][id]); }); });
    if (val.elavtal) ut.push("elavtal:1"); return ut.join(",");
  };
  R.okanda = function (S, text) {
    return String(text || "").split(",").filter(function (x) {
      if (!x) return false; var d = x.split(":"), p = d[0].split("."), s = har(S, p[0]); if (p[0] === "elavtal") return !/^[01]$/.test(d[1]);
      if (!s) return true; if (s.typ === "ett") return !!p[1] || !finns(s, d[1]) || !!s.givet && d[1] !== String(s.forval);
      var y = p[1] && finns(s, p[1]); return !y || String(R.rena(y, d[1])) !== String(d[1]);
    });
  };
  R.vanligt = function (t) { return t.replace(/dvärgbrytare/g, "säkringar").replace(/kapslingar/g, "lådor").replace(/kapsling/g, "låda"); };
  R.efter = function (rakna, D, S, val, r) {
    r.rabatt = D.greenely ? D.greenely.rabatt : 0;
    r.elavtal = val.elavtal && r.rabatt > 0;
    r.attBetala = r.total - (r.elavtal ? r.rabatt : 0);
    r.medElavtal = r.total - r.rabatt; r.utanElavtal = r.total;
    var gt = (r.avdrag.filter(function (x) { return x.id === "gt"; })[0] || { belopp: 0 }).belopp, sank = r.elavtal ? r.rabatt + (r.gronNetto ? Math.max(0, gt - (r.gronNetto - r.rabatt)) : 0) : 0;
    r.foreNu = r.foreGronTeknik ? r.foreGronTeknik - sank : null; r.bruttoNu = r.brutto ? r.brutto - sank : null;
    r.halva = r.foreNu != null && Math.abs(r.foreNu - 2 * r.attBetala) < 2;
    r.avdragSumma = r.avdrag.reduce(function (a, x) { return a + x.belopp; }, 0);
    r.gronTeknik = r.avdrag.reduce(function (a, x) { return a + (x.id === "gt" ? x.belopp : 0); }, 0);
    if (r.intresse && r.intresse.length) {
      var vem = D.saljare && D.saljare.fornamn || "Vi", batteri = r.intresse.some(function (x) { return x.id.indexOf("tjanster.batteri") === 0; });
      var annat = r.intresse.filter(function (x) { return x.id.indexOf("tjanster.batteri") !== 0; }).map(function (x) { return x.namn; });
      r.hor = vem + " räknar på " + (annat.length ? "priset för " + annat.concat(batteri ? ["ett solcellsbatteri"] : []).join(" och ") : "ett solcellsbatteri till dig") + ".";
      r.horSedan = r.hor.slice(0, -1) + " när du har svarat.";
    }
    var plats = (r.besked || []).filter(function (x) { return x.id === "plats"; })[0]; r.plats = plats ? R.vanligt(plats.text) : null;
    if (r.not) r.not = r.not.replace(/^Räknat på /, "Avdrag för ");
    r.enPerson = null;
    if (r.not && r.gronTeknik > 50000) {
      var ensam = kopia(D), en = kopia(val); if (S.personer) en.personer = String(S.personer.val[0].id); else ensam.pott = 50000;
      en = rakna(ensam, en).total - (r.elavtal ? r.rabatt : 0); if (en > r.attBetala) r.enPerson = en;
    }
    r.tvaPersoner = null;
    if (S.personer && S.personer.val[1] && r.takBiter && String(val.personer) === String(S.personer.val[0].id)) {
      var bada = kopia(val); bada.personer = String(S.personer.val[1].id); bada = rakna(kopia(D), bada).total - (r.elavtal ? r.rabatt : 0); if (bada < r.attBetala) r.tvaPersoner = bada;
    }
    if (D.tjanster && D.tjanster.length) {
      var med = function (andra) { var v = kopia(val); andra(v.tjanster); return rakna(kopia(D), v).total; };
      r.tjansterSumma = r.total - med(function (t) { Object.keys(t).forEach(function (k) { delete t[k]; }); });
      if (D.pott || S.personer) { r.priser = r.priser || {}; D.tjanster.forEach(function (t) {
        if (!t.varianter || (t.avdrag || t.varianter[0].avdrag) !== "gt") return; var bas = med(function (x) { delete x[t.id]; });
        t.varianter.forEach(function (v) { r.priser["tjanster." + t.id + "." + v.id] = med(function (x) { x[t.id] = v.id; }) - bas; });
      }); }
    }
    return r;
  };
  R.stammer = function (om, S, val, r) {
    return om.split("|").some(function (grupp) {
      return grupp.trim().split(/\s+/).every(function (x) {
        var inte = x[0] === "!"; if (inte) x = x.slice(1);
        var d = x.split("="), p = d[0].split("."), v = d[0] === "elavtal" ? r.elavtal : p[1] && S[p[0]] ? (val[p[0]] || {})[p[1]] : S[p[0]] ? val[p[0]] : r[p[0]];
        var ja = d.length > 1 ? String(v) === d[1] : !!v && v !== "0"; return inte ? !ja : ja;
      });
    });
  };
  R.svar = function (rakna, D, S, val) {
    for (var varv = 0; ; varv++) {
      var r = rakna(kopia(D), kopia(val)), om = false; r.las = r.las || {}; r.avdrag = r.avdrag || [];
      Object.keys(r.las).forEach(function (k) { var p = k.split("."), s = har(S, p[0]); if (s && s.typ !== "ett" && val[p[0]][p[1]]) { delete val[p[0]][p[1]]; om = true; } });
      if (!om || varv > 9) return R.efter(rakna, D, S, val, r);
    }
  };
  R.rader = function (D, S, val, r, tidUnder) {
    function valt(k) { return S[k] && S[k].typ === "ett" ? finns(S[k], val[k]) : null; }
    function antal(s, id) { return (val[s] || {})[id] || 0; }
    var tid = function (v) { return v.text ? v.namn + ", " + v.text : v.namn; }, plats2 = function (v) { return "Montering " + v.namn.toLowerCase(); };
    var ordning = D.steg.map(function (s) { return s.id; }); if (ordning[0] === "tid") ordning.unshift("tjanster"); else ordning.push("tjanster");
    function plats(x) { return x.id === "tak" ? 99 : ordning.indexOf(x.id.split(".")[0]); }
    function jobbet(id) { var t = finn(D.tjanster, function (x) { return "tjanster." + x.id === id; }), v = t && finn(t.varianter, function (x) { return x.id === antal("tjanster", t.id); }); return v && v.kvitto; }
    function utanTak(alla) {
      var tak = finn(alla, function (x) { return x.id === "tak"; }); if (!tak) return alla;
      var rest = tak.pris, ut = alla.filter(function (x) { return x !== tak; }).map(function (x) { return { id: x.id, namn: x.namn, antal: x.antal, pris: x.pris, avdrag: x.avdrag }; });
      for (var i = ut.length - 1; i > 0 && rest; i--) if (ut[i].avdrag === "gt") { var mer = Math.min(rest, ut[i].pris); ut[i].pris += mer; rest -= mer; }
      ut[0].pris += rest; return ut;
    }
    function mangd(x) { return String(Math.round(x.antal * 100) / 100).replace(".", ",") + " " + (x.enhet === "tim" ? "timmar" : x.enhet || "st"); }
    function medByte(alla) {
      var bytt = S.tillagg && finn(S.tillagg.val, function (v) { return v.blir && antal("tillagg", v.id); }), minus = bytt && finn(alla, function (x) { return x.id === "tillagg." + bytt.id; }); if (!minus) return alla;
      return alla.filter(function (x) { return x !== minus; }).map(function (x) { return x.id !== "paket" ? x : { id: x.id, namn: bytt.blir.namn + ", " + valt("paket").namn, antal: 1, pris: x.pris + minus.pris, avdrag: x.avdrag }; });
    }
    var ut = medByte(utanTak(r.rader)).map(function (x) {
      var namn = x.namn.replace(/ \(\+[\d,]+ kWh\)$/, ""), v = valt(x.id), batteri = x.id === "storlek" && D.familj === "batteri";
      if (x.id === "tid") namn = tid(v);
      namn = jobbet(x.id) || namn;
      if (x.id === "placering") namn = x.pris ? "Laddstolpe, monterad" : plats2(v);
      if (batteri) namn = D.produkt.namn + (v.namn ? ", " + v.namn : "");
      if (x.id === "moduler") namn = D.produkt.namn + ", " + v.namn;
      var delar = batteri ? namn.match(/^(.*), (\d+ modul(?:er)?)$/) : null;
      return { id: x.id, namn: delar ? delar[1] : namn + (x.antal && x.antal !== 1 ? ", " + mangd(x) : ""), under: x.id === "tid" ? tidUnder : x.id === "moduler" ? v.text : delar && delar[2], pris: x.pris || null };
    });
    [["placering", plats2], ["tid", tid]].forEach(function (f) { var v = valt(f[0]); if (v && !v.pris) ut.push({ id: f[0], namn: f[1](v), under: f[0] === "tid" ? tidUnder : null, pris: null }); });
    if (D.familj === "batteri" && S.tillagg && finns(S.tillagg, "voltguard") && !antal("tillagg", "voltguard")) ut.push({ id: "tillagg", namn: "Montering inomhus", pris: null });
    ut.sort(function (a, b) { return plats(a) - plats(b); });
    if (r.elavtal) ut.push({ id: "elavtal", namn: "Rabatt med signerat elavtal", pris: -r.rabatt });
    return ut;
  };
  R.kvitto = function (D, r, rader, esc, tal) {
    function kr(n) { return (n < 0 ? "\u2212" : "") + tal(Math.abs(n)) + '<span class="summering__kr">\u00a0kr</span>'; }
    function rad(klass, namn, belopp, under) { return '<div class="kvitto__rad' + klass + '"><dt>' + esc(namn) + (under ? '<span class="liten summering__antal">' + esc(under).replace("HAN-porten", '<span class="hel">HAN-porten</span>') + "</span>" : "") + "</dt><dd>" + belopp + "</dd></div>"; }
    var till = D.familj === "tillagg";
    return rader.map(function (x) { return rad((x.pris == null ? " summering__ingar" : "") + (x.id === "tid" ? " summering__tid" : x.id === "elavtal" ? " summering__elavtal" : ""), x.namn, x.pris == null ? "Ingår" : kr(x.pris), x.under); }).join("")
      + (r.foreNu ? rad(" summering__fore", r.brutto == null ? "Före grön teknik" : r.halva ? "Före 50\u00a0% avdrag" : "Före avdrag", kr(r.foreNu)) : "")
      + rad(" kvitto__tot", till ? "Tillägget kostar" : "Ditt pris", (till ? "+" : "") + kr(r.attBetala));
  };
  R.rabatten = function (r, D, d) {
    if (!d || !(d.varde > 0)) return null;
    function kr(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "\u00a0kr"; }
    var brutto = r.foreGronTeknik || r.brutto || 0, fore = D.exmoms || D.utanAvdrag ? "" : " före avdrag", procent = String(d.varde).replace(".", ",") + "\u00a0% rabatt på fakturan";
    if (d.typ === "kr") return { kort: kr(d.varde) + " rabatt på fakturan", hel: kr(d.varde) + " rabatt på fakturan" + (fore && "," + fore) };
    return { kort: procent, hel: brutto ? procent + ", " + kr(Math.floor(brutto * d.varde / 100)) + fore : procent + (fore && "," + fore) };
  };
  function fast(C) { return C.familj === "laddbox" || C.familj === "elcentral"; }
  function byte(C, S) { return S.tillagg && finn(S.tillagg.val, function (x) { return x.blir && x.blir.mall && x.blir.mall !== C.mall; }) || null; }
  function paketpris(p, b) { return p.pris + (b ? b.prisPerPaket[p.id] : 0); }
  R.korg = function (C, S, v, r) {
    var b = byte(C, S), rent = v, mitt = v;
    (r.dolda || []).forEach(function (k) { var p = k.split("."); if ((v[p[0]] || {})[p[1]]) { if (mitt === v) mitt = kopia(v); delete mitt[p[0]][p[1]]; } });
    v = rent = mitt; if (b && (v.tillagg || {})[b.id]) { rent = kopia(v); delete rent.tillagg[b.id]; } else b = null;
    if (r.kanAccepteras === false && rent.elavtal) { rent = kopia(rent); rent.elavtal = false; }
    var fore = r.foreGronTeknik || r.brutto || null, ut = { mall: b ? b.blir.mall : C.mall, version: 3, val: R.skriv(S, rent), elavtal: !!rent.elavtal, total: r.total, brutto: fore, visat: { total: r.total, brutto: fore, attBetala: r.attBetala != null ? r.attBetala : r.total } };
    function ett(s) { return S[s] && finns(S[s], v[s]); }
    var tid = ett("tid"), rader = [], ingar = [], intresse = [], kors = null, laddbox = null, elcentral = null, tjanster = [], antal = {}, egna = fast(C);
    Object.keys(S).forEach(function (s) {
      if (S[s].typ === "ett") return;
      S[s].val.forEach(function (o) {
        var n = (v[s] || {})[o.id], k = s + "." + o.id; if (!n || o === b) return;
        var egen = (o.varianter || []).length ? finn(o.varianter, function (x) { return x.id === n; }) || o.varianter[0] : null;
        if (s === "tjanster" && egen && (o.id === "laddbox" || o.id === "elcentral")) { kors = { varde: egen.pris, etikett: egen.etikett || egen.id }; if (o.id === "laddbox") laddbox = egen.pris; else elcentral = egen.pris; return; }
        if (o.intresse || (egen && egen.pris == null && !o.pris)) { if (!egna && o.crm) rader.push(o.crm); else intresse.push(egen ? o.id + "-" + egen.id : o.crm || o.id); return; }
        if (egna) {
          if (r.ingarNu && r.ingarNu[k]) { if (egen && r.priser && r.priser[k] > 0) ingar.push({ grupp: o.id, variant: egen.namn }); return; }
          rader.push({ grupp: o.id, namn: o.radnamn || o.namn, pris: egen ? egen.pris : r.priser && r.priser[k] != null ? r.priser[k] : o.pris, antal: egen ? 1 : n, variant: egen ? egen.namn : null });
        } else if (s === "tjanster" && !o.crm) tjanster.push({ grupp: o.id, antal: egen ? 1 : n });
        else { rader.push(o.crm || o.id); if (n > 1) antal[o.crm || o.id] = n; }
      });
    });
    if (egna) {
      var p = ett("paket") || ett("storlek"), bas = S.paket ? paketpris(S.paket.val[0], b) : 0, plats = ett("placering");
      ut.paket = { varde: paketpris(p, b) - bas, etikett: p.id }; ut.plats = plats ? { varde: plats.pris || 0, etikett: plats.namn } : null; ut.tid = tid ? { varde: tid.pris || 0, etikett: tid.namn } : null;
      ut.rader = rader; ut.ingar = ingar; ut.korsforsaljning = kors; ut.intresse = intresse.map(function (g) { return { grupp: g }; });
    } else {
      var storlek = ett("storlek"); if (storlek && storlek.kwh && String(storlek.id) !== String(S.storlek.forval)) ut.lagringKwh = storlek.kwh;
      ut.tid = tid ? tid.crm || tid.id : null; ut.rader = rader; ut.antal = antal; ut.laddbox = laddbox; ut.elcentral = elcentral; ut.tjanster = tjanster; ut.intresse = intresse;
    }
    return ut;
  };
  R.franKorg = function (C, S, k) {
    if (!k) return {}; var b = byte(C, S), v = {}; if (b && k.mall !== b.blir.mall) b = null;
    if (typeof k.val === "string") { v = R.las(S, k.val); if (b) (v.tillagg = v.tillagg || {})[b.id] = 1; return v; }
    if (b) v.tillagg = {}, v.tillagg[b.id] = 1; if (k.elavtal) v.elavtal = true;
    function tal(x) { return x && typeof x === "object" ? x.varde : x; }
    function ett(s, f) { var x = S[s] && finn(S[s].val, f); if (x) v[s] = String(x.id); }
    function flera(s, o, n) { (v[s] = v[s] || {})[o.id] = n; }
    function variant(o, f) { return o.varianter && finn(o.varianter, f); }
    if (k.paket != null) { ett("paket", function (x) { return paketpris(x, b) - paketpris(S.paket.val[0], b) === tal(k.paket); }); ett("storlek", function (x) { return x.pris === tal(k.paket); }); }
    if (k.plats != null) ett("placering", function (x) { return (x.pris || 0) === tal(k.plats); });
    if (k.tid != null) ett("tid", function (x) { return typeof k.tid === "string" ? (x.crm || x.id) === k.tid : (x.pris || 0) === tal(k.tid); });
    if (k.lagringKwh != null) ett("storlek", function (x) { return Math.abs(x.kwh - k.lagringKwh) < .005; });
    var rader = (k.rader || []).map(function (x) { return typeof x === "string" ? { grupp: x, antal: (k.antal || {})[x] || 1 } : x; }).concat(k.tjanster || []), hor = (k.intresse || []).map(function (x) { return x && x.grupp || x; });
    Object.keys(S).forEach(function (s) {
      if (S[s].typ === "ett") return;
      S[s].val.forEach(function (o) {
        var kop = s === "tjanster" && (o.id === "laddbox" || o.id === "elcentral") ? tal(k[o.id] != null ? k[o.id] : C.familj !== o.id ? k.korsforsaljning : null) : null, x;
        if (kop != null && (x = variant(o, function (y) { return y.pris === kop; }))) return flera(s, o, x.id);
        x = finn(rader, function (y) { return y.grupp === (o.crm || o.id); });
        if (x) { var y = x.variant && variant(o, function (z) { return z.namn === x.variant; }); return flera(s, o, y ? y.id : x.antal || 1); }
        if (hor.indexOf(o.crm || o.id) >= 0) return flera(s, o, 1);
        x = variant(o, function (y) { return hor.indexOf(o.id + "-" + y.id) >= 0; }); if (x) flera(s, o, x.id);
      });
    });
    return v;
  };
})(globalThis.Val = globalThis.Val || {});
(function () {
  "use strict";
  var C = window.AMPY_MALL; if (!C) return;
  var GRANS = 60000, KAN = C.kan || {}, q = new URLSearchParams(location.search);
  var STAR = C.familj === "tillagg" ? "avbojd" : "bokat";
  function finn(lista, f) { return (lista || []).filter(f)[0]; }
  var ORD = {
    nat: "Kontakten bröts, så vi vet inte om det kom fram. Kontrollera uppkopplingen och försök igen, eller ring {tel}.",
    fel: "Det gick inte att skicka, och felet ligger hos oss. Ladda om sidan och försök igen, eller ring {tel}.",
    felIgen: "Det gick inte att skicka, och felet ligger hos oss. Försök igen, eller ring {tel}.",
    drojer: "Det tar längre tid än vanligt. Försök igen om en stund, eller ring {tel}.",
    felFraga: "Det gick inte att skicka, och felet ligger hos oss. Försök igen om en stund, eller ring {tel}.",
    utgangen: "Offerten har gått ut. Ring {tel} så hjälper vi dig.",
    ersatt: "Den här offerten har ersatts av en nyare. Öppna länken i vårt senaste sms eller mejl, eller ring {tel}.",
    tillbaka: "Den här offerten gäller inte längre. Ring {tel} så hjälper vi dig.",
    besvarad: "Vi har redan fått ett svar på offerten. Sidan laddas om och visar det.",
    andrat: "Vi har redan fått ett svar på offerten, och det gäller. Ring {tel} om du vill ändra något.",
    rabattNy: "Rabatten har ändrats, så köpet gick inte igenom. Läs raden om rabatten här ovanför och tryck på Bekräfta köp igen, eller ring {tel}.",
    rabattBort: "Rabatten gäller inte längre, så köpet gick inte igenom. Vill du köpa ändå, tryck på Bekräfta köp igen. Har du en fråga, ring {tel}.",
    visning: "Det här är en förhandsvisning, så inget skickades. Din egen offert öppnar du från vårt sms eller mejl.",
    bild: "Bilden gick inte att läsa. Prova en annan bild.",
    bildNat: "Bilden kunde inte skickas.",
    bildSlut: "Offerten gäller inte längre, så bilden kunde inte skickas. Ring {tel}."
  };
  if (C.familj === "tillagg") { Object.keys(ORD).forEach(function (k) { ORD[k] = ORD[k].replace(/\bofferten\b/g, "tilläggsofferten").replace(/^Offerten/, "Tilläggsofferten"); }); ORD.utgangen = "Tilläggsofferten har gått ut. Ring {tel} så skickar vi en ny."; }
  var STANGT = { preview: ORD.visning, expired: ORD.utgangen, superseded: ORD.ersatt, withdrawn: ORD.tillbaka, decided: ORD.besvarad };
  function post(adress, kropp, stor) {
    var start = Date.now(), om = 0;
    function igen() { return new Promise(function (k) { setTimeout(k, 2500); }).then(forsok); }
    function forsok() {
      var stopp = window.AbortController ? new AbortController() : null, klocka = stopp && setTimeout(function () { stopp.abort(); }, GRANS);
      return fetch(adress, { method: "POST", credentials: "same-origin", keepalive: !stor, headers: { "Content-Type": "application/json" }, body: JSON.stringify(kropp), signal: stopp ? stopp.signal : undefined })
        .then(function (s) {
          return s.json().catch(function () { return {}; }).then(function (d) {
            clearTimeout(klocka); d = d || {};
            if (s.status === 409 && d.error === "in_progress" && Date.now() - start < GRANS) return igen();
            if (s.status >= 500 && !stor && !om++) return igen();
            return { status: s.status, data: d };
          });
        }).catch(function () { clearTimeout(klocka); return !stor && !om++ ? igen() : { status: 0, data: {} }; });
    }
    return forsok();
  }
  var ider = {};
  function svarId(nyckel) { return ider[nyckel] = ider[nyckel] || (window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12)); }
  var TYP = { acceptera: "accept", avboj: "avboj", fraga: "fraga", angra: "angra" };
  function svar(id, O, falt) {
    var typ = TYP[id]; falt = falt || {};
    if (!C.endpoint || (typ === "angra" ? !KAN.angra : C.lage !== "open")) return Promise.reject({ text: STANGT[C.lage] || ORD.nat });
    var k = Val.korg(C, O.steg, O.val, O.r), t = O.steg.tid && finn(O.steg.tid.val, function (x) { return String(x.id) === String(O.val.tid); }), fast = { 0: "standard", 1500: "prioritet", 2500: "express", 3000: "express" }[t ? t.pris || 0 : -1];
    k.mallversion = C.mallversion || null; if (C.villkor) k.villkor = C.villkor;
    var kropp = { typ: typ, svarId: svarId(typ + "|" + k.val + "|" + k.elavtal + "|" + (falt.fraga || falt.skal || "")), val: { mall: k, referens: C.referens } };
    if (typ === "accept") { kropp.val.tid = fast || null; kropp.val.tillagg = []; kropp.val.totalbelopp = O.r.total; kropp.val.rabatt = C.rabatt || null; }
    if (typ === "avboj") kropp.avboj = { skal: falt.skal || null, kommentar: falt.kommentar || null };
    if (typ === "fraga") kropp.fraga = { text: String(falt.fraga || "").slice(0, 4000) };
    var adress = k.mall === C.mall ? C.endpoint : C.endpoint.replace(/([?&]m=)[^&]*/, "$1" + encodeURIComponent(k.mall.split(":")[1]));
    return post(adress, kropp).then(function (s) {
      var d = s.data;
      if (s.status === 200 && d.ok) {
        if (d.changedMind && d.jobStands) return { at: 0, vy: STAR };
        if (d.changedMind) throw { text: ORD.andrat, laddaOm: 6000 };
        if (d.recorded === false && d.processed === false && typ !== "fraga") throw { text: ORD.besvarad, laddaOm: 2500 };
        if (typ === "angra" && !d.at) throw { text: ORD.fel };
        return { at: d.at ? Date.parse(d.at) : 0 };
      }
      if (s.status === 409 && d.error === "changed") { C.rabatt = d.rabatt && d.rabatt.varde > 0 ? d.rabatt : null; throw { text: C.rabatt ? ORD.rabattNy : ORD.rabattBort, rita: true }; }
      if (s.status === 409 && d.error === "superseded") throw { text: d.withdrawn ? ORD.tillbaka : ORD.ersatt, laddaOm: 6000 };
      if (s.status === 410) throw { text: ORD.utgangen, laddaOm: 6000 };
      throw { text: s.status === 0 ? ORD.nat : s.status === 409 && d.error === "in_progress" ? ORD.drojer : typ === "fraga" ? ORD.felFraga : s.status >= 500 ? ORD.felIgen : ORD.fel };
    });
  }
  var STEG = [[1600, .85], [1600, .7], [1280, .7], [1024, .6]], RYMS = 900000;
  function krymp(fil) {
    return new Promise(function (ja, nej) {
      var b = new Image(), adress = URL.createObjectURL(fil);
      b.onerror = function () { URL.revokeObjectURL(adress); nej({ text: ORD.bild }); };
      b.onload = function () {
        try {
          for (var i = 0, data = ""; i < STEG.length && (!data || data.length > RYMS); i++) {
            var s = Math.min(1, STEG[i][0] / Math.max(b.naturalWidth, b.naturalHeight)), y = document.createElement("canvas"); y.width = Math.max(1, Math.round(b.naturalWidth * s)); y.height = Math.max(1, Math.round(b.naturalHeight * s));
            y.getContext("2d").drawImage(b, 0, 0, y.width, y.height); data = y.toDataURL("image/jpeg", STEG[i][1]);
          }
          if (data.length < 100) throw 0; ja(data);
        } catch (_) { nej({ text: ORD.bild }); }
        URL.revokeObjectURL(adress);
      };
      b.src = adress;
    });
  }
  function foto(fil) {
    if (!C.endpoint || C.lage !== "open") return Promise.reject({ text: STANGT[C.lage] || ORD.bildNat });
    return krymp(fil).then(function (data) { return post(C.endpoint, { typ: "foto", foto: { data: data, namn: fil.name || "elcentral.jpg" } }, true); }).then(function (s) {
      if (s.status === 200 && s.data.ok) return true;
      throw { text: s.status === 410 || s.data.error === "superseded" ? ORD.bildSlut : ORD.bildNat };
    });
  }
  var b = C.lage === "decided" && C.beslut || null, xv = /[?&]xv=(\w+)/.exec(C.endpoint || "");
  window.AmpyCrm = {
    C: C, svar: svar, foto: foto,
    nyckel: "offert3-" + location.pathname.replace(/\/+$/, "").split("/").pop() + (q.get("t") || "") + (xv ? "-" + xv[1] : ""),
    vy: b ? (b.type === "accept" ? "tack" : b.jobStands ? STAR : "avbojd") : "offert", at: b && b.at ? Date.parse(b.at) : 0, besvarad: !!b,
    sparat: b && b.type === "accept" ? function (S) { return Val.franKorg(C, S, b.korg); } : null,
    efter: function (r, D) {
      r.saljrabatt = Val.rabatten(r, D, C.rabatt); if (!b || b.type !== "accept" || b.totalSek == null || b.totalSek === r.total) return;
      r.fryst = true; r.rader = [{ id: "last", namn: b.modellnamn || C.modellnamn || "Din beställning", pris: b.totalSek }]; r.foreNu = r.bruttoNu = r.foreGronTeknik = null;
      if (r.elavtal) r.rader.push({ id: "elavtal", namn: "Rabatt med signerat elavtal", pris: -r.rabatt });
      r.total = b.totalSek; r.attBetala = r.total - (r.elavtal ? r.rabatt : 0);
    }
  };
})();
(function () {
  "use strict";
  var rot = document.documentElement, kalla = document.getElementById("offert"), D;
  try { D = JSON.parse(kalla.textContent); } catch (_) {}
  var rakna = D && window.Rakna && window.Rakna[D.familj], X = window.AmpyCrm || null, PROV = !X && !!(D && D.prov);
  if (!rakna) { rot.setAttribute("data-fel", ""); return; }
  if (!window.HTMLDialogElement) return;
  function $(s, e) { return (e || document).querySelector(s); }
  function $$(s, e) { return [].slice.call((e || document).querySelectorAll(s)); }
  function tal(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); }
  function kr(n) { return tal(n) + "\u00a0kr"; }
  function hel(t) { return String(t).replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0").replace(/(\d) (kWh|kW|W|V|kr|st|mm|cm|m|meter|A|GHz|%|år|moduler|arbetsdagar|dagars?|timmar|timme)(?![\wåäö])/g, "$1\u00a0$2"); }
  function esc(s) { return hel(String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")); }
  function kopia(x) { return JSON.parse(JSON.stringify(x)); }
  var steg = Val.steg(D), rena = Val.rena, q = new URLSearchParams(location.search), nyckel = (X ? X.nyckel : "offert3-" + D.offertnr) + "-" + D.id;
  function finns(s, id) { return s.val.filter(function (x) { return String(x.id) === String(id); })[0]; }
  function skrivLank() { return Val.skriv(steg, val); }
  var svarat = !!(X && X.besvarad), spar = {}; if (!svarat) try { spar = JSON.parse(localStorage.getItem(nyckel)) || {}; } catch (_) {}
  var lank = svarat ? "" : q.get("val") || PROV && q.get("v") || "", settLank = [].concat(spar.lankar || []), minns = !!spar.val && (!lank || settLank.indexOf(lank) >= 0);
  var val = Val.giltig(steg, X && X.sparat ? X.sparat(steg) : minns ? spar.val : lank ? Val.las(steg, lank) : {});
  function minne(x) { var ut = {}; if (minns && x) Object.keys(x).forEach(function (k) { var p = k.split("."); if (steg.hasOwnProperty(p[0]) && steg[p[0]].typ !== "ett" && finns(steg[p[0]], p[1])) ut[k] = x[k]; }); return ut; }
  var r, eget = minns && spar.eget && steg.storlek && finns(steg.storlek, spar.eget.storlek) && spar.eget.tillagg ? spar.eget : null, lyss = [], undan = minne(spar.undan), innan = minne(spar.innan), iPaketet = minne(spar.iPaketet);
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
    r.foljt = eget && eget.ord || "";
    Val.efter(rakna, D, steg, val, r);
    if (X) X.efter(r, D);
    return r;
  }
  function stammer(villkor) { return Val.stammer(villkor, steg, val, r); }
  function slaUpp(s) {
    if (s.indexOf("valt.") === 0) { var p = s.split("."), x = finns(steg[p[1]], val[p[1]]); return x ? x[p[2] || "namn"] : ""; }
    return s.split(".").reduce(function (a, k) { return a == null ? a : a[k]; }, r);
  }
  var KRONOR = /^(enPerson|tvaPersoner|attBetala|total|brutto|bruttoNu|avdragSumma|gronTeknik|rabatt|medElavtal|utanElavtal|perkwh)$|pris$|brutto$|belopp$/;
  function fyll() {
    var hade = document.activeElement; if (hade && !(hade !== document.body && hade.matches(":focus-visible"))) hade = null;
    $$("input[type=radio]").forEach(function (e) { if (steg[e.name] && steg[e.name].typ === "ett") { e.checked = String(val[e.name]) === e.value; var l = r.las[e.name + "." + e.value]; e.disabled = !!l; } });
    $$("[data-lagg]").forEach(function (e) {
      var k = e.getAttribute("data-lagg").split("."), n = (val[k[0]] || {})[k[1]] || 0, l = r.las[k[0] + "." + k[1]];
      e.setAttribute("aria-pressed", (k[2] ? n === k[2] : !!n) ? "true" : "false"); e.disabled = !!l;
    });
    $$("[data-rad]").forEach(function (e) {
      var k = e.getAttribute("data-rad").split("."), l = r.las[k.join(".")], n = steg[k[0]].typ === "ett" ? +(String(val[k[0]]) === k[1]) : val[k[0]][k[1]] || 0;
      e.toggleAttribute("data-vald", !!n); e.toggleAttribute("data-last", !!l);
    });
    $$("[data-antal]").forEach(function (e) { var k = e.getAttribute("data-antal").split("."); e.textContent = (val[k[0]] || {})[k[1]] || 0; });
    $$("[data-fler],[data-farre]").forEach(function (e) {
      var upp = e.hasAttribute("data-fler"), k = (e.getAttribute("data-fler") || e.getAttribute("data-farre")).split("."), s = steg[k[0]];
      if (s.typ === "ett") { var i = s.val.map(function (x) { return String(x.id); }).indexOf(String(val[k[0]])), m = i + (upp ? 1 : -1); e.disabled = m < 0 || m >= s.val.length || !!r.las[k[0] + "." + s.val[m].id]; }
      else { var n = val[k[0]][k[1]] || 0; if (typeof n === "string") n = 1; var mest = (r.mest || {})[k.join(".")]; e.disabled = upp ? n >= Math.min(finns(s, k[1]).max || 1, mest == null ? Infinity : mest) : n <= 0; }
    });
    $$("[data-prisfor]").forEach(function (e) { var k = e.getAttribute("data-prisfor"), p = r.priser && r.priser[k]; if (p != null) satt(e, e.getAttribute("data-form") === "tal" ? tal(p) : (e.getAttribute("data-form") === "plus" ? (p < 0 ? "\u2212" : "+") + kr(Math.abs(p)) : kr(p))); });
    $$("[data-ut]").forEach(function (e) {
      var n = e.getAttribute("data-ut"), v = slaUpp(n); if (v == null) v = "";
      if (typeof v === "number") v = e.getAttribute("data-form") === "tal" ? tal(v) : KRONOR.test(n) ? kr(v) : String(v).replace(".", ",");
      satt(e, v);
    });
    $$("[data-om]").forEach(function (e) { e.hidden = !stammer(e.getAttribute("data-om")); });
    $$("[data-omej]").forEach(function (e) { e.hidden = stammer(e.getAttribute("data-omej")); });
    Object.keys(steg).forEach(function (k) { if (steg[k].typ === "ett") rot.setAttribute("data-v-" + k, val[k]); else rot.setAttribute("data-v-" + k, Object.keys(val[k]).join(" ")); });
    rot.toggleAttribute("data-elavtal", r.elavtal);
    if (hade && (hade.disabled || !hade.getClientRects().length || getComputedStyle(hade).visibility === "hidden")) {
      var ram = hade.closest("[data-rad],.stegare,li,fieldset"), kan = ram ? $$("button,input", ram).filter(function (x) { return x !== hade && !x.disabled && x.tabIndex >= 0 && x.getClientRects().length && getComputedStyle(x).visibility !== "hidden"; }) : [];
      var nasta = kan.filter(function (x) { return x.matches(hade.hasAttribute("data-farre") ? "[data-lagg],[data-fler]" : "[data-farre]"); })[0] || kan[0];
      if (nasta) nasta.focus({ preventScroll: true });
    }
  }
  function satt(e, t) { t = hel(t); if (e.getAttribute("data-form") === "bryts") t = t.replace(/\u00a0(?=kWh)/, " "); if (e.textContent !== t) e.textContent = t; }
  var rost, klocka, tidiga = svarat ? [] : $$("input[type=radio]:checked").filter(function (e) { return !e.defaultChecked; });
  function ut(orsak) {
    berakna(); fyll();
    if (orsak && !svarat) try { if (lank && settLank.indexOf(lank) < 0) settLank.push(lank); localStorage.setItem(nyckel, JSON.stringify({ lankar: settLank, val: val, undan: undan, innan: innan, iPaketet: iPaketet, eget: eget })); } catch (_) {}
    lyss.forEach(function (f) { f(r, orsak); });
    if (orsak && rost) sagPris();
    passa();
  }
  function sagPris() {
    clearTimeout(klocka); klocka = setTimeout(function () { rost.textContent = r.kanAccepteras === false || rot.hasAttribute("data-utkast") ? (D.saljare && D.saljare.fornamn || "Vi") + " behöver räkna på priset." : "Ditt pris är " + kr(r.attBetala) + (D.exmoms ? " exklusive moms." : "."); }, 500);
  }
  function sattVal(s, id) {
    if (!steg[s] || !finns(steg[s], id) || r.las[s + "." + id] || String(val[s]) === String(id)) return;
    var bar = r.ingarNu || {}, forr = kopia(val), nu; val[s] = String(id); berakna(); nu = r.ingarNu || {};
    Object.keys(nu).forEach(function (k) { if (!(k in bar)) { var p = k.split("."); innan[k] = (forr[p[0]] || {})[p[1]] || 0; if (!innan[k] && iPaketet[k]) val[p[0]][p[1]] = iPaketet[k]; } });
    Object.keys(bar).forEach(function (k) { if (k in nu) return; var p = k.split("."); iPaketet[k] = val[p[0]][p[1]] || 0; if (innan[k]) val[p[0]][p[1]] = innan[k]; else delete val[p[0]][p[1]]; delete innan[k]; });
    foljMed(s, forr); ut(s);
  }
  function foljMed(s, forr) {
    if (!rakna.folj || s !== "storlek") return; if (!eget) eget = { storlek: forr[s], tillagg: {} };
    var F = rakna.folj(D, eget.storlek, val[s], Object.assign({}, val.tillagg, eget.tillagg)); eget.ord = F.ord;
    Object.keys(F.tillagg).forEach(function (k) { if (!(k in eget.tillagg)) eget.tillagg[k] = forr.tillagg[k] || 0; if (F.tillagg[k]) val.tillagg[k] = F.tillagg[k]; else delete val.tillagg[k]; });
  }
  function antal(s, id, n) {
    if (n === undefined) return (val[s] || {})[id] || 0;
    var x = finns(steg[s], id), k = s + "." + id; if (!x) return;
    if (r.las[k]) { if (!n && undan[k]) { delete undan[k]; ut(s); } return; }
    n = rena(x, n); if (eget && s === "tillagg" && id in eget.tillagg) eget = null;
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
    var minst = finns(s, k[1]).min || 1; antal(k[0], k[1], upp ? harNu + 1 : harNu <= minst ? 0 : harNu - 1);
  }
  history.scrollRestoration = "manual";
  function skicka(id, data, falt) { return X ? X.svar(id, window.Offert, falt) : PROV ? Promise.resolve(data) : Promise.reject(); }
  var bilagor = [];
  function bilaga(fil) { bilagor = fil ? [fil] : []; return X ? X.foto(fil) : PROV ? Promise.resolve(true) : Promise.reject(); }
  function underlag(mer) { return Object.assign({ offertnr: D.offertnr, id: D.id, val: kopia(val), attBetala: r.attBetala }, bilagor.length ? { bilagor: bilagor } : null, mer); }
  var TEL = (D.saljare && D.saljare.tel || "010-265 79 79").replace(/ /g, "\u00a0");
  function vy(v, fokus) {
    rot.dataset.vy = v; if (v !== "offert") rot.setAttribute("data-svarat", "");
    if (fokus) { scrollTo({ top: 0, behavior: "instant" }); var h = $('[data-vy-bara~="' + v + '"] h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
    listen(); lyss.forEach(function (f) { f(r, "vy"); });
  }
  var egetSteg = 0, stegTid, oppnad = 0, stangd = -400;
  document.addEventListener("click", function (e) { if (e.detail && performance.now() - stangd < 400) { e.preventDefault(); e.stopPropagation(); } }, true);
  function oppna(id) { var d = document.getElementById("ruta-" + id); if (!d || d.open) return; d.fran = document.activeElement; d.pris = r.attBetala; d.showModal(); d.scrollTop = 0; oppnad = performance.now(); history.pushState({ ruta: id }, ""); passa(); }
  function tillbaka(d) {
    var x = d.fran && !d.fran.getClientRects().length && $$('[data-ruta="' + d.id.slice(5) + '"]').filter(function (b) { return b.className === d.fran.className && b.getClientRects().length; })[0]; if (x) x.focus({ preventScroll: true });
    if (d.pris !== r.attBetala) { rost.textContent = ""; sagPris(); }
  }
  var vymeta = $('meta[name="viewport"]'), vybas = vymeta && vymeta.content, vybred = 0, vyskarm = 0, vynyss = 0, vyratt = 0, vyantal = 0, vydel = 1, storlek = 1;
  function textstorlek() {
    var s = document.createElement("div"); s.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;font:20px/1 monospace"; s.textContent = "0";
    document.body.appendChild(s); storlek = s.getBoundingClientRect().height / 20 || 1; s.remove();
  }
  function passa(igen) {
    var v = window.visualViewport; if (!vymeta || !v) return;
    var skarm = Math.round(v.width * v.scale), yta = rot.clientWidth, ruta = $("dialog[open]");
    if (vybred && Math.abs(skarm / vyskarm - 1) < .02 && Math.abs(yta - vybred) < 2) vyratt = 1;
    else if (vybred) {
      if (!vyratt && Date.now() - vynyss < 800) return setTimeout(passa, 200, true);
      vymeta.content = vybas; vybred = 0;
      if (!vyratt || (vyantal += Date.now() - vynyss < 1500 ? 5 : 1) > 12) vymeta = null;
      else setTimeout(passa, 150);
      return;
    }
    if (!vybred) vydel = Math.abs(skarm / yta - 1) > .04 ? skarm / yta : 1;
    var css = skarm / vydel, bred = Math.ceil(Math.min(Math.max(rot.scrollWidth, ruta ? yta + ruta.scrollWidth - ruta.clientWidth : 0, css * storlek / 1.5, 268), Math.max(css * 1.6, 268), css < 768 ? 767 : css < 1100 ? 1099 : css));
    if (bred <= yta + 1) return;
    if (igen !== true) return setTimeout(passa, 150, true);
    vybred = bred; vyskarm = skarm; vynyss = Date.now(); vyratt = 0;
    vymeta.content = vybas.replace("width=device-width, initial-scale=1", "width=" + Math.round(bred * vydel) + ", initial-scale=" + (skarm / bred / vydel).toFixed(4));
    setTimeout(passa, 150, true);
  }
  function ettSteg() { egetSteg++; clearTimeout(stegTid); stegTid = setTimeout(function () { egetSteg = 0; }, 3000); history.back(); }
  function stang(id) { var d = document.getElementById("ruta-" + id); if (d && d.open) d.close(); }
  function utanfor(d, x, y) { var k = d.getBoundingClientRect(); return x < k.left || x > k.right || y < k.top || y > k.bottom; }
  function starta() {
    document.addEventListener("touchstart", function () {}, { passive: true });
    rost = document.createElement("p"); rost.className = "dold"; rost.setAttribute("role", "status"); document.body.appendChild(rost);
    $$("dialog").forEach(function (d) {
      d.addEventListener("click", function (e) {
        if ((e.detail && performance.now() - oppnad < 600) || (pagar && e.target.closest("[data-stang]"))) { e.preventDefault(); e.stopPropagation(); return; }
        if (!pagar && ((e.target === d && e.detail && utanfor(d, e.clientX, e.clientY)) || e.target.closest("[data-stang]"))) d.close();
      }, true);
      d.addEventListener("cancel", function (e) { if (pagar) e.preventDefault(); });
      d.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.repeat) e.preventDefault(); }, true);
      d.addEventListener("touchmove", function (e) { var t = e.touches[0], a = document.activeElement; if (e.touches.length > 1 || (a && a.tagName === "TEXTAREA")) return; if (d.scrollHeight <= d.clientHeight || utanfor(d, t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
      d.addEventListener("close", function () { stangd = performance.now(); tillbaka(d); var k = history.state && history.state.ruta; if (k && !egetSteg && !$("#ruta-" + k + "[open]")) ettSteg(); });
    });
    addEventListener("popstate", function () {
      var kvar = history.state && history.state.ruta, o = $("dialog[open]");
      if (egetSteg) {
        if (!--egetSteg) clearTimeout(stegTid); if (o && !kvar) history.pushState({ ruta: o.id.replace("ruta-", "") }, ""); else if (!o && kvar) ettSteg(); return;
      }
      $$("dialog[open]").forEach(function (d) { if (d.id !== "ruta-" + kvar) d.close(); });
    });
    document.addEventListener("click", function (e) {
      var fler = e.target.closest(".fler > summary"); if (fler) { setTimeout(function () { var rad = $("li", fler.parentNode); if (rad) { rad.tabIndex = -1; rad.style.outline = "0"; rad.focus({ preventScroll: true }); } }, 0); return; }
      var t = e.target.closest("[data-acceptera],[data-ruta],[data-dela],[data-svar]"); if (!t) return;
      if (t.hasAttribute("data-acceptera")) return oppna("acceptera");
      if (t.hasAttribute("data-ruta")) return oppna(t.getAttribute("data-ruta"));
      if (t.hasAttribute("data-dela")) return dela(t);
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
          var vantan = svara(id, falt, function () { t.value = ""; f.hidden = true; var k = $("[data-klar]", f.parentNode); k.hidden = false; $("h2", k).focus(); });
          if (vantan) { t.readOnly = true; vantan.then(function () { t.readOnly = false; }); }
        }
      });
    });
    $("#ruta-fraga") && $("#ruta-fraga").addEventListener("close", function () { var f = $("form", this), k = $("[data-klar]", this); f.hidden = false; k.hidden = true; $("[data-svarsrad]", f).textContent = ""; $("textarea", f).removeAttribute("aria-invalid"); });
    $("#ruta-fraga textarea") && $("#ruta-fraga textarea").addEventListener("input", function () { if (this.getAttribute("aria-invalid") !== "true" || !this.value.trim()) return; this.removeAttribute("aria-invalid"); $("[data-svarsrad]", this.form).textContent = ""; });
    var omslag = function () { var b = $(".scen__betyg"), h = $(".scen h1"); if (!b || !h) return; b.hidden = false; b.hidden = h.getBoundingClientRect().bottom > b.getBoundingClientRect().top + 4; };
    omslag(); addEventListener("resize", omslag); if (document.fonts) document.fonts.ready.then(omslag);
    textstorlek(); addEventListener("resize", function () { textstorlek(); passa(); }); document.addEventListener("toggle", passa, true); if (document.fonts) document.fonts.ready.then(passa);
    var oppnade = [];
    var papper = function () { if (!oppnade.length) { oppnade = $$("main details:not([open])"); oppnade.forEach(function (d) { d.open = true; }); } }, skarm = function () { oppnade.forEach(function (d) { d.open = false; }); oppnade = []; };
    addEventListener("beforeprint", papper); addEventListener("afterprint", skarm);
    var ark = window.matchMedia && matchMedia("print"); if (ark && ark.addEventListener) ark.addEventListener("change", function (e) { (e.matches ? papper : skarm)(); });
    vakta(synliga, .5, $$("main [data-acceptera]")); vakta(slut, 0, $$("[data-listslut]"));
    tidiga.forEach(function (e) { if (steg[e.name] && steg[e.name].typ === "ett") return sattVal(e.name, e.value); e.checked = true; e.dispatchEvent(new Event("change", { bubbles: true })); });
    ut(); var o = X ? X.vy : PROV ? q.get("vy") : ""; visaTid(X && X.at || Date.now()); vy(["tack", "avbojd", "bokat", "angrad"].indexOf(o) < 0 || !$('[data-vy-bara~="' + o + '"]') ? "offert" : o);
    rot.setAttribute("data-klar", "");
    addEventListener("pageshow", function (e) { if (e.persisted && X && rot.dataset.vy === "offert") return location.reload(); ut(); });
    if (history.state && history.state.ruta) ettSteg();
    var plats = "plats-" + nyckel, nav = (performance.getEntriesByType("navigation") || [])[0];
    try { if (nav && nav.type !== "navigate" && rot.dataset.vy === "offert") scrollTo({ top: +sessionStorage.getItem(plats) || 0, behavior: "instant" }); } catch (_) {}
    addEventListener("pagehide", function () { try { sessionStorage.setItem(plats, rot.dataset.vy === "offert" ? Math.round(scrollY) : 0); } catch (_) {} });
    if (window.tidigt) { var t0 = window.tidigt; window.tidigt = null; t0.click(); }
  }
  var pagar = false;
  function sag(rad, text) { if (rad) rad.innerHTML = esc(text || "").replace("{tel}", '<a class="hel" href="tel:+46' + TEL.replace(/\D/g, "").slice(1) + '">' + esc(TEL) + "</a>"); }
  function svara(id, mer, sen) {
    var ruta = $("#ruta-" + id), rad = $("[data-svarsrad]", ruta), knapp = $(".knapp", ruta); if (knapp && knapp.hasAttribute("aria-busy")) return;
    if (pagar) { sag(rad, "Det du nyss skickade är på väg. Tryck igen om en liten stund."); return; }
    pagar = true; sag(rad); if (knapp) knapp.setAttribute("aria-busy", "true");
    function slapp(text) { pagar = false; clearTimeout(tyst); if (knapp) knapp.removeAttribute("aria-busy"); sag(rad, text); }
    var tyst = setTimeout(function () { pagar = false; sag(rad, "Det tar längre tid än vanligt. Vänta kvar, eller ring {tel}."); }, 10000), skickat = JSON.stringify(val);
    return skicka(id, underlag(mer), mer).then(function (s) { slapp();
      if (X && id === "acceptera" && skickat !== JSON.stringify(val)) return location.reload();
      sen(s); }, function (f) {
      f = f || {}; var annan = $("dialog[open]"); if (annan && annan !== ruta) annan.close(); if (!ruta.open) oppna(id); slapp(f.text || "Det gick inte att skicka. Försök igen, eller ring {tel}.");
      if (f.rita) { ut(); knapp.setAttribute("aria-busy", "true"); setTimeout(function () { knapp.removeAttribute("aria-busy"); }, 1500); }
      if (f.laddaOm) { knapp.setAttribute("aria-busy", "true"); var om = function () { location.reload(); }; setTimeout(om, f.laddaOm); ruta.addEventListener("close", om); }
    });
  }
  function landa(id, nytt) { return function (s) { visaTid(s && s.at || Date.now()); $$("main dialog[open]").forEach(function (x) { x.close(); }); stang(id); vy(s && s.vy || nytt, true); }; }
  function visaTid(ms) { var d = new Date(ms), t = d.toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" }); $$("[data-idag]").forEach(function (e) { e.textContent = t; }); $$("[data-klockan]").forEach(function (e) { e.textContent = d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" }).replace(":", "."); }); }
  function egenLank() { var u = new URL(location.href); u.searchParams.delete("vy"); u.searchParams.delete("v"); u.searchParams.set("val", skrivLank()); u.hash = ""; return u.href; }
  function dela(knapp) {
    var adress = knapp.getAttribute("data-dela") || egenLank(), vara = (r.produkt || D.produkt || D.jobb || {}).namn, kvar = knapp.kvar = knapp.kvar || knapp.innerHTML;
    function kopiera() { (navigator.clipboard ? navigator.clipboard.writeText(adress) : Promise.reject()).then(function () { knapp.textContent = rost.textContent = "Länken är kopierad"; clearTimeout(knapp.klocka); knapp.klocka = setTimeout(function () { knapp.innerHTML = kvar; rost.textContent = ""; }, 5000); }, function () { prompt("Kopiera länken:", adress); }); }
    if (navigator.share && matchMedia("(pointer: coarse)").matches) navigator.share({ title: knapp.getAttribute("data-dela-titel") || "Offert från Ampy" + (vara ? ": " + vara : ""), url: adress }).catch(function (f) { if (f.name !== "AbortError") kopiera(); }); else kopiera();
  }
  var synliga = new Set(), slut = new Set(), BRED = matchMedia("(min-width: 1100px)"), TVAR = matchMedia("(orientation: landscape) and (max-width: 1099px)");
  function listen() {
    var l = $(".list"), forsta = $("main [data-acceptera]"); if (!l) return;
    var bort = rot.dataset.vy !== "offert" || rot.hasAttribute("data-svarat") || synliga.size + slut.size > 0 || !forsta || (forsta.getBoundingClientRect().top > 0 && !(TVAR.matches && forsta.getBoundingClientRect().bottom > innerHeight)) || (BRED.matches && $$("[data-listslut]").some(function (e) { return e.getBoundingClientRect().bottom < 0; }));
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
  rot.removeAttribute("data-utan");
  window.Offert = { still: still, sag: sag, bilaga: bilaga, D: D, lank: skrivLank, get val() { return val; }, get r() { return r; }, steg: steg, pa: function (f) { lyss.push(f); if (r) f(r); }, satt: sattVal, antal: antal,
    elavtal: function (ja) { ja = !!ja; if (ja !== val.elavtal) { val.elavtal = ja; ut("elavtal"); } }, kr: kr, tal: tal, esc: esc, vy: vy, oppna: oppna, stang: stang, dela: dela, visa: visa, $: $, $$: $$ };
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
    var ord = lagt.length > 1 ? "Med " + lagt.length + " jobb till" : lagt[0] ? "Med " + namn(lagt[0], val[lagt[0].id]) : "";
    if (rad.textContent !== ord) rad.textContent = ord; rad.hidden = !ord;
  });
})();
(function () {
  if (!window.Offert) return;
  var O = window.Offert, rot = O.$(".fallor"); if (!rot) return;
  var ingar = O.$('[data-fallor="ingar"] ul', rot), kostnader = O.$$("[data-text]:not([data-om])"), summa = O.$(".fallor__summa", rot), tjanst = O.$("[data-fallor-tjanst]", rot);
  function ren(s) { return s.replace(/\u00a0/g, " "); }
  O.listor = function () {
    return (O.D.tjanster || []).map(function (t) {
      var v = (t.varianter || []).filter(function (x) { return x.id === O.val.tjanster[t.id]; })[0];
      return v && v.ingar ? "<p>" + O.esc(v.kvitto || v.radnamn || v.rad || t.namn + ", " + v.namn) + '</p><ul class="bockar">' + v.ingar.map(function (x) { return "<li>" + O.esc(x) + "</li>"; }).join("") + "</ul>" : "";
    }).join("");
  };
  O.pa(function (r) {
    if (ingar && r.ingar) { var h = r.ingar.map(function (t) { return "<li>" + O.esc(t) + "</li>"; }).join(""); if (ingar.innerHTML !== h) ingar.innerHTML = h; }
    if (tjanst) { var h2 = O.listor(); if (tjanst.innerHTML !== h2) tjanst.innerHTML = h2; }
    if (r.tillkomma) { var finns = r.tillkomma.map(ren); kostnader.forEach(function (li) { li.hidden = finns.indexOf(ren(li.getAttribute("data-text"))) < 0; }); }
    O.$$("[data-fallor-tak]", rot).forEach(function (e) {
      var t = O.D.tjanster.filter(function (x) { return x.id === e.getAttribute("data-fallor-tak"); })[0], mer = t.varianter.map(function (v) { return ((r.priser || {})["tjanster." + t.id + "." + v.id] || v.pris) / v.pris; });
      e.hidden = !mer.some(function (m) { return m > 1.001; }); e.textContent = mer.every(function (m) { return m > 1.999; }) ? "Avdraget är slut" : "Avdraget räcker inte till allt";
    });
    if (!summa) return;
    var kr = (r.tjansterSumma || 0) - r.rader.reduce(function (a, x) { return a + (x.id.indexOf("tjanster.") || rot.querySelector('[data-rad="' + x.id + '"]') ? 0 : x.pris); }, 0);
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
  function tidFran() { var e = O.$$("[data-tid-fran]").filter(function (x) { return !x.hidden; })[0]; return e && e.getAttribute("data-tid-fran"); }
  function rader() { return O.r.fryst ? O.r.rader : Val.rader(O.D, O.steg, O.val, O.r, tidFran()); }
  O.pa(function () { var h = Val.kvitto(O.D, O.r, rader(), O.esc, O.tal); O.$$(".summering__kvitto").forEach(function (dl) { dl.innerHTML = h; }); });
  var omslag = O.$("main .scen"), ramar = O.$$(".summering__bild"), matt = {}; if (!omslag || !ramar.length) return;
  function varan() { var tavla = O.$$(".scen__tavla", omslag).filter(synlig).pop(); return (tavla ? O.$$(".lager", tavla).filter(synlig) : []).concat(O.$$(".torn img[data-syns]", omslag)); }
  if (varan().length || O.$(".torn img", omslag)) ramar.forEach(function (ram) { ram.hidden = false; });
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
    var bilder = varan(); if (!bilder.length) { ramar.forEach(function (ram) { ram.hidden = true; }); return; }
    bilder.forEach(function (b) {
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
  });
})();
(function () {
  "use strict";
  var $ = Offert.$, $$ = Offert.$$, rot = document.documentElement, redan = rot.hasAttribute("data-svarat");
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
    var kopia = scen.cloneNode(true); $$("[data-vantar]", kopia).forEach(function (e) { e.removeAttribute("data-av"); e.hidden = false; });
    $$("[data-av], [hidden], .scen__text, .scen__betyg", kopia).forEach(function (e) { e.remove(); });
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
  function ingar(r) {
    var rad = $("[data-svar-ingar]"); if (!rad || redan) return;
    var lista = $("[data-svar-lista]", rad), till = $("[data-svar-tjanst]", rad);
    if (lista && r.ingar) lista.innerHTML = r.ingar.map(function (x) { return "<li>" + Offert.esc(x) + "</li>"; }).join("");
    if (till && Offert.listor) till.innerHTML = Offert.listor();
  }
  Offert.pa(function (r, orsak) {
    if (orsak !== "vy" || rot.dataset.vy !== "tack") return;
    ingar(r);
    $$(".svar--tack").forEach(function (m) { if (rot.hasAttribute("data-klar")) m.setAttribute("data-nyss", ""); bilden($(".svar__bild", m)); });
  });
})();
var utanSkap = false, radenUnderPriset;
(function () {
  var kort = Offert.$('input[name="plats"][value="1"]'), inne = Offert.$('input[name="plats"][value="0"]'), pris = Offert.$('[data-mer="tillagg.voltguard"]'), ring = Offert.$("[data-ryms-inte]"), skap = Offert.$("[data-ryms]"); if (!kort) return;
  if (Offert.steg.storlek.val[0].ryms === undefined) return;
  inne.addEventListener("click", function () { Offert.still(inne, function () { Offert.antal("tillagg", "voltguard", 0); }); });
  Offert.pa(function (r) {
    var ryms = Offert.steg.storlek.val.filter(function (v) { return v.id === Offert.val.storlek; })[0].ryms !== false;
    kort.disabled = !ryms; pris.hidden = skap.hidden = !ryms; ring.hidden = ryms; utanSkap = r.undan.indexOf("tillagg.voltguard") >= 0;
  });
})();
(function () {
  var $ = Offert.$, $$ = Offert.$$, scen = $(".scen"), inne = $(".scen > .inne"), ute = $(".scen > .ute"), mini = $("[data-mini]"), h1 = $("h1", scen), torn = $$("[data-torn]", scen);
  function visaUte() {
    if (!Offert.antal("tillagg", "voltguard")) { ute.removeAttribute("data-vantar"); return ute.setAttribute("data-av", ""); }
    var foto = $("img", ute); ["srcset", "src"].forEach(function (a) { if (foto.hasAttribute("data-" + a)) { foto.setAttribute(a, foto.getAttribute("data-" + a)); foto.removeAttribute("data-" + a); } });
    if (ute.hasAttribute("data-av")) ute.setAttribute("data-vantar", "");
    function klar() { if (Offert.antal("tillagg", "voltguard")) { ute.removeAttribute("data-av"); ute.removeAttribute("data-vantar"); } }
    foto.decode ? foto.decode().then(klar, klar) : klar();
  }
  if (!torn.length) { if (ute) Offert.pa(visaUte); return; }
  var lugn = matchMedia("(prefers-reduced-motion: reduce)"), val = Offert.steg.storlek.val, forval = val.findIndex(function (v) { return v.id === Offert.steg.storlek.forval; }), skugga = $(".golvskugga", scen), nu = null, vill = null, rorelse = null;
  function hamta(b) { if (!b.getAttribute("src")) b.src = b.getAttribute("data-src"); return b; }
  function still(n) { torn.forEach(function (b, i) { b.toggleAttribute("data-av", i !== n); b.style.clipPath = ""; }); }
  function byt(n) {
    var fran = nu; nu = n; if (mini) $(".lager.star", mini).src = torn[n].src; $$("[data-solis]").forEach(function (e) { e.style.setProperty("--x", val[n].solis - e.getAttribute("data-solis")); }); kamera(); if (rorelse) { rorelse.onfinish = null; rorelse.cancel(); rorelse = null; }
    if (fran === null || lugn.matches) return still(n);
    var upp = n > fran, minst = Math.min(n, fran), b = torn[Math.max(n, fran)], uppe = { opacity: 0, translate: "0 -5%" }, plats = { opacity: 1, translate: "0 0" };
    still(minst); b.removeAttribute("data-av"); b.style.clipPath = torn[minst].getAttribute("data-fog");
    rorelse = b.animate(upp ? [uppe, { opacity: 1, offset: .4 }, plats] : [plats, uppe], { duration: upp ? 240 : 160, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "forwards" });
    rorelse.onfinish = function () { rorelse.cancel(); rorelse = null; still(n); };
  }
  function bredd(matt) { return Math.max.apply(null, matt.map(function (d) { return d[1]; })); }
  function backa(e, matt, hej, alla) {
    var ram = e.parentNode, W = ram.clientWidth, H = ram.clientHeight, s = e.offsetWidth, m = getComputedStyle(e), o = m.transformOrigin.split(" ").map(parseFloat), x = o[0], y = o[1],
      hit = x + e.offsetLeft, fot = y + e.offsetTop, b = bredd(matt) * s;
    var k = Math.min.apply(null, (alla || [matt]).map(function (matt) {
      var k = Math.min(1, (fot - m.getPropertyValue("--tak")) / (matt[0][0] * s), ((hej ? hit : W) - 24) / (bredd(matt) * s));
      if (hej) matt.forEach(function (d) { k = Math.min(k, Math.max((fot - hej.under - hej.luft) / (d[0] * s), (hit - hej.hoger - hej.luft) / (d[1] * s))); });
      if (hej && fot > hej.betygTopp - 12) k = Math.min(k, (hit - hej.betyg - 16) / ((matt[1] && !val[nu].solis ? matt[1] : matt[0])[1] * s));
      return k;
    }));
    k = Math.max(k, W / s, H / s);
    function tack(kant, ram) { return Math.max(ram - s * k, Math.min(0, kant)); }
    e.style.setProperty("--k", k);
    e.style.setProperty("--dx", tack(hit - x * k + (hej ? 0 : (b - bredd(val[0].matt) * s) * k / 2), W) - hit + x * k + "px");
    var ny = tack(fot - y * k, H) + y * k; e.style.setProperty("--dy", ny - fot + "px");
    if (e === inne) {
      var kr = Math.min(1, (ny - m.getPropertyValue("--tak")) / (matt[0][0] * s * k)), nx = tack(hit - x * k, W) + x * k;
      if (matt[1] && !val[nu].solis) kr = Math.min(kr, Math.max((ny - hej.under - 16) / (matt[1][0] * s * k), (nx - hej.hoger - 16) / (matt[1][1] * s * k)));
      e.style.setProperty("--krymp", kr); e.style.setProperty("--krympfot", 100 * (x - torn[0].offsetLeft) / torn[0].offsetWidth + "% " + (y - torn[0].offsetTop) + "px");
    }
  }
  function kamera() {
    var o = scen.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(h1); t = t.getBoundingClientRect(); var b = $(".scen__betyg", scen).getBoundingClientRect(), hej = { under: t.bottom - o.top, hoger: t.right - o.left, betyg: b.right - o.left, betygTopp: b.top - o.top, luft: innerWidth < 768 ? 16 : 32 };
    backa(inne, val[nu].matt, hej, val.slice(0, Math.max(nu, forval + 2) + 1).map(function (v) { return v.matt; }));
    skugga.style.setProperty("--w", 100 * inne.style.getPropertyValue("--krymp") * (val[nu].matt[1] && !val[nu].solis ? val[nu].matt[1] : val[nu].matt[0])[1]); if (ute) backa(ute, [[.45, .28]], hej); if (mini) backa(mini, val[nu].matt);
  }
  Offert.pa(function (r, orsak) {
    var n = val.findIndex(function (x) { return x.id === Offert.val.storlek; });
    if (n !== vill) { vill = n; var b = hamta(torn[n]), klar = function () { if (vill === n && nu !== n) byt(n); }; if (nu === null || b.complete && b.naturalWidth) klar(); else b.decode().then(klar, klar); }
    if (ute) visaUte();
    if (orsak === "storlek" && !lugn.matches) $(".kop .pris").animate([{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], { duration: 160, easing: "cubic-bezier(.2, 0, 0, 1)" });
  });
  addEventListener("resize", kamera); if (document.fonts) document.fonts.ready.then(kamera);
  addEventListener("load", function () { torn.forEach(hamta); });
})();
[["strom", "reservkraft", "odrift"], ["plats", "tillagg", "voltguard"]].forEach(function (x) {
  var val = Offert.$$('input[name="' + x[0] + '"]'); if (!val.length) return;
  val.forEach(function (e) { e.addEventListener("change", function () { Offert.still(e, function () { Offert.antal(x[1], x[2], +e.value); }); }); });
  Offert.pa(function () { val.forEach(function (e) { e.checked = +e.value === (Offert.antal(x[1], x[2]) ? 1 : 0); }); });
});
(function () {
  var D = Offert.D, rad = Offert.$("[data-bygger]"), besked = Offert.$("[data-besked]"), tryckt = null;
  function kopia(x) { return JSON.parse(JSON.stringify(x)); }
  function valt(id) { return Offert.steg[id].val.filter(function (x) { return x.id === Offert.val[id]; })[0]; }
  document.addEventListener("click", function (e) { var li = e.target.closest('[data-fallor="tjanster"] li'); tryckt = li && { li: li, topp: li.getBoundingClientRect().top }; }, true);
  var forslag = Offert.$("[data-forslag]");
  radenUnderPriset = function () {
    var s = Offert.steg.storlek, ord = utanSkap ? "Utan skåp. " + valt("storlek").lagring + " ryms inte i det" : "", bytt = !ord && String(Offert.val.storlek) !== String(s.forval);
    if (besked.textContent !== ord) besked.textContent = ord; besked.hidden = !ord; forslag.hidden = !bytt; rad.hidden = !!ord || bytt;
  };
  forslag.addEventListener("click", function () { Offert.still(forslag, function () { Offert.satt("storlek", Offert.steg.storlek.forval); }); var fler = Offert.$('.kop [data-fler="storlek"]'); (fler.disabled ? Offert.$('.kop [data-farre="storlek"]') : fler).focus({ preventScroll: true }); });
  Offert.pa(function (r) {
    Offert.$$("[data-mer]").forEach(function (e) {
      var k = e.getAttribute("data-mer").split("."), bas = kopia(Offert.val);
      if (Offert.antal(k[0], k[1])) {
        var efter = k[0] === "reservkraft"; bas.tjanster = {};
        if (bas.tillagg) Offert.steg.tillagg.val.forEach(function (v) { if (efter) delete bas.tillagg[v.id]; if (v.id === k[1]) efter = true; });
      }
      function pris(n) { var val = kopia(bas); val[k[0]][k[1]] = n; return Rakna.batteri(kopia(D), val).total; }
      var mer = pris(1) - pris(0), eget = r.priser[k.join(".")], tak = Offert.$('[data-tak="' + k.join(".") + '"]');
      e.textContent = mer ? (e.hasAttribute("data-utan-plus") ? "" : "+") + Offert.kr(mer) : "Ingår";
      tak.hidden = e.hidden || !(mer > eget); tak.textContent = mer >= 2 * eget ? "Avdraget är slut" : "Avdraget räcker inte till allt";
    });
    radenUnderPriset(r);
    if (tryckt) { var steg = tryckt.li.getBoundingClientRect().top - tryckt.topp; tryckt = null; if (steg) scrollBy({ top: steg, behavior: "instant" }); }
  });
})();
