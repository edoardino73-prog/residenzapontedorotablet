/* Importazione della terapia dalla VECCHIA SCHEDA TERAPIA in Word (.docx) – pagina Terapia farmacologica (computer).
   Formato riconosciuto (es. «Scheda Terapia di COGNOME NOME», Residenza Ponte D'Oro):
   - intestazione con il nome dell'ospite;
   - tabella: riga delle ore (8 12 16 20 ripetute per i 7 giorni), poi per ogni farmaco
     una riga con il NOME (cella larga, unita in verticale) e gli «1» sotto le ore,
     e una riga con Dose (es. «1 al die»), Via (Os) e Forma (Cp); «AL BISOGNO» per i farmaci al bisogno.
   Nulla viene salvato senza conferma: si vede un'anteprima modificabile (farmaco, posologia, fasce), poi «Importa».
   Ogni farmaco importato è un farmaco nuovo della scheda Terapia, con l'annotazione della scheda di provenienza
   e (facoltativo) la scheda Word originale allegata. Usa le variabili della pagina: fbDb, fbStorage, dbOspiti, dbTerapie,
   operatoreCorrente, puoGestireTerapia, auditTer, nomeOp. */
(function (W) {
    'use strict';
    const NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const VIE = /^(OS|PER OS|IM|EV|SC|SL|TD|TOP|TOPICA|INAL|INALATORIA|RETT|RETTALE|OFT|OCULARE|NAS|NASALE|CUT|CUTANEA|PEG|SNG)$/;
    const FORME = /^(CP|CPR|CPS|COMPR|COMPRESSE?|CAPS|CAPSULE?|GTT|GOCCE|FL|FIALE?|BUST|BUSTINE?|SCIR|SCIROPPO|SUPP|SUPPOSTE?|CER|CEROTTO|CREMA|POM|POMATA|SPRAY|INAL|FLAC|FLACONE|SOL|SOLUZIONE|SOSP|SOSPENSIONE|UI|PENNA)$/;
    const FASCE = ['Colazione', 'Pranzo', 'Cena', 'Notte', 'Al bisogno'];
    const ICONE = { Colazione: '☕', Pranzo: '🍝', Cena: '🍲', Notte: '🌙', 'Al bisogno': '🆘' };
    const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = s => String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9/]+/g, ' ').trim();

    /* ora della vecchia scheda → fascia del gestionale (16 non ha una fascia: va scelta a mano) */
    function fasciaDaOra(h) {
        if (h >= 6 && h <= 10) return 'Colazione';
        if (h >= 11 && h <= 14) return 'Pranzo';
        if (h >= 18 && h <= 20) return 'Cena';
        if (h >= 21 || h <= 5) return 'Notte';
        return null;
    }

    const figli = (el, nome) => Array.from(el.childNodes).filter(n => n.namespaceURI === NS && n.localName === nome);
    function testoCella(tc) {
        return Array.from(tc.getElementsByTagNameNS(NS, 'p')).map(p => Array.from(p.getElementsByTagNameNS(NS, 't')).map(t => t.textContent).join('')).join(' ').replace(/\s+/g, ' ').trim();
    }
    function righe(tbl) {
        return figli(tbl, 'tr').map(tr => {
            let col = 0;
            return figli(tr, 'tc').map(tc => {
                const pr = figli(tc, 'tcPr')[0];
                const gs = pr && figli(pr, 'gridSpan')[0], vm = pr && figli(pr, 'vMerge')[0];
                const span = gs ? parseInt(gs.getAttributeNS(NS, 'val') || gs.getAttribute('w:val'), 10) || 1 : 1;
                const c = { col, span, vm: vm ? (vm.getAttributeNS(NS, 'val') || vm.getAttribute('w:val') || 'continue') : '', t: testoCella(tc) };
                col += span; return c;
            });
        });
    }

    /* Analisi della scheda: { ospite: 'NOME', farmaci: [...], avvisi: [...] } */
    function analizza(docXml, testataXml) {
        const P = new DOMParser();
        const doc = P.parseFromString(docXml, 'application/xml');
        const avvisi = [];
        let ospite = '';
        const testi = [testataXml || '', docXml].map(x => { try { return Array.from(P.parseFromString(x, 'application/xml').getElementsByTagNameNS(NS, 'p')).map(p => Array.from(p.getElementsByTagNameNS(NS, 't')).map(t => t.textContent).join('')).join('\n'); } catch (e) { return ''; } }).join('\n');
        const m = testi.match(/Scheda\s+(?:di\s+)?Terapia\s+(?:di|del(?:la)?|per)\s*:?\s*([^\n]+)/i);
        if (m) ospite = m[1].replace(/\s+/g, ' ').trim();
        const an = testi.match(/ANNO\s*:?\s*((?:19|20)\d{2})/i);
        if (an && +an[1] < new Date().getFullYear()) avvisi.push(`La scheda riporta l'anno ${an[1]}: verifica che sia la terapia attualmente in vigore prima di importarla.`);
        const farmaci = [];
        Array.from(doc.getElementsByTagNameNS(NS, 'tbl')).forEach(tbl => {
            const R = righe(tbl);
            /* riga delle ore e colonne Dose / Via / Forma */
            let oreCol = {}, iOre = -1;
            R.forEach((r, i) => {
                if (iOre >= 0) return;
                const ore = r.filter(c => /^\d{1,2}$/.test(c.t) && +c.t <= 24);
                if (ore.length >= 3) {
                    iOre = i; ore.forEach(c => { oreCol[c.col] = +c.t; });
                }
            });
            if (iOre < 0) return;
            const giorni = new Set(); { let g = 0, prec = -1; Object.keys(oreCol).map(Number).sort((a, b) => a - b).forEach(c => { if (oreCol[c] <= prec) g++; prec = oreCol[c]; giorni.add(g); }); }
            const nGiorni = Math.max(1, giorni.size);
            const giornoDi = {}; { let g = 0, prec = -1; Object.keys(oreCol).map(Number).sort((a, b) => a - b).forEach(c => { if (oreCol[c] <= prec) g++; prec = oreCol[c]; giornoDi[c] = g; }); }
            let cur = null;
            const chiudi = () => { if (cur && cur.nome) farmaci.push(cur); cur = null; };
            R.slice(iOre + 1).forEach(r => {
                const primo = r[0];
                if (!primo) return;
                const primaOra = Math.min(...Object.keys(oreCol).map(Number));
                const eNome = !!primo.t && primo.col === 0 && (primo.vm === 'restart' || (!primo.vm && primo.span >= primaOra)) && !/^(DOSE|GIORNO)$/.test(norm(primo.t));
                if (eNome) { chiudi(); cur = { nome: primo.t.replace(/\s+/g, ' ').trim(), segni: {}, dose: '', via: '', forma: '', bisogno: false, altro: [] }; }
                if (!cur) return;
                r.forEach(c => {
                    if (!c.t) return;
                    if (/BISOGNO/i.test(c.t)) cur.bisogno = true;
                    if (oreCol[c.col] !== undefined && c.span === 1) { const h = oreCol[c.col]; (cur.segni[h] = cur.segni[h] || []).push({ g: giornoDi[c.col], q: c.t }); return; }
                    if (c === primo && eNome) return;
                    if (/BISOGNO/i.test(c.t)) return;
                    /* Dose / Via / Forma: la scheda non tiene sempre le stesse colonne, si riconoscono dal contenuto */
                    const n = norm(c.t);
                    if (!cur.via && VIE.test(n)) cur.via = c.t;
                    else if (!cur.forma && FORME.test(n)) cur.forma = c.t;
                    else if (!cur.dose && c.col < primaOra) cur.dose = c.t;
                    else cur.altro.push(c.t);
                });
            });
            chiudi();
            farmaci.forEach(f => { f.nGiorni = nGiorni; });
        });
        /* da segni e campi → proposta per la scheda Terapia */
        const proposte = farmaci.map(f => {
            const ore = Object.keys(f.segni).map(Number).sort((a, b) => a - b), av = [];
            const fasce = new Set();
            ore.forEach(h => { const fa = fasciaDaOra(h); if (fa) fasce.add(fa); else av.push(`ore ${h}: nessuna fascia corrispondente, scegli tu (Pranzo o Cena)`); });
            if (f.bisogno) fasce.add('Al bisogno');
            const quantita = [...new Set(ore.flatMap(h => f.segni[h].map(s => s.q)))];
            const giorniSegnati = new Set(ore.flatMap(h => f.segni[h].map(s => s.g)));
            if (ore.length && giorniSegnati.size < f.nGiorni) av.push(`segnato solo in ${giorniSegnati.size} giorni su ${f.nGiorni}: controlla se va dato a giorni alterni`);
            if (!fasce.size) av.push('nessun orario segnato: scegli le fasce');
            const forma = (f.forma || '').toLowerCase();
            const q = quantita.length === 1 ? quantita[0] : quantita.length ? quantita.join(' / ') : '';
            const pos = [q && forma ? q + ' ' + forma : (q || forma), f.via ? 'per ' + f.via.toLowerCase() : '', f.dose, ore.length ? 'ore ' + ore.join(', ') : '', f.bisogno ? 'al bisogno' : '', f.altro.join(' ')].filter(Boolean).join(' · ');
            return { farmaco: f.nome, posologia: pos, orari: FASCE.filter(x => fasce.has(x)), avvisi: av, ore };
        });
        if (!proposte.length) avvisi.push('Nessun farmaco riconosciuto: la tabella non ha la riga delle ore (8 12 16 20) o il formato è diverso.');
        return { ospite, farmaci: proposte, avvisi };
    }

    /* ---------------- interfaccia ---------------- */
    let JSZipPronto = null;
    function caricaJSZip() {
        if (W.JSZip) return Promise.resolve();
        if (!JSZipPronto) JSZipPronto = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/jszip-3.10.1.min.js'; s.onload = ok; s.onerror = () => ko(new Error('Libreria per i file Word non caricata.')); document.head.appendChild(s); });
        return JSZipPronto;
    }
    async function leggiDocx(file) {
        await caricaJSZip();
        const zip = await W.JSZip.loadAsync(file);
        const doc = zip.file('word/document.xml'); if (!doc) throw new Error('non è un file Word (.docx) valido');
        const testate = Object.keys(zip.files).filter(n => /^word\/header\d*\.xml$/.test(n));
        let testata = ''; for (const n of testate) testata += await zip.file(n).async('string');
        return analizza(await doc.async('string'), testata);
    }
    function trovaOspite(nome) {
        const ospiti = (W.dbOspiti || (typeof dbOspiti !== 'undefined' ? dbOspiti : [])).filter(o => !o.fine_servizio);
        const tok = new Set(norm(nome).split(' ').filter(x => x.length > 1)); if (!tok.size) return null;
        let best = null, punti = 0;
        ospiti.forEach(o => { const t = norm(o.nome).split(' '); const p = t.filter(x => tok.has(x)).length; if (p > punti && p >= Math.min(2, tok.size)) { punti = p; best = o; } });
        return best;
    }
    const terapieDi = id => (typeof dbTerapie !== 'undefined' ? dbTerapie : []).filter(t => String(t.ospite_id) === String(id));
    const giaPresente = (ospId, farmaco) => { const n = norm(farmaco).split(' ')[0]; return n && terapieDi(ospId).some(t => norm(t.farmaco).split(' ')[0] === n); };

    let stato = []; // [{file, analisi, ospId}]
    function apri() {
        if (typeof puoGestireTerapia !== 'undefined' && !puoGestireTerapia) return alert('Il tuo profilo non può modificare la terapia.');
        let m = document.getElementById('modal-import-scheda');
        if (!m) {
            m = document.createElement('div'); m.id = 'modal-import-scheda'; m.className = 'no-print';
            m.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:10000;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:30px 12px;';
            m.innerHTML = `<div style="background:#fff;border-radius:12px;max-width:1100px;width:100%;padding:20px 22px;box-shadow:0 20px 50px rgba(0,0,0,.3);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;"><h3 style="margin:0;color:#0f766e;">📥 Importa la terapia dalla vecchia scheda (Word)</h3><button type="button" id="isChiudi" style="border:0;background:#e2e8f0;border-radius:8px;padding:8px 12px;cursor:pointer;">✕ Chiudi</button></div>
                <p style="color:#475569;font-size:14px;margin:8px 0 12px;">Scegli una o più schede <b>.docx</b> (una per ospite). L'ospite viene riconosciuto dal nome nell'intestazione. Controlla l'anteprima: <b>nulla viene salvato finché non premi «Importa»</b>. Le ore della scheda diventano le fasce del gestionale: 8 → Colazione, 12 → Pranzo, 20 → Cena (le ore 16 vanno scelte a mano).</p>
                <input type="file" id="isFile" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple style="margin-bottom:12px;">
                <div id="isCorpo"></div>
                <div id="isPiede" style="display:none;border-top:1px solid #e2e8f0;margin-top:14px;padding-top:12px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
                    <label style="font-size:14px;"><input type="checkbox" id="isAllega" checked> Allega la scheda Word originale ai farmaci importati</label>
                    <button type="button" id="isImporta" style="background:#0f766e;color:#fff;border:0;border-radius:8px;padding:12px 20px;font-weight:700;font-size:15px;cursor:pointer;">💾 Importa</button>
                </div></div>`;
            document.body.appendChild(m);
            m.querySelector('#isChiudi').onclick = () => { m.style.display = 'none'; };
            m.querySelector('#isFile').onchange = async e => {
                stato = []; const corpo = m.querySelector('#isCorpo'); corpo.innerHTML = '<p>⏳ Lettura delle schede…</p>';
                for (const f of Array.from(e.target.files || [])) {
                    try { const a = await leggiDocx(f); const o = trovaOspite(a.ospite); stato.push({ file: f, analisi: a, ospId: o ? String(o.id) : '' }); }
                    catch (x) { stato.push({ file: f, errore: x.message || String(x) }); }
                }
                disegna();
            };
            m.querySelector('#isImporta').onclick = importa;
            m.addEventListener('change', e => {
                const sel = e.target.closest('[data-osp]'); if (sel) { stato[+sel.dataset.osp].ospId = sel.value; disegna(); }
            });
        }
        m.querySelector('#isFile').value = ''; stato = []; disegna(); m.style.display = 'flex';
    }
    function disegna() {
        const m = document.getElementById('modal-import-scheda'); if (!m) return;
        const ospiti = (typeof dbOspiti !== 'undefined' ? dbOspiti : []).filter(o => !o.fine_servizio).slice().sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
        m.querySelector('#isCorpo').innerHTML = stato.map((s, i) => {
            if (s.errore) return `<div style="background:#fee2e2;border-radius:8px;padding:10px 12px;margin-bottom:10px;">❌ <b>${E(s.file.name)}</b>: ${E(s.errore)}</div>`;
            const a = s.analisi;
            const opt = '<option value="">-- scegli l\'ospite --</option>' + ospiti.map(o => `<option value="${E(o.id)}" ${String(o.id) === s.ospId ? 'selected' : ''}>${E(o.nome)}</option>`).join('');
            const righe = a.farmaci.map((f, j) => {
                const gia = s.ospId && giaPresente(s.ospId, f.farmaco);
                const chk = FASCE.map(x => `<label style="white-space:nowrap;margin-right:8px;font-size:13px;"><input type="checkbox" data-fa="${i}_${j}" value="${x}" ${f.orari.includes(x) ? 'checked' : ''}> ${ICONE[x]} ${x}</label>`).join('');
                const av = f.avvisi.concat(gia ? ['questo farmaco è già nella terapia dell\'ospite: lascialo deselezionato se non vuoi un doppione'] : []);
                return `<tr style="${gia ? 'background:#fffbeb;' : ''}"><td style="text-align:center;"><input type="checkbox" data-usa="${i}_${j}" ${gia || !f.orari.length ? '' : 'checked'}></td>
                    <td><input type="text" data-far="${i}_${j}" value="${E(f.farmaco)}" style="width:100%;padding:6px;font-weight:700;"></td>
                    <td><input type="text" data-pos="${i}_${j}" value="${E(f.posologia)}" style="width:100%;padding:6px;"></td>
                    <td>${chk}${av.length ? `<div style="color:#b45309;font-size:12px;margin-top:4px;">⚠️ ${av.map(E).join('<br>⚠️ ')}</div>` : ''}</td></tr>`;
            }).join('');
            return `<div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:12px;">
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px;"><b>📄 ${E(s.file.name)}</b>
                <span style="color:#64748b;font-size:13px;">nella scheda: «${E(a.ospite || 'nome non trovato')}»</span>
                <select data-osp="${i}" style="padding:6px;min-width:240px;${s.ospId ? '' : 'border:2px solid #dc2626;'}">${opt}</select></div>
                ${a.avvisi.map(x => `<div style="color:#b91c1c;font-size:13px;">⚠️ ${E(x)}</div>`).join('')}
                ${a.farmaci.length ? `<table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr style="background:#f1f5f9;"><th style="width:40px;">Usa</th><th style="width:24%;">Farmaco</th><th style="width:30%;">Posologia</th><th>Fasce del gestionale</th></tr></thead><tbody>${righe}</tbody></table>` : ''}</div>`;
        }).join('');
        const tot = stato.filter(s => !s.errore && s.analisi.farmaci.length).length;
        m.querySelector('#isPiede').style.display = tot ? 'flex' : 'none';
    }
    async function importa() {
        const m = document.getElementById('modal-import-scheda');
        const val = sel => m.querySelector(sel);
        const lavori = [];
        stato.forEach((s, i) => {
            if (s.errore) return;
            s.analisi.farmaci.forEach((f, j) => {
                if (!val(`[data-usa="${i}_${j}"]`).checked) return;
                lavori.push({ s, i, j, farmaco: val(`[data-far="${i}_${j}"]`).value.trim(), pos: val(`[data-pos="${i}_${j}"]`).value.trim(), orari: Array.from(m.querySelectorAll(`[data-fa="${i}_${j}"]:checked`)).map(c => c.value) });
            });
        });
        if (!lavori.length) return alert('Nessun farmaco selezionato.');
        const senzaOsp = lavori.filter(l => !l.s.ospId); if (senzaOsp.length) return alert('Scegli l\'ospite per: ' + [...new Set(senzaOsp.map(l => l.s.file.name))].join(', '));
        const incompleti = lavori.filter(l => !l.farmaco || !l.pos || !l.orari.length); if (incompleti.length) return alert('Ogni farmaco selezionato deve avere nome, posologia e almeno una fascia:\n' + incompleti.map(l => '• ' + (l.farmaco || '(senza nome)')).join('\n'));
        const perOsp = {}; lavori.forEach(l => { (perOsp[l.s.ospId] = perOsp[l.s.ospId] || []).push(l); });
        const riepilogo = Object.keys(perOsp).map(id => { const o = dbOspiti.find(x => String(x.id) === id); return `${o ? o.nome : id}: ${perOsp[id].length} farmaci`; }).join('\n');
        if (!confirm('Importare nella scheda Terapia?\n\n' + riepilogo + '\n\nI farmaci entrano subito in terapia: controlla di aver verificato l\'anteprima con la prescrizione in vigore.')) return;
        const b = val('#isImporta'); b.disabled = true; b.textContent = '⏳ Importazione…';
        const opName = typeof nomeOp === 'function' ? nomeOp() : 'Operatore';
        try {
            const allegati = {};
            if (val('#isAllega').checked) {
                for (const i of new Set(lavori.map(l => l.i))) {
                    const f = stato[i].file;
                    const ref = fbStorage.ref().child(`uploads/terapie/${Date.now()}_scheda_${f.name.replace(/[^\w.\-]+/g, '_')}`);
                    await ref.put(f); allegati[i] = [{ nome: f.name, dati: await ref.getDownloadURL() }];
                }
            }
            let n = 0, base = Date.now();
            for (const l of lavori) {
                const id = base + (n++);
                const rec = { id, ospite_id: l.s.ospId, farmaco: l.farmaco, posologia: l.pos, orari: FASCE.filter(x => l.orari.includes(x)), medico: opName,
                    importata_da: { scheda: l.s.file.name, nome_in_scheda: l.s.analisi.ospite || '', il: new Date().toISOString(), da: opName },
                    allegati: allegati[l.i] || [], file: (allegati[l.i] || [])[0] || null };
                if (rec.orari.includes('Al bisogno')) rec.prn = { dose_max_24h: null, intervallo_ore: null, indicazione: null };
                await fbDb.ref(`gestionale_db/terapie/${id}`).set(rec);
            }
            for (const id of Object.keys(perOsp)) await auditTer('INSERIMENTO', id, `Importati ${perOsp[id].length} farmaci dalla vecchia scheda «${perOsp[id][0].s.file.name}»: ${perOsp[id].map(l => l.farmaco).join(', ')}`);
            alert(`✅ Importati ${lavori.length} farmaci.` + (lavori.some(l => l.orari.includes('Al bisogno')) ? '\n\nPer i farmaci «al bisogno» completa con «Modifica» i limiti (dosi massime, intervallo, indicazione).' : ''));
            m.style.display = 'none';
        } catch (x) { alert('❌ Importazione interrotta: ' + (x.message || x) + '\nControlla la scheda Terapia: i farmaci già salvati restano.'); }
        finally { b.disabled = false; b.textContent = '💾 Importa'; }
    }

    W.SchedaTerapia = { analizza, leggiDocx, apri };
})(window);
