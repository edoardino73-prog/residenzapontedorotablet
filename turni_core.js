/* NVS-TURNI: logica dei turni del personale (nessun accesso al database: solo calcoli e controlli).
   Usato da turni.html (desktop) e tablet_turni.html. Si puo' provare anche da terminale (node). */
(function (W) {
  'use strict';
  var T = {};
  var p2 = function (n) { return String(n).padStart(2, '0'); };

  /* ================= catalogo di partenza (preso dal foglio «Turni EFFETTIVI» di ottobre 2026) ================= */
  T.GRUPPI_BASE = [
    { id: 'SERV', nome: 'Pulizie, cucina, animazione' },
    { id: 'OSS', nome: 'OSS' },
    { id: 'INF', nome: 'Infermieri' },
    { id: 'FISSI', nome: 'Coordinatore e direttore sanitario' }
  ];
  /* tipo: lavoro | riposo | smonto | assenza | fisso.  orario: blocchi «HH:MM-HH:MM» separati da «/» (se la fine e' prima dell'inizio, finisce il giorno dopo).
     oreConteggio: ore che il foglio conta per quel turno (puo' essere diverso dalle ore dell'orario). */
  T.SIGLE_BASE = [
    { sigla: '1', nome: 'Mattina', gruppi: ['OSS'], tipo: 'lavoro', orario: '06:00-14:00', oreConteggio: 8, colore: '#bfdbfe' },
    { sigla: '2', nome: 'Pomeriggio', gruppi: ['OSS'], tipo: 'lavoro', orario: '14:00-22:00', oreConteggio: 8, colore: '#fde68a' },
    { sigla: '3', nome: 'Notte', gruppi: ['OSS'], tipo: 'lavoro', orario: '22:00-06:00', oreConteggio: 8, colore: '#c4b5fd' },
    { sigla: '1C', nome: 'Mattina corta', gruppi: ['OSS'], tipo: 'lavoro', orario: '06:00-13:00', oreConteggio: 7, colore: '#dbeafe' },
    { sigla: '2C', nome: 'Sera corta', gruppi: ['OSS'], tipo: 'lavoro', orario: '16:30-19:30', oreConteggio: 3, colore: '#fed7aa' },
    { sigla: '3C', nome: 'Pomeriggio-sera', gruppi: ['OSS'], tipo: 'lavoro', orario: '15:00-21:00', oreConteggio: 6, colore: '#fecdd3' },
    { sigla: 'SPZ', nome: 'Spezzato', gruppi: ['OSS'], tipo: 'lavoro', orario: '06:00-13:00/15:00-20:00', oreConteggio: 12, colore: '#a7f3d0' },
    { sigla: 'F1', nome: 'Infermiere mattina', gruppi: ['INF'], tipo: 'lavoro', orario: '08:00-14:00', oreConteggio: 5, colore: '#bfdbfe' },
    { sigla: 'F2', nome: 'Infermiere pomeriggio', gruppi: ['INF'], tipo: 'lavoro', orario: '15:00-20:00', oreConteggio: 4, colore: '#fde68a' },
    { sigla: 'F3', nome: 'Infermiere spezzato', gruppi: ['INF'], tipo: 'lavoro', orario: '07:00-13:00/15:00-21:00', oreConteggio: 9, colore: '#a7f3d0' },
    { sigla: 'PL', nome: 'Pulizia locali / guardaroba', gruppi: ['SERV'], tipo: 'lavoro', orario: '06:00-08:00', oreConteggio: 2, colore: '#e9d5ff' },
    { sigla: '1C', nome: 'Cucina mattina', gruppi: ['SERV'], tipo: 'lavoro', orario: '09:00-13:00', oreConteggio: 4, colore: '#dbeafe' },
    { sigla: '2C', nome: 'Cucina sera', gruppi: ['SERV'], tipo: 'lavoro', orario: '16:30-19:30', oreConteggio: 3, colore: '#fed7aa' },
    { sigla: 'A', nome: 'Animazione', gruppi: ['SERV'], tipo: 'lavoro', orario: '09:00-11:00/16:00-18:00', oreConteggio: 4, colore: '#fbcfe8' },
    { sigla: 'R', nome: 'Riposo', gruppi: [], tipo: 'riposo', orario: '', oreConteggio: 0, colore: '#e5e7eb' },
    { sigla: 'S', nome: 'Smonto notte', gruppi: ['OSS'], tipo: 'smonto', orario: '', oreConteggio: 0, colore: '#ddd6fe' },
    { sigla: 'M', nome: 'Malattia', gruppi: [], tipo: 'assenza', orario: '', oreConteggio: 0, colore: '#fecaca' },
    { sigla: 'F', nome: 'Ferie', gruppi: [], tipo: 'assenza', orario: '', oreConteggio: 0, colore: '#bbf7d0' },
    { sigla: 'P', nome: 'Permesso', gruppi: [], tipo: 'assenza', orario: '', oreConteggio: 0, colore: '#fef3c7' },
    { sigla: '*', nome: 'Presente (fisso)', gruppi: ['FISSI'], tipo: 'fisso', orario: '', oreConteggio: 0, colore: '#f1f5f9' }
  ];
  /* copertura minima: in ogni giorno, almeno «min» persone del gruppo con una delle sigle indicate.  giorni (facoltativo): 0=domenica … 6=sabato */
  T.COPERTURE_BASE = [
    { id: 'oss_m', gruppo: 'OSS', nome: 'OSS mattina (1)', sigle: ['1'], min: 2 },
    { id: 'oss_p', gruppo: 'OSS', nome: 'OSS pomeriggio (2)', sigle: ['2'], min: 1 },
    { id: 'oss_n', gruppo: 'OSS', nome: 'OSS notte (3)', sigle: ['3'], min: 1 },
    { id: 'oss_s', gruppo: 'OSS', nome: 'OSS sera (3C)', sigle: ['3C'], min: 1 },
    { id: 'inf_m', gruppo: 'INF', nome: 'Infermiere mattina (F1 o F3)', sigle: ['F1', 'F3'], min: 1 },
    { id: 'inf_p', gruppo: 'INF', nome: 'Infermiere pomeriggio e reperibilità notturna (F2 o F3)', sigle: ['F2', 'F3'], min: 1 }
  ];
  T.REGOLE_BASE = { riposoMinOre: 11, riposoGravita: 'avviso', maxGiorniConsecutivi: 6, maxOreSettimana: 48, controlloSmonto: true };
  T.configBase = function () { return JSON.parse(JSON.stringify({ sigle: T.SIGLE_BASE, gruppi: T.GRUPPI_BASE, coperture: T.COPERTURE_BASE, regole: T.REGOLE_BASE, festiviExtra: [], persone: [] })); };

  /* ================= sigle, orari ================= */
  T.normSigla = function (v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return String(v);
    var s = String(v).replace(/\s+/g, '').toUpperCase();
    return s === 'SPZ/' ? 'SPZ' : s;
  };
  var hm = function (t) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim()); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  /* «06:00-13:00/15:00-20:00» → [[360,780],[900,1200]]; se la fine e' <= inizio il blocco passa la mezzanotte (fine + 1440) */
  T.blocchi = function (orario) {
    var out = [];
    String(orario || '').split('/').forEach(function (b) {
      var m = /^\s*(\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})\s*$/.exec(b); if (!m) return;
      var a = hm(m[1].replace('.', ':')), z = hm(m[2].replace('.', ':')); if (a === null || z === null) return;
      if (z <= a) z += 1440; out.push([a, z]);
    });
    return out;
  };
  T.orarioValido = function (orario) { var s = String(orario || '').trim(); if (!s) return true; var n = s.split('/').length; return T.blocchi(s).length === n; };
  T.orePresenza = function (def) { return (def && def.orario ? T.blocchi(def.orario) : []).reduce(function (n, b) { return n + (b[1] - b[0]); }, 0) / 60; };
  T.ore = function (n) { return Math.round(n * 100) / 100; };
  T.traversaMezzanotte = function (def) { return (def && def.orario ? T.blocchi(def.orario) : []).some(function (b) { return b[1] > 1440; }); };

  /* trova la definizione di una sigla per un gruppo (prima quella del gruppo, poi quella valida per tutti) */
  T.trovaSigla = function (cat, sigla, gruppo) {
    sigla = T.normSigla(sigla); if (!sigla) return null;
    var tutte = (cat || []).filter(function (d) { return T.normSigla(d.sigla) === sigla; });
    return tutte.filter(function (d) { return (d.gruppi || []).indexOf(gruppo) >= 0; })[0] || tutte.filter(function (d) { return !(d.gruppi || []).length; })[0] || null;
  };
  /* le sigle che si possono dare a un gruppo (quelle del gruppo, piu' quelle valide per tutti se non hanno lo stesso nome) */
  T.sigleDelGruppo = function (cat, gruppo) {
    var out = [], visti = {};
    (cat || []).forEach(function (d) { if ((d.gruppi || []).indexOf(gruppo) >= 0) { visti[T.normSigla(d.sigla)] = 1; out.push(d); } });
    (cat || []).forEach(function (d) { if (!(d.gruppi || []).length && !visti[T.normSigla(d.sigla)]) { visti[T.normSigla(d.sigla)] = 1; out.push(d); } });
    return out;
  };
  /* ultimi 7 giorni del mese precedente, nella forma che serve ai controlli: { personaId: { '0': ultimo giorno, '-1': penultimo, … } } */
  T.codaPrec = function (cellePrec, ymPrec) {
    var n = T.giorniDelMese(ymPrec), out = {};
    Object.keys(cellePrec || {}).forEach(function (pid) { out[pid] = {}; for (var i = 0; i < 7; i++) { var s = T.normSigla((cellePrec[pid] || {})[n - i]); if (s) out[pid][String(-i)] = s; } });
    return out;
  };
  /* ammessa per il gruppo? (le sigle senza gruppi valgono per tutti) */
  T.ammessa = function (cat, sigla, gruppo) { return !!T.trovaSigla(cat, sigla, gruppo); };

  /* ================= calendario ================= */
  T.giorniDelMese = function (ym) { var m = /^(\d{4})-(\d{2})$/.exec(ym); return m ? new Date(+m[1], +m[2], 0).getDate() : 0; };
  T.pasqua = function (anno) { /* algoritmo di Gauss/Meeus: domenica di Pasqua */
    var a = anno % 19, b = Math.floor(anno / 100), c = anno % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(anno, mese - 1, giorno);
  };
  T.festivi = function (anno, extra) {
    var s = {}; ['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26'].forEach(function (x) { s[anno + '-' + x] = 1; });
    var pq = T.pasqua(anno); s[anno + '-' + p2(pq.getMonth() + 1) + '-' + p2(pq.getDate())] = 1;
    var pm = new Date(pq.getFullYear(), pq.getMonth(), pq.getDate() + 1); s[pm.getFullYear() + '-' + p2(pm.getMonth() + 1) + '-' + p2(pm.getDate())] = 1;
    (extra || []).forEach(function (x) { s[String(x).slice(0, 10)] = 1; });
    return s;
  };
  T.DOW = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
  T.MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  T.meseInfo = function (ym, extra) {
    var n = T.giorniDelMese(ym), anno = +ym.slice(0, 4), mese = +ym.slice(5, 7), fest = T.festivi(anno, extra), g = [];
    for (var d = 1; d <= n; d++) { var iso = ym + '-' + p2(d), dow = new Date(anno, mese - 1, d).getDay(); g.push({ d: d, iso: iso, dow: dow, we: dow === 0 || dow === 6, festivo: !!fest[iso] || dow === 0 }); }
    return { ym: ym, n: n, giorni: g };
  };
  T.meseMenoUno = function (ym) { var a = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1; if (m < 1) { a--; m = 12; } return a + '-' + p2(m); };
  T.mesePiuUno = function (ym) { var a = +ym.slice(0, 4), m = +ym.slice(5, 7) + 1; if (m > 12) { a++; m = 1; } return a + '-' + p2(m); };
  T.etichettaMese = function (ym) { return T.MESI[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); };

  /* ================= una persona nel mese ================= */
  var cella = function (celle, pid, d) { return T.normSigla(((celle || {})[pid] || {})[d]); };
  T.cellaDi = cella;
  /* conteggi di una persona; ore diverse per persona: persona.ore = { sigla: ore } */
  T.conteggi = function (celle, persona, cat, info) {
    var r = { per: {}, lavorati: 0, notti: 0, festivi: 0, weekend: 0, riposi: 0, smonti: 0, ferie: 0, malattia: 0, permessi: 0, orePresenza: 0, oreConteggio: 0, sconosciute: 0 };
    info.giorni.forEach(function (g) {
      var s = cella(celle, persona.id, g.d); if (!s) return;
      r.per[s] = (r.per[s] || 0) + 1;
      var def = T.trovaSigla(cat, s, persona.gruppo);
      if (!def) { r.sconosciute++; return; }
      if (def.tipo === 'lavoro') {
        r.lavorati++; r.orePresenza += T.orePresenza(def);
        var oc = persona.ore && persona.ore[s] !== undefined && persona.ore[s] !== '' ? Number(persona.ore[s]) : Number(def.oreConteggio || 0);
        r.oreConteggio += isNaN(oc) ? 0 : oc;
        if (T.traversaMezzanotte(def)) r.notti++;
        if (g.festivo) r.festivi++; if (g.we) r.weekend++;
      } else if (def.tipo === 'riposo') r.riposi++;
      else if (def.tipo === 'smonto') r.smonti++;
      else if (def.tipo === 'assenza') { var sg = T.normSigla(def.sigla); if (sg === 'M') r.malattia++; else if (sg === 'P') r.permessi++; else r.ferie++; }
    });
    r.orePresenza = T.ore(r.orePresenza); r.oreConteggio = T.ore(r.oreConteggio);
    return r;
  };

  /* ================= coperture ================= */
  /* risultato: { id: [ {d, n, min, ok} ... ] } (solo i giorni in cui la regola vale) */
  T.coperture = function (celle, persone, cat, cop, info) {
    var out = {};
    (cop || []).forEach(function (c) {
      var lista = [];
      info.giorni.forEach(function (g) {
        if (c.giorni && c.giorni.length && c.giorni.indexOf(g.dow) < 0) return;
        var n = 0, chi = [];
        persone.forEach(function (p) { if (p.gruppo !== c.gruppo) return; var s = cella(celle, p.id, g.d); if (s && c.sigle.map(T.normSigla).indexOf(s) >= 0) { n++; chi.push(p.nome); } });
        lista.push({ d: g.d, n: n, min: c.min, ok: n >= c.min, chi: chi });
      });
      out[c.id] = lista;
    });
    return out;
  };

  /* ================= controlli ================= */
  var intervallo = function (def, giornoAss) { var b = T.blocchi(def.orario); if (!b.length) return null; return [giornoAss * 1440 + b[0][0], giornoAss * 1440 + b[b.length - 1][1]]; };
  /* prec: { personaId: { '-1': 'sigla', '-2': ... } } ultimi giorni del mese precedente (facoltativo) */
  T.controlli = function (celle, persone, cat, cfg, info, prec) {
    var out = [], reg = Object.assign({}, T.REGOLE_BASE, (cfg && cfg.regole) || {}), cop = (cfg && cfg.coperture) || T.COPERTURE_BASE;
    var add = function (gravita, tipo, p, d, testo) { out.push({ gravita: gravita, tipo: tipo, personaId: p ? p.id : '', persona: p ? p.nome : '', d: d || 0, iso: d ? info.ym + '-' + p2(d) : '', testo: testo }); };

    /* 1) coperture minime */
    var c = T.coperture(celle, persone, cat, cop, info);
    cop.forEach(function (rg) { (c[rg.id] || []).forEach(function (x) { if (!x.ok) add('errore', 'copertura', null, x.d, rg.nome + ': ' + x.n + ' su ' + x.min + ' necessari.'); }); });

    persone.forEach(function (p) {
      if (p.gruppo === 'FISSI') return;
      var seq = []; /* giorni -6 … n, con la sigla e la definizione */
      for (var k = -7; k <= info.n; k++) {
        var s = k >= 1 ? cella(celle, p.id, k) : T.normSigla(((prec || {})[p.id] || {})[String(k)]);
        seq.push({ k: k, s: s, def: s ? T.trovaSigla(cat, s, p.gruppo) : null });
      }
      /* 2) sigle non valide */
      seq.forEach(function (x) {
        if (x.k < 1 || !x.s) return;
        if (!x.def) add('avviso', 'sigla', p, x.k, 'Sigla «' + x.s + '» non presente nel catalogo (conta 0 ore).');
      });
      /* 3) riposo tra due turni e smonto dopo la notte */
      var lav = seq.filter(function (x) { return x.def && x.def.tipo === 'lavoro' && intervallo(x.def, x.k); });
      for (var i = 1; i < lav.length; i++) {
        var a = lav[i - 1], b = lav[i], ia = intervallo(a.def, a.k), ib = intervallo(b.def, b.k), ore = (ib[0] - ia[1]) / 60;
        if (b.k >= 1 && ore < reg.riposoMinOre) add(reg.riposoGravita || 'avviso', 'riposo', p, b.k, 'Riposo di ' + T.ore(ore) + ' ore tra «' + a.s + '» del ' + (a.k >= 1 ? a.k : 'mese prima') + ' e «' + b.s + '» (minimo ' + reg.riposoMinOre + ').');
      }
      if (reg.controlloSmonto) seq.forEach(function (x, i) {
        if (!x.def || x.def.tipo !== 'lavoro' || !T.traversaMezzanotte(x.def)) return;
        var nx = seq[i + 1]; if (!nx || nx.k > info.n) return;
        if (nx.s && nx.def && nx.def.tipo === 'lavoro' && !T.traversaMezzanotte(nx.def)) add('avviso', 'smonto', p, nx.k, 'Dopo la notte del ' + x.k + ' manca lo smonto (S): c\'è già «' + nx.s + '».');
      });
      /* 4) giorni di lavoro di fila */
      var fila = 0, inizio = 0;
      seq.forEach(function (x) {
        var lavora = x.def && x.def.tipo === 'lavoro';
        if (lavora) { if (!fila) inizio = x.k; fila++; if (fila === reg.maxGiorniConsecutivi + 1 && x.k >= 1) add('avviso', 'fila', p, x.k, 'Più di ' + reg.maxGiorniConsecutivi + ' giorni di lavoro di fila (dal ' + (inizio >= 1 ? inizio : 'mese prima') + ').'); }
        else fila = 0;
      });
      /* 5) ore della settimana (solo settimane lun-dom intere nel mese) */
      var gi = info.giorni;
      for (var q = 0; q < gi.length; q++) {
        if (gi[q].dow !== 1 || q + 6 >= gi.length) continue;
        var tot = 0; for (var j = q; j < q + 7; j++) { var dd = T.trovaSigla(cat, cella(celle, p.id, gi[j].d), p.gruppo); if (dd && dd.tipo === 'lavoro') tot += T.orePresenza(dd); }
        if (tot > reg.maxOreSettimana) add('avviso', 'ore', p, gi[q].d, 'Settimana dal ' + gi[q].d + ' al ' + gi[q + 6].d + ': ' + T.ore(tot) + ' ore (massimo ' + reg.maxOreSettimana + ').');
      }
      /* 6) sigla non ammessa per il gruppo */
      seq.forEach(function (x) { if (x.k >= 1 && x.s && x.def && (x.def.gruppi || []).length && x.def.gruppi.indexOf(p.gruppo) < 0) add('avviso', 'gruppo', p, x.k, 'La sigla «' + x.s + '» non è prevista per questo gruppo.'); });
    });
    return out;
  };

  /* ================= variazioni rispetto al previsto ================= */
  T.variazioni = function (previsto, celle, persone, info) {
    var out = [];
    persone.forEach(function (p) { info.giorni.forEach(function (g) { var a = cella(previsto, p.id, g.d), b = cella(celle, p.id, g.d); if (a !== b) out.push({ personaId: p.id, persona: p.nome, d: g.d, prima: a, dopo: b }); }); });
    return out;
  };

  /* ================= copia dal mese precedente (stessi giorni della settimana) ================= */
  T.copiaMese = function (cellePrec, ymPrec, persone, ymNuovo, extra) {
    var ip = T.meseInfo(ymPrec, extra), inu = T.meseInfo(ymNuovo, extra), out = {};
    persone.forEach(function (p) {
      var riga = {};
      inu.giorni.forEach(function (g) {
        var cand = ip.giorni.filter(function (x) { return x.dow === g.dow; }), sett = Math.floor((g.d - 1) / 7);
        var src = cand[sett % cand.length]; if (!src) return;
        var s = cella(cellePrec, p.id, src.d); if (s) riga[g.d] = s;
      });
      out[p.id] = riga;
    });
    return out;
  };

  /* ================= richieste ================= */
  /* ferie/permesso: scrive la sigla nei giorni (non tocca i giorni gia' con una sigla di lavoro se «solo vuoti») */
  T.applicaAssenza = function (celle, pid, giorni, sigla) { var out = JSON.parse(JSON.stringify(celle || {})); out[pid] = out[pid] || {}; giorni.forEach(function (d) { out[pid][d] = sigla; }); return out; };
  /* scambio: A e B si scambiano quello che hanno scritto nei giorni indicati (numeri del giorno nel mese).
     Un giorno = scambio di turno nello stesso giorno; due giorni = «io faccio il tuo giorno X, tu fai il mio giorno Y». */
  T.applicaScambio = function (celle, pidA, pidB, giorni) {
    var out = JSON.parse(JSON.stringify(celle || {})); out[pidA] = out[pidA] || {}; out[pidB] = out[pidB] || {};
    (giorni || []).forEach(function (d) { var a = out[pidA][d] || '', b = out[pidB][d] || ''; if (b) out[pidA][d] = b; else delete out[pidA][d]; if (a) out[pidB][d] = a; else delete out[pidB][d]; });
    return out;
  };

  /* ================= importazione dal foglio (riconosce la struttura del file di ottobre) ================= */
  var colNome = function (n) { var s = ''; n++; while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - m) / 26) - 1; } return s; };
  T.colNome = colNome;
  var HEAD = /^\s*(OSS|INFERMIER[EI]|COORDINATORE|DIR\.?\s*SANITARIO|ANIMAZIONE|PL\s*\/\s*G\s*\/\s*CU\s*\/\s*A)\s*$/i;
  var gruppoDa = function (testo) { var t = String(testo || '').toUpperCase().replace(/\s+/g, ''); if (/^OSS$/.test(t)) return 'OSS'; if (/^INFERMIER/.test(t)) return 'INF'; if (/^COORDINATORE|^DIR/.test(t)) return 'FISSI'; return 'SERV'; };
  /* get(r, c) → valore della cella (riga e colonna da 1) oppure null.  Restituisce { ym, persone, celle, avvisi } */
  T.daFoglio = function (get, maxRighe, annoMeseSuggerito) {
    var av = [], titolo = '';
    for (var r = 1; r <= 3 && !titolo; r++) for (var c = 1; c <= 12; c++) { var v = get(r, c); if (typeof v === 'string' && /(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\s+(\d{4})/i.test(v)) { titolo = v; break; } }
    var ym = annoMeseSuggerito || '';
    var m = /(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)\s+(\d{4})/i.exec(titolo);
    if (m) ym = m[2] + '-' + p2(T.MESI.indexOf(m[1].toLowerCase()) + 1);
    /* riga dei giorni: la prima con 1,2,3… in colonne consecutive */
    var rigaGiorni = 0, colUno = 0;
    for (var rr = 1; rr <= 10 && !rigaGiorni; rr++) for (var cc = 2; cc <= 8; cc++) { if (String(get(rr, cc)).trim() === '1' && String(get(rr, cc + 1)).trim() === '2' && String(get(rr, cc + 2)).trim() === '3') { rigaGiorni = rr; colUno = cc; break; } }
    if (!rigaGiorni) return { ym: ym, persone: [], celle: {}, avvisi: ['Non trovo la riga con i giorni 1, 2, 3…: il foglio non ha la struttura attesa.'] };
    var ngiorni = 0; while (ngiorni < 31 && /^\d+$/.test(String(get(rigaGiorni, colUno + ngiorni)).trim()) && +String(get(rigaGiorni, colUno + ngiorni)).trim() === ngiorni + 1) ngiorni++;
    if (ym && T.giorniDelMese(ym) !== ngiorni) av.push('Il foglio ha ' + ngiorni + ' giorni ma il mese ' + ym + ' ne ha ' + T.giorniDelMese(ym) + '.');
    var persone = [], celle = {}, grp = 'SERV', usati = {};
    for (var row = rigaGiorni + 1; row <= (maxRighe || 80); row++) {
      var nome = get(row, 1); nome = nome === null || nome === undefined ? '' : String(nome).trim();
      /* la riga subito sotto i giorni puo' contenere i nomi dei giorni della settimana (Gio, Ven…): e' un'intestazione, non una persona */
      if (row === rigaGiorni + 1) { var nomiGiorno = 0; for (var q = 0; q < ngiorni; q++) if (/^(lun|mar|mer|gio|ven|sab|dom)$/i.test(String(get(row, colUno + q) || '').trim())) nomiGiorno++; if (nomiGiorno >= Math.min(5, ngiorni)) { if (nome) grp = gruppoDa(nome); continue; } }
      var haCelle = false; for (var d = 0; d < ngiorni; d++) { var x = get(row, colUno + d); if (x !== null && x !== undefined && String(x).trim() !== '') { haCelle = true; break; } }
      if (!nome) { if (!haCelle && row > rigaGiorni + 3) { /* righe vuote: la tabella finisce quando compare la legenda (testo nelle colonne E…) */ var e = get(row, 5); if (typeof e === 'string' && /turno/i.test(e)) break; } continue; }
      if (HEAD.test(nome) && !haCelle) { grp = gruppoDa(nome); continue; }
      var id = 'p_' + nome.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); if (usati[id]) id += '_' + (++usati[id]); else usati[id] = 1;
      persone.push({ id: id, nome: nome, gruppo: grp, ordine: persone.length + 1, attivo: true });
      celle[id] = {};
      for (var d2 = 0; d2 < ngiorni; d2++) { var s = T.normSigla(get(row, colUno + d2)); if (s) celle[id][d2 + 1] = s; }
    }
    return { ym: ym, persone: persone, celle: celle, avvisi: av, ngiorni: ngiorni };
  };

  /* ================= turno previsto contro timbrature reali (registro presenze all.26) =================
     def: definizione della sigla (lavoro); rec: { e1, u1, e2, u2 } del registro o null; opz: { tol (minuti), futuro, oggi, minutiOra } */
  var mmT = function (t) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim()); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  T.confronta = function (def, rec, opz) {
    opz = opz || {}; var tol = opz.tol === undefined ? 10 : opz.tol, bl = def ? T.blocchi(def.orario) : [], pairs = [];
    if (rec) [['e1', 'u1'], ['e2', 'u2']].forEach(function (k) { var e = mmT(rec[k[0]]); if (e === null) return; var u = mmT(rec[k[1]]); if (u !== null && u <= e) u += 1440; pairs.push([e, u]); });
    if (!bl.length) return pairs.length ? { esito: 'senza turno', minutiTimbrati: T.minutiChiusi(pairs), minutiPrevisti: 0 } : { esito: 'nessun', minutiTimbrati: 0, minutiPrevisti: 0 };
    var prev = 0; bl.forEach(function (b) { prev += b[1] - b[0]; });
    if (!pairs.length) { if (opz.futuro) return { esito: 'previsto', minutiTimbrati: 0, minutiPrevisti: prev }; if (opz.oggi && opz.minutiOra < bl[0][0] + 30) return { esito: 'attesa', minutiTimbrati: 0, minutiPrevisti: prev }; return { esito: 'assente', minutiTimbrati: 0, minutiPrevisti: prev }; }
    var ritardo = pairs[0][0] - bl[0][0], ult = pairs[pairs.length - 1], fineP = bl[bl.length - 1][1], r = { minutiTimbrati: T.minutiChiusi(pairs), minutiPrevisti: prev, ritardoMin: Math.max(0, ritardo), anticipoMin: 0, oltreMin: 0 };
    if (ult[1] === null) { r.esito = ritardo > tol ? 'ritardo' : 'in corso'; r.aperta = true; return r; }
    var diff = ult[1] - fineP; if (diff < -tol) r.anticipoMin = -diff; if (diff > 30) r.oltreMin = diff;
    r.esito = ritardo > tol ? 'ritardo' : (r.anticipoMin ? 'uscita anticipata' : 'regolare'); return r;
  };
  T.minutiChiusi = function (pairs) { return pairs.reduce(function (n, p) { return n + (p[1] === null ? 0 : p[1] - p[0]); }, 0); };

  /* ================= conteggi per gruppo (per le stampe e l'esportazione) ================= */
  T.colonneConteggio = function (gruppo, cat) {
    var s = (cat || []).filter(function (d) { return d.tipo === 'lavoro' && ((d.gruppi || []).indexOf(gruppo) >= 0); }).map(function (d) { return T.normSigla(d.sigla); });
    return s.filter(function (x, i) { return s.indexOf(x) === i; });
  };

  W.NVSTurni = T;
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
