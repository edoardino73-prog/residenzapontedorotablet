/* Foto dei documenti di un controllo (verbali, rapporti, cartellini, certificati).
   Usato da Sicurezza 81/08 e Pest Control, sul tablet e sul desktop. Stesso file nelle due cartelle.
   - FotoDoc.monta(idContenitore): disegna «Scatta foto» e «Dalla galleria / PDF», con le anteprime.
   - FotoDoc.quante(id): quanti file sono pronti.
   - FotoDoc.carica(id, caricaFn): carica tutto e restituisce [{ nome, url, tipo }].
     caricaFn(blob, nomeFile) deve caricare il file e restituire l'indirizzo di scaricamento.
   - FotoDoc.svuota(id).
   - FotoDoc.miniature(lista): HTML con le miniature cliccabili, per le tabelle dei registri.
   Le foto vengono ridotte (lato lungo 1800 px, JPEG) per caricarsi in fretta anche con rete debole. */
(function (W) {
    'use strict';
    const D = W.document, stati = {};
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const MAX_LATO = 1800, MAX_FILE = 8, MAX_PDF_MB = 15;

    function stile() {
        if (D.getElementById('fotodoc-stile')) return;
        const s = D.createElement('style'); s.id = 'fotodoc-stile';
        s.textContent = `.fd-box{border:2px dashed #cbd5e1;border-radius:14px;padding:12px;background:#f8fafc;margin:6px 0 14px}
.fd-tit{font-weight:700;color:#1e293b;margin-bottom:4px}.fd-sub{font-size:13px;color:#64748b;margin-bottom:10px}
.fd-btns{display:flex;gap:8px;flex-wrap:wrap}.fd-btn{flex:1;min-width:150px;min-height:52px;border-radius:12px;border:0;font-weight:700;font-size:16px;cursor:pointer;background:#0f766e;color:#fff;display:flex;align-items:center;justify-content:center;gap:8px}
.fd-btn.sec{background:#fff;color:#0f766e;border:2px solid #0f766e}.fd-btn input{display:none}
.fd-lista{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}.fd-item{position:relative;width:96px;height:96px;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;background:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;text-align:center;color:#334155}
.fd-item img{width:100%;height:100%;object-fit:cover}.fd-x{position:absolute;top:4px;right:4px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(220,38,38,.92);color:#fff;font-weight:800;cursor:pointer;line-height:30px;padding:0}
.fd-msg{font-size:13px;margin-top:8px;color:#b45309}
.fd-mini{display:inline-flex;gap:4px;flex-wrap:wrap;vertical-align:middle}.fd-mini a{display:inline-block;width:42px;height:42px;border-radius:6px;overflow:hidden;border:1px solid #cbd5e1;background:#f1f5f9;text-align:center;line-height:42px;font-size:18px;text-decoration:none}
.fd-mini img{width:100%;height:100%;object-fit:cover}`;
        D.head.appendChild(s);
    }

    function riduci(file) {
        return new Promise(res => {
            if (!/^image\//.test(file.type) || /gif|svg/.test(file.type)) return res(file);
            const url = URL.createObjectURL(file), img = new Image();
            img.onload = () => {
                let w = img.naturalWidth, h = img.naturalHeight; const k = Math.min(1, MAX_LATO / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
                const c = D.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
                URL.revokeObjectURL(url);
                c.toBlob(b => res(b && b.size < file.size ? b : file), 'image/jpeg', 0.82);
            };
            img.onerror = () => { URL.revokeObjectURL(url); res(file); };
            img.src = url;
        });
    }

    function disegna(id) {
        const st = stati[id]; if (!st) return;
        const l = st.el.querySelector('.fd-lista');
        l.innerHTML = st.file.map((f, i) => `<div class="fd-item">${f.anteprima ? `<img src="${f.anteprima}" alt="">` : `📄<br>${esc(f.nome.slice(0, 18))}`}<button type="button" class="fd-x" data-i="${i}" aria-label="Togli">✕</button></div>`).join('');
        st.el.querySelector('.fd-conta').textContent = st.file.length ? ` · ${st.file.length} allegat${st.file.length === 1 ? 'o' : 'i'}` : '';
    }

    async function aggiungi(id, lista) {
        const st = stati[id], msg = st.el.querySelector('.fd-msg'); msg.textContent = '';
        for (const f of Array.from(lista || [])) {
            if (st.file.length >= MAX_FILE) { msg.textContent = `Massimo ${MAX_FILE} allegati per controllo.`; break; }
            const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
            if (!pdf && !/^image\//.test(f.type)) { msg.textContent = `«${f.name}» non è una foto né un PDF.`; continue; }
            if (pdf && f.size > MAX_PDF_MB * 1048576) { msg.textContent = `«${f.name}» supera ${MAX_PDF_MB} MB.`; continue; }
            const blob = pdf ? f : await riduci(f);
            st.file.push({ blob, nome: pdf ? f.name : (f.name.replace(/\.[^.]+$/, '') || 'foto') + '.jpg', tipo: pdf ? 'pdf' : 'foto', anteprima: pdf ? '' : URL.createObjectURL(blob) });
        }
        disegna(id);
    }

    const FotoDoc = {
        monta(id, opz) {
            stile(); const el = D.getElementById(id); if (!el || stati[id]) return;
            opz = opz || {};
            el.innerHTML = `<div class="fd-box"><div class="fd-tit">📷 ${esc(opz.titolo || 'Foto del documento del controllo')}<span class="fd-conta"></span></div>
                <div class="fd-sub">${esc(opz.sotto || 'Fotografa il verbale, il rapporto o il cartellino del controllo effettuato. Puoi aggiungere più foto o un PDF.')}</div>
                <div class="fd-btns"><label class="fd-btn">📸 Scatta foto<input type="file" accept="image/*" capture="environment"></label>
                <label class="fd-btn sec">🖼️ Galleria o PDF<input type="file" accept="image/*,application/pdf" multiple></label></div>
                <div class="fd-lista"></div><div class="fd-msg"></div></div>`;
            stati[id] = { el, file: [] };
            el.querySelectorAll('input[type=file]').forEach(inp => inp.addEventListener('change', async () => { await aggiungi(id, inp.files); inp.value = ''; }));
            el.querySelector('.fd-lista').addEventListener('click', e => { const b = e.target.closest('.fd-x'); if (!b) return; const f = stati[id].file.splice(+b.dataset.i, 1)[0]; if (f && f.anteprima) URL.revokeObjectURL(f.anteprima); disegna(id); });
        },
        quante(id) { return stati[id] ? stati[id].file.length : 0; },
        async carica(id, caricaFn) {
            const st = stati[id]; if (!st || !st.file.length) return [];
            const out = [];
            for (let i = 0; i < st.file.length; i++) {
                const f = st.file[i];
                const nome = `${Date.now()}_${i + 1}_${f.nome.replace(/[^\w.\-]+/g, '_').slice(-60)}`;
                const url = await caricaFn(f.blob, nome);
                out.push({ nome: f.nome, url, tipo: f.tipo });
            }
            return out;
        },
        svuota(id) { const st = stati[id]; if (!st) return; st.file.forEach(f => f.anteprima && URL.revokeObjectURL(f.anteprima)); st.file = []; disegna(id); st.el.querySelector('.fd-msg').textContent = ''; },
        miniature(lista) {
            stile();
            const L = Array.isArray(lista) ? lista.filter(x => x && x.url && /^https:\/\//.test(x.url)) : [];
            if (!L.length) return '';
            return `<span class="fd-mini">${L.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener" title="${esc(x.nome || '')}">${x.tipo === 'pdf' ? '📄' : `<img src="${esc(x.url)}" alt="" loading="lazy">`}</a>`).join('')}</span>`;
        }
    };
    W.FotoDoc = FotoDoc;
})(window);
