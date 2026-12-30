// Li Guira — risposte WhatsApp con approvazione su Telegram.
//
// Come funziona:
//   1. Un ospite scrive su WhatsApp. Meta manda il messaggio a POST /api/wa/webhook.
//   2. Claude prepara una bozza di risposta (con disponibilità e prezzi veri dal sistema di prenotazione).
//   3. La bozza arriva su Telegram a Paul con tre pulsanti: Invia, Modifica, Scarta.
//   4. Solo dopo "Invia" (o dopo che Paul ha scritto il testo modificato) la risposta parte su WhatsApp.
//   Niente parte mai da solo.
//
// Indirizzi:
//   GET/POST /api/wa/webhook   webhook di WhatsApp Cloud API (Meta)
//   POST     /api/tg/webhook   webhook del bot Telegram
//   GET      /api/tg/setup?k=… collega il bot Telegram a questo Worker (una volta sola; k = TG_SECRET)
//
// Due modi di collegare WhatsApp (il codice sceglie da solo):
//   • Telnyx (in uso, con coexistence: il numero resta anche sull'app WhatsApp Business del telefono)
//       TELNYX_API_KEY    (Secret) chiave API di Telnyx
//       TELNYX_PUBLIC_KEY (testo)  "Public Key" dell'account Telnyx, per controllare la firma dei webhook
//       WA_NUMERO         (testo)  il numero WhatsApp collegato, es. +393201464485
//       Webhook del Messaging Profile su Telnyx: https://liguira.it/api/wa/webhook
//   • Meta Cloud API diretta (alternativa, variabili WA_… qui sotto)
//
// Variabili su Cloudflare (Settings → Variables and Secrets):
//   WA_TOKEN       (Secret) token permanente dell'utente di sistema Meta (permesso whatsapp_business_messaging)
//   WA_PHONE_ID    (testo)  "Phone number ID" del numero WhatsApp, dal pannello WhatsApp di Meta
//   WA_VERIFY      (Secret) parola a scelta, da ripetere in Meta come "Verify token" del webhook
//   WA_APP_SECRET  (Secret) "App secret" dell'app Meta: serve a controllare che i messaggi vengano davvero da Meta
//   TG_TOKEN       (Secret) token del bot Telegram (da @BotFather)
//   TG_SECRET      (Secret) parola a scelta: protegge il webhook Telegram e la pagina di setup
//   TG_CHAT_ID     (testo)  la chat Telegram di Paul (il bot la dice scrivendogli /start)
//   WA_MODEL       (testo, facoltativo) modello Claude per le bozze
// Usa anche ANTHROPIC_API_KEY (già presente per l'assistente del sito).

import { INFO } from './chat.js';
import { calcolaDisponibilita } from './prenota.js';
import { callbackRichiesta, rispostaRichiesta } from './richieste.js';

const GRAPH = 'https://graph.facebook.com/v21.0';
const TZ = 'Europe/Rome';
const MODELLO = 'claude-sonnet-5-5';
const RISERVA = 'claude-haiku-4-5-20251001';
const STORIA_MAX = 14;

const ok = (body = 'ok', status = 200) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
export const ora = (ms, conGiorno) => new Intl.DateTimeFormat('it-IT', { timeZone: TZ, hour: '2-digit', minute: '2-digit', ...(conGiorno ? { day: '2-digit', month: '2-digit' } : {}) }).format(new Date(ms));
export const oggi = () => new Intl.DateTimeFormat('sv-SE', { timeZone: TZ }).format(new Date());

// ---------- memoria breve (cache di Cloudflare, qualche giorno) ----------

const chiave = k => new Request('https://cache.liguira.it/wa/' + encodeURIComponent(k));
export async function leggi(k) {
  const r = await caches.default.match(chiave(k));
  return r ? r.json() : null;
}
export async function scrivi(k, v, secondi) {
  await caches.default.put(chiave(k), new Response(JSON.stringify(v), { headers: { 'cache-control': 'max-age=' + secondi } }));
}
async function aggiungiStoria(waId, role, text) {
  const s = (await leggi('storia/' + waId)) || [];
  s.push({ role, text: String(text).slice(0, 1500), t: Date.now() });
  await scrivi('storia/' + waId, s.slice(-STORIA_MAX), 3 * 86400);
}

// ---------- Telnyx ----------

