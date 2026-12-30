// Li Guira — prenotazioni dirette: acconto con carta (Stripe) o PayPal subito, "paga entro 24 ore" con link via email, oppure bonifico entro 48 ore.
//   GET  /api/prenota/paga?id=&a=&l=&f=  link dell'email: apre il pagamento Stripe dell'acconto se le date sono ancora bloccate
//
//   GET  /api/prenota/disponibilita?arrivo=AAAA-MM-GG&partenza=AAAA-MM-GG&ospiti=N
//   POST /api/prenota/richiesta     (JSON: alloggio, arrivo, partenza, ospiti, nome, cognome, email, telefono, note, lingua)
//   GET  /ical/<alloggio>.ics       calendario da importare su Booking.com
//
// Le prenotazioni stanno nel Foglio Google (apps-script/prenotazioni.gs).
// Variabili su Cloudflare (Settings → Variables and Secrets):
//   PRENOTA_SCRIPT_URL  (testo)   URL /exec dell'app web Apps Script
//   PRENOTA_TOKEN       (Secret)  parola segreta uguale a TOKEN nello script
//   BOOKING_ICAL        (testo)   JSON {"nido":"https://...ics", ...} con i calendari esportati da Booking.com
//   PAYPAL_SECRET       (Secret)  Secret dell'app PayPal (Client ID e ambiente in prenota-config.js)
//   STRIPE_SECRET       (Secret)  chiave segreta Stripe (sk_test_... per le prove, sk_live_... per i pagamenti veri)
//   STRIPE_WEBHOOK      (Secret)  segreto di firma del webhook Stripe (whsec_...), facoltativo ma consigliato
//
//   POST /api/prenota/paypal/ordine   {id, acconto, firma}  crea l'ordine PayPal per l'acconto
//   POST /api/prenota/paypal/cattura  {ordine}              incassa e conferma la prenotazione nel foglio
import { APERTURA, STAGIONI, ALLOGGI, COLLEGATI, ACCONTO, SCONTO_DIRETTO, COLAZIONE, CANCELLAZIONE, ESPERIENZE, PAYPAL } from './prenota-config.js';

const DAY = 864e5;
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const isoOk = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s + 'T00:00:00Z'));
const t = s => Date.parse(s + 'T00:00:00Z');
const iso = ms => new Date(ms).toISOString().slice(0, 10);
const overlap = (a1, b1, a2, b2) => t(a1) < t(b2) && t(a2) < t(b1);

function stagioneDi(notte) {
  const md = notte.slice(5);
  return STAGIONI.find(s => s.date.some(([a, b]) => a <= md && md <= b));
}

// Prezzo e soggiorno minimo per un alloggio e un periodo.
function preventivo(alloggio, arrivo, partenza) {
  let totale = 0, minNotti = 1;
  for (let d = t(arrivo); d < t(partenza); d += DAY) {
    const s = stagioneDi(iso(d));
    totale += alloggio.prezzi[s.id];
    minNotti = Math.max(minNotti, s.minNotti);
  }
  return { totale: Math.round(totale * (1 - SCONTO_DIRETTO)), minNotti };
}

// Periodi occupati: { alloggio, arrivo, partenza } da Foglio Google + calendari Booking.
async function occupati(env, ctx) {
  const out = [];
  if (env.PRENOTA_SCRIPT_URL && env.PRENOTA_TOKEN) {
    try {
      const r = await fetch(env.PRENOTA_SCRIPT_URL + '?token=' + encodeURIComponent(env.PRENOTA_TOKEN), { redirect: 'follow' });
      const d = await r.json();
      if (!Array.isArray(d.occupati)) throw new Error(d.errore || 'risposta foglio');
      for (const p of d.occupati) if (isoOk(p.arrivo) && isoOk(p.partenza)) out.push(p);
    } catch (e) { console.error('foglio prenotazioni', e); throw new Error('foglio'); }
  }
  let ical = {};
  try { ical = env.BOOKING_ICAL ? JSON.parse(env.BOOKING_ICAL) : {}; } catch (e) { console.error('BOOKING_ICAL non valido'); }
  await Promise.all(Object.entries(ical).map(async ([id, url]) => {
    try {
      const cache = caches.default, key = new Request('https://cache.liguira.it/ical/' + id);
      let r = await cache.match(key);
      if (!r) {
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        r = new Response(await res.text(), { headers: { 'cache-control': 'max-age=600' } });
        ctx && ctx.waitUntil(cache.put(key, r.clone()));
      }
      for (const ev of (await r.text()).split('BEGIN:VEVENT').slice(1)) {
        const a = /DTSTART[^:]*:(\d{8})/.exec(ev), b = /DTEND[^:]*:(\d{8})/.exec(ev);
        if (a && b) out.push({ alloggio: id, arrivo: a[1].replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3'), partenza: b[1].replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3') });
      }
    } catch (e) { console.error('ical ' + id, e); throw new Error('ical'); }
  }));
  return out;
}

