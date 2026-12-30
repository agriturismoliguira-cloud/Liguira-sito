// Li Guira — richieste dal modulo del sito: bozza di risposta approvata su Telegram.
//
//   1. Il modulo "Richiesta di disponibilità" (home) manda i dati come sempre ad Apps Script (email + foglio)
//      e, in più, a POST /api/richiesta.
//   2. Claude prepara la bozza della risposta EMAIL, con disponibilità e prezzi veri.
//   3. Su Telegram arrivano i dati e la bozza con i pulsanti: 📧 Invia email · 💬 WhatsApp · ✏️ Modifica · 🗑 Scarta.
//   4. "Invia email" la spedisce tramite Apps Script (da info@liguira.it se Gmail ha l'alias, con copia a info@).
//      "WhatsApp" apre l'app con il testo già scritto: si invia dal telefono (l'ospite non ci ha ancora scritto,
//      quindi l'API non può mandare un messaggio libero).
//   Niente parte mai da solo.

import { INFO } from './chat.js';
import { leggi, scrivi, tg, chiudi, SEP, ora, oggi, bozzaClaude } from './whatsapp.js';

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
const OGGETTO = { IT: 'La tua richiesta – Agriturismo Li Guira', EN: 'Your enquiry – Agriturismo Li Guira', DE: 'Ihre Anfrage – Agriturismo Li Guira' };
const dataIt = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s.split('-').reverse().join('/') : (s || '—');

export async function nuovaRichiesta(request, env, ctx) {
  if (request.method !== 'POST') return json({ ok: false }, 405);
  const f = new URLSearchParams(await request.text());
  if (f.get('sito-web')) return json({ ok: true }); // trappola per i bot
  const ip = request.headers.get('cf-connecting-ip') || 'x';
  const n = (await leggi('rqip/' + ip)) || 0;
  if (n >= 5) return json({ ok: true });
  await scrivi('rqip/' + ip, n + 1, 3600);

  const v = k => (f.get(k) || '').trim().slice(0, 2000);
  const r = {
    nome: v('nome'), cognome: v('cognome'), email: v('email'), telefono: v('telefono'), lingua: (v('lingua') || 'IT').toUpperCase(),
    arrivo: v('arrivo'), partenza: v('partenza'), adulti: v('adulti'), bambini: v('bambini'), alloggio: v('alloggio'),
    animali: v('animali'), esperienze: f.getAll('esperienze').join(', '), provenienza: v('provenienza'), note: v('note'), novita: v('novita'),
  };
  if (!r.email && !r.telefono) return json({ ok: false }, 400);
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  await scrivi('rq/' + id, r, 30 * 86400);
  ctx.waitUntil(elabora(env, ctx, id, r).catch(e => console.error('richiesta', String(e))));
  return json({ ok: true });
}

const ISTRUZIONI = (lingua) => `Prepari la BOZZA della risposta EMAIL a una richiesta di disponibilità arrivata dal modulo del sito dell'Agriturismo Li Guira. Paul la legge e decide se inviarla: scrivi come scriverebbe lui, a nome di Li Guira.
Oggi è il ${oggi()}. Scrivi in ${lingua === 'DE' ? 'tedesco (usa il Sie)' : lingua === 'EN' ? 'inglese' : 'italiano (tono cordiale, dai del Lei, o del voi se sono più persone)'}.
È un'email: saluto con il nome, poi la risposta, poi i saluti firmati "Paolo – Agriturismo Li Guira". Testo semplice, niente markdown, paragrafi brevi.
Usa sempre lo strumento disponibilita per le date richieste (ospiti = adulti + bambini) e rispondi con gli alloggi davvero liberi e il prezzo totale. I prezzi dello strumento sono già quelli per chi prenota direttamente sul sito (sconto 10% rispetto ai portali). Per prenotare rimanda a https://liguira.it/prenota/ (en: /en/prenota/, de: /de/prenota/).
Proponi al massimo 3 alloggi liberi, quelli più adatti al numero di persone (per 2 persone gli alloggi da 2 e al massimo uno da 4; mai alloggi da 7-9 persone a una coppia), e se l'ospite ha indicato un alloggio preferito mettilo per primo. Se non c'è nulla di libero, o le date sono fuori stagione, dillo con gentilezza e proponi date vicine solo se lo strumento le dà libere.
Non confermare MAI caratteristiche che non sono scritte nelle informazioni (per esempio accessibilità dettagliata, aria condizionata, attrezzature particolari): scrivi che Paul verifica e risponde. Non promettere sconti, eccezioni o rimborsi.
Rispondi SOLO con il testo dell'email, senza oggetto e senza commenti per Paul.

INFORMAZIONI SU LI GUIRA (la frase «Prezzi e disponibilità: non darli» vale per l'assistente del sito, non per te: tu i prezzi li dai, ma solo quelli dello strumento):
${INFO}`;