const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function firmaTelnyxValida(request, raw, env) {
  const sig = request.headers.get('telnyx-signature-ed25519'), ts = request.headers.get('telnyx-timestamp');
  if (!sig || !ts || !env.TELNYX_PUBLIC_KEY) return false;
  if (Math.abs(Date.now() / 1000 - parseInt(ts, 10)) > 300) return false; // niente messaggi vecchi ripetuti
  const dati = new Uint8Array([...new TextEncoder().encode(ts + '|'), ...new Uint8Array(raw)]);
  for (const alg of [{ name: 'Ed25519' }, { name: 'NODE-ED25519', namedCurve: 'NODE-ED25519' }]) {
    try {
      const k = await crypto.subtle.importKey('raw', b64(env.TELNYX_PUBLIC_KEY.trim()), alg, false, ['verify']);
      return await crypto.subtle.verify(alg, k, b64(sig), dati);
    } catch (e) { /* prova l'altro nome dell'algoritmo */ }
  }
  return false;
}

const cifre = n => String(n || '').replace(/\D/g, '');

// Legge i campi di un evento Telnyx WhatsApp (la struttura esatta può variare: si cerca in più posti).
function leggiTelnyx(p) {
  const b = p.body && typeof p.body === 'object' ? p.body : {};
  const from = (p.from && (p.from.phone_number || p.from)) || b.from || '';
  const to = (Array.isArray(p.to) ? (p.to[0] || {}).phone_number : (p.to && (p.to.phone_number || p.to))) || b.to || '';
  const t = p.text != null ? p.text : b.text;
  let testo = typeof t === 'string' ? t : (t && t.body) || (typeof b.body === 'string' ? b.body : '');
  const tipo = (b.type || p.message_type || 'text').toLowerCase();
  if (!testo) testo = descriviMessaggio({ type: tipo, [tipo]: b[tipo] || p[tipo] || {} }) || '';
  const nome = (b.profile && b.profile.name) || (b.contact && b.contact.name) || (p.from && p.from.name) || '';
  const ts = parseInt(b.timestamp || 0, 10) || (Date.parse(p.received_at || '') / 1000) || Math.floor(Date.now() / 1000);
  return { from: cifre(typeof from === 'string' ? from : ''), to: cifre(typeof to === 'string' ? to : ''), testo, tipo, nome, id: b.foreign_id || b.id || p.id || '', ts };
}

async function webhookTelnyx(raw, env, ctx) {
  let ev;
  try { ev = JSON.parse(new TextDecoder().decode(raw)); } catch { return ok('json', 400); }
  const d = ev.data || {}, p = d.payload || {}, tipo = d.event_type || '';
  const m = leggiTelnyx(p);
  let lavoro = null;
  if (tipo === 'message.received' && p.direction !== 'outbound' && m.from && !['edit', 'revoke', 'reaction'].includes(m.tipo)) {
    lavoro = nuovoMessaggio(env, ctx, { id: m.id || d.id, from: m.from, timestamp: String(m.ts), type: 'text', text: { body: m.testo || '[messaggio]' } }, m.nome);
  } else if (tipo === 'message.echo' && m.to && m.testo) {
    lavoro = aggiungiStoria(m.to, 'li guira', m.testo); // risposta data da Paul con l'app del telefono
  }
  if (lavoro) ctx.waitUntil(lavoro.catch(e => console.error('wa telnyx', String(e))));
  return ok();
}

// ---------- WhatsApp ----------

async function firmaValida(request, raw, env) {
  if (!env.WA_APP_SECRET) { console.error('wa: manca WA_APP_SECRET'); return false; }
  const h = request.headers.get('x-hub-signature-256') || '';
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.WA_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, raw));
  const hex = 'sha256=' + [...sig].map(b => b.toString(16).padStart(2, '0')).join('');
  if (h.length !== hex.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= h.charCodeAt(i) ^ hex.charCodeAt(i);
  return diff === 0;
}

// Telnyx vuole il messaging_profile_id quando il numero WhatsApp non è anche un numero SMS:
// lo prende da TELNYX_PROFILE_ID se impostato, altrimenti lo cerca una volta via API (profilo "Li Guira WhatsApp" o l'unico presente).
let profiloTelnyx = '';
async function idProfiloTelnyx(env) {
  if (env.TELNYX_PROFILE_ID) return env.TELNYX_PROFILE_ID;
  if (profiloTelnyx) return profiloTelnyx;
  const r = await fetch('https://api.telnyx.com/v2/messaging_profiles?page[size]=50', { headers: { authorization: 'Bearer ' + env.TELNYX_API_KEY } });
  const d = await r.json().catch(() => ({}));
  const lista = d.data || [];
  const p = lista.find(x => /li guira/i.test(x.name || '')) || (lista.length === 1 ? lista[0] : null);
  profiloTelnyx = p ? p.id : '';
  return profiloTelnyx;
}

