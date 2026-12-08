/* Importa da CIE (chip) — Residenza Ponte D'Oro.
   Stessa logica di NVS / Villa Silvana (nvs_cie_import.js, versione 153), adattata ai campi di anagrafica_ospiti.html:
   - la lettura del chip la fa un lettore a parte che produce un testo JSON "nvs-cie/1":
       • sul PC: il programma «NVS Lettore CIE PC» con il lettore NFC USB (collegamento diretto su 127.0.0.1:8765, oppure appunti);
       • sul tablet: l'app Android «NVS Lettore CIE» (appunti);
   - questa pagina mostra un'ANTEPRIMA con i controlli («ora nel modulo» / «dalla CIE») e, solo dopo «Applica», riempie i campi.
   Nulla viene salvato da qui: poi si preme «Salva» come sempre. Il CAN passa solo dalla pagina al programma e non viene salvato. */
(function () {
  'use strict';
  var W = window;
  function qs(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function up(s) { return String(s || '').trim().toUpperCase(); }
  function fmt(iso) { return /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : (iso || ''); }

  /* campi della scheda ospite di Ponte D'Oro */
  var CAMPI = { Cognome: 'osp_cognome', Nome: 'osp_nome', CF: 'osp_cf', Sesso: 'osp_sesso', Dob: 'osp_dob',
    Pob: 'osp_comune_nas', PobProv: 'osp_prov_nas', PobCod: 'osp_cod_nas',
    ResInd: 'osp_indirizzo', ResCom: 'osp_comune_res', ResProv: 'osp_prov_res', ResCod: 'osp_cod_res',
    DocTipo: 'osp_doc_tipo', DocNum: 'osp_doc_num', DocDataScad: 'osp_doc_scadenza',
    DocRilNome: 'osp_doc_comune', DocRilProv: 'osp_doc_prov', DocRilCod: 'osp_doc_cod_comune',
    Citt: 'osp_cittadinanza', CittCod: 'osp_cod_cittadinanza' };
  function el(nome) { return CAMPI[nome] ? qs(CAMPI[nome]) : null; }
  var COLLEGATI = { Pob: ['PobProv', 'PobCod'], ResCom: ['ResProv', 'ResCod'], DocRilNome: ['DocRilProv', 'DocRilCod'], Citt: ['', 'CittCod'] };

  /* tabella dei luoghi di Alloggiati Web (comuni e Stati esteri) già usata dalla scheda */
  function luogo(nome) { try { return W.LuoghiAlloggiati ? W.LuoghiAlloggiati.esatto(nome) : null; } catch (e) { return null; } }

  /* ---- lettura e normalizzazione del JSON ---- */
  function data8(v) {
    v = String(v || '').trim(); var m;
    if ((m = v.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[1] + '-' + m[2] + '-' + m[3];
    if ((m = v.match(/^(\d{2})[\/.-](\d{2})[\/.-](\d{4})$/))) return m[3] + '-' + m[2] + '-' + m[1];
    if ((m = v.match(/^(\d{4})(\d{2})(\d{2})$/))) return m[1] + '-' + m[2] + '-' + m[3];
    return '';
  }
  /* sigla ISO a 3 lettere -> nome dello Stato come nella tabella di Alloggiati Web */
  var STATI = { ALB: 'ALBANIA', ARG: 'ARGENTINA', AUS: 'AUSTRALIA', AUT: 'AUSTRIA', BEL: 'BELGIO', BRA: 'BRASILE', BGR: 'BULGARIA', CAN: 'CANADA', CHN: 'CINA',
    COL: 'COLOMBIA', HRV: 'CROAZIA', CUB: 'CUBA', FRA: 'FRANCIA', DEU: 'GERMANIA', GBR: 'REGNO UNITO', ROU: 'ROMANIA', ESP: 'SPAGNA', CHE: 'SVIZZERA', UKR: 'UCRAINA',
    POL: 'POLONIA', MDA: 'MOLDOVA', MAR: 'MAROCCO', TUN: 'TUNISIA', EGY: 'EGITTO', IND: 'INDIA', PHL: 'FILIPPINE', PER: 'PERU', ECU: 'ECUADOR', USA: "STATI UNITI D'AMERICA",
    GRC: 'GRECIA', PRT: 'PORTOGALLO', NLD: 'PAESI BASSI', SRB: 'SERBIA', MKD: 'MACEDONIA DEL NORD', BIH: 'BOSNIA-ERZEGOVINA', SVN: 'SLOVENIA', SVK: 'SLOVACCHIA', CZE: 'REPUBBLICA CECA',
    HUN: 'UNGHERIA', RUS: 'FEDERAZIONE RUSSA', VEN: 'VENEZUELA', SMR: 'SAN MARINO', VAT: 'CITTA DEL VATICANO' };
  var RX_CF = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-EHLMPR-T][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;
  function cercaCF(o) {
    var cand = [o.codice_fiscale, o.codiceFiscale, o.cf];
    var m = o.mrz || {}; cand.push(m.personal_number, m.optional2, (m.personal_number || '') + (m.optional2 || ''));
    for (var i = 0; i < cand.length; i++) { var c = up(String(cand[i] || '').replace(/[<\s]/g, '')); if (RX_CF.test(c)) return c; var f = c.match(/[A-Z0-9]{16}/); if (f && RX_CF.test(f[0])) return f[0]; }
    return '';
  }
  /* decodifica del codice fiscale: data di nascita e sesso (il comune lo dà il chip) */
  function decodificaCF(cf) {
    if (!RX_CF.test(cf || '')) return null;
    var omo = { L: 0, M: 1, N: 2, P: 3, Q: 4, R: 5, S: 6, T: 7, U: 8, V: 9 }, num = function (s) { return parseInt(s.replace(/[LMNPQRSTUV]/g, function (c) { return omo[c]; }), 10); };
    var yy = num(cf.substr(6, 2)), mm = 'ABCDEHLMPRST'.indexOf(cf[8]) + 1, gg = num(cf.substr(9, 2)), sx = gg > 40 ? 'F' : 'M'; if (gg > 40) gg -= 40;
    var ora = new Date().getFullYear() % 100, anno = (yy > ora ? 1900 : 2000) + yy;
    return { dataNascita: anno + '-' + String(mm).padStart(2, '0') + '-' + String(gg).padStart(2, '0'), sesso: sx };
  }
  function elencoParti(a, testo) {
    var p = Array.isArray(a) ? a.map(up).filter(Boolean) : [];
    if (!p.length && testo) p = String(testo).split(/[,;<]+/).map(up).filter(Boolean);
    return p;
  }
  function senzaProv(parti) {
    var p = parti.slice(), prov = '', l = p.length ? p[p.length - 1] : '', m;
    if (p.length > 1 && (m = l.match(/^\(?([A-Z]{2})\)?$/))) { prov = m[1]; p.pop(); }
    else if ((m = l.match(/^(.*?)\s*\(([A-Z]{2})\)$/))) { p[p.length - 1] = m[1]; prov = m[2]; }
    return { parti: p, prov: prov };
  }
  function leggi(testo) {
    var t = String(testo || '').trim(); if (!t) throw new Error('Non c\'è nessun dato: leggi la carta o incolla il testo prodotto dal lettore CIE.');
    var a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('Il testo non è nel formato del lettore CIE.');
    var o; try { o = JSON.parse(t.slice(a, b + 1)); } catch (e) { throw new Error('Il testo è incompleto o danneggiato: rileggi la carta.'); }
    if (o.formato && !/^nvs-cie\/1/.test(o.formato)) throw new Error('Formato "' + o.formato + '" non riconosciuto.');
    var d = o.documento || {};
    var r = {
      cognome: up(o.cognome), nome: up(o.nome), cf: cercaCF(o), dataNascita: data8(o.data_nascita_completa || o.data_nascita || o.dataNascita),
      sesso: up(o.sesso).charAt(0) === 'F' ? 'F' : (up(o.sesso).charAt(0) === 'M' ? 'M' : ''), cittadinanza: up(o.cittadinanza || d.stato_emittente),
      docNum: up(d.numero || o.numero_documento), docScad: data8(d.scadenza || o.scadenza), lettoIl: o.letto_il || '',
      docRilascio: up(d.rilasciato_da || d.autorita_rilascio), docDataRil: data8(d.data_rilascio),
      nascitaParti: elencoParti(o.luogo_nascita_parti, o.luogo_nascita), resParti: elencoParti(o.residenza_parti, o.residenza),
      foto: o.foto || null, chip: o.chip || null
    };
    if (!r.cognome && !r.nome && !r.cf) throw new Error('Nel testo non ci sono cognome, nome né codice fiscale.');
    return r;
  }
  function bello(s) { return String(s || '').toLowerCase().replace(/(^|[\s'\-])([a-zà-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); }); }

  /* ---- che cosa verrebbe scritto + controlli ---- */
  function prepara(r) {
    var righe = [], avvisi = [], oggi = new Date().toISOString().slice(0, 10);
    var dec = decodificaCF(r.cf);
    if (r.cf && !dec) avvisi.push('Il codice fiscale letto non risulta valido: controllalo a mano.');
    var dn = r.dataNascita || (dec && dec.dataNascita) || '', sx = r.sesso || (dec && dec.sesso) || '';
    if (dec && r.dataNascita && dec.dataNascita !== r.dataNascita) avvisi.push('La data di nascita del documento (' + fmt(r.dataNascita) + ') è diversa da quella ricavata dal codice fiscale (' + fmt(dec.dataNascita) + '): controlla.');
    if (dec && r.sesso && dec.sesso !== r.sesso) avvisi.push('Il sesso del documento (' + r.sesso + ') è diverso da quello ricavato dal codice fiscale (' + dec.sesso + '): controlla.');
    if (r.docScad && r.docScad < oggi) avvisi.push('Il documento risulta SCADUTO il ' + fmt(r.docScad) + '.');
    if (r.cittadinanza) {
      var nomeC = r.cittadinanza === 'ITA' ? 'ITALIA' : (STATI[r.cittadinanza] || '');
      var xc = nomeC && window.LuoghiAlloggiati ? LuoghiAlloggiati.esatto(nomeC) : null;
      if (xc && xc.estero && el('Citt')) add('Cittadinanza', 'Citt', bello(xc.name), bello(xc.name), { prov: '', cod: xc.code });
      else if (r.cittadinanza !== 'ITA') avvisi.push('Cittadinanza ' + (STATI[r.cittadinanza] || r.cittadinanza) + ': sceglila a mano nel campo «Cittadinanza» (serve per Alloggiati Web).');
    }
    function add(etic, nome, nuovo, vis, extra) { var e = el(nome); if (nuovo === '' || nuovo == null) return; righe.push({ etic: etic, nome: nome, ora: e ? e.value : '', nuovo: nuovo, vis: vis, extra: extra || null }); }
    function conLuogo(etic, nome, testo, avvisoSeIgnoto) {
      var L = luogo(testo);
      if (L) add(etic, nome, L.name, L.name + ' (' + L.prov + ')', { prov: L.prov, cod: L.code });
      else { add(etic, nome, bello(testo)); if (avvisoSeIgnoto) avvisi.push(avvisoSeIgnoto); }
    }
    add('Cognome', 'Cognome', bello(r.cognome)); add('Nome', 'Nome', bello(r.nome)); add('Codice fiscale', 'CF', r.cf);
    add('Sesso', 'Sesso', sx === 'F' ? '2' : (sx === 'M' ? '1' : ''), sx === 'F' ? 'F' : 'M'); add('Data di nascita', 'Dob', dn);
    /* luogo di nascita dal chip (DG11) */
    var nasc = senzaProv(r.nascitaParti), comNasc = nasc.parti.length ? nasc.parti[0] : '';
    var ult = nasc.parti.length > 1 ? nasc.parti[nasc.parti.length - 1] : '';
    if (/^[A-Z]{3}$/.test(ult) && ult !== 'ITA') { /* nato all'estero: il chip scrive «CITTA, SIGLA-STATO» */
      var citta = nasc.parti.slice(0, -1).join(', '), nomeSt = STATI[ult];
      if (nomeSt && luogo(nomeSt)) { conLuogo('Stato di nascita', 'Pob', nomeSt); avvisi.push('Nato/a all\'estero: ' + citta + ' (' + nomeSt + '). Alloggiati Web vuole lo Stato, non la città.'); }
      else avvisi.push('Nato/a all\'estero: ' + citta + ' (' + ult + '). Scegli a mano lo Stato in «Comune di nascita».');
    } else if (comNasc) conLuogo('Comune di nascita', 'Pob', comNasc, 'Luogo di nascita «' + comNasc + '»: non è nell\'elenco dei comuni di Alloggiati Web, sceglilo a mano.');
    else if (r.cf) avvisi.push('Il chip non riporta il luogo di nascita: sceglilo a mano (il codice fiscale indica il codice catastale ' + r.cf.substr(11, 4) + ').');
    /* residenza dal chip (DG11): indirizzo = tutto tranne l'ultima parte, comune = ultima parte */
    var res = senzaProv(r.resParti), comRes = '';
    if (res.parti.length) {
      if (res.parti.length >= 2) {
        comRes = res.parti[res.parti.length - 1];
        add('Indirizzo di residenza', 'ResInd', bello(res.parti.slice(0, -1).join(', ')));
        conLuogo('Comune di residenza', 'ResCom', comRes, 'Comune di residenza «' + comRes + '»: non è nell\'elenco dei comuni, controllalo.');
      } else { add('Residenza (da dividere a mano)', 'ResInd', bello(res.parti[0])); avvisi.push('Nella residenza del chip non riesco a separare indirizzo e comune: l\'ho messa tutta nell\'indirizzo, correggi tu.'); }
      avvisi.push('La residenza è quella scritta nel chip al momento del rilascio della carta: se l\'ospite si è trasferito, correggila.');
    }
    var rilN = r.docRilascio.replace(/^COMUNE\s+(DI|DE[LI]?)\s+/, '').replace(/^MINISTERO.*$/, '');
    if (rilN) conLuogo('Comune di rilascio', 'DocRilNome', rilN);
    else if (comRes) {
      conLuogo('Comune di rilascio', 'DocRilNome', comRes);
      avvisi.push('Il chip riporta solo «' + (r.docRilascio || 'Ministero dell\'Interno') + '»: come comune di rilascio propongo quello di residenza (la CIE si richiede di norma lì). Se la carta è stata fatta in un altro comune, correggilo.');
    }
    if (r.docDataRil) avvisi.push('Data di rilascio del documento: ' + fmt(r.docDataRil) + ' (la scheda non ha un campo apposito).');
    add('Tipo documento', 'DocTipo', r.docNum ? 'CIE' : ''); add('Numero documento', 'DocNum', r.docNum); add('Scadenza documento', 'DocDataScad', r.docScad);
    var foto = r.foto || null, fotoUrl = '';
    if (foto && foto.base64 && /jpe?g|png/i.test(foto.mime || 'image/jpeg') && !/jp2/i.test(foto.mime || '')) fotoUrl = 'data:' + (/png/i.test(foto.mime || '') ? 'image/png' : 'image/jpeg') + ';base64,' + String(foto.base64).replace(/\s+/g, '');
    else if (foto && foto.errore_conversione) avvisi.push('Fotografia della carta letta ma non convertita dal programma (' + String(foto.errore_conversione).slice(0, 120) + '): caricala dal campo «Foto Tessera». Aggiornare il programma «NVS Lettore CIE PC» di solito risolve.');
    else if (foto && (foto.formato || foto.mime) && /jp2|jpeg ?2000/i.test((foto.formato || '') + (foto.mime || ''))) avvisi.push('La fotografia della carta è in formato JPEG2000 e il programma non l\'ha convertita: caricala dal campo «Foto Tessera».');
    else if (r.chip && r.chip.note && r.chip.note.DG2) avvisi.push('Fotografia non letta dalla carta (' + String(r.chip.note.DG2).slice(0, 100) + ').');
    return { righe: righe, avvisi: avvisi, fotoUrl: fotoUrl, data: function (n) { return n === 'Dob' || n === 'DocDataScad'; } };
  }
  function infoChip(r) {
    var c = r.chip; if (!c) return '';
    var t = 'File del chip letti: ' + ((c.file_letti || []).join(', ') || '—') + '.';
    if (c.file_presenti && c.file_presenti.length) t += ' Presenti nella carta: ' + c.file_presenti.map(String).join(', ') + '.';
    if (c.dg12 && c.dg12.annotazioni) t += ' Annotazione sulla carta: ' + c.dg12.annotazioni + '.';
    var n = c.note ? Object.keys(c.note) : [];
    if (n.length) t += ' Non letti: ' + n.map(function (k) { return k + ' (' + String(c.note[k]).slice(0, 90) + ')'; }).join('; ') + '.';
    return esc(t);
  }

  /* Fotografia della carta → campo «Foto Tessera» (osp_file_foto): diventa un file vero, che il Salva carica come una foto scelta a mano. */
  function fileDaDataUrl(url) {
    var parti = url.split(','), mime = (parti[0].match(/data:([^;]+)/) || [])[1] || 'image/jpeg', bin = atob(parti[1]), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new File([u8], 'foto_cie_' + Date.now() + (/png/.test(mime) ? '.png' : '.jpg'), { type: mime });
  }
  function applicaFoto(url) {
    var inp = qs('osp_file_foto'); if (!inp) return false;
    try {
      var f = fileDaDataUrl(url);
      inp._fileCie = f; /* riserva, per i browser che non permettono di riempire il campo file */
      try { var dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; } catch (e) { }
      inp.style.outline = '2px solid #16a34a';
      mostraFoto(url, 'Foto dalla carta d\'identità – si salva con «Salva»');
      try { inp.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) { }
      return true;
    } catch (e) { alert('Fotografia della carta non utilizzabile: caricala a mano.'); return false; }
  }
  /* Anteprima sotto il campo «Foto Tessera» (foto della carta o scelta a mano) */
  function boxFoto() {
    var inp = qs('osp_file_foto'); if (!inp) return null;
    var b = qs('cieFotoAnteprima');
    if (!b) { b = document.createElement('div'); b.id = 'cieFotoAnteprima'; b.style.cssText = 'display:none;align-items:center;gap:10px;margin-top:6px;font-size:12px;color:#166534;'; inp.parentNode.insertBefore(b, inp.nextSibling); }
    return b;
  }
  function mostraFoto(url, testo) {
    var b = boxFoto(); if (!b) return;
    if (!url) { b.style.display = 'none'; b.innerHTML = ''; return; }
    b.innerHTML = '<img src="' + url + '" alt="" style="height:90px;max-width:80px;object-fit:cover;border-radius:6px;border:2px solid #16a34a;"><span>' + esc(testo) + '<br><a href="#" id="cieFotoTogli" style="color:#b91c1c;">togli</a></span>';
    b.style.display = 'flex';
    qs('cieFotoTogli').onclick = function (ev) { ev.preventDefault(); var inp = qs('osp_file_foto'); if (inp) { inp.value = ''; inp._fileCie = null; inp.style.outline = ''; } mostraFoto(null); };
  }
  function seguiCampoFoto() {
    var inp = qs('osp_file_foto'); if (!inp || inp._seguito) return; inp._seguito = true;
    inp.addEventListener('change', function (e) {
      if (e.isTrusted === false && inp._fileCie) return; /* evento lanciato dalla CIE: anteprima già fatta */
      var f = inp.files && inp.files[0];
      inp._fileCie = null; inp.style.outline = '';
      if (!f) { mostraFoto(null); return; }
      var fr = new FileReader(); fr.onload = function () { mostraFoto(fr.result, 'Foto scelta: ' + f.name); }; fr.readAsDataURL(f);
    });
  }
  function applica(r, p, opz) {
    p.righe.forEach(function (x) {
      var e = el(x.nome); if (!e) return;
      if (e.tagName === 'SELECT') { var ok = Array.prototype.some.call(e.options, function (o) { return o.value === x.nuovo; }); if (!ok) return; if (x.nome === 'Sesso') e.dataset.toccato = '1'; }
      e.value = x.nuovo; e.style.outline = '2px solid #16a34a';
      try { e.dispatchEvent(new Event('input', { bubbles: true })); } catch (er) { }
      var col = COLLEGATI[x.nome];
      if (col && x.extra) { var pp = el(col[0]), pc = el(col[1]); if (pp) { pp.value = x.extra.prov; pp.style.outline = '2px solid #16a34a'; } if (pc) { pc.value = x.extra.cod; pc.style.outline = '2px solid #16a34a'; } }
    });
    if (opz && opz.foto && p.fotoUrl) applicaFoto(p.fotoUrl);
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText('').catch(function () { }); } catch (e) { } /* i dati personali non restano negli appunti */
  }

  /* ---- collegamento con il programma «NVS Lettore CIE PC» (lettore NFC USB) ---- */
  var PC_URL = 'http://127.0.0.1:8765';
  var nativo = { esito: null, errore: null };
  W.NVSCieNativo = { esito: function (j) { if (nativo.esito) nativo.esito(j); }, errore: function (m) { if (nativo.errore) nativo.errore(m); } };
  function statoNfc() { try { return W.NVSApp && typeof W.NVSApp.nfcStato === 'function' ? W.NVSApp.nfcStato() : 0; } catch (e) { return 0; } }
  function avvisa(m) { if (W.showToast) W.showToast(m); else { var d = qs('nvsCieOut'); if (d) d.innerHTML = '<div style="padding:8px 10px;border-radius:8px;background:#eff6ff;font-size:.92em;">' + esc(m) + '</div>'; } }
  function avviaPc(fatto) {
    var ok = false;
    avvisa('🖥️ Avvio del lettore PC… se il browser lo chiede, consenti «NVS Lettore CIE PC».');
    try { W.location.href = 'nvscie://avvia'; } catch (e) { }
    var n = 0, t = setInterval(function () {
      n++;
      var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { if (ac) ac.abort(); }, 900);
      fetch(PC_URL + '/api/stato', ac ? { signal: ac.signal } : {}).then(function (r) { return r.json(); }).then(function (st) {
        clearTimeout(tm); if (ok) return; ok = true; clearInterval(t);
        avvisa(st && st.lettore_collegato === false ? '⚠️ Lettore PC avviato, ma non vedo nessun lettore collegato.' : '✅ Lettore PC pronto.');
        if (fatto) fatto(true);
      }).catch(function () { clearTimeout(tm); });
      if (n >= 15 && !ok) { clearInterval(t); avvisa('⚠️ Il lettore PC non si è avviato: aprilo una volta a mano (così Windows lo registra) e riprova.'); if (fatto) fatto(false); }
    }, 1000);
  }

  /* ---- finestra ---- */
  function apri() {
    if (qs('nvsCieOv')) return;
    var bg = document.createElement('div'); bg.id = 'nvsCieOv'; bg.className = 'no-print';
    bg.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:99998;display:flex;align-items:center;justify-content:center;padding:12px;';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#0f172a;border-radius:12px;max-width:680px;width:100%;max-height:92vh;overflow:auto;padding:16px;box-shadow:0 12px 36px rgba(0,0,0,.4);font-family:inherit;font-size:15px;';
    box.innerHTML = '<div style="font-weight:800;font-size:1.15em;margin-bottom:2px;">📇 Importa dati dalla CIE</div>' +
      '<div style="color:#475569;font-size:.88em;margin-bottom:8px;">Sul PC: con il programma «NVS Lettore CIE PC» aperto, scrivi il CAN qui sotto e appoggia la carta sul lettore USB. Sul tablet: leggi la carta con l\'app «NVS Lettore CIE» e premi «Leggi dagli appunti». Poi controlla l\'anteprima e conferma. Il PIN della carta non serve; il CAN non viene salvato.</div>' +
      '<div id="nvsCieNat"></div>' +
      '<textarea id="nvsCieTxt" rows="4" placeholder=\'Oppure incolla qui il testo del lettore CIE, che inizia con {"formato":"nvs-cie/1" ...\' style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #cbd5e1;border-radius:8px;font:13px/1.35 monospace;"></textarea>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;">' +
      '<button type="button" id="nvsCieClip" style="padding:10px 14px;border:0;border-radius:8px;background:#0369a1;color:#fff;font-weight:700;cursor:pointer;">📋 Leggi dagli appunti</button>' +
      '<label style="padding:10px 14px;border:1px solid #cbd5e1;border-radius:8px;cursor:pointer;background:#f8fafc;">📁 Scegli file<input type="file" id="nvsCieFile" accept=".json,.txt,application/json,text/plain" style="display:none"></label>' +
      '<button type="button" id="nvsCieAn" style="padding:10px 14px;border:0;border-radius:8px;background:#0f766e;color:#fff;font-weight:700;cursor:pointer;">🔍 Mostra anteprima</button>' +
      '<button type="button" id="nvsCieChiudi" style="margin-left:auto;padding:10px 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;cursor:pointer;">Chiudi</button></div>' +
      '<div id="nvsCieOut"></div>';
    bg.appendChild(box); document.body.appendChild(bg);
    var txt = qs('nvsCieTxt'), out = qs('nvsCieOut');
    function chiudi() { nativo.esito = nativo.errore = null; try { if (W.NVSApp && W.NVSApp.annullaCIE) W.NVSApp.annullaCIE(); } catch (e) { } if (bg.parentNode) bg.parentNode.removeChild(bg); }
    function msg(h, col) { out.innerHTML = '<div style="padding:8px 10px;border-radius:8px;background:' + (col || '#fef2f2') + ';font-size:.92em;">' + h + '</div>'; }
    function anteprima() {
      var r, p; try { r = leggi(txt.value); } catch (e) { return msg('⚠️ ' + esc(e.message)); }
      p = prepara(r);
      var h = '';
      p.avvisi.forEach(function (a) { h += '<div style="padding:7px 10px;margin:6px 0;border-radius:8px;background:#fffbeb;border:1px solid #fcd34d;color:#92400e;font-size:.9em;">⚠️ ' + esc(a) + '</div>'; });
      h += '<table style="width:100%;border-collapse:collapse;font-size:.92em;margin-top:6px;"><tr style="background:#f1f5f9;text-align:left;"><th style="padding:6px;">Campo</th><th style="padding:6px;">Ora nel modulo</th><th style="padding:6px;">Dalla CIE</th></tr>' +
        p.righe.map(function (x) {
          var ora = x.ora, nuovo = x.nuovo;
          if (x.nome === 'Sesso') ora = ora === '2' ? 'F' : (ora === '1' ? 'M' : ora);
          var cambia = ora && up(ora) !== up(x.vis || nuovo) && up(x.ora) !== up(nuovo);
          var v = x.vis || (p.data(x.nome) ? fmt(nuovo) : nuovo), o = p.data(x.nome) ? fmt(ora) : ora;
          return '<tr style="border-top:1px solid #e2e8f0;' + (cambia ? 'background:#fff7ed;' : '') + '"><td style="padding:6px;font-weight:600;">' + esc(x.etic) + '</td><td style="padding:6px;color:#64748b;">' + esc(o || '—') + '</td><td style="padding:6px;"><b>' + esc(v) + '</b>' + (cambia ? ' <small style="color:#c2410c;">(sostituisce)</small>' : '') + '</td></tr>';
        }).join('') + '</table>' +
        (p.fotoUrl ? '<label style="display:flex;align-items:center;gap:10px;margin-top:10px;padding:8px;border:1px solid #cbd5e1;border-radius:8px;"><input type="checkbox" id="nvsCieFoto" checked style="width:20px;height:20px;"><img src="' + p.fotoUrl + '" alt="" style="height:64px;border-radius:6px;"><span><b>Usa anche la fotografia della carta</b><br><small style="color:#64748b;">diventa la «Foto Tessera» dell\'ospite</small></span></label>' : '') +
        '<div style="color:#64748b;font-size:.82em;margin-top:6px;">Tipo di posto, referenti e MMG non sono nel chip: si compilano a mano. ' + infoChip(r) + '</div>' +
        '<div style="margin-top:10px;"><button type="button" id="nvsCieOk" style="padding:11px 18px;border:0;border-radius:8px;background:#15803d;color:#fff;font-weight:800;cursor:pointer;">✅ Applica all\'anagrafica</button></div>';
      out.innerHTML = h;
      qs('nvsCieOk').onclick = function () { applica(r, p, { foto: !!(qs('nvsCieFoto') && qs('nvsCieFoto').checked) }); chiudi(); avvisaPagina('📇 Dati della CIE di ' + bello(r.cognome) + ' ' + bello(r.nome) + ' inseriti (in verde): controlla e premi Salva.'); };
    }
    qs('nvsCieAn').onclick = anteprima;
    function pannello(titolo, nfcSpento, leggiFn) {
      var bx = qs('nvsCieNat'); if (!bx) return;
      bx.innerHTML = '<div style="border:2px solid #7c3aed;border-radius:10px;padding:10px;margin-bottom:10px;background:#faf5ff;"><div style="font-weight:800;">📡 ' + titolo + '</div>' +
        '<div style="color:#475569;font-size:.88em;margin:4px 0 8px;">Scrivi il <b>CAN</b> (6 cifre stampate sul fronte della carta), premi «Leggi la carta» e appoggia la CIE ferma e piatta al centro del lettore. Il CAN non viene salvato.</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;"><input id="nvsCieCan" type="tel" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="CAN (6 cifre)" style="flex:1;min-width:140px;padding:12px;font-size:1.2em;border:1px solid #cbd5e1;border-radius:8px;letter-spacing:.2em;">' +
        '<button type="button" id="nvsCieLeggi" style="padding:12px 18px;border:0;border-radius:8px;background:#7c3aed;color:#fff;font-weight:800;font-size:1.05em;cursor:pointer;">📡 Leggi la carta</button></div>' +
        (nfcSpento ? '<div style="margin-top:6px;color:#b91c1c;font-size:.9em;">L\'NFC del tablet è spento: accendilo dalle impostazioni.</div>' : '') + '</div>';
      var leggiOra = function () {
        var can = (qs('nvsCieCan').value || '').replace(/\D/g, '');
        if (can.length !== 6) return msg('Scrivi le 6 cifre del CAN.');
        out.innerHTML = ''; msg('📡 Appoggia la carta sul lettore e tienila ferma…', '#eff6ff'); leggiFn(can);
      };
      qs('nvsCieLeggi').onclick = leggiOra;
      qs('nvsCieCan').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); leggiOra(); } });
      setTimeout(function () { var c = qs('nvsCieCan'); if (c) c.focus(); }, 50);
    }
    nativo.esito = function (j) { txt.value = j; var c = qs('nvsCieCan'); if (c) c.value = ''; anteprima(); };
    nativo.errore = function (m) { out.innerHTML = '<div style="padding:8px 10px;border-radius:8px;background:#fef2f2;font-size:.92em;"><b>⚠️ Lettura non riuscita</b><pre style="white-space:pre-wrap;word-break:break-word;font-size:.85em;margin:6px 0 0;">' + esc(m) + '</pre></div>'; };
    if (statoNfc()) pannello('Leggi la carta con questo tablet', statoNfc() === 1, function (can) { W.NVSApp.leggiCIE(can); });
    else if (!W.NVSApp) { /* sul PC: c'è il programma «NVS Lettore CIE PC» acceso? */
      var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = setTimeout(function () { if (ac) ac.abort(); }, 2500);
      fetch(PC_URL + '/api/stato', ac ? { signal: ac.signal } : {}).then(function (r) { if (r.status === 403) throw new Error('403'); return r.json(); }).then(function (st) {
        clearTimeout(tm);
        if (!qs('nvsCieNat')) return;
        pannello('Leggi la carta con il lettore USB di questo computer', false, function (can) {
          fetch(PC_URL + '/api/leggi-cie', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ can: can }) })
            .then(function (r) { return r.text(); }).then(function (t) { var o = null; try { o = JSON.parse(t); } catch (e) { } if (o && o.errore) nativo.errore && nativo.errore(o.errore); else if (nativo.esito) nativo.esito(t); })
            .catch(function () { nativo.errore && nativo.errore('Il programma «NVS Lettore CIE PC» non risponde: controlla che sia aperto.'); });
        });
        if (st && st.lettore_collegato === false && qs('nvsCieNat')) qs('nvsCieNat').insertAdjacentHTML('beforeend', '<div style="margin:-6px 0 8px;color:#b91c1c;font-size:.9em;">Il programma è aperto ma non vede nessun lettore collegato.</div>');
      }).catch(function (e) {
        clearTimeout(tm);
        var bx = qs('nvsCieNat'); if (!bx) return;
        if (e && e.message === '403') { bx.innerHTML = '<div style="border:1px dashed #b91c1c;border-radius:10px;padding:10px;margin-bottom:10px;background:#fef2f2;font-size:.9em;">Il programma «NVS Lettore CIE PC» è aperto ma ha rifiutato questo sito. Chiudi e riapri il programma, riapri questa finestra e, nella richiesta del programma, scegli <b>«Consenti sempre»</b>.</div>'; return; }
        bx.innerHTML = '<div style="border:1px dashed #7c3aed;border-radius:10px;padding:10px;margin-bottom:10px;background:#faf5ff;font-size:.9em;color:#475569;">Hai il lettore NFC USB? <button type="button" id="nvsCiePcAvvia" style="padding:7px 12px;border:0;border-radius:8px;background:#7c3aed;color:#fff;font-weight:700;cursor:pointer;">🖥️ Avvia lettore PC</button> <span id="nvsCiePcEsito"></span><br><small>La prima volta il programma chiede se consentire questo sito: scegli «Consenti sempre». Il browser può chiedere il permesso per i «dispositivi della rete locale»: consenti.</small></div>';
        qs('nvsCiePcAvvia').onclick = function () { qs('nvsCiePcEsito').textContent = 'Avvio in corso…'; avviaPc(function (ok) { if (ok) { chiudi(); apri(); } else if (qs('nvsCiePcEsito')) qs('nvsCiePcEsito').textContent = 'Non si è avviato: apri a mano il programma «NVS Lettore CIE PC» una volta.'; }); };
      });
    }
    qs('nvsCieChiudi').onclick = chiudi;
    qs('nvsCieClip').onclick = function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) return msg('Il browser non permette di leggere gli appunti: incolla il testo nella casella qui sopra.');
      navigator.clipboard.readText().then(function (t) { txt.value = t; anteprima(); }, function () { msg('Permesso agli appunti negato: incolla il testo nella casella qui sopra.'); });
    };
    qs('nvsCieFile').onchange = function (ev) { var f = ev.target.files && ev.target.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { txt.value = String(rd.result || ''); anteprima(); }; rd.readAsText(f); };
    bg.addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudi(); });
  }
  function avvisaPagina(m) { var s = qs('nvsCieEsito'); if (s) { s.textContent = m; s.style.display = ''; } else if (W.showToast) W.showToast(m); }

  /* ---- pulsante nella scheda ospite ---- */
  function inserisci() {
    seguiCampoFoto();
    if (qs('nvsCieBtn') || !qs('osp_cognome')) return;
    var anchor = qs('titolo_form_ospite'); if (!anchor) return;
    var w = document.createElement('div'); w.className = 'no-print'; w.style.cssText = 'margin:0 0 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;';
    w.innerHTML = '<button type="button" id="nvsCieBtn" style="background:#7c3aed;color:#fff;padding:12px 18px;border:0;border-radius:10px;font-weight:700;font-size:15px;cursor:pointer;">📇 Importa da CIE (chip)</button>' +
      '<small style="color:#64748b;">Lettore NFC USB con il programma «NVS Lettore CIE PC», oppure app «NVS Lettore CIE» sul tablet.</small>' +
      '<div id="nvsCieEsito" style="display:none;flex-basis:100%;color:#15803d;font-weight:700;font-size:.92em;"></div>';
    anchor.insertAdjacentElement('afterend', w);
    qs('nvsCieBtn').onclick = apri;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inserisci); else inserisci();
  W.NVSCie = { apri: apri, leggi: leggi, prepara: prepara, applica: applica };
  W.CieImport = { pulisciFoto: function () { var inp = qs('osp_file_foto'); if (inp) { inp._fileCie = null; inp.style.outline = ''; } mostraFoto(null); }, apri: apri };
})();
