/**
 * Li Guira — Prenotazioni dirette dal sito (Revolut Pro o PayPal, a scelta dell'ospite).
 *
 * Come funziona:
 *   1. L'ospite sceglie date e alloggio su liguira.it e invia la richiesta.
 *      Qui arriva una riga "in attesa" e le date restano bloccate per 24 ore.
 *   2. Ti arriva un'email. Dall'app Revolut (conto Pro) crei un link di pagamento per l'acconto.
 *   3. Nel foglio selezioni la riga → menu "Li Guira" → "Invia link di pagamento" e incolli il link:
 *      l'ospite lo riceve per email, nella sua lingua, e la richiesta resta bloccata altre 48 ore.
 *   4. Quando Revolut ti avvisa del pagamento: riga selezionata → "Conferma (pagato)".
 *      L'ospite riceve la conferma e le date restano bloccate anche per Booking.com.
 *   "Annulla" libera le date.
 *
 * Installazione (una volta sola):
 *   - Crea un Foglio Google "Prenotazioni Li Guira", poi Estensioni → Apps Script, incolla tutto questo file.
 *   - Cambia TOKEN qui sotto con una parola segreta lunga (la stessa va su Cloudflare come PRENOTA_TOKEN).
 *   - Esegui il deployment → Nuovo deployment → App web (Esegui come: Me · Chi può accedere: Chiunque).
 *   - Copia l'URL /exec: va su Cloudflare come PRENOTA_SCRIPT_URL.
 */

const TOKEN = 'CAMBIAMI-con-una-parola-segreta-lunga';
const DESTINATARIO = 'info@liguira.it';
const MITTENTE = 'info@liguira.it'; // usato se in Gmail è attivo "Invia messaggio come" per questo indirizzo
const FOGLIO = 'Prenotazioni';
const COL = ['ID', 'Ricevuta il', 'Stato', 'Blocco fino al', 'Alloggio', 'Arrivo', 'Partenza', 'Notti', 'Ospiti',
             'Colazione €', 'Canc. gratuita (gg prima)', 'Esperienze', 'Totale €', 'Acconto €', 'Nome', 'Cognome', 'Email', 'Telefono', 'Lingua', 'Note', 'Link pagamento', 'id alloggio', 'Pagamento'];
const C = Object.fromEntries(COL.map((c, i) => [c, i + 1]));
const COLLEGATI = { quercia: ['nido', 'ulivo'], nido: ['quercia'], ulivo: ['quercia'] };

// ---------- Web app: chiamata solo dal sito (Cloudflare) ----------

