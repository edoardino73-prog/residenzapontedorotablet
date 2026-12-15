/* Promemoria Ponte D'Oro (15/12/2026) — notifiche sul telefono come le app vere.
   - /iscrivi  : il telefono registra la sua iscrizione alle notifiche + i turni dell'operatore (prossimi giorni)
   - /fatto    : il telefono comunica che una registrazione è stata fatta (così il promemoria non parte)
   - /prova    : notifica di prova al proprio telefono
   - ogni 5 minuti (cron): controlla l'ora di Roma e manda i promemoria dovuti, SOLO se la cosa non è già stata fatta.
   Nessun accesso al database del gestionale: ogni richiesta porta il «biglietto» di accesso Firebase dell'operatore,
   verificato qui con le chiavi pubbliche di Google. */
const PROGETTO = 'residenza-ponte-d-oro';
const ORIGINI = ['https://tabletresidenzapontedoro.pages.dev', 'https://desktoppontedoro.pages.dev'];
const VAPID_SUB = 'https://tabletresidenzapontedoro.pages.dev';
const APP = 'https://tabletresidenzapontedoro.pages.dev/index.html?app=operatore';

const enc = s => new TextEncoder().encode(s);
const b64u = buf => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64uDec = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const concat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let i = 0; a.forEach(x => { o.set(x, i); i += x.length; }); return o; };
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc(s))).slice(0, 22);

/* ---------- ora di Roma ---------- */
function oraRoma(d = new Date()) {
    const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false })
        .formatToParts(d).forEach(x => p[x.type] = x.value);
    const h = Number(p.hour) % 24, m = Number(p.minute);
    return { data: `${p.year}-${p.month}-${p.day}`, min: h * 60 + m, dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
}

/* ---------- verifica del biglietto Firebase ---------- */
let chiaviGoogle = null, chiaviT = 0;
async function verifica(tok) {
    const [h, p, s] = String(tok || '').split('.'); if (!s) throw new Error('biglietto mancante');
    const H = JSON.parse(new TextDecoder().decode(b64uDec(h))), P = JSON.parse(new TextDecoder().decode(b64uDec(p)));
    if (P.aud !== PROGETTO || P.iss !== 'https://securetoken.google.com/' + PROGETTO || !P.exp || P.exp * 1000 < Date.now() - 60000) throw new Error('biglietto non valido');
    if (!chiaviGoogle || Date.now() - chiaviT > 3600e3) { chiaviGoogle = (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys; chiaviT = Date.now(); }
    const jwk = chiaviGoogle.find(k => k.kid === H.kid); if (!jwk) throw new Error('chiave sconosciuta');
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64uDec(s), enc(h + '.' + p))) throw new Error('firma non valida');
    if (P.firebase && P.firebase.sign_in_provider !== 'password') throw new Error('accesso non personale');
    return P;
}