function riassunto(r) {
  return [
    `Nome: ${r.nome} ${r.cognome}`.trim(),
    `Arrivo: ${r.arrivo}  Partenza: ${r.partenza}`,
    `Adulti: ${r.adulti || '—'}  Bambini: ${r.bambini || '0'}`,
    `Alloggio preferito: ${r.alloggio || 'nessuna preferenza'}`,
    `Animali: ${r.animali || 'no'}`,
    `Esperienze di interesse: ${r.esperienze || '—'}`,
    `Note dell'ospite: ${r.note || '—'}`,
  ].join('\n');
}

async function elabora(env, ctx, id, r) {
  let bozza = '', errore = '';
  try { bozza = await bozzaClaude(env, ctx, ISTRUZIONI(r.lingua), [{ role: 'user', content: 'Richiesta arrivata dal sito:\n' + riassunto(r) }]); }
  catch (e) { errore = String(e && e.message || e).slice(0, 300); console.error('richiesta: bozza', errore); }
  if (!env.TG_TOKEN || !env.TG_CHAT_ID) return;

  const notti = r.arrivo && r.partenza ? Math.round((Date.parse(r.partenza) - Date.parse(r.arrivo)) / 864e5) : '';
  const testa = [
    `🌐 Richiesta dal sito: ${r.nome} ${r.cognome} (${r.lingua})`.replace(/\s+\(/, ' ('),
    `rq:${id}`,
    `📅 ${dataIt(r.arrivo)} → ${dataIt(r.partenza)}${notti ? ` (${notti} notti)` : ''} · ${r.adulti || '?'} adulti${+r.bambini ? `, ${r.bambini} bambini` : ''}`,
    `🏠 ${r.alloggio || 'nessuna preferenza'}${r.animali && r.animali !== 'No' ? ' · 🐕 ' + r.animali : ''}${r.esperienze ? ' · ' + r.esperienze : ''}`,
    `✉️ ${r.email || '—'}${r.telefono ? ' · 📞 ' + r.telefono : ''}${/^s/i.test(r.novita) ? ' · ✔️ novità' : ''}`,
    r.note ? `\n«${r.note.slice(0, 900)}»` : '',
  ].join('\n');
  const tastiera = [[]];
  if (bozza && r.email) tastiera[0].push({ text: '📧 Invia email', callback_data: 'rm' });
  const wa = waLink(r.telefono, bozza);
  if (wa) tastiera[0].push({ text: '💬 WhatsApp', url: wa });
  tastiera.push([{ text: bozza ? '✏️ Modifica' : '✏️ Scrivo io', callback_data: 're' }, { text: '🗑 Scarta', callback_data: 'rx' }]);
  const testo = (testa + '\n\n' + (bozza ? SEP + '\n' + bozza : 'Non sono riuscito a preparare una bozza: tocca "Scrivo io".' + (errore ? '\n(motivo: ' + errore + ')' : ''))).slice(0, 4000);
  await tg(env, 'sendMessage', { chat_id: env.TG_CHAT_ID, text: testo, reply_markup: { inline_keyboard: tastiera }, link_preview_options: { is_disabled: true } });
}

function waLink(tel, testo) {
  let n = String(tel || '').replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^00/, '');
  if (/^3\d{8,9}$/.test(n)) n = '39' + n;
  if (n.length < 8) return '';
  const u = 'https://wa.me/' + n + (testo ? '?text=' + encodeURIComponent(testo) : '');
  return u.length <= 2000 ? u : 'https://wa.me/' + n;
}

