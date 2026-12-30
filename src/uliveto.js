// Controlli periodici sulla telecamera dell'uliveto (Cron Trigger del Worker).
// - ogni 15 minuti: se non arrivano foto da 1 ora (poi 6 e 24 ore) avvisa su Telegram;
// - lunedì mattina: manda su Telegram il time-lapse della settimana fatto dal server.
const BASE = 'https://stream.liguira.it/ulivo/';

async function tg(env, metodo, dati) {
  if (!env.TG_TOKEN || !env.TG_CHAT_ID) return;
  const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/${metodo}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TG_CHAT_ID, ...dati }),
  });
  if (!r.ok) console.error('uliveto tg', metodo, await r.text());
}

async function controllaFoto(env, ora) {
  let ultima;
  try {
    const r = await fetch(BASE + 'ora.txt?' + ora, { cf: { cacheTtl: 0 } });
    if (r.ok) ultima = new Date((await r.text()).trim());
  } catch (e) { /* server irraggiungibile */ }
  if (!ultima || isNaN(ultima)) {
    // server non raggiungibile: avviso al massimo ogni 6 ore
    const d = new Date(ora);
    if (d.getUTCHours() % 6 === 0 && d.getUTCMinutes() < 15)
      await tg(env, 'sendMessage', { text: '⚠️ Uliveto: il server stream.liguira.it non risponde.' });
    return;
  }
  const min = (ora - ultima) / 60000;
  for (const soglia of [60, 360, 1440]) {
    if (min >= soglia && min < soglia + 15) {
      const quando = soglia < 120 ? "da un'ora" : soglia < 1000 ? 'da 6 ore' : 'da 24 ore';
      await tg(env, 'sendMessage', {
        text: `⚠️ Uliveto: nessuna foto dalla telecamera ${quando}.\nControlla corrente, router e SIM a Li Guira.`,
      });
    }
  }
}

async function mandaTimelapse(env) {
  const r = await fetch(BASE + 'timelapse/ultimo.txt?' + Date.now());
  if (!r.ok) return;
  const giorno = (await r.text()).trim();
  const da = new Date(giorno); da.setDate(da.getDate() - 6);
  const fmt = d => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  await tg(env, 'sendVideo', {
    video: `${BASE}timelapse/${giorno}.mp4`,
    caption: `🌿 L'uliveto dal ${fmt(da)} al ${fmt(new Date(giorno))}.\nVersione quadrata per i social: ${BASE}timelapse/${giorno}-quadrato.mp4`,
    supports_streaming: true,
  });
  // versione verticale per Reel e Storie (se c'è): arriva come video a parte, da salvare e pubblicare
  const v = await fetch(`${BASE}timelapse/${giorno}-verticale.mp4`, { method: 'HEAD' }).catch(() => null);
  if (v && v.ok) await tg(env, 'sendVideo', {
    video: `${BASE}timelapse/${giorno}-verticale.mp4`,
    caption: '📱 Versione verticale per Reel e Storie',
    supports_streaming: true,
  });
}

export async function scheduledUliveto(event, env) {
  if (event.cron === '5 7 * * 1') return mandaTimelapse(env);
  return controllaFoto(env, event.scheduledTime);
}
