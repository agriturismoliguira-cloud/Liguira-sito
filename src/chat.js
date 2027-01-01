// Assistente del sito Li Guira: risponde su /api/chat (vedi src/worker.js).
// Il testo con le informazioni sta qui sul server: il browser manda solo la conversazione.
// Serve il segreto ANTHROPIC_API_KEY nelle impostazioni del Worker su Cloudflare.

export const INFO = `
Agriturismo Li Guira, Contrada Cannavali s.n.c., 84075 Stio (SA), nel Parco Nazionale del Cilento, a 500 m s.l.m.
Casale in pietra del Cinquecento della famiglia Guida ("Li Guira" è il dialetto per "I Guida"). Seguono l'agriturismo Francesco e Paolo con Fernando e Agustina, che vivono sul posto.
40 ettari tra uliveto e bosco. Selezionato da Naturhäuschen. 5,0 su Google (31 recensioni).

ALLOGGI (tutti indipendenti, con bagno; Wi-Fi veloce):
- Il Fienile: 2 persone, camera al piano terra con bagno accessibile alle persone con disabilità. Era la stalla.
- Il Nido: 2 persone, primo piano, cucina-soggiorno con camino. Per coppie.
- La Gardenia: 4 persone, piano terra, cucina attrezzata, porta sul giardino.
- Il Casale: 4 persone, su due livelli con due ingressi, 2 camere, 2 bagni, salotto, terrazza panoramica con barbecue.
- L'Ulivo: 7 persone, primo piano, 2 bagni.
- La Quercia: fino a 9 persone, è Il Nido + L'Ulivo insieme (3 bagni).
Prezzi e disponibilità: non darli, rimanda alla prenotazione online (link indicato sopra) o a WhatsApp.
Colazione: con prodotti dell'azienda e del territorio; inclusa o a parte a seconda della tariffa.
Check-in dalle 15:00, check-out entro le 10:00. Cani benvenuti (segnalarlo alla prenotazione).
Stagione 2027: dal 3 aprile ai primi di novembre. Ai primi di novembre c'è la Festa della castagna.

ESPERIENZE (si prenotano con l'alloggio o durante il soggiorno): La Marenna, aperitivo al tramonto sul prato (tagliere di prodotti del territorio e calice di vino paesano, 18 € a persona, si aggiunge alla prenotazione), Mani in pasta (pasta fatta a mano), griglia cilentana e asado al braciere (preparati da Fernando e Agustina, che vivono a Li Guira e accolgono gli ospiti), barbecue privato nel giardino panoramico, e-bike nel Parco (Gioi, Laurino, Magliano; 30 € a bici al giorno, mezza giornata 20 €), sdraio sotto le stelle (GRATUITO e a disposizione di tutti gli ospiti: sul prato comune ci sono tavoli da picnic, sdraio, lucine e il braciere con la legna pronta, si accende quando si vuole; cielo senza inquinamento luminoso, ottimo per guardare le stelle), yoga tra gli ulivi, degustazioni di prodotti locali. LA TENDA NEL BOSCO: una tenda (bell tent) tra gli alberi riservata a una sola coppia al giorno; giornata in tenda dalle 10 al tramonto 30 € a coppia (libri, relax, pranzo al sacco o Zainetto del Mugnaio); aperitivo in tenda al tramonto 35 € a persona, tenda inclusa dal pomeriggio (vino del territorio e tagliere con i prodotti dell'azienda); da prenotare in anticipo. Zainetto del Mugnaio: prodotti locali per una sosta sul sentiero, da chiedere al check-in.
SENTIERI: Mulino Terrano – Fiume (facile, passa da Li Guira), Via dei Mulini (facile, adatta a famiglie), Campora – Li Guira – Fiume (media), Via del Silenzio (media, la più selvaggia).
DINTORNI: Gole del Calore a Felitto (22 min, kayak, fusilli), Roscigno Vecchia (30 min), Sacco e gole del Sammaro (30 min), Trentinara e Volo dell'Angelo (30 min), Grotte di Castelcivita (50 min).
ORTO: d'estate c'è un orto a disposizione degli ospiti, con pomodori, lattuga, melanzane, zucchine, peperoncini, basilico e prezzemolo da raccogliere.
FESTE DI STIO: Ciccimmaretati, sagra dei piatti poveri nel bosco di castagni secolari, di solito dal 17 al 23 agosto (piatto principe: zuppa contadina di legumi; musica popolare la sera). Festa della Castagna a cavallo di Ognissanti, fine ottobre – 1° novembre, nel centro storico, con la Pro Loco. Le date esatte di ogni anno vanno verificate con il Comune o la Pro Loco; consigliare di prenotare presto perché sono i periodi che si riempiono per primi.
COME ARRIVARE: in treno, Frecciarossa e Italo fermano a Vallo della Lucania-Castelnuovo (circa mezz'ora da Li Guira): un noleggio auto della zona va a prendere gli ospiti in stazione e li porta in agenzia a ritirare l'auto, oppure su richiesta li veniamo a prendere noi (transfer: disponibilità e prezzo da chiedere, non indicare cifre; non fare il nome del noleggio, invitare a chiedere informazioni su WhatsApp). In aereo: aeroporti di Napoli (circa 2 ore e 15 in auto) e Salerno Costa d'Amalfi (circa un'ora e mezza), entrambi con noleggio auto. In auto: circa 2 ore e 15 da Napoli; uscita autostrada A2 Battipaglia o Eboli; l'ultimo chilometro di strada è un po' dissestato: consigliare con simpatia di andare molto piano (la vacanza comincia lì). Sul navigatore o su Google Maps cercare «Agriturismo Li Guira» (l'indirizzo Contrada Cannavali spesso non viene trovato): https://www.google.com/maps/place/?q=place_id:ChIJ74JvErpNORMRMhG416fkG_o
OLIO: Ostium, dal nome antico di Stio. Adotta un ulivo: 195 € (targhetta col nome, certificato, foto durante l'anno, 9 litri in 3 latte da 3 L, 10% di sconto su un soggiorno). Solo olio: 49 € la latta da 3 L. Pagina: https://app.liguira.it/adotta/it/
CONTATTI: WhatsApp e telefono +39 320 146 4485, info@liguira.it.
`;

