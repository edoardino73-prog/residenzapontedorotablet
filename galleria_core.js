/* Foto dei lavoretti e delle giornate: caricamento da Animazione (desktop e tablet) e condivisione sul portale familiari.
   Dati: gestionale_db/portale_contenuti/galleria/<id> = { id, data, titolo, foto, ospiti: [id...], tutti, condiviso, autore, creato_il }.
   Le famiglie vedono solo le foto degli ospiti indicati (o quelle segnate "per tutte le famiglie"): vedi portale_core.js. */
(function () {
    'use strict';
    const NODO = 'gestionale_db/portale_contenuti/galleria';
    const lista = (d) => !d ? [] : (Array.isArray(d) ? d : Object.values(d)).filter(x => x && typeof x === 'object');

    function riduciFoto(file) {
        return new Promise((res, rej) => {
            const img = new Image(); const u = URL.createObjectURL(file);
            img.onload = () => {
                const k = Math.min(1, 1280 / Math.max(img.width, img.height));
                const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                c.toBlob(b => { URL.revokeObjectURL(u); b ? res(b) : rej(new Error('Immagine non valida')); }, 'image/jpeg', 0.8);
            };
            img.onerror = () => rej(new Error('«' + (file.name || 'file') + '» non è un\'immagine leggibile'));
            img.src = u;
        });
    }

    /* Carica le foto (ridotte a 1280 px) e crea un record per ognuna. Restituisce gli id creati. */
    async function carica(o) {
        const files = Array.from(o.files || []);
        if (!files.length) throw new Error('Scegli almeno una foto.');
        if (!o.titolo || !o.data) throw new Error('Indica la data e un titolo.');
        if (!o.tutti && !(o.ospiti || []).length) throw new Error('Indica gli ospiti nelle foto oppure scegli «tutte le famiglie».');
        const ids = [];
        let n = 0;
        for (const f of files) {
            if (o.avanzamento) o.avanzamento(++n, files.length);
            const blob = await riduciFoto(f);
            const id = Date.now() * 100 + n;
            const ref = firebase.storage().ref().child(`uploads/portale/galleria/${id}.jpg`);
            await ref.put(blob, { contentType: 'image/jpeg' });
            const url = await ref.getDownloadURL();
            await firebase.database().ref(`${NODO}/${id}`).set({
                id, data: o.data, titolo: o.titolo, foto: url, ospiti: (o.ospiti || []).map(String), tutti: !!o.tutti,
                condiviso: o.condiviso !== false, autore: o.autore || '', creato_il: new Date().toISOString()
            });
            ids.push(id);
        }
        return ids;
    }
    function imposta(id, condiviso) { return firebase.database().ref(`${NODO}/${id}`).update({ condiviso: !!condiviso }); }
    async function elimina(item, chi) {
        const rdb = firebase.database();
        await rdb.ref('gestionale_db/archivio_eliminati/portale_galleria_' + item.id).set({ tabella: 'portale_galleria', id_originale: item.id, eliminato_il: new Date().toISOString(), eliminato_da: chi || '', dati: JSON.parse(JSON.stringify(item)) });
        await rdb.ref(`${NODO}/${item.id}`).remove();
    }
    function ospitiDi(g) { const a = !g.ospiti ? [] : (Array.isArray(g.ospiti) ? g.ospiti : Object.values(g.ospiti)); return a.filter(x => x !== null && x !== undefined).map(String); }

    /* Foto visibili alla famiglia di un ospite (usata da portale_core.js) */
    function perOspite(galleria, ospite, max) {
        const p = ospite.privacy || {};
        if (p.comunicazione_referenti === false || p.foto_archivio === false) return [];
        return lista(galleria).filter(g => g.condiviso !== false && g.foto && (g.tutti === true || ospitiDi(g).indexOf(String(ospite.id)) >= 0))
            .sort((a, b) => String(b.data).localeCompare(String(a.data)) || (b.id - a.id)).slice(0, max || 36)
            .map(g => ({ id: g.id, data: g.data, titolo: g.titolo || '', foto: g.foto }));
    }

    window.Galleria = { NODO, carica, imposta, elimina, riduciFoto, perOspite, ospitiDi, lista };
})();
