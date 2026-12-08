/* Tastierino PIN e scelta del profilo per la schermata di accesso (desktop e tablet).
   Usa AuthCore (auth_gate.js). Nessun PIN viene salvato: viene passato subito a Firebase. */
(function () {
    'use strict';
    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const iniziali = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('');

    function stile() {
        if (document.getElementById('pinui-stile')) return;
        const s = document.createElement('style'); s.id = 'pinui-stile';
        s.textContent = `
.pinui-profili{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:12px;margin:6px 0 14px;text-align:center}
.pinui-prof{background:#fff;border:2px solid #cbd5e1;border-radius:16px;padding:14px 8px;cursor:pointer;font:inherit;color:#0f172a;min-height:120px;display:flex;flex-direction:column;align-items:center;gap:6px;position:relative}
.pinui-prof:hover,.pinui-prof:focus{border-color:#0f766e;background:#f0fdfa;outline:none}
.pinui-av{width:54px;height:54px;border-radius:50%;background:#0f766e;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:20px}
.pinui-prof.altro .pinui-av{background:#64748b}
.pinui-nome{font-weight:700;font-size:14px;line-height:1.2}
.pinui-ruolo{font-size:11.5px;color:#64748b;line-height:1.2}
.pinui-x{position:absolute;top:4px;right:6px;border:0;background:none;color:#94a3b8;font-size:16px;cursor:pointer;padding:4px}
.pinui-ov{position:fixed;inset:0;background:rgba(15,23,42,.6);z-index:100000;display:flex;align-items:center;justify-content:center;padding:14px}
.pinui-box{background:#fff;border-radius:20px;padding:22px 20px;width:100%;max-width:360px;text-align:center;font-family:'Segoe UI',system-ui,sans-serif;color:#0f172a;box-shadow:0 20px 50px rgba(0,0,0,.3)}
.pinui-box h3{margin:0 0 4px;font-size:19px;color:#0f766e}
.pinui-box p{margin:0 0 12px;font-size:13.5px;color:#475569}
.pinui-pallini{display:flex;justify-content:center;gap:12px;margin:10px 0 6px;min-height:22px}
.pinui-pallini span{width:16px;height:16px;border-radius:50%;border:2px solid #0f766e}
.pinui-pallini span.on{background:#0f766e}
.pinui-err{color:#b91c1c;font-weight:700;font-size:13px;min-height:18px;margin-bottom:6px}
.pinui-tast{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.pinui-tast button{height:64px;border-radius:14px;border:0;background:#f1f5f9;font:700 24px/1 'Segoe UI',system-ui,sans-serif;color:#0f172a;cursor:pointer}
.pinui-tast button:active{background:#cbd5e1}
.pinui-tast .ok{background:#0f766e;color:#fff;font-size:18px}
.pinui-tast .canc{font-size:18px}
.pinui-link{display:block;width:100%;margin-top:12px;background:none;border:0;color:#0369a1;font:600 14px 'Segoe UI',system-ui,sans-serif;cursor:pointer;padding:8px}
.pinui-box.trema{animation:pinui-t .35s}
@keyframes pinui-t{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`;
        document.head.appendChild(s);
    }

    /* chiedi({titolo, testo, min, max, link:{testo, azione}}) -> Promise<string|null>
       verifica(pin) facoltativa: se lancia un errore il messaggio appare sotto i pallini e si riprova */
    function chiedi(o) {
        stile(); o = o || {};
        const min = o.min || 4, max = o.max || 6;
        return new Promise(resolve => {
            let pin = '', occupato = false;
            const ov = document.createElement('div'); ov.className = 'pinui-ov';
            ov.innerHTML = `<div class="pinui-box" role="dialog" aria-modal="true"><h3>${esc(o.titolo || 'Inserisci il PIN')}</h3><p>${esc(o.testo || '')}</p>
                <div class="pinui-pallini">${'<span></span>'.repeat(max)}</div><div class="pinui-err"></div>
                <div class="pinui-tast">${[1,2,3,4,5,6,7,8,9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" class="canc" data-a="canc">⌫</button><button type="button" data-n="0">0</button><button type="button" class="ok" data-a="ok">OK</button></div>
                ${o.link ? `<button type="button" class="pinui-link" data-a="link">${esc(o.link.testo)}</button>` : ''}
                <button type="button" class="pinui-link" data-a="esci" style="color:#64748b">Annulla</button></div>`;
            document.body.appendChild(ov);
            const box = ov.querySelector('.pinui-box'), pal = ov.querySelectorAll('.pinui-pallini span'), err = ov.querySelector('.pinui-err');
            const ridisegna = () => pal.forEach((s, i) => s.classList.toggle('on', i < pin.length));
            const chiudi = (v) => { document.removeEventListener('keydown', tasti, true); ov.remove(); resolve(v); };
            const conferma = async () => {
                if (occupato) return;
                if (pin.length < min) { err.textContent = `Il PIN ha almeno ${min} cifre.`; return; }
                if (o.verifica) {
                    occupato = true; err.textContent = 'Verifica in corso…';
                    try { await o.verifica(pin); }
                    catch (e) { occupato = false; err.textContent = (e && e.message) || 'PIN non corretto.'; pin = ''; ridisegna(); box.classList.remove('trema'); void box.offsetWidth; box.classList.add('trema'); return; }
                }
                chiudi(pin);
            };
            const premi = (n) => { if (occupato) return; err.textContent = ''; if (pin.length < max) { pin += n; ridisegna(); if (pin.length === max) conferma(); } };
            ov.addEventListener('click', e => {
                const b = e.target.closest('button'); if (!b) return;
                if (b.dataset.n !== undefined) return premi(b.dataset.n);
                const a = b.dataset.a;
                if (a === 'canc') { pin = pin.slice(0, -1); ridisegna(); }
                else if (a === 'ok') conferma();
                else if (a === 'esci') chiudi(null);
                else if (a === 'link') { chiudi(null); try { o.link.azione(); } catch (x) { } }
            });
            const tasti = (e) => {
                // il tastierino "si prende" i tasti: non devono arrivare alla pagina sotto (es. Invio sulla tessera del profilo, che riaprirebbe il PIN)
                if (/^\d$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); premi(e.key); }
                else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); pin = pin.slice(0, -1); ridisegna(); }
                else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); conferma(); }
                else if (e.key === 'Escape') { e.stopPropagation(); chiudi(null); }
            };
            document.addEventListener('keydown', tasti, true);
        });
    }

    /* Nuovo PIN con conferma */
    async function nuovoPin(titolo) {
        const a = await chiedi({ titolo: titolo || 'Scegli il tuo PIN', testo: 'Da 4 a 6 cifre. Lo userai per entrare e per firmare. Non usare cifre tutte uguali o in sequenza.' });
        if (!a) return null;
        let b;
        try { b = await chiedi({ titolo: 'Conferma il PIN', testo: 'Scrivilo di nuovo.', verifica: (p) => { if (p !== a) throw { message: 'I due PIN non coincidono.' }; } }); } catch (e) { return null; }
        return b;
    }

    /* Schermata di accesso: tessere dei profili già usati su questo dispositivo + "Altro operatore".
       opzioni: { contenitore, mostraAltro(), accedi(email, pin) -> Promise, onErrore(msg) } */
    function profili(o) {
        stile();
        const box = typeof o.contenitore === 'string' ? document.getElementById(o.contenitore) : o.contenitore;
        if (!box) return;
        const l = AuthCore.profiliDispositivo();
        if (!l.length) { box.innerHTML = ''; box.style.display = 'none'; o.mostraAltro(true); return; }
        box.style.display = '';
        box.innerHTML = '<div style="font-weight:700;color:#334155;margin:0 0 6px;text-align:left;font-size:14px">Tocca il tuo nome e inserisci il PIN</div><div class="pinui-profili">' +
            l.map((p, i) => `<div class="pinui-prof" role="button" tabindex="0" data-i="${i}"><button type="button" class="pinui-x" title="Togli da questo dispositivo" data-x="${i}">✕</button><span class="pinui-av">${esc(iniziali(p.nome))}</span><span class="pinui-nome">${esc(p.nome || p.email)}</span><span class="pinui-ruolo">${esc(p.incarico || '')}</span></div>`).join('') +
            '<div class="pinui-prof altro" role="button" tabindex="0" data-altro="1"><span class="pinui-av">＋</span><span class="pinui-nome">Altro operatore</span><span class="pinui-ruolo">primo accesso su questo dispositivo</span></div></div>';
        o.mostraAltro(false);
        box.onclick = async (e) => {
            const x = e.target.closest('[data-x]');
            if (x) { e.stopPropagation(); const p = l[+x.dataset.x]; if (confirm(`Togliere ${p.nome || p.email} dall'elenco di questo dispositivo?\n(L'account non viene toccato.)`)) { AuthCore.dimenticaProfilo(p.email); profili(o); } return; }
            const t = e.target.closest('.pinui-prof'); if (!t) return;
            try { t.blur(); } catch (x) { }
            if (t.dataset.altro) { o.mostraAltro(true, ''); return; }
            const p = l[+t.dataset.i];
            if (!p.pin) { o.mostraAltro(true, p.email, 'Primo accesso con PIN su questo dispositivo: inserisci il PIN (oppure la password, se non hai ancora un PIN).'); return; }
            await chiedi({
                titolo: p.nome || p.email, testo: p.incarico || '',
                link: { testo: 'Ho dimenticato il PIN / usa la password', azione: () => o.mostraAltro(true, p.email) },
                verifica: async (pin) => { try { await o.accedi(p.email, pin); } catch (er) { throw { message: AuthCore.messaggioErrore(er) }; } }
            });
        };
        box.onkeydown = (e) => { if (e.key === 'Enter' && !document.querySelector('.pinui-ov')) { const t = e.target.closest('.pinui-prof'); if (t) t.click(); } };
    }

    window.PinUI = { chiedi, nuovoPin, profili };
})();
