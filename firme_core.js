/* ============================================================================
   FIRME D'ÉQUIPE (B.I.N.A. e P.A.I.) — firma confermata con PIN, bloccata, revocabile solo dall'Amministrazione
   - Firmare: chi firma deve digitare il PROPRIO PIN; il PIN viene verificato sul server (Firebase Auth)
     e deve appartenere proprio all'operatore che compare nella firma.
   - Una volta apposta la firma resta bloccata: il pulsante si spegne e il contenuto della scheda
     non si può più cambiare (si firma un testo preciso).
   - Revoca: solo un profilo di Amministrazione/Direzione/Titolare, con motivo e conferma del proprio PIN.
     La firma revocata resta registrata nella scheda (firme_revocate) e nel registro attività.
   Usa: AuthCore (auth_gate.js), PinUI (pin_ui.js), fbDb (pagina).
   ============================================================================ */
(function () {
    const RUOLI = { inf: 'Infermiere', oss: 'Operatore OSS', med: 'Medico / Direttore Sanitario' };
    const CAMPI_CONTENUTO = {
        bina: ['bina_ospite', 'bina_data', 'bina_tipo_cert', 'bina_q1', 'bina_q2', 'bina_q3', 'bina_q4', 'bina_q5', 'bina_q6', 'bina_q7', 'bina_q8', 'bina_q9', 'bina_q10'],
        pai: ['pai_ospite', 'pai_data', 'pai_obiettivi', 'pai_interventi', 'pai_sociale', 'btn-gemini-ai']
    };
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const $ = (id) => document.getElementById(id);

    function operatoreLoggato() {
        try { return JSON.parse(localStorage.getItem('ponte_doro_logged_op') || sessionStorage.getItem('ponte_doro_desktop_op') || 'null'); } catch (e) { return null; }
    }
    function emailSessione() { try { return (firebase.auth().currentUser || {}).email || ''; } catch (e) { return ''; } }
    function eAmministrazione() {
        const op = operatoreLoggato();
        return Boolean(op && window.AuthCore && AuthCore.eGestione(op.incarico));
    }

    /* Chiede il PIN di "op" e lo verifica. Restituisce il profilo verificato o null (annullato). */
    async function confermaPin(op, titolo, testo) {
        if (!window.PinUI || !window.AuthCore) { alert('Componente PIN non disponibile: ricarica la pagina.'); return null; }
        const email = op._email || (String(op.id) === String((operatoreLoggato() || {}).id) ? emailSessione() : '');
        if (!email) { alert("Non riesco a identificare l'account di " + op.nome + ".\nUsa «🔄 Firma come altro operatore» e inserisci email e PIN."); return null; }
        let verificato = null;
        const pin = await PinUI.chiedi({
            titolo: titolo || 'Conferma la firma con il tuo PIN',
            testo: testo || '',
            verifica: async (p) => {
                let v;
                try { v = await AuthCore.verificaCredenziali(email, p); }
                catch (e) { throw { message: AuthCore.messaggioErrore ? AuthCore.messaggioErrore(e) : 'PIN non corretto.' }; }
                if (String(v.id) !== String(op.id)) throw { message: 'Questo PIN non appartiene a ' + op.nome + ' ' + (op.cognome || '') + '.' };
                verificato = v;
            }
        });
        return pin ? verificato : null;
    }

    /* Firma un campo (es. 'bina_firma_inf') per conto di op, dopo la verifica del PIN */
    async function firma(campoId, op, descrRuolo) {
        const el = $(campoId); if (!el) return false;
        if (el.value.trim()) {
            alert('🔒 Questa firma è già stata apposta ed è BLOCCATA.\n\nPuò essere revocata solo dall\'Amministrazione (pulsante «🔓 Revoca firma» nello storico).');
            return false;
        }
        const v = await confermaPin(op, 'Firma come ' + descrRuolo, `${op.nome} ${op.cognome || ''} — digita il tuo PIN personale per firmare. La firma non potrà più essere cambiata.`);
        if (!v) return false;
        const adesso = new Date();
        const testo = `${v.nome} ${v.cognome || ''} - ${v.incarico} - ${adesso.toLocaleDateString('it-IT')} ore ${adesso.toTimeString().substring(0, 5)}`.replace(/\s+/g, ' ');
        el.value = testo;
        el.classList.add('firmata');
        el.dataset.nuova = '1';
        el.dataset.meta = JSON.stringify({ operatore_id: v.id, auth_uid: v.auth_uid || null, nome: `${v.nome} ${v.cognome || ''}`.trim(), incarico: v.incarico || '', data_ora: adesso.toISOString(), metodo: 'PIN' });
        aggiornaUI(campoId.split('_')[0]);
        return true;
    }

    /* Mostra nei campi le firme di una scheda salvata (o li svuota) */
    function carica(tipo, rec) {
        ['inf', 'oss', 'med'].forEach(r => {
            const el = $(`${tipo}_firma_${r}`); if (!el) return;
            const val = rec && rec.firme ? rec.firme[r] : '';
            el.value = val || '';
            el.classList.toggle('firmata', Boolean(val));
            delete el.dataset.nuova; delete el.dataset.meta;
        });
        aggiornaUI(tipo);
    }

    /* Raccoglie le firme da salvare. Una firma è valida solo se appena apposta con PIN
       oppure se è identica a quella già presente nella scheda salvata (non revocata nel frattempo). */
    function raccogli(tipo, recEsistente) {
        const firme = {}, meta = {}, scartate = [];
        ['inf', 'oss', 'med'].forEach(r => {
            const el = $(`${tipo}_firma_${r}`);
            const val = el ? el.value.trim() : '';
            firme[r] = null; meta[r] = null;
            if (!val) return;
            if (el.dataset.nuova === '1') { firme[r] = val; try { meta[r] = JSON.parse(el.dataset.meta || 'null'); } catch (e) { } }
            else if (recEsistente && recEsistente.firme && recEsistente.firme[r] === val) { firme[r] = val; meta[r] = (recEsistente.firme_meta || {})[r] || null; }
            else scartate.push(RUOLI[r]);
        });
        if (scartate.length) alert('⚠️ Firma non valida (non confermata con PIN, oppure revocata dall\'Amministrazione nel frattempo): ' + scartate.join(', ') + '.\nLa scheda viene salvata senza questa firma.');
        return { firme, meta, revocate: (recEsistente && recEsistente.firme_revocate) || null };
    }

    /* Pulsanti spenti sulle firme apposte; contenuto bloccato se c'è almeno una firma */
    function aggiornaUI(tipo) {
        let qualcuna = false;
        ['inf', 'oss', 'med'].forEach(r => {
            const el = $(`${tipo}_firma_${r}`); if (!el) return;
            const btn = el.parentElement && el.parentElement.querySelector('button');
            const firmato = Boolean(el.value.trim());
            qualcuna = qualcuna || firmato;
            if (btn) {
                if (!btn.dataset.testo) btn.dataset.testo = btn.innerHTML;
                btn.disabled = firmato;
                btn.innerHTML = firmato ? '🔒 Firmato — bloccato' : btn.dataset.testo;
                btn.style.opacity = firmato ? '.6' : '';
                btn.style.cursor = firmato ? 'not-allowed' : '';
            }
        });
        (CAMPI_CONTENUTO[tipo] || []).forEach(id => { const c = $(id); if (c) c.disabled = qualcuna; });
        let nota = $(`${tipo}_nota_blocco`);
        const box = $(`form-box-${tipo}`);
        if (!nota && box) {
            nota = document.createElement('div'); nota.id = `${tipo}_nota_blocco`; nota.className = 'no-print';
            nota.style.cssText = 'display:none; background:#f1f5f9; border:1px solid #cbd5e1; border-left:4px solid #334155; border-radius:8px; padding:8px 12px; margin:6px 0 10px; font-size:12.5px; color:#334155;';
            nota.innerHTML = '🔒 <b>Scheda firmata: contenuto bloccato.</b> Le altre figure possono solo aggiungere la propria firma. Per correggere il contenuto l\'Amministrazione deve revocare le firme, oppure, a scheda chiusa, si crea una nuova versione con «✏️ Modifica».';
            const primaFirma = $(`${tipo}_firma_inf`);
            const riga = primaFirma && primaFirma.closest('.form-row');
            if (riga) riga.parentNode.insertBefore(nota, riga); else box.appendChild(nota);
        }
        if (nota) {
            nota.style.display = qualcuna ? 'block' : 'none';
            const nuove = ['inf', 'oss', 'med'].some(r => { const el = $(`${tipo}_firma_${r}`); return el && el.dataset.nuova === '1'; });
            let b = nota.querySelector('.annulla-nuove');
            if (!b) {
                b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-dark btn-sm annulla-nuove';
                b.style.cssText = 'margin-left:8px; padding:3px 10px;';
                b.textContent = '↩️ Annulla le firme non ancora salvate';
                b.onclick = () => annullaNuove(tipo);
                nota.appendChild(b);
            }
            b.style.display = nuove ? 'inline-block' : 'none';
        }
    }

    /* Una firma appena apposta ma NON ancora salvata si può ritirare (la scheda non esiste ancora come documento firmato) */
    function annullaNuove(tipo) {
        if (!confirm('Ritirare le firme apposte adesso e non ancora salvate?\nLe firme già salvate restano bloccate.')) return;
        ['inf', 'oss', 'med'].forEach(r => {
            const el = $(`${tipo}_firma_${r}`);
            if (el && el.dataset.nuova === '1') { el.value = ''; el.classList.remove('firmata'); delete el.dataset.nuova; delete el.dataset.meta; }
        });
        aggiornaUI(tipo);
    }

    /* Elementi per lo storico e la stampa */
    function haFirme(rec) { return Boolean(rec && rec.firme && (rec.firme.inf || rec.firme.oss || rec.firme.med)); }
    function bottoneRevoca(tipo, rec) {
        if (!eAmministrazione() || !haFirme(rec)) return '';
        return `<button class="btn btn-sm no-print" style="background:#7f1d1d; color:#fff;" onclick="FirmeCore.revoca('${tipo}', '${String(rec.id).replace(/[^\w-]/g, '')}')">🔓 Revoca firma</button>`;
    }
    function notaPin(rec, r) {
        const m = rec && rec.firme_meta && rec.firme_meta[r];
        return m && m.metodo === 'PIN' ? '<div style="font-size:7.5pt; color:#475569; margin-top:3px; font-family:Arial, sans-serif;">Firma elettronica confermata con PIN personale</div>' : '';
    }
    function storicoRevoche(rec) {
        const lst = rec && rec.firme_revocate ? Object.values(rec.firme_revocate) : [];
        if (!lst.length) return '';
        return '<div style="margin-top:6px; font-size:11px; color:#7f1d1d;">' + lst.map(x =>
            `🔓 Revocata firma ${esc(RUOLI[x.ruolo] || x.ruolo)} (${esc(x.firma)}) da ${esc(x.revocata_da)} il ${new Date(x.data_ora).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })} — motivo: ${esc(x.motivo)}`
        ).join('<br>') + '</div>';
    }

    /* Revoca: solo Amministrazione, con motivo e PIN */
    function scegliRevoca(rec) {
        return new Promise(resolve => {
            const ov = document.createElement('div');
            ov.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,.7); z-index:10000; display:flex; align-items:center; justify-content:center;';
            const voci = ['inf', 'oss', 'med'].filter(r => rec.firme[r]);
            ov.innerHTML = `<div style="background:#fff; border-radius:12px; padding:22px; width:92%; max-width:480px; border-top:6px solid #7f1d1d; font-family:inherit;">
                <h3 style="margin:0 0 6px; color:#7f1d1d;">🔓 Revoca firma</h3>
                <p style="margin:0 0 12px; font-size:13px; color:#475569;">La firma revocata resta registrata nella scheda e nel registro attività. La scheda torna in stand-by.</p>
                ${voci.map((r, i) => `<label style="display:flex; gap:8px; align-items:flex-start; margin:6px 0; font-size:13.5px; cursor:pointer;"><input type="radio" name="fr_ruolo" value="${r}" ${i === 0 ? 'checked' : ''}> <span><b>${RUOLI[r]}</b><br><span class="firma-testo" style="font-size:13px;">${esc(rec.firme[r])}</span></span></label>`).join('')}
                <label style="display:block; margin-top:12px; font-weight:bold; font-size:13px;">Motivo della revoca *</label>
                <textarea id="fr_motivo" rows="3" style="width:100%; box-sizing:border-box; padding:8px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;"></textarea>
                <div style="display:flex; gap:8px; margin-top:14px;">
                    <button type="button" data-a="no" class="btn btn-dark" style="flex:1;">Annulla</button>
                    <button type="button" data-a="si" class="btn" style="flex:1; background:#7f1d1d; color:#fff;">Continua (PIN)</button>
                </div></div>`;
            document.body.appendChild(ov);
            ov.addEventListener('click', e => {
                const a = e.target.dataset && e.target.dataset.a; if (!a) return;
                if (a === 'no') { ov.remove(); return resolve(null); }
                const ruolo = (ov.querySelector('input[name="fr_ruolo"]:checked') || {}).value;
                const motivo = ov.querySelector('#fr_motivo').value.trim();
                if (!motivo) { alert('Scrivi il motivo della revoca.'); return; }
                ov.remove(); resolve({ ruolo, motivo });
            });
            setTimeout(() => { const t = ov.querySelector('#fr_motivo'); if (t) t.focus(); }, 50);
        });
    }

    async function revoca(tipo, id) {
        if (!eAmministrazione()) return alert('⛔ Solo l\'Amministrazione può revocare una firma.');
        const DB = (typeof db !== 'undefined') ? db : {};
        const elenco = DB[tipo] || [];
        const rec = elenco.find(x => String(x.id) === String(id));
        if (!rec || !haFirme(rec)) return alert('Nessuna firma da revocare su questa scheda.');
        const scelta = await scegliRevoca(rec); if (!scelta) return;
        const admin = operatoreLoggato();
        const v = await confermaPin(admin, 'Conferma la revoca', `${admin.nome} ${admin.cognome || ''} — digita il tuo PIN per revocare la firma ${RUOLI[scelta.ruolo]}.`);
        if (!v) return;
        const ora = new Date(), chiave = String(ora.getTime());
        const nomeAdmin = `${v.nome} ${v.cognome || ''} (${v.incarico})`.replace(/\s+/g, ' ');
        const agg = {};
        agg[`firme/${scelta.ruolo}`] = null;
        agg[`firme_meta/${scelta.ruolo}`] = null;
        agg[`firme_revocate/${chiave}`] = { ruolo: scelta.ruolo, firma: rec.firme[scelta.ruolo], firma_meta: (rec.firme_meta || {})[scelta.ruolo] || null, motivo: scelta.motivo, revocata_da: nomeAdmin, revocata_da_id: v.id, data_ora: ora.toISOString() };
        if (!rec.sostituita_da) agg.stato = 'STAND_BY';
        const nomeModulo = tipo === 'bina' ? 'SCHEDA B.I.N.A.' : 'SCHEDA P.A.I.';
        try {
            await fbDb.ref(`gestionale_db/${tipo}/${rec.id}`).update(agg);
            const logId = Date.now() + 3;
            const osp = (DB.ospiti || []).find(x => String(x.id) === String(rec.ospite_id));
            fbDb.ref(`gestionale_db/audit_logs/${logId}`).set({
                id: logId, timestamp: ora.toISOString(), operatore_id: v.id, operatore_nome: nomeAdmin,
                ospite_id: String(rec.ospite_id || '-'), ospite_nome: osp ? osp.nome : (rec.ospite_nome || 'Ospite'),
                tipo_operazione: 'REVOCA FIRMA', modulo: nomeModulo,
                dettaglio: `Revocata la firma ${RUOLI[scelta.ruolo]} («${rec.firme[scelta.ruolo]}») della scheda del ${rec.data || ''}. Motivo: ${scelta.motivo}`
            }).catch(() => { });
        } catch (e) { return alert('⛔ Revoca non riuscita: ' + (e && e.message ? e.message : e)); }
        // se la scheda è aperta nel modulo, aggiorna i campi
        const edit = $(`${tipo}_edit_id`);
        if (edit && String(edit.value) === String(rec.id)) {
            const el = $(`${tipo}_firma_${scelta.ruolo}`);
            if (el) { el.value = ''; el.classList.remove('firmata'); delete el.dataset.nuova; delete el.dataset.meta; }
            aggiornaUI(tipo);
        }
        alert(`✅ Firma ${RUOLI[scelta.ruolo]} revocata.\nLa scheda è tornata in stand-by.`);
    }

    window.FirmeCore = { firma, carica, raccogli, aggiornaUI, confermaPin, eAmministrazione, bottoneRevoca, notaPin, storicoRevoche, revoca, haFirme, RUOLI };
})();