/* ---------- Web Push (RFC 8291 aes128gcm + VAPID) ---------- */
async function hmac(key, data) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, data)); }
async function cifra(sub, testo) {
    const uaPub = b64uDec(sub.keys.p256dh), auth = b64uDec(sub.keys.auth);
    const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
    const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
    const prkKey = await hmac(auth, shared);
    const ikm = (await hmac(prkKey, concat(enc('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])))).slice(0, 32);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const prk = await hmac(salt, ikm);
    const cek = (await hmac(prk, concat(enc('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
    const nonce = (await hmac(prk, concat(enc('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
    const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, concat(enc(testo), new Uint8Array([2]))));
    const rs = new Uint8Array([0, 0, 16, 0]);
    return concat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
async function vapid(aud, env) {
    const jwk = JSON.parse(env.VAPID_PRIV);
    const key = await crypto.subtle.importKey('jwk', Object.assign({}, jwk, { ext: true }), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const h = b64u(enc(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), p = b64u(enc(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: VAPID_SUB })));
    const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc(h + '.' + p));
    return h + '.' + p + '.' + b64u(sig);
}
async function push(env, rec, msg) {
    const sub = rec.sub;
    const r = await fetch(sub.endpoint, {
        method: 'POST',
        headers: { TTL: '21600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: `vapid t=${await vapid(new URL(sub.endpoint).origin, env)}, k=${env.VAPID_PUB}` },
        body: await cifra(sub, JSON.stringify(msg))
    });
    if (r.status === 404 || r.status === 410) await env.PROM.delete('sub:' + rec.h); // il telefono ha tolto il permesso
    return r.status;
}

/* ---------- chi riceve ---------- */
const gruppo = ruolo => { const r = String(ruolo || '').toLowerCase(); if (/cuc|cuoc/.test(r)) return 'cucina'; if (/infermi/.test(r)) return 'inf'; if (/oss|ausiliar|\basa\b|operatore socio/.test(r)) return 'oss'; if (/animat|educat/.test(r)) return 'anim'; return 'altro'; };
const inServizio = (rec, t) => !rec.conTurni || (rec.blocchi || []).some(b => t >= b[0] - 15 * 60e3 && t < b[1]);
async function iscritti(env) {
    const out = []; let cursor;
    do { const l = await env.PROM.list({ prefix: 'sub:', cursor }); for (const k of l.keys) { const v = await env.PROM.get(k.name, 'json'); if (v) out.push(Object.assign(v, { h: k.name.slice(4) })); } cursor = l.list_complete ? null : l.cursor; } while (cursor);
    return out;
}
async function unaVolta(env, chiave, ore = 30) { if (await env.PROM.get('inviato:' + chiave)) return false; await env.PROM.put('inviato:' + chiave, '1', { expirationTtl: ore * 3600 }); return true; }
const fatto = (env, tipo, data) => env.PROM.get(`fatto:${tipo}:${data}`);

async function giro(env) {
    const R = oraRoma(), adesso = Date.now(), tra = (h, m) => R.min >= h * 60 + m && R.min < h * 60 + m + 5;
    const subs = await iscritti(env); if (!subs.length) return { subs: 0 };
    const inviati = [];
    const manda = async (rec, chiave, msg) => { if (await unaVolta(env, chiave + ':' + rec.h)) { inviati.push(chiave); try { await push(env, rec, msg); } catch (e) { console.log('push', e.message); } } };

    // 08:00 igiene del mattino
    if (tra(8, 0) && !await fatto(env, 'igiene', R.data))
        for (const r of subs) if (gruppo(r.ruolo) === 'oss' && inServizio(r, adesso))
            await manda(r, `igiene:${R.data}`, { titolo: '🧴 Igiene del mattino', testo: "Ricordati di registrare l'igiene degli ospiti (Consegne OSS → Igiene).", apri: 'igiene', tag: 'igiene' });

    // 09:00 (e 15:00 se ancora incompleti) parametri vitali: lunedì, mercoledì, venerdì
    if ([1, 3, 5].includes(R.dow) && (tra(9, 0) || tra(15, 0))) {
        const p = await env.PROM.get('parametri:' + R.data, 'json');
        if (!(p && p.totale && p.fatti >= p.totale)) {
            const manca = p && p.totale ? ` Mancano ${p.totale - p.fatti} ospiti su ${p.totale}.` : '';
            for (const r of subs) if (['oss', 'inf'].includes(gruppo(r.ruolo)) && inServizio(r, adesso))
                await manda(r, `parametri${R.min < 720 ? 'M' : 'P'}:${R.data}`, { titolo: '📈 Oggi parametri vitali', testo: 'Lunedì, mercoledì e venerdì: rileva e registra i parametri vitali degli ospiti.' + manca, apri: 'parametri', tag: 'parametri' });
        }
    }

    // 10:00 HACCP: temperature frigoriferi, pulizie, sanificazione
    if (tra(10, 0)) {
        const voci = [['temperature', 'temperature frigoriferi', 'temp'], ['pulizie', 'pulizie', 'pulizie'], ['aree', 'sanificazione', 'aree']];
        const mancano = []; for (const v of voci) if (!await fatto(env, v[0], R.data)) mancano.push(v);
        if (mancano.length) for (const r of subs) if (['oss', 'cucina'].includes(gruppo(r.ruolo)) && inServizio(r, adesso))
            await manda(r, `haccp:${R.data}`, { titolo: '🧊 HACCP di oggi', testo: 'Da registrare: ' + mancano.map(v => v[1]).join(', ') + '.', apri: mancano[0][2], tag: 'haccp' });
    }

    // Consegne: mezz'ora prima della fine del proprio turno
    for (const r of subs) {
        if (!['oss', 'inf'].includes(gruppo(r.ruolo))) continue;
        for (const [ini, fine] of (r.blocchi || [])) {
            if (adesso >= fine - 30 * 60e3 && adesso < fine - 20 * 60e3) {
                const f = await env.PROM.get(`fattoop:consegne:${r.opId}`, 'json');
                if (f && f.quando >= ini) continue;               // consegne già fatte in questo turno
                await manda(r, `consegne:${fine}`, { titolo: '📝 Consegne di fine turno', testo: "Fra mezz'ora finisce il turno: compila le consegne per chi arriva.", apri: 'consegne', tag: 'consegne' });
            }
        }
    }
    return { subs: subs.length, inviati };
}

/* ---------- richieste dai telefoni ---------- */
const TIPI_FATTO = ['igiene', 'temperature', 'pulizie', 'aree', 'consegne', 'parametri'];
function cors(req) { const o = req.headers.get('Origin'); return { 'Access-Control-Allow-Origin': ORIGINI.includes(o) ? o : ORIGINI[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }; }
const json = (req, x, st = 200) => new Response(JSON.stringify(x), { status: st, headers: Object.assign({ 'Content-Type': 'application/json' }, cors(req)) });

export default {
    async fetch(req, env) {
        if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
        const u = new URL(req.url);
        if (req.method === 'GET' && u.pathname === '/chiave') return json(req, { pub: env.VAPID_PUB });
        if (req.method === 'GET' && u.pathname === '/stato') return json(req, { ok: true, ultimo_giro: await env.PROM.get('ultimo_giro') });
        if (req.method !== 'POST') return json(req, { errore: 'metodo' }, 405);
        let b; try { b = await req.json(); } catch (e) { return json(req, { errore: 'dati' }, 400); }
        let P; try { P = await verifica(b.token); } catch (e) { return json(req, { errore: e.message }, 401); }
        const R = oraRoma();
        try {
            if (u.pathname === '/iscrivi') {
                if (!b.sub || !b.sub.endpoint || !b.sub.keys) return json(req, { errore: 'iscrizione' }, 400);
                const h = await sha(b.sub.endpoint);
                const blocchi = (Array.isArray(b.blocchi) ? b.blocchi : []).filter(x => Array.isArray(x) && x.length === 2).slice(0, 60).map(x => [Number(x[0]), Number(x[1])]);
                await env.PROM.put('sub:' + h, JSON.stringify({ sub: { endpoint: b.sub.endpoint, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } }, uid: P.user_id, opId: String(b.opId || ''), nome: String(b.nome || '').slice(0, 80), ruolo: String(b.ruolo || '').slice(0, 60), conTurni: !!b.conTurni, blocchi, agg: Date.now() }), { expirationTtl: 40 * 86400 });
                return json(req, { ok: true });
            }
            if (u.pathname === '/disiscrivi') { if (b.endpoint) await env.PROM.delete('sub:' + await sha(b.endpoint)); return json(req, { ok: true }); }
            if (u.pathname === '/fatto') {
                const tipo = String(b.tipo || ''); if (!TIPI_FATTO.includes(tipo)) return json(req, { errore: 'tipo' }, 400);
                const data = /^\d{4}-\d{2}-\d{2}$/.test(b.data || '') ? b.data : R.data;
                if (tipo === 'parametri') await env.PROM.put('parametri:' + data, JSON.stringify({ fatti: Number(b.fatti) || 0, totale: Number(b.totale) || 0 }), { expirationTtl: 4 * 86400 });
                else if (tipo === 'consegne') await env.PROM.put(`fattoop:consegne:${String(b.opId || '')}`, JSON.stringify({ quando: Date.now() }), { expirationTtl: 2 * 86400 });
                else await env.PROM.put(`fatto:${tipo}:${data}`, JSON.stringify({ quando: Date.now() }), { expirationTtl: 4 * 86400 });
                return json(req, { ok: true });
            }
            if (u.pathname === '/prova') {
                if (!b.sub || !b.sub.endpoint) return json(req, { errore: 'iscrizione' }, 400);
                const st = await push(env, { sub: b.sub, h: await sha(b.sub.endpoint) }, { titolo: '🔔 Promemoria attivi', testo: 'Riceverai qui i promemoria: igiene, parametri, HACCP e consegne di fine turno.', apri: '', tag: 'prova' });
                return json(req, { ok: st >= 200 && st < 300, stato: st });
            }
        } catch (e) { return json(req, { errore: e.message }, 500); }
        return json(req, { errore: 'percorso' }, 404);
    },
    async scheduled(ev, env, ctx) {
        ctx.waitUntil((async () => { const r = await giro(env); await env.PROM.put('ultimo_giro', JSON.stringify(Object.assign({ quando: new Date().toISOString() }, r)), { expirationTtl: 7 * 86400 }); })());
    }
};