async function inviaWhatsApp(env, waId, testo) {
  if (env.TELNYX_API_KEY) {
    const corpo = { from: String(env.WA_NUMERO || '').replace(/[^\d+]/g, ''), to: '+' + cifre(waId), type: 'WHATSAPP', whatsapp_message: { type: 'text', text: { body: testo, preview_url: true } } };
    const prof = await idProfiloTelnyx(env).catch(() => '');
    if (prof) corpo.messaging_profile_id = prof;
    const r = await fetch('https://api.telnyx.com/v2/messages/whatsapp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.TELNYX_API_KEY },
      body: JSON.stringify(corpo),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = (d.errors || [])[0] || {};
      const txt = (e.title || '') + ' ' + (e.detail || '');
      const scaduta = /24|window|re-engagement|131047/i.test(txt);
      return { ok: false, motivo: scaduta ? 'Sono passate più di 24 ore dall\'ultimo messaggio dell\'ospite: WhatsApp non accetta più risposte libere. Rispondi dall\'app WhatsApp Business.' : 'Errore Telnyx ' + (e.code || r.status) + ': ' + txt.trim() };
    }
    return { ok: true };
  }
  const r = await fetch(`${GRAPH}/${env.WA_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.WA_TOKEN },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to: waId, type: 'text', text: { body: testo, preview_url: true } }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = d.error || {};
    const scaduta = e.code === 131047 || /24 hours|re-engagement/i.test(e.message || '');
    return { ok: false, motivo: scaduta ? 'Sono passate più di 24 ore dall\'ultimo messaggio dell\'ospite: WhatsApp non accetta più risposte libere. Rispondi dall\'app WhatsApp Business.' : 'Errore WhatsApp ' + (e.code || r.status) + ': ' + (e.message || '') };
  }
  return { ok: true };
}

function descriviMessaggio(m) {
  switch (m.type) {
    case 'text': return m.text && m.text.body || '';
    case 'button': return m.button && m.button.text || '[pulsante]';
    case 'interactive': return (m.interactive && (m.interactive.button_reply || m.interactive.list_reply) || {}).title || '[risposta]';
    case 'location': return `[posizione inviata${m.location && m.location.name ? ': ' + m.location.name : ''}]`;
    case 'image': return '[foto' + (m.image && m.image.caption ? ': ' + m.image.caption : '') + ']';
    case 'audio': return '[messaggio vocale: ascoltalo nell\'app]';
    case 'video': return '[video]';
    case 'document': return '[documento' + (m.document && m.document.filename ? ': ' + m.document.filename : '') + ']';
    case 'sticker': return '[sticker]';
    case 'reaction': return null; // le reazioni non servono una risposta
    default: return '[' + m.type + ']';
  }
}

async function nuovoMessaggio(env, ctx, m, nome) {
  // Meta a volte manda lo stesso messaggio due volte.
  if (await leggi('visto/' + m.id)) return;
  await scrivi('visto/' + m.id, 1, 7 * 86400);

  const testo = descriviMessaggio(m);
  if (testo === null) return;
  const waId = m.from;
  await aggiungiStoria(waId, 'ospite', testo);

  let bozza;
  try { bozza = await preparaBozza(env, ctx, waId, nome); }
  catch (e) { console.error('wa: bozza', String(e)); bozza = ''; }

  const ricevuto = (parseInt(m.timestamp, 10) * 1000) || Date.now();
  await mandaBozza(env, { waId, nome, testo, bozza, scade: ricevuto + 864e5 });
}

async function webhookWhatsApp(request, env, ctx) {
  const url = new URL(request.url);
  if (request.method === 'GET') {
    if (url.searchParams.get('hub.mode') === 'subscribe' && env.WA_VERIFY && url.searchParams.get('hub.verify_token') === env.WA_VERIFY)
      return ok(url.searchParams.get('hub.challenge') || '');
    return ok('no', 403);
  }
  if (request.method !== 'POST') return ok('metodo', 405);
  const raw = await request.arrayBuffer();
  if (request.headers.get('telnyx-signature-ed25519')) {
    if (!(await firmaTelnyxValida(request, raw, env))) return ok('firma', 401);
    return webhookTelnyx(raw, env, ctx);
  }
  if (!(await firmaValida(request, raw, env))) return ok('firma', 401);
  let body;
  try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { return ok('json', 400); }

  const lavori = [];
  for (const entry of body.entry || []) for (const ch of entry.changes || []) {
    const v = ch.value || {};
    if (ch.field === 'messages') {
      const nomi = Object.fromEntries((v.contacts || []).map(c => [c.wa_id, c.profile && c.profile.name || '']));
      for (const m of v.messages || []) lavori.push(nuovoMessaggio(env, ctx, m, nomi[m.from] || ''));
    }
    // Paul ha risposto dall'app WhatsApp Business (coexistence): lo ricordiamo per le bozze successive.
    if (ch.field === 'smb_message_echoes') {
      for (const m of v.message_echoes || []) if (m.to && m.type === 'text') lavori.push(aggiungiStoria(m.to, 'li guira', m.text.body));
    }
  }
  // Rispondere subito a Meta; il lavoro continua in sottofondo.
  ctx.waitUntil(Promise.all(lavori).catch(e => console.error('wa: webhook', String(e))));
  return ok();
}

// ---------- Claude: bozza ----------

const ISTRUZIONI = (nome) => `Prepari le BOZZE delle risposte WhatsApp dell'Agriturismo Li Guira. Paul le legge e decide se inviarle: scrivi come scriverebbe lui, a nome di Li Guira.
Oggi è il ${oggi()}. Rispondi nella lingua dell'ospite (in italiano dai del tu; in tedesco usa il Sie).${nome ? ' L\'ospite si chiama ' + nome + ' (usa il nome solo se viene naturale).' : ''}
Tono caldo, semplice e breve, come un messaggio WhatsApp: niente markdown, niente elenchi lunghi, al massimo un'emoji.
Se l'ospite chiede disponibilità o prezzi per date precise, usa lo strumento disponibilita prima di rispondere. I prezzi dello strumento sono già quelli per chi prenota direttamente sul sito (sconto 10% rispetto ai portali). Per prenotare rimanda a https://liguira.it/prenota/ (en: /en/prenota/, de: /de/prenota/), dove si paga l'acconto del 30%.
Se mancano dati per rispondere (date, numero di persone), chiedili gentilmente.
Non promettere sconti, eccezioni, rimborsi o cose che non sono nelle informazioni: in quei casi scrivi una risposta cortese che dice che Paul verifica e risponde a breve.
Rispondi SOLO con il testo del messaggio da inviare, senza commenti per Paul.

INFORMAZIONI SU LI GUIRA (la frase «Prezzi e disponibilità: non darli» vale per l'assistente del sito, non per te: tu i prezzi li dai, ma solo quelli dello strumento):
${INFO}`;

const STRUMENTI = [{
  name: 'disponibilita',
  description: 'Alloggi liberi e prezzo totale del soggiorno (già scontato per la prenotazione diretta) per un periodo. Le date sono di arrivo e partenza, formato AAAA-MM-GG.',
  input_schema: { type: 'object', properties: {
    arrivo: { type: 'string', description: 'AAAA-MM-GG' },
    partenza: { type: 'string', description: 'AAAA-MM-GG' },
    ospiti: { type: 'integer' },
  }, required: ['arrivo', 'partenza'] },
}];

async function claude(env, modello, system, messages, senzaStrumenti = false) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: modello, max_tokens: 1000, system, tools: STRUMENTI, messages,
      ...(senzaStrumenti ? { tool_choice: { type: 'none' } } : {}) }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error('anthropic ' + r.status + ' ' + JSON.stringify(d.error || {}));
  return d;
}

async function preparaBozza(env, ctx, waId, nome) {
  const storia = (await leggi('storia/' + waId)) || [];
  // Conversazione: messaggi dell'ospite = user, risposte di Li Guira = assistant (uniti se consecutivi).
  const messages = [];
  for (const s of storia) {
    const role = s.role === 'ospite' ? 'user' : 'assistant';
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.content += '\n' + s.text; else messages.push({ role, content: s.text });
  }
  while (messages.length && messages[0].role !== 'user') messages.shift();
  if (!messages.length) return '';

  return bozzaClaude(env, ctx, ISTRUZIONI(nome), messages);
}

// Conversazione con Claude, con lo strumento di disponibilità; restituisce il testo finale.
export async function bozzaClaude(env, ctx, system, messages) {
  let modello = env.WA_MODEL || MODELLO;
  for (let giro = 0; giro < 5; giro++) {
    let d;
    try { d = await claude(env, modello, system, messages, giro === 4); }
    catch (e) {
      if (modello === RISERVA) throw e;
      console.error('wa: modello principale non disponibile, uso la riserva', String(e));
      modello = RISERVA; giro--; continue;
    }
    if (d.stop_reason !== 'tool_use') {
      const t = (d.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
      if (!t) throw new Error('risposta vuota (' + d.stop_reason + ')');
      return t;
    }
    messages.push({ role: 'assistant', content: d.content });
    const risultati = [];
    for (const c of d.content) if (c.type === 'tool_use') {
      const i = c.input || {};
      const r = await calcolaDisponibilita(env, ctx, i.arrivo, i.partenza, String(i.ospiti || 2));
      const sintesi = r.errore ? r : {
        arrivo: r.arrivo, partenza: r.partenza, notti: r.notti, ospiti: r.ospiti,
        alloggi: r.alloggi.map(a => ({ nome: a.nome, ospitiMax: a.ospiti, totale: a.totale, minNotti: a.minNotti, disponibile: a.disponibile, motivo: a.motivo })),
        colazioneTotaleFacoltativa: r.colazione, cancellazioneGratuitaFinoAGiorniPrima: r.cancellazioneGiorni,
      };
      risultati.push({ type: 'tool_result', tool_use_id: c.id, content: JSON.stringify(sintesi) });
    }
    messages.push({ role: 'user', content: risultati });
  }
  throw new Error('troppi controlli di disponibilità');
}

// ---------- Telegram ----------

export async function tg(env, metodo, dati) {
  const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${metodo}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(dati),
  });
  const d = await r.json().catch(() => ({}));
  if (!d.ok) console.error('tg: ' + metodo, JSON.stringify(d));
  return d;
}

const PULSANTI = { inline_keyboard: [[
  { text: '✅ Invia', callback_data: 's' },
  { text: '✏️ Modifica', callback_data: 'e' },
  { text: '🗑 Scarta', callback_data: 'x' },
]] };
export const SEP = '— Bozza —';

async function mandaBozza(env, { waId, nome, testo, bozza, scade }) {
  if (!env.TG_TOKEN || !env.TG_CHAT_ID) { console.error('wa: Telegram non configurato'); return; }
  const testa = `📩 ${nome || 'Ospite'} (+${waId})\nwa:${waId}\n\n«${testo}»\n\n`;
  const coda = `\n\n⏳ Rispondi entro ${ora(scade, true)}`;
  if (!bozza) {
    await tg(env, 'sendMessage', { chat_id: env.TG_CHAT_ID, text: testa + 'Non sono riuscito a preparare una bozza: rispondi dall\'app, oppure tocca Modifica e scrivi il testo.' + coda,
      reply_markup: { inline_keyboard: [[{ text: '✏️ Scrivo io', callback_data: 'e' }]] } });
    return;
  }
  await tg(env, 'sendMessage', { chat_id: env.TG_CHAT_ID, text: testa + SEP + '\n' + bozza + coda, reply_markup: PULSANTI, link_preview_options: { is_disabled: true } });
}

function leggiBozza(testo) {
  const w = /^wa:(\d+)$/m.exec(testo || '');
  const i = (testo || '').indexOf(SEP + '\n');
  const f = (testo || '').lastIndexOf('\n\n⏳');
  return { waId: w && w[1], bozza: i >= 0 ? testo.slice(i + SEP.length + 1, f > i ? f : undefined).trim() : '' };
}

export async function chiudi(env, msg, esito) {
  const base = (msg.text || '').replace(/\n\n⏳[^\n]*$/, '');
  await tg(env, 'editMessageText', { chat_id: msg.chat.id, message_id: msg.message_id, text: base + '\n\n' + esito, link_preview_options: { is_disabled: true } });
}

async function invia(env, waId, testo) {
  const r = await inviaWhatsApp(env, waId, testo);
  if (r.ok) await aggiungiStoria(waId, 'li guira', testo);
  return r;
}

async function webhookTelegram(request, env) {
  if (!env.TG_SECRET || request.headers.get('x-telegram-bot-api-secret-token') !== env.TG_SECRET) return ok('no', 403);
  const u = await request.json().catch(() => ({}));

  // Pulsanti sotto una bozza
  if (u.callback_query) {
    const q = u.callback_query, msg = q.message || {};
    if (String(msg.chat && msg.chat.id) !== String(env.TG_CHAT_ID)) return ok();
    if (/^rq:\w+$/m.test(msg.text || '')) { await callbackRichiesta(env, q); return ok(); }
    const { waId, bozza } = leggiBozza(msg.text);
    if (q.data === 's' && waId && bozza) {
      const r = await invia(env, waId, bozza);
      await tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: r.ok ? 'Inviata' : 'Non inviata' });
      await chiudi(env, msg, r.ok ? `✅ Inviata alle ${ora(Date.now())}` : '⚠️ ' + r.motivo);
    } else if (q.data === 'e' && waId) {
      await tg(env, 'answerCallbackQuery', { callback_query_id: q.id });
      await tg(env, 'sendMessage', { chat_id: env.TG_CHAT_ID,
        text: `✏️ Rispondi a questo messaggio con il testo da inviare.\nwa:${waId}\nrif:${msg.message_id}` + (bozza ? `\n\nBozza da copiare e correggere:\n${bozza}` : ''),
        reply_markup: { force_reply: true, input_field_placeholder: 'Testo da inviare su WhatsApp' } });
    } else if (q.data === 'x') {
      await tg(env, 'answerCallbackQuery', { callback_query_id: q.id, text: 'Scartata' });
      await chiudi(env, msg, '🗑 Scartata: nessuna risposta inviata');
    } else {
      await tg(env, 'answerCallbackQuery', { callback_query_id: q.id });
    }
    return ok();
  }

  const m = u.message;
  if (!m) return ok();
  const chat = String(m.chat && m.chat.id);

  // Prima configurazione: il bot dice a Paul il numero della sua chat.
  if (!env.TG_CHAT_ID) {
    await tg(env, 'sendMessage', { chat_id: chat, text: `Il numero di questa chat è ${chat}. Mettilo su Cloudflare come TG_CHAT_ID.` });
    return ok();
  }
  if (chat !== String(env.TG_CHAT_ID)) return ok(); // nessun altro può usare il bot

  // Testo modificato da Paul (risposta al messaggio "✏️ Rispondi a questo messaggio…"): l'ha scritto lui, si invia.
  const rif = m.reply_to_message && m.reply_to_message.text || '';
  if (/^rq:\w+$/m.test(rif) && m.text) { await rispostaRichiesta(env, m, rif); return ok(); }
  const w = /^wa:(\d+)$/m.exec(rif), o = /^rif:(\d+)$/m.exec(rif);
  if (w && m.text) {
    const r = await invia(env, w[1], m.text);
    await tg(env, 'sendMessage', { chat_id: chat, reply_to_message_id: m.message_id, text: r.ok ? '✅ Inviata' : '⚠️ ' + r.motivo });
    if (r.ok && o) {
      const orig = { chat: { id: chat }, message_id: parseInt(o[1], 10) };
      await tg(env, 'editMessageReplyMarkup', { chat_id: chat, message_id: orig.message_id, reply_markup: { inline_keyboard: [[{ text: '✏️ Inviata la versione modificata', callback_data: 'n' }]] } });
    }
    return ok();
  }

  if (m.text === '/start') await tg(env, 'sendMessage', { chat_id: chat, text: 'Ciao Paul! Qui arrivano le bozze delle risposte WhatsApp di Li Guira. Niente parte senza il tuo ok.' });
  return ok();
}

async function setupTelegram(url, env) {
  if (!env.TG_SECRET || url.searchParams.get('k') !== env.TG_SECRET) return ok('no', 403);
  if (!env.TG_TOKEN) return ok('Manca TG_TOKEN su Cloudflare', 500);
  const d = await tg(env, 'setWebhook', { url: url.origin + '/api/tg/webhook', secret_token: env.TG_SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: true });
  return ok(d.ok ? 'Bot Telegram collegato. Ora scrivi /start al bot su Telegram.' : 'Errore: ' + JSON.stringify(d), d.ok ? 200 : 500);
}

export async function handleWhatsApp(request, env, ctx) {
  const url = new URL(request.url);
  if (url.pathname === '/api/wa/webhook') return webhookWhatsApp(request, env, ctx);
  if (url.pathname === '/api/tg/webhook') return webhookTelegram(request, env);
  if (url.pathname === '/api/tg/setup') return setupTelegram(url, env);
  return ok('non trovato', 404);
}