const libero = (id, arrivo, partenza, occ) => {
  const coinvolti = [id].concat(COLLEGATI[id] || []);
  return !occ.some(p => coinvolti.includes(p.alloggio) && overlap(arrivo, partenza, p.arrivo, p.partenza));
};

function controllaDate(arrivo, partenza) {
  if (!isoOk(arrivo) || !isoOk(partenza)) return 'date';
  if (t(partenza) <= t(arrivo)) return 'ordine';
  if (t(arrivo) < Date.now() - DAY) return 'passato';
  if (arrivo < APERTURA.dal || partenza > APERTURA.al) return 'chiuso';
  if ((t(partenza) - t(arrivo)) / DAY > 30) return 'lungo';
  return '';
}

async function disponibilita(url, env, ctx) {
  const r = await calcolaDisponibilita(env, ctx, url.searchParams.get('arrivo'), url.searchParams.get('partenza'), url.searchParams.get('ospiti'));
  return json(r, r.errore ? (r.errore === 'servizio' ? 503 : 400) : 200);
}

const BONIFICO_GIORNI = 7;

// Usata anche dalle bozze WhatsApp (src/whatsapp.js).
export async function calcolaDisponibilita(env, ctx, arrivo, partenza, ospitiTxt) {
  const ospiti = Math.max(1, Math.min(20, parseInt(ospitiTxt || '2', 10) || 2));
  const errore = controllaDate(arrivo, partenza);
  if (errore) return { errore, apertura: APERTURA };
  let occ;
  try { occ = await occupati(env, ctx); } catch (e) { return { errore: 'servizio' }; }
  const notti = (t(partenza) - t(arrivo)) / DAY;
  const alloggi = ALLOGGI.map(a => {
    const { totale, minNotti } = preventivo(a, arrivo, partenza);
    const motivo = a.ospiti < ospiti ? 'ospiti' : notti < minNotti ? 'minimo' : !libero(a.id, arrivo, partenza, occ) ? 'occupato' : '';
    return { id: a.id, nome: a.nome, ospiti: a.ospiti, totale, acconto: Math.round(totale * ACCONTO), minNotti, disponibile: !motivo, motivo };
  });
  return { arrivo, partenza, notti, ospiti, alloggi, colazione: COLAZIONE * ospiti * notti,
           cancellazioneGiorni: arrivo.slice(5, 7) === '08' ? CANCELLAZIONE.giorniAgosto : CANCELLAZIONE.giorni, esperienze: ESPERIENZE };
}