function doGet(e) {
  if (!e || e.parameter.token !== TOKEN) return out({ errore: 'non autorizzato' });
  return out({ occupati: attive().map(r => ({ id: r.id, alloggio: r.alloggio, arrivo: r.arrivo, partenza: r.partenza })) });
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.token !== TOKEN || !['richiesta', 'pagato'].includes(p.azione)) return out({ ok: false, errore: 'non autorizzato' });
  if (p.azione === 'pagato') return pagato(p);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // Ricontrollo sotto blocco: due ospiti non possono prendere le stesse date nello stesso momento.
    const coinvolti = [p.alloggio].concat(COLLEGATI[p.alloggio] || []);
    const conflitto = attive().some(r => coinvolti.includes(r.alloggio) && p.arrivo < r.partenza && r.arrivo < p.partenza);
    if (conflitto) return out({ ok: false, errore: 'occupato' });

    const sh = foglio();
    const id = 'LG' + Utilities.formatDate(new Date(), 'Europe/Rome', 'yyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000);
    const blocco = new Date(Date.now() + 24 * 3600e3);
    const riga = new Array(COL.length).fill('');
    const set = (k, v) => riga[C[k] - 1] = v;
    set('ID', id); set('Ricevuta il', new Date()); set('Stato', 'in attesa'); set('Blocco fino al', blocco);
    set('Alloggio', p.nomeAlloggio); set('Arrivo', p.arrivo); set('Partenza', p.partenza); set('Notti', +p.notti);
    set('Ospiti', +p.ospiti); set('Colazione €', +p.colazione || 0); set('Canc. gratuita (gg prima)', +p.cancGiorni || 1); set('Esperienze', p.esperienze || ''); set('Totale €', +p.totale); set('Acconto €', +p.acconto);
    set('Nome', p.nome); set('Cognome', p.cognome); set('Email', p.email); set('Telefono', p.telefono);
    set('Lingua', p.lingua); set('Note', p.note); set('id alloggio', p.alloggio);
    const paypal = p.pagamento === 'paypal';
    const carta = p.pagamento === 'carta';
    const pagaOra = p.pagaOra === 'si'; // paga subito sul sito (PayPal o carta con Stripe)
    const nomeMetodo = paypal ? 'PayPal' : carta ? 'Carta (Stripe)' : 'Revolut';
    set('Pagamento', nomeMetodo);
    sh.appendRow(riga);
    sh.getRange(sh.getLastRow(), C['Arrivo'], 1, 2).setNumberFormat('@').setValues([[p.arrivo, p.partenza]]);

    invia({
      to: DESTINATARIO, replyTo: p.email,
      subject: 'Nuova richiesta di prenotazione ' + id + ': ' + p.nomeAlloggio + ', ' + it(p.arrivo) + ' → ' + it(p.partenza),
      body: [
        'Nuova richiesta dal sito (le date restano bloccate fino a ' + Utilities.formatDate(blocco, 'Europe/Rome', 'dd/MM HH:mm') + ').',
        '',
        'Alloggio: ' + p.nomeAlloggio,
        'Date: ' + it(p.arrivo) + ' → ' + it(p.partenza) + ' (' + p.notti + ' notti), ' + p.ospiti + ' ospiti',
        'Colazione: ' + (+p.colazione ? 'sì (' + p.colazione + ' € inclusi nel totale)' : 'no'),
        'Esperienze: ' + (p.esperienze || '—'),
        (+p.extraRichiesta ? 'Esperienze da confermare (non nel totale): ' + p.extraRichiesta + ' €' : ''),
        'Totale: ' + p.totale + ' € (prezzo diretto, -10%)  ·  Acconto da chiedere: ' + p.acconto + ' €',
        'Pagamento preferito: ' + (paypal ? 'PayPal' : 'carta / Revolut'),
        'Cancellazione gratuita fino a ' + p.cancGiorni + (p.cancGiorni == 1 ? ' giorno' : ' giorni') + ' prima dell\'arrivo.',
        '',
        'Ospite: ' + p.nome + ' ' + p.cognome + ' (lingua: ' + p.lingua.toUpperCase() + ')',
        'Email: ' + p.email + '  ·  Telefono: ' + (p.telefono || '—'),
        'Note: ' + (p.note || '—'),
        '',
        (pagaOra ? 'L\'ospite sta pagando l\'acconto (' + nomeMetodo + ') direttamente sul sito: se il pagamento va a buon fine la prenotazione si conferma da sola e ti arriva un\'altra email. Se entro qualche ora non arriva, segui i passi qui sotto.\n' : '') + 'Cosa fare:',
        (paypal
          ? '1. App PayPal Business → Richiedi pagamento (o Fattura) → ' + p.acconto + ' € a ' + p.email + ' (descrizione: ' + id + '), poi copia il link.'
          : '1. App Revolut → conto Pro → Richiedi pagamento / Link di pagamento → ' + p.acconto + ' € (descrizione: ' + id + ').'),
        '2. Nel foglio "Prenotazioni Li Guira" seleziona la riga ' + id + ' → menu Li Guira → Invia link di pagamento.',
        '3. Quando ' + (paypal ? 'PayPal' : 'Revolut') + ' ti avvisa del pagamento → menu Li Guira → Conferma (pagato).',
        '',
        'Se non puoi accettarla: menu Li Guira → Annulla (libera le date).'
      ].join('\n')
    });
    if (!pagaOra) mailOspite(p.email, p.lingua, 'ricevuta', { id: id, alloggio: p.nomeAlloggio, arrivo: p.arrivo, partenza: p.partenza, totale: p.totale, acconto: p.acconto, nome: p.nome, colazione: +p.colazione, canc: +p.cancGiorni, esperienze: p.esperienze || '', pagamento: paypal ? 'PayPal' : 'Revolut' });
    return out({ ok: true, id: id });
  } finally {
    lock.releaseLock();
  }
}

// ---------- Menu nel foglio ----------

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Li Guira')
    .addItem('Invia link di pagamento', 'menuLink')
    .addItem('Conferma (pagato)', 'menuConferma')
    .addItem('Annulla', 'menuAnnulla')
    .addToUi();
}

