/* Colore degli ospiti in tutti i menu: uomini celeste, donne rosa.
   Si aggancia da solo a ogni pagina: legge il sesso degli ospiti (gestionale_db/ospiti) e colora
   - le voci dei menu a tendina che corrispondono a un ospite (per id o per nome) e il menu stesso quando è scelto un ospite;
   - i pulsanti/schede con attributo data-ospite-id e i pulsanti ospite del tablet (.ca-guest).
   Non cambia testi né valori dei menu: solo i colori. */
(function () {
    'use strict';
    const COL = { m: { bg: '#dbeafe', fg: '#1e3a8a', bordo: '#3b82f6' }, f: { bg: '#fce7f3', fg: '#9d174d', bordo: '#ec4899' } };
    const norm = (s) => String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
    let perId = {}, perNome = [], pronto = false, timer = null;

    function sessoDi(o) { const v = String((o && o.sesso) || '').toUpperCase(); return v === '2' || v === 'F' ? 'f' : (v === '1' || v === 'M' ? 'm' : ''); }
    function carica(val) {
        perId = {}; perNome = [];
        const l = Array.isArray(val) ? val : Object.keys(val || {}).map(k => Object.assign({ _k: k }, val[k]));
        l.forEach(o => {
            if (!o || typeof o !== 'object') return;
            const sx = sessoDi(o); if (!sx) return;
            if (o.id != null) perId[String(o.id)] = sx;
            if (o._k != null) perId[String(o._k)] = sx;
            const n = norm(o.nome || o.name || ((o.cognome || '') + ' ' + (o.nome_proprio || '')));
            if (n.length >= 4) perNome.push([n, sx]);
        });
        perNome.sort((a, b) => b[0].length - a[0].length); // prima i nomi più lunghi
        pronto = true; pianifica();
    }
    function sessoDaTesto(t) {
        const n = ' ' + norm(t) + ' ';
        for (const [nome, sx] of perNome) if (n.indexOf(' ' + nome + ' ') >= 0) return sx;
        return '';
    }
    function sessoOpzione(o) { const v = String(o.value || ''); return (v.length >= 5 && perId[v]) || sessoDaTesto(o.text); } /* id corti (es. 1, 2) solo dal nome, per non colorare menu come «1 - Maschio» */

    function coloraSelect(sel) {
        if (sel.dataset.coloreOspiti === 'no') return;
        let trovati = 0;
        for (const o of sel.options) {
            const sx = o.value ? sessoOpzione(o) : '';
            if (sx) { trovati++; o.style.backgroundColor = COL[sx].bg; o.style.color = COL[sx].fg; o.dataset.sesso = sx; }
            else if (o.dataset.sesso) { o.style.backgroundColor = ''; o.style.color = ''; delete o.dataset.sesso; }
        }
        if (!trovati) { if (sel.dataset.coloreOspitiAttivo) { sel.style.backgroundColor = ''; sel.style.color = ''; sel.style.borderLeft = ''; delete sel.dataset.coloreOspitiAttivo; } return; }
        sel.dataset.coloreOspitiAttivo = '1';
        const scelta = sel.options[sel.selectedIndex];
        const sx = scelta && scelta.dataset.sesso;
        sel.style.backgroundColor = sx ? COL[sx].bg : ''; sel.style.color = sx ? COL[sx].fg : ''; sel.style.borderLeft = sx ? '6px solid ' + COL[sx].bordo : '';
        if (!sel.dataset.coloreOspitiAscolto) { sel.dataset.coloreOspitiAscolto = '1'; sel.addEventListener('change', () => coloraSelect(sel)); }
    }
    function coloraElemento(el) {
        const sx = (el.dataset.ospiteId && perId[String(el.dataset.ospiteId)]) || sessoDaTesto(el.textContent);
        if (!sx) return;
        el.style.backgroundColor = COL[sx].bg; el.style.borderLeft = '6px solid ' + COL[sx].bordo;
    }
    function colora() {
        timer = null; if (!pronto) return;
        document.querySelectorAll('select').forEach(coloraSelect);
        document.querySelectorAll('[data-ospite-id], .ca-guest').forEach(coloraElemento);
    }
    function pianifica() { if (!timer) timer = setTimeout(colora, 120); }

    // ricolora quando le pagine riempiono o cambiano i menu (e quando il codice cambia la scelta senza evento)
    try { new MutationObserver(pianifica).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
    setInterval(() => { if (pronto) document.querySelectorAll('select[data-colore-ospiti-attivo]').forEach(coloraSelect); }, 1500);

    function avvia() {
        if (!window.firebase || !firebase.database || !firebase.auth || (firebase.apps && !firebase.apps.length)) return setTimeout(avvia, 400);
        firebase.auth().onAuthStateChanged(u => {
            if (!u || u.isAnonymous) return;
            firebase.database().ref('gestionale_db/ospiti').on('value', s => carica(s.val()), () => {});
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
    window.ColoreOspiti = { aggiorna: pianifica, sessoDaTesto };
})();