async function richiesta(request, env, ctx) {
  if (request.method !== 'POST') return json({ errore: 'metodo' }, 405);
  if (!env.PRENOTA_SCRIPT_URL || !env.PRENOTA_TOKEN) return json({ errore: 'non configurato' }, 503);
  let d;
  try { d = await request.json(); } catch (e) { return json({ errore: 'dati' }, 400); }
  const s = k => String(d[k] || '').trim().slice(0, k === 'note' ? 1500 : 120);
  if (s('sito')) return json({ ok: true }); // trappola anti-spam
  const a = ALLOGGI.find(x => x.id === s('alloggio'));
  const errore = controllaDate(s('arrivo'), s('partenza'));
  if (!a || errore) return json({ errore: errore || 'alloggio' }, 400);
  if (!s('nome') || !s('cognome') || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s('email'))) return json({ errore: 'contatti' }, 400);
  const ospiti = parseInt(d.ospiti, 10) || 0;
  if (ospiti < 1 || ospiti > a.ospiti) return json({ errore: 'ospiti' }, 400);
  const { totale: soloAlloggio, minNotti } = preventivo(a, s('arrivo'), s('partenza'));
  const notti = (t(s('partenza')) - t(s('arrivo'))) / DAY;
  if (notti < minNotti) return json({ errore: 'minimo', minNotti }, 400);
  const colazione = d.colazione === true || d.colazione === 'si' ? COLAZIONE * ospiti * notti : 0;
  const ex = calcolaEsperienze(d.esperienze, ospiti, notti);
  const totale = soloAlloggio + colazione + ex.fissi;
  const cancGiorni = s('arrivo').slice(5, 7) === '08' ? CANCELLAZIONE.giorniAgosto : CANCELLAZIONE.giorni;

  let occ;
  try { occ = await occupati(env, ctx); } catch (e) { return json({ errore: 'servizio' }, 503); }
  if (!libero(a.id, s('arrivo'), s('partenza'), occ)) return json({ errore: 'occupato' }, 409);

  const lingua = ['it', 'en', 'de'].includes(s('lingua')) ? s('lingua') : 'it';
  const metodo = ['paypal', 'carta', 'dopo', 'bonifico'].includes(s('pagamento')) ? s('pagamento') : 'revolut';
  // Bonifico (48 ore per pagare l'acconto): solo per arrivi tra almeno 7 giorni.
  if (metodo === 'bonifico' && t(s('arrivo')) - Date.now() < BONIFICO_GIORNI * DAY) return json({ errore: 'bonifico' }, 400);
  const auto = metodo === 'dopo' && !!env.STRIPE_SECRET; // "Prenota ora, paga entro 24 ore": link Stripe via email, in automatico
  const body = new URLSearchParams({
    token: env.PRENOTA_TOKEN, azione: 'richiesta', alloggio: a.id, nomeAlloggio: a.nome,
    arrivo: s('arrivo'), partenza: s('partenza'), notti: String(notti), ospiti: String(ospiti),
    totale: String(totale), acconto: String(Math.round(totale * ACCONTO)), colazione: String(colazione), cancGiorni: String(cancGiorni),
    esperienze: ex.testo, extraFissi: String(ex.fissi), extraRichiesta: String(ex.richiesta),
    servizi: JSON.stringify((colazione ? [{ s: 'Colazione', q: ospiti * notti, p: COLAZIONE, t: 'fisso' }] : []).concat(ex.lista)),
    nome: s('nome'), cognome: s('cognome'), email: s('email'), telefono: s('telefono'), note: s('note'), novita: s('novita') ? 'sì' : '', lingua, pagamento: metodo, pagaOra: (metodo === 'paypal' && env.PAYPAL_SECRET) || (metodo === 'carta' && env.STRIPE_SECRET) ? 'si' : 'no',
    auto: auto ? 'si' : 'no',
  });
  try {
    const r = await fetch(env.PRENOTA_SCRIPT_URL, { method: 'POST', body, redirect: 'follow' });
    const out = await r.json();
    if (!out.ok) return json({ errore: out.errore || 'foglio' }, out.errore === 'occupato' ? 409 : 502);
    const acconto = Math.round(totale * ACCONTO);
    const risp = { ok: true, id: out.id, totale, acconto };
    if (metodo === 'paypal' && env.PAYPAL_SECRET) {
      risp.paypal = { clientId: PAYPAL.clientId, firma: await firma(env, out.id + '|' + acconto) };
    }
    if (metodo === 'carta' && env.STRIPE_SECRET) risp.stripe = { firma: await firma(env, out.id + '|' + acconto) };
    if (auto) {
      // Il foglio manda all'ospite l'email con il link (apre la pagina di pagamento Stripe dell'acconto).
      const link = new URL(request.url).origin + '/api/prenota/paga?' + new URLSearchParams({ id: out.id, a: String(acconto), l: lingua, f: await firma(env, out.id + '|' + acconto) });
      try {
        const r2 = await fetch(env.PRENOTA_SCRIPT_URL, { method: 'POST', redirect: 'follow', body: new URLSearchParams({ token: env.PRENOTA_TOKEN, azione: 'linkauto', id: out.id, link }) });
        risp.linkInviato = !!(await r2.json()).ok;
      } catch (e) { console.error('link automatico', e); risp.linkInviato = false; }
    }
    return json(risp);
  } catch (e) {
    console.error('invio richiesta', e);
    return json({ errore: 'servizio' }, 502);
  }
}