const idDa = testo => (/^rq:(\w+)$/m.exec(testo || '') || [])[1];
// La cache di Cloudflare è per data center: il clic su Telegram può arrivare da un altro data center e non trovarla.
// Per questo email e lingua si leggono anche dal testo del messaggio Telegram.
const datiDa = testo => {
  const t = testo || '';
  const email = (/✉️\s*([^\s·]+@[^\s·]+)/.exec(t) || [])[1] || (/^email:([^\s]+@[^\s]+)$/m.exec(t) || [])[1];
  const lingua = (/^🌐[^\n]*\((IT|EN|DE)\)/m.exec(t) || [])[1] || (/^lingua:(IT|EN|DE)$/m.exec(t) || [])[1] || 'IT';
  return email ? { email, lingua } : null;
};
async function richiestaDa(testo) {
  const id = idDa(testo);
  return (id && await leggi('rq/' + id)) || datiDa(testo);
}
const bozzaDa = testo => { const i = (testo || '').indexOf(SEP + '\n'); return i >= 0 ? testo.slice(i + SEP.length + 1).trim() : ''; };

async function inviaEmail(env, r, testo) {
  if (!r || !r.email) return { ok: false, motivo: 'manca l\'email dell\'ospite' };
  if (!env.PRENOTA_SCRIPT_URL || !env.PRENOTA_TOKEN) return { ok: false, motivo: 'Apps Script non configurato' };
  try {
    const res = await fetch(env.PRENOTA_SCRIPT_URL, { method: 'POST', redirect: 'follow', body: new URLSearchParams({
      token: env.PRENOTA_TOKEN, azione: 'email', to: r.email, subject: OGGETTO[r.lingua] || OGGETTO.IT, body: testo }) });
    const d = await res.json().catch(() => ({}));
    return d.ok ? { ok: true } : { ok: false, motivo: 'Apps Script: ' + (d.errore || res.status) + (d.errore === 'non autorizzato' ? ' (hai aggiornato lo script delle prenotazioni?)' : '') };
  } catch (e) { return { ok: false, motivo: String(e) }; }
}

export async function callbackRichiesta(env, q) {
  const msg = q.message || {}, id = idDa(msg.text), r = await richiestaDa(msg.text);
  const risp = t => tg(env, 'answerCallbackQuery', { callback_query_id: q.id, ...(t ? { text: t } : {}) });
  if (q.data === 'rm') {
    const out = await inviaEmail(env, r, bozzaDa(msg.text));
    await risp(out.ok ? 'Email inviata' : 'Non inviata');
    await chiudi(env, msg, out.ok ? `📧 Email inviata a ${r.email} alle ${ora(Date.now())}` : '⚠️ ' + out.motivo);
  } else if (q.data === 're') {
    await risp();
    const bozza = bozzaDa(msg.text);
    await tg(env, 'sendMessage', { chat_id: env.TG_CHAT_ID,
      text: `✏️ Rispondi a questo messaggio con il testo dell'email${r && r.email ? ' per ' + r.email : ''}.\nrq:${id}\nrif:${msg.message_id}` + (r && r.email ? `\nemail:${r.email}\nlingua:${r.lingua || 'IT'}` : '') + (bozza ? `\n\nBozza da copiare e correggere:\n${bozza}` : ''),
      reply_markup: { force_reply: true, input_field_placeholder: 'Testo dell\'email' } });
  } else if (q.data === 'rx') {
    await risp('Scartata');
    await chiudi(env, msg, '🗑 Scartata: rispondi tu da info@liguira.it se serve');
  } else await risp();
}

export async function rispostaRichiesta(env, m, rif) {
  const r = await richiestaDa(rif);
  const out = await inviaEmail(env, r, m.text);
  await tg(env, 'sendMessage', { chat_id: m.chat.id, reply_to_message_id: m.message_id, text: out.ok ? `📧 Email inviata a ${r.email}` : '⚠️ ' + out.motivo });
  const o = /^rif:(\d+)$/m.exec(rif);
  if (out.ok && o) await tg(env, 'editMessageReplyMarkup', { chat_id: m.chat.id, message_id: parseInt(o[1], 10), reply_markup: { inline_keyboard: [[{ text: '✏️ Inviata la versione modificata', callback_data: 'n' }]] } });
}