// Pagamento completato sul sito (PayPal o Stripe): conferma la riga e manda le email (una volta sola).
function pagato(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = foglio(), v = sh.getDataRange().getValues();
    const i = v.findIndex((row, k) => k > 0 && row[C['ID'] - 1] === p.id);
    if (i < 1) return out({ ok: false, errore: 'non trovata' });
    const r = leggi(v[i], i + 1);
    if (r.stato === 'confermata') return out({ ok: true, gia: true });
    if (r.stato === 'annullata') {
      invia({ to: DESTINATARIO, subject: 'ATTENZIONE ' + r.id + ': pagata una prenotazione annullata',
        body: 'La riga ' + r.id + ' era annullata ma l\'ospite ' + r.nome + ' (' + r.email + ') ha pagato ' + p.importo + ' € (' + p.riferimento + ').\nControlla la disponibilità: se le date sono libere rimetti la riga in attesa e confermala dal menu, altrimenti rimborsa dall\'app (PayPal o Stripe).' });
      return out({ ok: true, annullata: true });
    }
    sh.getRange(r.n, C['Stato']).setValue('confermata');
    sh.getRange(r.n, C['Blocco fino al']).setValue('');
    sh.getRange(r.n, C['Link pagamento']).setValue(p.riferimento + ' · ' + p.importo + ' €');
    sh.getRange(r.n, C['Pagamento']).setValue(p.metodo || 'PayPal');
    mailOspite(r.email, r.lingua, 'confermata', r);
    invia({ to: DESTINATARIO, replyTo: r.email,
      subject: 'Pagata e confermata ' + r.id + ': ' + r.nomeAlloggio + ', ' + it(r.arrivo) + ' → ' + it(r.partenza),
      body: 'L\'ospite ' + r.nome + ' (' + r.email + ') ha pagato l\'acconto di ' + p.importo + ' € sul sito (' + p.riferimento + ').\n\n' +
            'La prenotazione è confermata nel foglio e l\'ospite ha ricevuto la conferma. Non devi fare nulla.' });
    return out({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function menuLink() {
  const r = rigaSelezionata(); if (!r) return;
  const ui = SpreadsheetApp.getUi();
  const risp = ui.prompt('Link di pagamento per ' + r.id, 'Incolla il link ' + r.pagamento + ' (acconto ' + r.acconto + ' €):', ui.ButtonSet.OK_CANCEL);
  if (risp.getSelectedButton() !== ui.Button.OK) return;
  const link = risp.getResponseText().trim();
  if (!/^https:\/\/\S+$/.test(link)) { ui.alert('Il link deve iniziare con https://'); return; }
  const sh = foglio();
  sh.getRange(r.n, C['Link pagamento']).setValue(link);
  sh.getRange(r.n, C['Stato']).setValue('link inviato');
  sh.getRange(r.n, C['Blocco fino al']).setValue(new Date(Date.now() + 48 * 3600e3));
  mailOspite(r.email, r.lingua, 'link', Object.assign({}, r, { link: link }));
  ui.alert('Link inviato a ' + r.email + '. Le date restano bloccate per 48 ore.');
}

function menuConferma() {
  const r = rigaSelezionata(); if (!r) return;
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Confermi ' + r.id + ' (' + r.nome + ', ' + it(r.arrivo) + ')? L\'ospite riceverà la conferma.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  const sh = foglio();
  sh.getRange(r.n, C['Stato']).setValue('confermata');
  sh.getRange(r.n, C['Blocco fino al']).setValue('');
  mailOspite(r.email, r.lingua, 'confermata', r);
  ui.alert('Prenotazione confermata e conferma inviata a ' + r.email + '.');
}

function menuAnnulla() {
  const r = rigaSelezionata(); if (!r) return;
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Annulli ' + r.id + '? Le date tornano libere. (Nessuna email all\'ospite: scrivigli tu.)', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  foglio().getRange(r.n, C['Stato']).setValue('annullata');
}

// ---------- Utilità ----------

function foglio() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(FOGLIO);
  if (!sh) { sh = ss.insertSheet(FOGLIO); sh.appendRow(COL); sh.setFrozenRows(1); }
  // Aggiunge da solo le intestazioni delle colonne nuove (es. "Pagamento").
  if (sh.getLastColumn() < COL.length) sh.getRange(1, 1, 1, COL.length).setValues([COL]);
  return sh;
}

function leggi(row, n) {
  const g = k => row[C[k] - 1];
  const d = v => v instanceof Date ? Utilities.formatDate(v, 'Europe/Rome', 'yyyy-MM-dd') : String(v);
  return { n: n, id: g('ID'), stato: String(g('Stato')), blocco: g('Blocco fino al'), alloggio: g('id alloggio'),
           nomeAlloggio: g('Alloggio'), arrivo: d(g('Arrivo')), partenza: d(g('Partenza')), totale: g('Totale €'),
           acconto: g('Acconto €'), colazione: +g('Colazione €') || 0, canc: +g('Canc. gratuita (gg prima)') || 1, esperienze: g('Esperienze') || '', nome: g('Nome'), email: g('Email'), lingua: g('Lingua') || 'it', link: g('Link pagamento'), pagamento: g('Pagamento') === 'PayPal' ? 'PayPal' : 'Revolut' };
}

// Prenotazioni che occupano le date: confermate, oppure in attesa/link inviato e non ancora scadute.
function attive() {
  const sh = foglio(), v = sh.getDataRange().getValues(), now = Date.now();
  return v.slice(1).map((row, i) => leggi(row, i + 2)).filter(r =>
    r.stato === 'confermata' ||
    ((r.stato === 'in attesa' || r.stato === 'link inviato') && r.blocco instanceof Date && r.blocco.getTime() > now));
}

function rigaSelezionata() {
  const sh = SpreadsheetApp.getActiveSheet(), n = sh.getActiveRange().getRow();
  if (sh.getName() !== FOGLIO || n < 2) { SpreadsheetApp.getUi().alert('Seleziona una riga del foglio "' + FOGLIO + '".'); return null; }
  return leggi(sh.getRange(n, 1, 1, COL.length).getValues()[0], n);
}

// Invia da info@liguira.it se Gmail ha l'alias configurato, altrimenti dall'account Google (con risposta a info@).
function invia(m) {
  let alias = [];
  try { alias = GmailApp.getAliases(); } catch (e) {}
  if (alias.indexOf(MITTENTE) >= 0) {
    GmailApp.sendEmail(m.to, m.subject, m.body, { from: MITTENTE, name: m.name || 'Li Guira', replyTo: m.replyTo });
  } else {
    MailApp.sendEmail(m);
  }
}

function it(s) { const p = String(s).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

const TESTI = {
  it: {
    ricevuta: ['Abbiamo ricevuto la tua richiesta {id}',
      'Ciao {nome},\n\ngrazie! Abbiamo ricevuto la tua richiesta per {alloggio}, dal {arrivo} al {partenza}.\nTotale: {totale} €{colTxt}.\n{cancTxt}{espTxt}\n\nEntro 24 ore ti mandiamo un link di pagamento sicuro ({pagamento}) per l\'acconto di {acconto} €: con il pagamento la prenotazione è confermata.\n\nA presto,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    link: ['Link di pagamento per la tua prenotazione {id}',
      'Ciao {nome},\n\necco il link per pagare l\'acconto di {acconto} € per {alloggio}, dal {arrivo} al {partenza}:\n\n{link}\n\n{comePagare} Teniamo le date per te per 48 ore.\n\nA presto,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    confermata: ['Prenotazione confermata {id}',
      'Ciao {nome},\n\nabbiamo ricevuto il pagamento: la tua prenotazione per {alloggio}, dal {arrivo} al {partenza}, è confermata.\nCheck-in dalle 15:00, check-out entro le 10:00. Il saldo e la tassa di soggiorno si pagano in struttura.\n{cancTxt}{espTxt}\n\nTi aspettiamo!\nLi Guira · Contrada Cannavali, 84075 Stio (SA)\nWhatsApp +39 320 146 4485'],
  },
  en: {
    ricevuta: ['We received your request {id}',
      'Hi {nome},\n\nthank you! We received your request for {alloggio}, from {arrivo} to {partenza}.\nTotal: €{totale}{colTxt}.\n{cancTxt}{espTxt}\n\nWithin 24 hours we will send you a secure payment link ({pagamento}) for the €{acconto} deposit: once paid, your booking is confirmed.\n\nSee you soon,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    link: ['Payment link for your booking {id}',
      'Hi {nome},\n\nhere is the link to pay the €{acconto} deposit for {alloggio}, from {arrivo} to {partenza}:\n\n{link}\n\n{comePagare} We hold the dates for you for 48 hours.\n\nSee you soon,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    confermata: ['Booking confirmed {id}',
      'Hi {nome},\n\nwe received your payment: your booking for {alloggio}, from {arrivo} to {partenza}, is confirmed.\nCheck-in from 3 pm, check-out by 10 am. The balance and the tourist tax are paid on site.\n{cancTxt}{espTxt}\n\nWe look forward to welcoming you!\nLi Guira · Contrada Cannavali, 84075 Stio (SA), Italy\nWhatsApp +39 320 146 4485'],
  },
  de: {
    ricevuta: ['Wir haben Ihre Anfrage {id} erhalten',
      'Hallo {nome},\n\nvielen Dank! Wir haben Ihre Anfrage für {alloggio} vom {arrivo} bis {partenza} erhalten.\nGesamtpreis: {totale} €{colTxt}.\n{cancTxt}{espTxt}\n\nInnerhalb von 24 Stunden senden wir Ihnen einen sicheren Zahlungslink ({pagamento}) für die Anzahlung von {acconto} €. Mit der Zahlung ist Ihre Buchung bestätigt.\n\nBis bald,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    link: ['Zahlungslink für Ihre Buchung {id}',
      'Hallo {nome},\n\nhier ist der Link für die Anzahlung von {acconto} € für {alloggio} vom {arrivo} bis {partenza}:\n\n{link}\n\n{comePagare} Wir halten die Daten 48 Stunden für Sie frei.\n\nBis bald,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    confermata: ['Buchung bestätigt {id}',
      'Hallo {nome},\n\nwir haben Ihre Zahlung erhalten: Ihre Buchung für {alloggio} vom {arrivo} bis {partenza} ist bestätigt.\nCheck-in ab 15 Uhr, Check-out bis 10 Uhr. Restbetrag und Kurtaxe zahlen Sie vor Ort.\n{cancTxt}{espTxt}\n\nWir freuen uns auf Sie!\nLi Guira · Contrada Cannavali, 84075 Stio (SA), Italien\nWhatsApp +39 320 146 4485'],
  },
};

const EXTRA = {
  it: { paypal: 'Puoi pagare con il tuo conto PayPal o con carta, anche senza conto.', revolut: 'Puoi pagare con carta o Revolut Pay.', esp: 'Esperienze', col: ' (colazione inclusa, {colazione} €)', canc: n => 'Cancellazione gratuita fino a ' + (n == 1 ? '1 giorno' : n + ' giorni') + ' prima dell\'arrivo: in quel caso ti restituiamo l\'acconto. Dopo, l\'acconto non è rimborsabile.' },
  en: { paypal: 'You can pay with your PayPal account or by card, even without an account.', revolut: 'You can pay by card or Revolut Pay.', esp: 'Experiences', col: ' (breakfast included, €{colazione})', canc: n => 'Free cancellation up to ' + (n == 1 ? '1 day' : n + ' days') + ' before arrival, with the deposit refunded. After that, the deposit is non-refundable.' },
  de: { paypal: 'Sie können mit Ihrem PayPal-Konto oder per Karte zahlen, auch ohne Konto.', revolut: 'Sie können per Karte oder Revolut Pay zahlen.', esp: 'Erlebnisse', col: ' (inkl. Frühstück, {colazione} €)', canc: n => 'Kostenlose Stornierung bis ' + (n == 1 ? '1 Tag' : n + ' Tage') + ' vor Anreise, mit Rückerstattung der Anzahlung. Danach ist die Anzahlung nicht erstattbar.' },
};

function mailOspite(email, lingua, tipo, d) {
  const T = (TESTI[lingua] || TESTI.it)[tipo], X = EXTRA[lingua] || EXTRA.it;
  const dati = Object.assign({}, d, { alloggio: d.alloggio && d.nomeAlloggio ? d.nomeAlloggio : d.alloggio, arrivo: it(d.arrivo), partenza: it(d.partenza),
    colTxt: d.colazione ? X.col.replace('{colazione}', d.colazione) : '', comePagare: d.pagamento === 'PayPal' ? X.paypal : X.revolut, cancTxt: X.canc(d.canc || 1), espTxt: d.esperienze ? '\n\n' + X.esp + ': ' + d.esperienze : '' });
  const f = s => s.replace(/\{(\w+)\}/g, (_, k) => dati[k] != null ? dati[k] : '');
  invia({ to: email, replyTo: DESTINATARIO, name: 'Li Guira', subject: f(T[0]), body: f(T[1]) });
}
