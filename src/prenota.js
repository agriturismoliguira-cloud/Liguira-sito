// Li Guira — prenotazioni dirette (versione Revolut Pro, semi-automatica).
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
import { APERTURA, STAGIONI, ALLOGGI, COLLEGATI, ACCONTO, SCONTO_DIRETTO, COLAZIONE, CANCELLAZIONE, ESPERIENZE } from './prenota-config.js';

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
  const arrivo = url.searchParams.get('arrivo'), partenza = url.searchParams.get('partenza');
  const ospiti = Math.max(1, Math.min(20, parseInt(url.searchParams.get('ospiti') || '2', 10) || 2));
  const errore = controllaDate(arrivo, partenza);
  if (errore) return json({ errore, apertura: APERTURA }, 400);
  let occ;
  try { occ = await occupati(env, ctx); } catch (e) { return json({ errore: 'servizio' }, 503); }
  const notti = (t(partenza) - t(arrivo)) / DAY;
  const alloggi = ALLOGGI.map(a => {
    const { totale, minNotti } = preventivo(a, arrivo, partenza);
    const motivo = a.ospiti < ospiti ? 'ospiti' : notti < minNotti ? 'minimo' : !libero(a.id, arrivo, partenza, occ) ? 'occupato' : '';
    return { id: a.id, nome: a.nome, ospiti: a.ospiti, totale, acconto: Math.round(totale * ACCONTO), minNotti, disponibile: !motivo, motivo };
  });
  return json({ arrivo, partenza, notti, ospiti, alloggi, colazione: COLAZIONE * ospiti * notti,
                cancellazioneGiorni: arrivo.slice(5, 7) === '08' ? CANCELLAZIONE.giorniAgosto : CANCELLAZIONE.giorni, esperienze: ESPERIENZE });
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
  const body = new URLSearchParams({
    token: env.PRENOTA_TOKEN, azione: 'richiesta', alloggio: a.id, nomeAlloggio: a.nome,
    arrivo: s('arrivo'), partenza: s('partenza'), notti: String(notti), ospiti: String(ospiti),
    totale: String(totale), acconto: String(Math.round(totale * ACCONTO)), colazione: String(colazione), cancGiorni: String(cancGiorni),
    esperienze: ex.testo, extraFissi: String(ex.fissi), extraRichiesta: String(ex.richiesta),
    nome: s('nome'), cognome: s('cognome'), email: s('email'), telefono: s('telefono'), note: s('note'), lingua, pagamento: s('pagamento') === 'paypal' ? 'paypal' : 'revolut',
  });
  try {
    const r = await fetch(env.PRENOTA_SCRIPT_URL, { method: 'POST', body, redirect: 'follow' });
    const out = await r.json();
    if (!out.ok) return json({ errore: out.errore || 'foglio' }, out.errore === 'occupato' ? 409 : 502);
    return json({ ok: true, id: out.id, totale, acconto: Math.round(totale * ACCONTO) });
  } catch (e) {
    console.error('invio richiesta', e);
    return json({ errore: 'servizio' }, 502);
  }
}

// Esperienze scelte → importo che entra nel totale (fisse) e stima di quelle da confermare.
function calcolaEsperienze(sel, ospiti, notti) {
  const righe = [], out = { fissi: 0, richiesta: 0, testo: '' };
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
    if (e.tipo === 'fisso') { out.fissi += imp; righe.push(`${e.nome}: ${txt}, ${imp} €`); }
    else { out.richiesta += imp; righe.push(`${e.nome}: ${txt}, ${imp} € (da confermare, non incluso)`); }
  }
  out.testo = righe.join(' · ');
  return out;
}

// Calendario .ics per Booking.com: solo le prenotazioni del sito (in attesa e confermate).
// La Quercia esporta anche Nido e Ulivo, e viceversa, così Booking chiude le camere giuste.
async function ical(id, env) {
  if (!ALLOGGI.some(a => a.id === id)) return new Response('Not found', { status: 404 });
  let occ = [];
  if (env.PRENOTA_SCRIPT_URL && env.PRENOTA_TOKEN) {
    const r = await fetch(env.PRENOTA_SCRIPT_URL + '?token=' + encodeURIComponent(env.PRENOTA_TOKEN), { redirect: 'follow' });
    occ = ((await r.json()).occupati || []);
  }
  const coinvolti = [id].concat(COLLEGATI[id] || []);
  const ymd = s => s.replace(/-/g, '');
  const now = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = occ.filter(p => coinvolti.includes(p.alloggio)).map((p, i) => [
    'BEGIN:VEVENT', `UID:liguira-${p.id || i}-${id}@liguira.it`, `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${ymd(p.arrivo)}`, `DTEND;VALUE=DATE:${ymd(p.partenza)}`,
    'SUMMARY:Prenotazione diretta liguira.it', 'END:VEVENT'].join('\r\n'));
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

export async function handlePrenota(request, env, ctx) {
  const url = new URL(request.url);
  if (url.pathname === '/api/prenota/alloggi') return elenco();
  if (url.pathname === '/api/prenota/disponibilita') return disponibilita(url, env, ctx);
  if (url.pathname === '/api/prenota/richiesta') return richiesta(request, env, ctx);
  const m = /^\/ical\/([a-z]+)\.ics$/.exec(url.pathname);
  if (m) return ical(m[1], env);
  return json({ errore: 'non trovato' }, 404);
}