// Esperienze scelte → importo che entra nel totale (fisse) e stima di quelle da confermare.
// Nomi come nella scheda "Listino" del foglio Servizi ed Esperienze Li Guira.
const LISTINO = { aperitivo: 'La Marenna (aperitivo al tramonto)', zainetto: 'Zainetto del Mugnaio', ebike: 'E-bike (giornata)',
  pasta: 'Corso di pasta fresca', asado: 'Asado cilentano', bosco: 'Aperitivo in tenda' };
function calcolaEsperienze(sel, ospiti, notti) {
  const righe = [], out = { fissi: 0, richiesta: 0, testo: '', lista: [] };
  const n = (v, max) => Math.max(0, Math.min(max, parseInt(v, 10) || 0));
  sel = sel && typeof sel === 'object' ? sel : {};
  for (const e of ESPERIENZE) {
    if (e.tipo === 'incluso') { righe.push(e.nome + ' (incluso)'); continue; }
    const s = sel[e.id]; if (!s) continue;
    let q, txt;
    if (e.id === 'ebike') { const b = n(s.bici, Math.min(ospiti, e.max || ospiti)), g = n(s.giorni, notti); q = b * g; txt = `${b} bici × ${g} ${g === 1 ? 'giorno' : 'giorni'}`; }
    else { q = n(s.persone, ospiti); txt = `${q} ${q === 1 ? 'persona' : 'persone'}`; if (e.min && q < e.min) q = 0; }
    if (!q) continue;
    const imp = q * e.prezzo;
    out.lista.push({ s: LISTINO[e.id] || e.nome, q, p: e.prezzo, t: e.tipo });
    if (e.tipo === 'fisso') { out.fissi += imp; righe.push(`${e.nome}: ${txt}, ${imp} €`); }
    else { out.richiesta += imp; righe.push(`${e.nome}: ${txt}, ${imp} € (da confermare, non incluso)`); }
  }
  out.testo = righe.join(' · ');
  return out;
}