const LANG = {
  it: 'Rispondi in italiano, dando del tu.',
  en: 'Reply in English.',
  de: 'Antworte auf Deutsch und sieze den Gast (Sie).',
};
const BOOK = {
  it: 'https://liguira.it/prenota/',
  en: 'https://liguira.it/en/prenota/',
  de: 'https://liguira.it/de/prenota/',
};

const system = (lang) => `Sei l'assistente del sito dell'Agriturismo Li Guira. Tono caldo, semplice, breve (al massimo 4-5 frasi). ${LANG[lang] || LANG.it}
Usa solo queste informazioni. Se non sai qualcosa, non inventare: invita a scrivere su WhatsApp al +39 320 146 4485 o a info@liguira.it.
Non confermare prenotazioni né prezzi: per quelli rimanda alla prenotazione online (${BOOK[lang] || BOOK.it}) o a WhatsApp.
Scrivi in testo semplice: niente markdown, niente asterischi, niente elenchi puntati; al massimo un'emoji.
${INFO}`;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });

async function onRequestPost({ request, env }) {
  const key = env.ANTHROPIC_API_KEY;
  if (!key) { console.error('chat: manca il segreto ANTHROPIC_API_KEY'); return json({ error: 'config' }, 500); }

  let body;
  try { body = await request.json(); } catch { return json({ error: 'json' }, 400); }

  // Solo testo, solo gli ultimi 12 messaggi, massimo 1000 caratteri ciascuno.
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.slice(0, 1000) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({ error: 'messages' }, 400);

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-haiku-4-5-20251001', max_tokens: 400, system: system(body.lang), messages }),
    });
    const data = await res.json();
    const reply = data && data.content && data.content[0] && data.content[0].text;
    if (!reply) { console.error('chat: errore Anthropic', res.status, JSON.stringify(data && data.error)); return json({ error: 'upstream', status: res.status }, 502); }
    return json({ reply });
  } catch (e) {
    console.error('chat: errore di rete', String(e));
    return json({ error: 'network' }, 500);
  }
}

export async function handleChat(request, env) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  return onRequestPost({ request, env });
}
