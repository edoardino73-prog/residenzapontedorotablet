/* ============================================================================
   DOCUMENTI DELL'OSPITE (anagrafica) — acquisizione con menu a tendina per tipo
   Dati: gestionale_db/ospiti/<id>/documenti/<chiave> = { tipo, nome, dati(url), nota, data_documento,
         caricato_il, caricato_da }
   I vecchi allegati (ospiti/<id>/allegati: doc_identita, tessera_sanitaria, certificato, contratto)
   restano dove sono e vengono mostrati nella stessa lista, sotto il tipo corrispondente.
   ============================================================================ */
(function () {
    const TIPI = [
        { k: 'cie', t: "CIE / Documento d’identità", i: '🪪' },
        { k: 'codice_fiscale', t: 'Codice fiscale / Tessera sanitaria', i: '💳' },
        { k: 'cert_autosufficienza', t: 'Certificato di autosufficienza', i: '📜' },
        { k: 'piano_presidi', t: 'Piano presidi', i: '🦽' },
        { k: 'cert_patologie', t: 'Certificato patologie', i: '🩺' },
        { k: 'dimissione', t: 'Fogli di dimissione', i: '🏥' },
        { k: 'referti_analisi', t: 'Referti di analisi', i: '🧪' },
        { k: 'visite_specialistiche', t: 'Visite specialistiche', i: '👨‍⚕️' },
        { k: 'contratto', t: "Contratto d’ingresso", i: '📝' }
    ];
    const LEGACY = { doc_identita: 'cie', tessera_sanitaria: 'codice_fiscale', certificato: 'cert_autosufficienza', contratto: 'contratto' };
    const tipoDi = (k) => TIPI.find(x => x.k === k) || { k, t: k, i: '📎' };
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const $ = (id) => document.getElementById(id);

    let salvati = {};      // chiave -> documento già nel database
    let legacy = {};       // chiave vecchia (doc_identita...) -> allegato
    let rimossi = new Set(); // chiavi (o 'legacy:xxx') da togliere al salvataggio
    let inAttesa = [];     // { id, tipo, file, nota, data_documento, anteprima }

    function stile() {
        if ($('docosp-stile')) return;
        const s = document.createElement('style'); s.id = 'docosp-stile';
        s.textContent = `
        .docosp-bar{display:grid;grid-template-columns:minmax(220px,1.3fr) minmax(200px,1.4fr) 150px minmax(150px,1fr) auto;gap:10px;align-items:end;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:12px}
        .docosp-bar label{display:block;font-size:12px;font-weight:bold;color:#334155;margin-bottom:4px}
        .docosp-bar select,.docosp-bar input{width:100%;box-sizing:border-box}
        @media (max-width:1000px){.docosp-bar{grid-template-columns:1fr 1fr}}
        .docosp-gr{margin-top:12px}
        .docosp-gr h5{margin:0 0 6px;font-size:13px;color:#0f172a;border-bottom:1px solid #e2e8f0;padding-bottom:4px}
        .docosp-gr h5 small{color:#64748b;font-weight:normal}
        .docosp-lista{display:flex;flex-wrap:wrap;gap:8px}
        .docosp-card{position:relative;display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:6px 30px 6px 6px;max-width:320px;cursor:pointer}
        .docosp-card.attesa{border-style:dashed;border-color:#f59e0b;background:#fffbeb}
        .docosp-card img,.docosp-card .pdf{width:44px;height:44px;object-fit:cover;border-radius:5px;flex:none}
        .docosp-card .pdf{display:flex;align-items:center;justify-content:center;background:#fee2e2;color:#b91c1c;font-weight:bold;font-size:12px}
        .docosp-card .tt{font-size:12px;font-weight:bold;color:#0f172a;word-break:break-word}
        .docosp-card .ss{font-size:11px;color:#64748b}
        .docosp-card .x{position:absolute;top:3px;right:3px;border:none;background:none;color:#dc2626;font-size:14px;cursor:pointer;padding:0!important;width:22px!important;height:22px!important;min-height:0!important;min-width:0!important;line-height:22px;box-shadow:none!important}
        .docosp-vuoto{color:#94a3b8;font-size:13px;font-style:italic;margin-top:10px}`;
        document.head.appendChild(s);
    }

    function monta(idContenitore) {
        stile();
        const c = $(idContenitore); if (!c) return;
        c.innerHTML = `
            <div class="docosp-bar">
                <div><label>Tipo di documento *</label>
                    <select id="docosp_tipo"><option value="">— Scegli il tipo —</option>${TIPI.map(x => `<option value="${x.k}">${x.i} ${esc(x.t)}</option>`).join('')}</select></div>
                <div><label>File (foto o PDF, anche più di uno)</label>
                    <input type="file" id="docosp_file" accept="image/*,application/pdf" multiple></div>
                <div><label>Data del documento</label><input type="date" id="docosp_data"></div>
                <div><label>Nota (facoltativa)</label><input type="text" id="docosp_nota" placeholder="es. visita cardiologica"></div>
                <div><button type="button" class="btn btn-primary" id="docosp_agg" style="white-space:nowrap;">➕ Aggiungi</button></div>
            </div>
            <div style="font-size:11.5px;color:#64748b;margin-top:5px;">I documenti aggiunti compaiono qui sotto con il bordo arancione e vengono caricati quando premi «💾 Salva Scheda».</div>
            <div id="docosp_elenco"></div>`;
        $('docosp_agg').onclick = aggiungi;
        disegna();
    }

    function aggiungi() {
        const tipo = $('docosp_tipo').value, inp = $('docosp_file');
        if (!tipo) { alert('Scegli prima il tipo di documento dal menu a tendina.'); $('docosp_tipo').focus(); return; }
        const files = Array.from(inp.files || []);
        if (!files.length) { alert('Seleziona almeno un file (foto o PDF).'); return; }
        files.forEach(f => {
            const voce = { id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), tipo, file: f, nota: $('docosp_nota').value.trim(), data_documento: $('docosp_data').value || '', anteprima: '' };
            if (/^image\//.test(f.type)) { try { voce.anteprima = URL.createObjectURL(f); } catch (e) { } }
            inAttesa.push(voce);
        });
        inp.value = ''; $('docosp_nota').value = ''; $('docosp_data').value = '';
        disegna();
    }

    function eUnPdf(nome, url) { return /\.pdf($|\?)/i.test(nome || '') || /\.pdf/i.test(url || '') || String(url || '').startsWith('data:application/pdf'); }
    function card(v) {
        const pdf = eUnPdf(v.nome, v.url);
        const mini = pdf || !v.img ? `<div class="pdf">${pdf ? 'PDF' : '📄'}</div>` : `<img src="${esc(v.img)}" alt="">`;
        return `<div class="docosp-card ${v.attesa ? 'attesa' : ''}" data-apri="${esc(v.chiave)}" title="${v.attesa ? 'Da caricare al salvataggio' : 'Clicca per aprire o stampare'}">
            ${mini}<div><div class="tt">${esc(v.nome || 'documento')}</div>
            <div class="ss">${v.attesa ? '⏳ da salvare' : ''}${v.data ? (v.attesa ? ' · ' : '') + 'del ' + esc(v.data.split('-').reverse().join('/')) : ''}${v.nota ? ' · ' + esc(v.nota) : ''}</div></div>
            <button type="button" class="x" data-togli="${esc(v.chiave)}" title="Togli">✖</button></div>`;
    }

    function voci() {
        const out = [];
        Object.entries(legacy).forEach(([k, a]) => { if (a && a.dati && !rimossi.has('legacy:' + k)) out.push({ chiave: 'legacy:' + k, tipo: LEGACY[k], nome: a.nome || tipoDi(LEGACY[k]).t, url: a.dati, img: a.dati }); });
        Object.entries(salvati).forEach(([k, d]) => { if (d && d.dati && !rimossi.has(k)) out.push({ chiave: k, tipo: d.tipo, nome: d.nome, url: d.dati, img: d.dati, nota: d.nota, data: d.data_documento }); });
        inAttesa.forEach(v => out.push({ chiave: v.id, tipo: v.tipo, nome: v.file.name, img: v.anteprima, nota: v.nota, data: v.data_documento, attesa: true, url: '' }));
        return out;
    }

    function disegna() {
        const el = $('docosp_elenco'); if (!el) return;
        const tutte = voci();
        if (!tutte.length) { el.innerHTML = '<div class="docosp-vuoto">Nessun documento acquisito.</div>'; return; }
        el.innerHTML = TIPI.map(t => {
            const l = tutte.filter(v => v.tipo === t.k);
            return l.length ? `<div class="docosp-gr"><h5>${t.i} ${esc(t.t)} <small>(${l.length})</small></h5><div class="docosp-lista">${l.map(card).join('')}</div></div>` : '';
        }).join('');
        el.querySelectorAll('[data-togli]').forEach(b => b.onclick = (e) => { e.stopPropagation(); togli(b.dataset.togli); });
        el.querySelectorAll('[data-apri]').forEach(c => c.onclick = () => apri(c.dataset.apri));
    }

    function apri(chiave) {
        const v = voci().find(x => x.chiave === chiave); if (!v) return;
        const url = v.attesa ? (() => { const a = inAttesa.find(x => x.id === chiave); try { return URL.createObjectURL(a.file); } catch (e) { return ''; } })() : v.url;
        if (!url) return;
        const titolo = tipoDi(v.tipo).t + ' — ' + (v.nome || '');
        if (typeof window.apriAnteprimaDoc === 'function' && !v.attesa) window.apriAnteprimaDoc(url, titolo.replace(/'/g, '’'));
        else window.open(url, '_blank');
    }

    function togli(chiave) {
        const a = inAttesa.findIndex(x => x.id === chiave);
        if (a >= 0) { inAttesa.splice(a, 1); return disegna(); }
        if (!confirm('Togliere questo documento dalla scheda dell\'ospite?\nVerrà tolto quando premi «💾 Salva Scheda».')) return;
        rimossi.add(chiave); disegna();
    }

    function carica(o) {
        salvati = Object.assign({}, (o && o.documenti) || {});
        legacy = Object.assign({}, (o && o.allegati) || {});
        rimossi = new Set(); inAttesa = [];
        disegna();
    }
    function reset() { carica(null); }

    /* Carica i file in attesa e restituisce { documenti, allegati } da scrivere nella scheda */
    async function salva(storage, operatore) {
        const documenti = {};
        Object.entries(salvati).forEach(([k, d]) => { if (!rimossi.has(k)) documenti[k] = d; });
        let n = 0;
        for (const v of inAttesa) {
            n++;
            const nomeSicuro = v.file.name.replace(/[^\w.\-]+/g, '_');
            const ref = storage.ref().child(`uploads/documenti_ospiti/${v.tipo}/${Date.now()}_${n}_${nomeSicuro}`);
            await ref.put(v.file);
            const url = await ref.getDownloadURL();
            const chiave = String(Date.now()) + String(n).padStart(3, '0');
            documenti[chiave] = { tipo: v.tipo, nome: v.file.name, dati: url, nota: v.nota || null, data_documento: v.data_documento || null, caricato_il: new Date().toISOString(), caricato_da: operatore || null };
        }
        const allegati = {};
        Object.keys(LEGACY).forEach(k => { allegati[k] = (legacy[k] && !rimossi.has('legacy:' + k)) ? legacy[k] : null; });
        const nuovi = inAttesa.length, tolti = rimossi.size;
        inAttesa = [];
        return { documenti: Object.keys(documenti).length ? documenti : null, allegati, nuovi, tolti };
    }

    /* Elenco unico (vecchi allegati + nuovi documenti) per altre pagine */
    function elenco(o) {
        const out = [];
        Object.entries((o && o.allegati) || {}).forEach(([k, a]) => { if (a && a.dati && LEGACY[k]) out.push({ tipo: LEGACY[k], titolo: tipoDi(LEGACY[k]).t, nome: a.nome, dati: a.dati }); });
        Object.values((o && o.documenti) || {}).forEach(d => { if (d && d.dati) out.push({ tipo: d.tipo, titolo: tipoDi(d.tipo).t, nome: d.nome, dati: d.dati, nota: d.nota, data_documento: d.data_documento }); });
        return out;
    }

    window.DocOspite = { TIPI, monta, carica, reset, salva, elenco, tipoDi, inAttesa: () => inAttesa.length };
})();