// Calendario .ics per Booking.com: solo le prenotazioni del sito (in attesa e confermate).
// La Quercia esporta anche Nido e Ulivo, e viceversa, così Booking chiude le camere giuste.
// ?per=booking|airbnb|agriturismo → sito + gli altri portali (escluso quello che legge, che le ha già).
// Senza parametro: solo le prenotazioni dirette del sito.
async function ical(id, env, per) {
  if (!ALLOGGI.some(a => a.id === id)) return new Response('Not found', { status: 404 });
  let occ = [];
  if (env.PRENOTA_SCRIPT_URL && env.PRENOTA_TOKEN) {
    const r = await fetch(env.PRENOTA_SCRIPT_URL + '?token=' + encodeURIComponent(env.PRENOTA_TOKEN), { redirect: 'follow' });
    occ = ((await r.json()).occupati || []);
  }
  const coinvolti = [id].concat(COLLEGATI[id] || []);
  const ymd = s => s.replace(/-/g, '');
  const now = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  // Ogni portale riceve le prenotazioni del sito e degli altri portali, mai le sue.
  const tieni = p => { const f = p.fonte || 'sito'; return f === 'sito' || (['booking', 'airbnb', 'agriturismo'].includes(per) && f !== per); };
  const ev = occ.filter(p => coinvolti.includes(p.alloggio) && tieni(p)).map((p, i) => [
    'BEGIN:VEVENT', `UID:liguira-${String(p.id || i).replace(/[^A-Za-z0-9-]/g, '')}-${id}@liguira.it`, `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${ymd(p.arrivo)}`, `DTEND;VALUE=DATE:${ymd(p.partenza)}`,
    (p.fonte && p.fonte !== 'sito' ? 'SUMMARY:Prenotato (' + p.fonte + ')' : 'SUMMARY:Prenotazione diretta liguira.it'), 'END:VEVENT'].join('\r\n'));
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Li Guira//Prenotazioni//IT', 'CALSCALE:GREGORIAN']
    .concat(ev, ['END:VCALENDAR']).join('\r\n') + '\r\n';
  return new Response(body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store' } });
}

// Elenco alloggi senza date: prezzo minimo a notte (diretto) per mostrarli subito nella pagina.
function elenco() {
  const alloggi = ALLOGGI.map(a => ({ id: a.id, nome: a.nome, ospiti: a.ospiti,
    da: Math.round(a.prezzi.base * (1 - SCONTO_DIRETTO)) })); // prezzo di aprile, maggio e ottobre
  return new Response(JSON.stringify({ alloggi, esperienze: ESPERIENZE, apertura: APERTURA }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
}

// ---------- PayPal ----------
const PP_API = () => PAYPAL.ambiente === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

// Firma HMAC che lega codice e importo dell'acconto: chi paga non può cambiare la cifra.
async function firma(env, testo) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.PRENOTA_TOKEN + '|paypal'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(testo));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' })[c]);
}

async function ppToken(env) {
  const r = await fetch(PP_API() + '/v1/oauth2/token', {
    method: 'POST', body: 'grant_type=client_credentials',
    headers: { authorization: 'Basic ' + btoa(PAYPAL.clientId + ':' + String(env.PAYPAL_SECRET).trim()), 'content-type': 'application/x-www-form-urlencoded' },
  });
  const d = await r.json();
  if (!d.access_token) throw new Error('paypal token ' + r.status + ' ' + (d.error || '') + ' ' + (d.error_description || '') + ' (ambiente ' + PAYPAL.ambiente + ', secret di ' + String(env.PAYPAL_SECRET).trim().length + ' caratteri)');
  return d.access_token;
}

async function ppOrdine(request, env) {
  if (request.method !== 'POST' || !env.PAYPAL_SECRET) return json({ errore: 'non configurato' }, 503);
  let d; try { d = await request.json(); } catch (e) { return json({ errore: 'dati' }, 400); }
  const id = String(d.id || ''), acconto = parseInt(d.acconto, 10);
  if (!/^LG\d{6}-\d{4}$/.test(id) || !(acconto > 0) || d.firma !== await firma(env, id + '|' + acconto)) return json({ errore: 'firma' }, 400);
  let tok; try { tok = await ppToken(env); } catch (e) { console.error(String(e.message)); return json({ errore: 'paypal' }, 502); }
  const r = await fetch(PP_API() + '/v2/checkout/orders', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json', 'paypal-request-id': 'ord-' + id },
    body: JSON.stringify({
      intent: 'CAPTURE',
      purchase_units: [{ reference_id: id, custom_id: id, invoice_id: id, description: 'Acconto prenotazione ' + id + ' - Agriturismo Li Guira',
        amount: { currency_code: 'EUR', value: acconto.toFixed(2) } }],
      payment_source: { paypal: { experience_context: { brand_name: 'Agriturismo Li Guira', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' } } },
    }),
  });
  const o = await r.json();
  if (!o.id) { console.error('paypal ordine', JSON.stringify(o)); return json({ errore: 'paypal' }, 502); }
  return json({ ordine: o.id });
}

async function ppCattura(request, env) {
  if (request.method !== 'POST' || !env.PAYPAL_SECRET) return json({ errore: 'non configurato' }, 503);
  let d; try { d = await request.json(); } catch (e) { return json({ errore: 'dati' }, 400); }
  const ordine = String(d.ordine || '');
  if (!/^[A-Z0-9]{10,25}$/.test(ordine)) return json({ errore: 'dati' }, 400);
  const r = await fetch(PP_API() + '/v2/checkout/orders/' + ordine + '/capture', {
    method: 'POST', headers: { authorization: 'Bearer ' + await ppToken(env), 'content-type': 'application/json', 'paypal-request-id': 'cap-' + ordine },
  });
  const o = await r.json();
  const cap = o.purchase_units && o.purchase_units[0] && o.purchase_units[0].payments && o.purchase_units[0].payments.captures && o.purchase_units[0].payments.captures[0];
  if (!cap || cap.status !== 'COMPLETED') {
    const rifiutata = o.details && o.details[0] && o.details[0].issue === 'INSTRUMENT_DECLINED';
    console.error('paypal cattura', JSON.stringify(o));
    return json({ errore: rifiutata ? 'rifiutata' : 'paypal' }, 402);
  }
  const id = cap.custom_id || (o.purchase_units[0].reference_id);
  // Il pagamento è avvenuto: segniamo la prenotazione come confermata nel foglio (che manda le email).
  let foglio = false;
  try {
    foglio = await segnaPagato(env, id, cap.amount.value, 'PayPal ' + cap.id, 'PayPal');
  } catch (e) { console.error('foglio pagato', e); }
  return json({ ok: true, id, importo: cap.amount.value, foglio });
}

// ---------- Stripe (carta, Apple Pay, Google Pay) ----------
async function stripe(env, path, params, chiave) {
  const h = { authorization: 'Bearer ' + String(env.STRIPE_SECRET).trim() };
  if (params) { h['content-type'] = 'application/x-www-form-urlencoded'; if (chiave) h['idempotency-key'] = chiave; }
  const r = await fetch('https://api.stripe.com/v1/' + path, { method: params ? 'POST' : 'GET', headers: h, body: params ? new URLSearchParams(params) : undefined });
  const d = await r.json();
  if (d.error) throw new Error('stripe ' + r.status + ' ' + (d.error.message || d.error.code));
  return d;
}

// Crea la pagina di pagamento Stripe per l'acconto (importo protetto dalla firma).
async function stSessione(request, env) {
  if (request.method !== 'POST' || !env.STRIPE_SECRET) return json({ errore: 'non configurato' }, 503);
  let d; try { d = await request.json(); } catch (e) { return json({ errore: 'dati' }, 400); }
  const id = String(d.id || ''), acconto = parseInt(d.acconto, 10);
  if (!/^LG\d{6}-\d{4}$/.test(id) || !(acconto > 0) || d.firma !== await firma(env, id + '|' + acconto)) return json({ errore: 'firma' }, 400);
  const lingua = ['en', 'de'].includes(d.lingua) ? d.lingua : 'it';
  const base = new URL(request.url).origin + (lingua === 'it' ? '' : '/' + lingua) + '/prenota/';
  const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '') ? d.email : '';
  try {
    const p = {
      mode: 'payment', locale: lingua, client_reference_id: id, 'metadata[prenotazione]': id,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur',
      'line_items[0][price_data][unit_amount]': String(acconto * 100),
      'line_items[0][price_data][product_data][name]': ({ it: 'Acconto prenotazione ', en: 'Booking deposit ', de: 'Anzahlung Buchung ' })[lingua] + id,
      'line_items[0][price_data][product_data][description]': 'Agriturismo Li Guira, Stio (Cilento)',
      'payment_intent_data[description]': 'Acconto ' + id + ' - Agriturismo Li Guira',
      'payment_intent_data[metadata][prenotazione]': id,
      success_url: base + '?pagato={CHECKOUT_SESSION_ID}', cancel_url: base + '?annullato=' + id,
    };
    if (email) p.customer_email = email;
    const s = await stripe(env, 'checkout/sessions', p, 'ses-' + id + '-' + acconto);
    return json({ url: s.url });
  } catch (e) { console.error(String(e.message)); return json({ errore: 'stripe' }, 502); }
}

// Link dell'email "paga entro 24 ore": controlla che la prenotazione sia ancora bloccata e apre Stripe.
async function stLink(request, url, env, ctx) {
  const id = url.searchParams.get('id') || '', acconto = parseInt(url.searchParams.get('a'), 10);
  const lingua = ['en', 'de'].includes(url.searchParams.get('l')) ? url.searchParams.get('l') : 'it';
  const pagina = url.origin + (lingua === 'it' ? '' : '/' + lingua) + '/prenota/';
  if (!env.STRIPE_SECRET || !/^LG\d{6}-\d{4}$/.test(id) || !(acconto > 0) || url.searchParams.get('f') !== await firma(env, id + '|' + acconto))
    return Response.redirect(pagina + '?linkerrato=1', 302);
  let occ;
  try { occ = await occupati(env, ctx); } catch (e) { return Response.redirect(pagina + '?linkerrato=1', 302); }
  if (!occ.some(p => p.id === id)) return Response.redirect(pagina + '?scaduto=' + id, 302);
  try {
    const s = await stripe(env, 'checkout/sessions', {
      mode: 'payment', locale: lingua, client_reference_id: id, 'metadata[prenotazione]': id,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur',
      'line_items[0][price_data][unit_amount]': String(acconto * 100),
      'line_items[0][price_data][product_data][name]': ({ it: 'Acconto prenotazione ', en: 'Booking deposit ', de: 'Anzahlung Buchung ' })[lingua] + id,
      'line_items[0][price_data][product_data][description]': 'Agriturismo Li Guira, Stio (Cilento)',
      'payment_intent_data[description]': 'Acconto ' + id + ' - Agriturismo Li Guira',
      'payment_intent_data[metadata][prenotazione]': id,
      success_url: pagina + '?pagato={CHECKOUT_SESSION_ID}', cancel_url: pagina + '?annullato=' + id,
    }, 'link-' + id + '-' + acconto + '-' + Math.floor(Date.now() / 36e5)); // una sessione nuova al massimo ogni ora
    return Response.redirect(s.url, 303);
  } catch (e) { console.error(String(e.message)); return Response.redirect(pagina + '?linkerrato=1', 302); }
}

// Segna pagata la prenotazione nel foglio (il foglio ignora i doppioni).
async function segnaPagato(env, id, importo, riferimento, metodo) {
  const body = new URLSearchParams({ token: env.PRENOTA_TOKEN, azione: 'pagato', id, importo, riferimento, metodo });
  const f = await fetch(env.PRENOTA_SCRIPT_URL, { method: 'POST', body, redirect: 'follow' });
  return !!(await f.json()).ok;
}

// Ritorno dalla pagina Stripe: verifichiamo il pagamento direttamente con Stripe.
async function stVerifica(url, env) {
  const sid = url.searchParams.get('sessione') || '';
  if (!env.STRIPE_SECRET || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sid)) return json({ errore: 'dati' }, 400);
  try {
    const s = await stripe(env, 'checkout/sessions/' + sid);
    if (s.payment_status !== 'paid') return json({ ok: false, stato: s.status });
    const importo = (s.amount_total / 100).toFixed(2);
    const foglio = await segnaPagato(env, s.client_reference_id, importo, 'Stripe ' + s.payment_intent, 'Carta (Stripe)');
    return json({ ok: true, id: s.client_reference_id, importo, foglio });
  } catch (e) { console.error(String(e.message)); return json({ errore: 'stripe' }, 502); }
}

// Webhook Stripe: conferma anche se l'ospite chiude la pagina subito dopo aver pagato.
async function stWebhook(request, env) {
  if (!env.STRIPE_WEBHOOK) return new Response('non configurato', { status: 503 });
  const testo = await request.text(), sig = request.headers.get('stripe-signature') || '';
  const t = (/(?:^|,)t=(\d+)/.exec(sig) || [])[1], v1 = [...sig.matchAll(/v1=([0-9a-f]+)/g)].map(m => m[1]);
  if (!t || Math.abs(Date.now() / 1000 - t) > 600) return new Response('firma', { status: 400 });
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(env.STRIPE_WEBHOOK).trim()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const atteso = [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(t + '.' + testo)))].map(b => b.toString(16).padStart(2, '0')).join('');
  if (!v1.includes(atteso)) return new Response('firma', { status: 400 });
  const ev = JSON.parse(testo), s = ev.data && ev.data.object;
  if ((ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') && s.payment_status === 'paid' && s.client_reference_id) {
    await segnaPagato(env, s.client_reference_id, (s.amount_total / 100).toFixed(2), 'Stripe ' + s.payment_intent, 'Carta (Stripe)');
  }
  return new Response('ok');
}

export async function handlePrenota(request, env, ctx) {
  const url = new URL(request.url);
  if (url.pathname === '/api/prenota/alloggi') return elenco();
  if (url.pathname === '/api/prenota/disponibilita') return disponibilita(url, env, ctx);
  if (url.pathname === '/api/prenota/richiesta') return richiesta(request, env, ctx);
  if (url.pathname === '/api/prenota/paypal/ordine') return ppOrdine(request, env);
  if (url.pathname === '/api/prenota/paypal/cattura') return ppCattura(request, env);
  if (url.pathname === '/api/prenota/stripe/sessione') return stSessione(request, env);
  if (url.pathname === '/api/prenota/paga') return stLink(request, url, env, ctx);
  if (url.pathname === '/api/prenota/stripe/verifica') return stVerifica(url, env);
  if (url.pathname === '/api/prenota/stripe/webhook') return stWebhook(request, env);
  const m = /^\/ical\/([a-z]+)\.ics$/.exec(url.pathname);
  if (m) return ical(m[1], env, url.searchParams.get('per'));
  return json({ errore: 'non trovato' }, 404);
}
