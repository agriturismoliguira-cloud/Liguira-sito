/**
 * Li Guira — Prenotazioni dal sito (carta con Stripe, PayPal, "paga entro 24 ore" con link automatico, oppure bonifico entro 48 ore) + calendario dei portali.
 *
 * Schede del file:
 *   Prenotazioni  richieste dal sito (una riga ciascuna). Colonna "Azione": Invia link / Conferma / Annulla, anche dal telefono.
 *   Portali       prenotazioni di Booking, Airbnb e Agriturismo.it, lette ogni 15 minuti dai loro calendari (iCal). Nome, Importo e Note li puoi scrivere tu.
 *   Calendario    alloggi × giorni, colorato per stato e provenienza.
 *   Riepilogo     incassi per mese e prossimi arrivi.
 *   Impostazioni  link iCal di Booking, Airbnb e Agriturismo.it per ogni alloggio, periodo del calendario.
 * Prima volta: menu Li Guira → "Configura (prima volta)" e autorizza.
 *
 * Come funziona:
 *   1. L'ospite sceglie date e alloggio su liguira.it e invia la richiesta.
 *      Qui arriva una riga "in attesa" e le date restano bloccate per 24 ore.
 *      Con "Prenota ora, paga entro 24 ore" l'ospite riceve subito via email il link per pagare con carta:
 *      se paga, la prenotazione si conferma da sola. Se no, alla scadenza le date tornano libere.
 *      Con "Bonifico" l'ospite riceve IBAN e causale e le date restano bloccate 48 ore (promemoria automatico dopo 24).
 *      Quando vedi il bonifico sul conto: colonna Azione → "Conferma". Se non arriva, alla scadenza le date tornano libere.
 *   2. (Solo se il link automatico non è partito) dall'app Revolut (conto Pro) crei un link di pagamento per l'acconto.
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
             'Colazione €', 'Canc. gratuita (gg prima)', 'Esperienze', 'Totale €', 'Acconto €', 'Nome', 'Cognome', 'Email', 'Telefono', 'Lingua', 'Note', 'Link pagamento', 'id alloggio', 'Pagamento', 'Azione'];
const C = Object.fromEntries(COL.map((c, i) => [c, i + 1]));
// Bonifico: conto su cui l'ospite versa l'acconto (entro 48 ore, causale = codice prenotazione).
const IBAN = 'IT28A0366901600427093032245';
const INTESTATARIO = 'Emma Cioffi';
const COLLEGATI = { quercia: ['nido', 'ulivo'], nido: ['quercia'], ulivo: ['quercia'] };

// ---------- Web app: chiamata solo dal sito (Cloudflare) ----------

function doGet(e) {
  if (!e || e.parameter.token !== TOKEN) return out({ errore: 'non autorizzato' });
  const sito = attive().map(r => ({ id: r.id, alloggio: r.alloggio, arrivo: r.arrivo, partenza: r.partenza, fonte: 'sito' }));
  return out({ occupati: sito.concat(portaliAttivi()) });
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.token !== TOKEN || !['richiesta', 'pagato', 'linkauto', 'email'].includes(p.azione)) return out({ ok: false, errore: 'non autorizzato' });
  if (p.azione === 'pagato') return pagato(p);
  if (p.azione === 'email') return emailOspite(p);
  if (p.azione === 'linkauto') return linkAuto(p);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // Ricontrollo sotto blocco: due ospiti non possono prendere le stesse date nello stesso momento.
    const coinvolti = [p.alloggio].concat(COLLEGATI[p.alloggio] || []);
    const conflitto = attive().concat(portaliAttivi()).some(r => coinvolti.includes(r.alloggio) && p.arrivo < r.partenza && r.arrivo < p.partenza);
    if (conflitto) return out({ ok: false, errore: 'occupato' });

    const sh = foglio();
    const id = 'LG' + Utilities.formatDate(new Date(), 'Europe/Rome', 'yyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000);
    const bonifico = p.pagamento === 'bonifico';
    const blocco = new Date(Date.now() + (bonifico ? 48 : 24) * 3600e3);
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
    const auto = p.auto === 'si';       // paga entro 24 ore: il link con carta parte in automatico
    const nomeMetodo = paypal ? 'PayPal' : carta ? 'Carta (Stripe)' : auto ? 'Carta (link)' : bonifico ? 'Bonifico' : 'Revolut';
    set('Pagamento', nomeMetodo);
    sh.appendRow(riga);
    try { registraServizi(id, p); } catch (err) { console.error('registraServizi: ' + err); }
    sh.getRange(sh.getLastRow(), C['Arrivo'], 1, 2).setNumberFormat('@').setValues([[p.arrivo, p.partenza]]);
    registraOspite({ nome: p.nome, cognome: p.cognome, telefono: p.telefono, email: p.email, lingua: p.lingua, alloggio: p.nomeAlloggio,
                     soggiorno: it(p.arrivo) + '→' + it(p.partenza), provenienza: 'sito', novita: p.novita, fonte: 'Prenotazione ' + id });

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
        'Pagamento preferito: ' + (paypal ? 'PayPal' : auto ? 'paga entro 24 ore (link carta automatico)' : bonifico ? 'BONIFICO entro 48 ore (causale ' + id + ')' : 'carta / Revolut'),
        'Cancellazione gratuita fino a ' + p.cancGiorni + (p.cancGiorni == 1 ? ' giorno' : ' giorni') + ' prima dell\'arrivo.',
        '',
        'Ospite: ' + p.nome + ' ' + p.cognome + ' (lingua: ' + p.lingua.toUpperCase() + ')',
        'Email: ' + p.email + '  ·  Telefono: ' + (p.telefono || '—'),
        'Note: ' + (p.note || '—'),
        '',
        (bonifico ? 'L\'ospite ha ricevuto IBAN e causale (' + id + ') per il bonifico di ' + p.acconto + ' €. Dopo 24 ore, se non è confermata, gli arriva un promemoria automatico.\nQuando vedi il bonifico sul conto: nel foglio, colonna Azione della riga ' + id + ' → "Conferma" (l\'ospite riceve la conferma). Se non arriva entro 48 ore le date tornano libere da sole.\n\n' : '') +
        (auto ? 'L\'ospite ha ricevuto in automatico il link per pagare l\'acconto con carta. Se paga entro 24 ore la prenotazione si conferma da sola e ti arriva un\'altra email; altrimenti le date tornano libere. Non devi fare nulla.\n' : '') +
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
    if (bonifico) mailOspite(p.email, p.lingua, 'bonifico', { id: id, alloggio: p.nomeAlloggio, arrivo: p.arrivo, partenza: p.partenza, totale: p.totale, acconto: p.acconto, nome: p.nome, colazione: +p.colazione, canc: +p.cancGiorni, esperienze: p.esperienze || '', scadenza: Utilities.formatDate(blocco, 'Europe/Rome', 'dd/MM/yyyy HH:mm') });
    else if (!pagaOra && !auto) mailOspite(p.email, p.lingua, 'ricevuta', { id: id, alloggio: p.nomeAlloggio, arrivo: p.arrivo, partenza: p.partenza, totale: p.totale, acconto: p.acconto, nome: p.nome, colazione: +p.colazione, canc: +p.cancGiorni, esperienze: p.esperienze || '', pagamento: paypal ? 'PayPal' : 'Revolut' });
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
    .addSeparator()
    .addItem('Aggiorna calendario e riepilogo', 'aggiornaTutto')
    .addItem('Configura (prima volta)', 'setup')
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
    statoServizi(r.id, 'prenotato');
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

// Il sito ha creato il link di pagamento con carta: lo mandiamo subito all'ospite (date bloccate 24 ore).
function linkAuto(p) {
  const sh = foglio(), v = sh.getDataRange().getValues();
  const i = v.findIndex((row, k) => k > 0 && row[C['ID'] - 1] === p.id);
  if (i < 1 || !/^https:\/\/\S+$/.test(p.link || '')) return out({ ok: false, errore: 'non trovata' });
  const r = leggi(v[i], i + 1);
  sh.getRange(r.n, C['Link pagamento']).setValue(p.link);
  sh.getRange(r.n, C['Stato']).setValue('link inviato');
  mailOspite(r.email, r.lingua, 'link', Object.assign({}, r, { link: p.link, pagamento: 'Carta', ore: 24 }));
  return out({ ok: true });
}

function menuLink() {
  const r = rigaSelezionata(); if (!r) return;
  const ui = SpreadsheetApp.getUi();
  const risp = ui.prompt('Link di pagamento per ' + r.id, 'Incolla il link ' + r.pagamento + ' (acconto ' + r.acconto + ' €):', ui.ButtonSet.OK_CANCEL);
  if (risp.getSelectedButton() !== ui.Button.OK) return;
  const link = risp.getResponseText().trim();
  if (!/^https:\/\/\S+$/.test(link)) { ui.alert('Il link deve iniziare con https://'); return; }
  inviaLink(r, link);
  ui.alert('Link inviato a ' + r.email + '. Le date restano bloccate per 48 ore.');
  aggiornaVista();
}

function menuConferma() {
  const r = rigaSelezionata(); if (!r) return;
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Confermi ' + r.id + ' (' + r.nome + ', ' + it(r.arrivo) + ')? L\'ospite riceverà la conferma.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  conferma(r);
  ui.alert('Prenotazione confermata e conferma inviata a ' + r.email + '.');
  aggiornaVista();
}

function menuAnnulla() {
  const r = rigaSelezionata(); if (!r) return;
  const ui = SpreadsheetApp.getUi();
  if (ui.alert('Annulli ' + r.id + '? Le date tornano libere. (Nessuna email all\'ospite: scrivigli tu.)', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  annulla(r);
  aggiornaVista();
}

// Azioni sulle righe (usate dal menu e dalla colonna "Azione").
function inviaLink(r, link) {
  const sh = foglio();
  sh.getRange(r.n, C['Link pagamento']).setValue(link);
  sh.getRange(r.n, C['Stato']).setValue('link inviato');
  sh.getRange(r.n, C['Blocco fino al']).setValue(new Date(Date.now() + 48 * 3600e3));
  mailOspite(r.email, r.lingua, 'link', Object.assign({}, r, { link: link, ore: 48 }));
}
function conferma(r) {
  const sh = foglio();
  sh.getRange(r.n, C['Stato']).setValue('confermata');
  sh.getRange(r.n, C['Blocco fino al']).setValue('');
  statoServizi(r.id, 'prenotato');
  mailOspite(r.email, r.lingua, 'confermata', r);
}
function annulla(r) { foglio().getRange(r.n, C['Stato']).setValue('annullata'); statoServizi(r.id, 'annullato'); }

// Colonna "Azione": scegli dal menu a tendina (funziona anche dall'app Fogli sul telefono).
function onEditAzione(e) {
  const cella = e && e.range; if (!cella) return;
  const sh = cella.getSheet();
  if (sh.getName() !== FOGLIO || cella.getColumn() !== C['Azione'] || cella.getRow() < 2 || cella.getNumRows() > 1) return;
  const azione = String(e.value || '');
  if (!['Invia link', 'Conferma', 'Annulla'].includes(azione)) return;
  const r = leggi(sh.getRange(cella.getRow(), 1, 1, COL.length).getValues()[0], cella.getRow());
  const ora = Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM HH:mm');
  let esito;
  try {
    if (azione === 'Invia link') {
      const link = String(r.link || '').trim();
      if (!/^https:\/\/\S+$/.test(link)) esito = '⚠ prima incolla il link nella colonna "Link pagamento"';
      else { inviaLink(r, link); esito = '✓ link inviato ' + ora; }
    } else if (azione === 'Conferma') {
      if (r.stato === 'confermata') esito = '✓ era già confermata';
      else { conferma(r); esito = '✓ confermata ' + ora + ', email inviata'; }
    } else { annulla(r); esito = '✓ annullata ' + ora; }
  } catch (err) { esito = '⚠ ' + err.message; }
  cella.setValue(esito);
  aggiornaVista();
}

// Bonifici non ancora confermati dopo 24 ore: un promemoria all'ospite (una volta sola).
function promemoriaBonifici() {
  const v = foglio().getDataRange().getValues(), adesso = Date.now(), prop = PropertiesService.getScriptProperties();
  v.slice(1).forEach((row, i) => {
    const r = leggi(row, i + 2), ricevuta = row[C['Ricevuta il'] - 1];
    if (r.metodo !== 'Bonifico' || r.stato !== 'in attesa' || !(r.blocco instanceof Date) || r.blocco.getTime() <= adesso) return;
    if (!(ricevuta instanceof Date) || adesso - ricevuta.getTime() < 24 * 3600e3 || prop.getProperty('prom_' + r.id)) return;
    mailOspite(r.email, r.lingua, 'promemoria', Object.assign({}, r, { scadenza: Utilities.formatDate(r.blocco, 'Europe/Rome', 'dd/MM/yyyy HH:mm') }));
    prop.setProperty('prom_' + r.id, '1');
  });
}

// ---------- Configurazione (una volta) ----------
const TAB = { portali: 'Portali', cal: 'Calendario', riep: 'Riepilogo', imp: 'Impostazioni' };
const UNITA = [['fienile', 'Il Fienile'], ['nido', 'Il Nido'], ['gardenia', 'La Gardenia'], ['casale', 'Il Casale'], ['ulivo', "L'Ulivo"], ['quercia', 'La Quercia']];
const COL_P = ['Fonte', 'Alloggio', 'Arrivo', 'Partenza', 'Notti', 'Descrizione', 'Codice', 'Aggiornato', 'id alloggio', 'Nome', 'Importo €', 'Note'];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = foglio();
  // Impostazioni
  let imp = ss.getSheetByName(TAB.imp);
  if (!imp) {
    imp = ss.insertSheet(TAB.imp);
    imp.getRange(1, 1, 1, 5).setValues([['Alloggio', 'id', 'Link iCal di Booking (esporta calendario)', 'Link iCal di Airbnb (esporta calendario)', 'Link iCal di Agriturismo.it (Calendario → Esporta)']]).setFontWeight('bold');
    imp.getRange(2, 1, UNITA.length, 2).setValues(UNITA.map(u => [u[1], u[0]]));
    imp.getRange(9, 1, 2, 2).setNumberFormat('@').setValues([['Calendario dal', '2027-04-01'], ['Calendario al', '2027-11-10']]);
    imp.getRange(12, 1).setValue('Incolla nelle colonne C, D ed E i link "esporta calendario" di Booking, Airbnb e Agriturismo.it. Lascia vuoto se l\'alloggio non è su quel portale.');
    imp.setColumnWidth(1, 130); imp.setColumnWidths(3, 3, 380);
  }
  if (!imp.getRange(1, 5).getValue()) imp.getRange(1, 5).setValue('Link iCal di Agriturismo.it (Calendario → Esporta)').setFontWeight('bold');
  tab(TAB.portali, COL_P);
  // Colori automatici delle righe secondo lo stato
  const area = sh.getRange('A2:' + colonna(COL.length) + '2000');
  const regola = (f, sfondo, testo) => { const b = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(f).setBackground(sfondo).setRanges([area]); if (testo) b.setFontColor(testo); return b.build(); };
  sh.setConditionalFormatRules([
    regola('=$C2="confermata"', '#d9ead3'),
    regola('=OR($C2="in attesa",$C2="link inviato")', '#fff2cc'),
    regola('=$C2="annullata"', '#eeeeee', '#999999'),
  ]);
  // Colonna Azione con menu a tendina
  sh.getRange(2, C['Azione'], 1999, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['Invia link', 'Conferma', 'Annulla'], true).setAllowInvalid(true).build());
  sh.setFrozenRows(1);
  // Attivatori: aggiornamento ogni 15 minuti e colonna Azione
  ScriptApp.getProjectTriggers().filter(t => ['aggiornaTutto', 'onEditAzione'].includes(t.getHandlerFunction())).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('aggiornaTutto').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('onEditAzione').forSpreadsheet(ss).onEdit().create();
  aggiornaTutto();
  SpreadsheetApp.getUi().alert('Fatto. Ora incolla i link iCal di Booking, Airbnb e Agriturismo.it nella scheda "Impostazioni": calendario e riepilogo si aggiornano ogni 15 minuti.');
}

function tab(nome, intestazioni) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); if (intestazioni) { sh.getRange(1, 1, 1, intestazioni.length).setValues([intestazioni]).setFontWeight('bold'); sh.setFrozenRows(1); } }
  return sh;
}
function colonna(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
const ymd = d => Utilities.formatDate(d, 'Europe/Rome', 'yyyy-MM-dd');
const testoData = v => v instanceof Date ? ymd(v) : String(v || '').trim();

// ---------- Portali (Booking, Airbnb) ----------
function aggiornaTutto() {
  try { aggiornaPortali(); } catch (e) { console.error('portali', e); }
  try { promemoriaBonifici(); } catch (e) { console.error('promemoria', e); }
  aggiornaVista();
}
function aggiornaVista() {
  try { aggiornaCalendario(); } catch (e) { console.error('calendario', e); }
  try { aggiornaRiepilogo(); } catch (e) { console.error('riepilogo', e); }
}

function leggiIcal(testo) {
  const righe = testo.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '').split(/\r?\n/);
  const out = []; let ev = null;
  righe.forEach(l => {
    if (l === 'BEGIN:VEVENT') ev = {};
    else if (l === 'END:VEVENT') { if (ev && ev.arrivo && ev.partenza) out.push(ev); ev = null; }
    else if (ev) {
      const i = l.indexOf(':'); if (i < 0) return;
      const k = l.slice(0, i).split(';')[0], v = l.slice(i + 1);
      const data = x => (x.match(/(\d{4})(\d{2})(\d{2})/) || []).slice(1).join('-');
      if (k === 'DTSTART') ev.arrivo = data(v);
      if (k === 'DTEND') ev.partenza = data(v);
      if (k === 'UID') ev.uid = v;
      if (k === 'SUMMARY') ev.titolo = v.replace(/\\,/g, ',');
      if (k === 'DESCRIPTION') ev.descr = v.replace(/\\n/g, ' ').replace(/\\,/g, ',');
    }
  });
  return out;
}

function aggiornaPortali() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), imp = ss.getSheetByName(TAB.imp); if (!imp) return;
  const conf = imp.getRange(2, 1, UNITA.length, 5).getValues();
  const sh = tab(TAB.portali, COL_P), oggi = ymd(new Date()), adesso = Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM HH:mm');
  const vecchi = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, COL_P.length).getValues().map(r => r.map(testoData)) : [];
  const manuali = {}; vecchi.forEach(r => { manuali[r[6]] = r.slice(9, 12); });
  const nuove = [], viste = {};
  conf.forEach(([nome, id, urlB, urlA, urlT]) => {
    [['Booking', urlB], ['Airbnb', urlA], ['Agriturismo.it', urlT]].forEach(([fonte, url]) => {
      url = String(url || '').trim(); if (!/^https:\/\//.test(url)) return;
      let eventi;
      try {
        const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
        if (r.getResponseCode() !== 200) throw new Error('HTTP ' + r.getResponseCode());
        eventi = leggiIcal(r.getContentText());
      } catch (e) { // portale irraggiungibile: teniamo le righe che avevamo
        console.error(fonte + ' ' + nome, e);
        vecchi.filter(v => v[0] === fonte && v[8] === id).forEach(v => { nuove.push(v); viste[v[6]] = 1; });
        return;
      }
      eventi.forEach(ev => {
        // Airbnb esporta anche le date bloccate da altri calendari: teniamo solo le prenotazioni vere.
        if (fonte === 'Airbnb' && !/reserved/i.test(ev.titolo || '')) return;
        const notti = Math.round((Date.parse(ev.partenza) - Date.parse(ev.arrivo)) / 864e5);
        const codice = fonte + ':' + id + ':' + (ev.uid || ev.arrivo);
        const hm = ((ev.descr || '').match(/HM[A-Z0-9]{6,}/) || [])[0];
        const descr = notti > 30 ? 'chiusura' : fonte === 'Airbnb' ? 'prenotazione' + (hm ? ' ' + hm : '') : (ev.titolo || '');
        viste[codice] = 1;
        nuove.push([fonte, nome, ev.arrivo, ev.partenza, notti, descr, codice, adesso, id].concat(manuali[codice] || ['', '', '']));
      });
    });
  });
  // Agriturismo.it può riesportare le date che gli mandiamo noi: scartiamo i doppioni esatti.
  const altre = {};
  nuove.filter(r => r[0] !== 'Agriturismo.it').forEach(r => altre[r[8] + r[2] + r[3]] = 1);
  attive().forEach(r => altre[r.alloggio + r.arrivo + r.partenza] = 1);
  for (let i = nuove.length - 1; i >= 0; i--) if (nuove[i][0] === 'Agriturismo.it' && altre[nuove[i][8] + nuove[i][2] + nuove[i][3]]) nuove.splice(i, 1);
  // Teniamo lo storico: i soggiorni passati che i portali non esportano più restano nel foglio.
  vecchi.forEach(v => { if (!viste[v[6]] && v[3] < oggi) nuove.push(v); });
  nuove.sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, COL_P.length).clearContent();
  if (nuove.length) {
    const area = sh.getRange(2, 1, nuove.length, COL_P.length);
    sh.getRange(2, 3, nuove.length, 2).setNumberFormat('@');
    area.setValues(nuove);
  }
}

// Date occupate dai portali (per il sito e per il controllo delle sovrapposizioni).
function portaliAttivi() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.portali);
  if (!sh || sh.getLastRow() < 2) return [];
  const oggi = ymd(new Date());
  return sh.getRange(2, 1, sh.getLastRow() - 1, COL_P.length).getValues().map(r => r.map(testoData))
    .filter(r => r[8] && r[3] >= oggi)
    .map(r => ({ id: r[6], alloggio: r[8], arrivo: r[2], partenza: r[3], fonte: r[0].toLowerCase().replace('.it', '') }));
}
function righePortali() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB.portali);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, COL_P.length).getValues().map(r => r.map(testoData)).map(r => ({
    fonte: r[0], nomeAlloggio: r[1], arrivo: r[2], partenza: r[3], notti: +r[4] || 0, descr: r[5], alloggio: r[8], nome: r[9], importo: +r[10] || 0 }));
}
function tuttePrenotazioni() {
  const sh = foglio(); if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, COL.length).getValues().map((row, i) => leggi(row, i + 2)).filter(r => r.id);
}

// ---------- Calendario ----------
function aggiornaCalendario() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), imp = ss.getSheetByName(TAB.imp);
  const dal = (imp && testoData(imp.getRange('B9').getValue())) || '2027-04-01';
  const al = (imp && testoData(imp.getRange('B10').getValue())) || '2027-11-10';
  const giorni = [];
  for (let t = Date.parse(dal + 'T12:00:00Z'); t <= Date.parse(al + 'T12:00:00Z') && giorni.length < 400; t += 864e5) giorni.push(new Date(t).toISOString().slice(0, 10));
  const RIGHE = UNITA.filter(u => u[0] !== 'quercia');
  const SETT = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
  const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  const festivo = g => [0, 6].includes(new Date(g + 'T12:00:00Z').getUTCDay());
  const val = RIGHE.map(() => giorni.map(() => ''));
  const bg = RIGHE.map(() => giorni.map(g => festivo(g) ? '#f3f3f3' : '#ffffff'));
  const metti = (id, arrivo, partenza, colore, sigla) => {
    (id === 'quercia' ? ['nido', 'ulivo'] : [id]).forEach(u => {
      const ri = RIGHE.findIndex(r => r[0] === u); if (ri < 0) return;
      giorni.forEach((g, ci) => { if (g >= arrivo && g < partenza) { bg[ri][ci] = colore; if (g === arrivo || ci === 0) val[ri][ci] = sigla; } });
    });
  };
  const adesso = Date.now();
  righePortali().forEach(p => {
    const chiuso = p.descr === 'chiusura';
    const T = { Booking: ['#cfe2f3', 'B'], Airbnb: ['#f4cccc', 'A'], 'Agriturismo.it': ['#d9d2e9', 'T'] }[p.fonte] || ['#cfe2f3', '?'];
    metti(p.alloggio, p.arrivo, p.partenza, chiuso ? '#cccccc' : T[0], chiuso ? 'chiuso' : T[1] + (p.nome ? ' ' + p.nome : ''));
  });
  tuttePrenotazioni().forEach(r => {
    const attesa = (r.stato === 'in attesa' || r.stato === 'link inviato') && r.blocco instanceof Date && r.blocco.getTime() > adesso;
    if (r.stato !== 'confermata' && !attesa) return;
    metti(r.alloggio, r.arrivo, r.partenza, r.stato === 'confermata' ? '#b6d7a8' : '#ffe599',
      String(r.cognome || r.nome || '').slice(0, 8) + (r.alloggio === 'quercia' ? ' (Q)' : ''));
  });
  const sh = tab(TAB.cal);
  sh.clear();
  const G = giorni.length;
  sh.getRange(1, 1, 3, 1).setValues([['Calendario'], [''], ['']]).setFontWeight('bold');
  sh.getRange(1, 2, 3, G).setValues([
    giorni.map((g, i) => (g.slice(8) === '01' || i === 0) ? MESI[+g.slice(5, 7) - 1] : ''),
    giorni.map(g => +g.slice(8)),
    giorni.map(g => SETT[new Date(g + 'T12:00:00Z').getUTCDay()]),
  ]).setHorizontalAlignment('center').setFontSize(8);
  sh.getRange(1, 2, 1, G).setFontWeight('bold').setHorizontalAlignment('left');
  sh.getRange(4, 1, RIGHE.length, 1).setValues(RIGHE.map(r => [r[1]])).setFontWeight('bold');
  sh.getRange(4, 2, RIGHE.length, G).setValues(val).setBackgrounds(bg).setFontSize(7).setBorder(true, true, true, true, true, true, '#e0e0e0', SpreadsheetApp.BorderStyle.SOLID);
  const oggiIdx = giorni.indexOf(ymd(new Date()));
  if (oggiIdx >= 0) sh.getRange(2, 2 + oggiIdx, 2, 1).setFontColor('#cc0000').setFontWeight('bold');
  sh.setColumnWidth(1, 95); sh.setColumnWidths(2, G, 24);
  sh.setFrozenColumns(1); sh.setFrozenRows(3);
  const L = 5 + RIGHE.length;
  const leg = [['#b6d7a8', 'diretta confermata'], ['#ffe599', 'diretta in attesa di pagamento'], ['#cfe2f3', 'Booking (B)'], ['#f4cccc', 'Airbnb (A)'], ['#d9d2e9', 'Agriturismo.it (T)'], ['#cccccc', 'chiuso']];
  sh.getRange(L, 1).setValue('Legenda').setFontWeight('bold');
  leg.forEach((l, i) => { sh.getRange(L + 1 + i, 2).setBackground(l[0]); sh.getRange(L + 1 + i, 3).setValue(l[1]).setFontSize(9); });
  sh.getRange(L + 8, 1).setValue('La Quercia occupa Nido e Ulivo (Q). Aggiornato ' + Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM HH:mm')).setFontSize(9).setFontColor('#666666');
}

// ---------- Riepilogo ----------
function aggiornaRiepilogo() {
  const pren = tuttePrenotazioni(), port = righePortali(), oggi = ymd(new Date());
  const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  const mesi = {};
  const m = k => mesi[k] || (mesi[k] = { n: 0, notti: 0, tot: 0, acc: 0, att: 0, pn: 0, pnotti: 0, pimp: 0 });
  pren.forEach(r => {
    if (!r.arrivo || r.arrivo.length < 7) return;
    const x = m(r.arrivo.slice(0, 7));
    if (r.stato === 'confermata') { x.n++; x.notti += r.notti; x.tot += +r.totale || 0; x.acc += +r.acconto || 0; }
    else if (r.stato === 'in attesa' || r.stato === 'link inviato') x.att++;
  });
  port.forEach(p => { if (p.descr === 'chiusura' || !p.arrivo) return; const x = m(p.arrivo.slice(0, 7)); x.pn++; x.pnotti += p.notti; x.pimp += p.importo; });
  const chiavi = Object.keys(mesi).sort();
  const tabella = [['Mese (di arrivo)', 'Dirette confermate', 'Notti', 'Totale €', 'Acconti incassati €', 'Saldo da incassare in struttura €', 'In attesa di pagamento', 'Portali: soggiorni', 'Notti portali', 'Importi portali € (se scritti)']];
  const somma = new Array(9).fill(0);
  chiavi.forEach(k => {
    const x = mesi[k], riga = [x.n, x.notti, x.tot, x.acc, x.tot - x.acc, x.att, x.pn, x.pnotti, x.pimp];
    riga.forEach((v, i) => somma[i] += v);
    tabella.push([MESI[+k.slice(5) - 1] + ' ' + k.slice(0, 4)].concat(riga));
  });
  tabella.push(['Totale'].concat(somma));
  // Prossimi arrivi (14 giorni)
  const fra14 = ymd(new Date(Date.now() + 14 * 864e5));
  const arrivi = [];
  pren.filter(r => r.stato === 'confermata' && r.arrivo >= oggi && r.arrivo <= fra14).forEach(r =>
    arrivi.push([it(r.arrivo), r.nomeAlloggio, (r.nome + ' ' + (r.cognome || '')).trim(), 'sito', r.notti, r.ospiti, (+r.totale || 0) - (+r.acconto || 0), String(r.telefono || '')]));
  port.filter(p => p.descr !== 'chiusura' && p.arrivo >= oggi && p.arrivo <= fra14).forEach(p =>
    arrivi.push([it(p.arrivo), p.nomeAlloggio, p.nome || '—', p.fonte, p.notti, '', '', '']));
  arrivi.sort((a, b) => a[0].split('/').reverse().join() < b[0].split('/').reverse().join() ? -1 : 1);
  const sh = tab(TAB.riep);
  sh.clear();
  sh.getRange(1, 1).setValue('Riepilogo · aggiornato ' + Utilities.formatDate(new Date(), 'Europe/Rome', 'dd/MM/yyyy HH:mm')).setFontWeight('bold').setFontSize(12);
  sh.getRange(3, 1, tabella.length, tabella[0].length).setValues(tabella);
  sh.getRange(3, 1, 1, tabella[0].length).setFontWeight('bold').setBackground('#efefef').setWrap(true);
  sh.getRange(2 + tabella.length, 1, 1, tabella[0].length).setFontWeight('bold');
  sh.getRange(4, 4, tabella.length - 1, 3).setNumberFormat('#,##0 €');
  sh.getRange(4, 10, tabella.length - 1, 1).setNumberFormat('#,##0 €');
  const r0 = 5 + tabella.length;
  sh.getRange(r0, 1).setValue('Prossimi arrivi (14 giorni)').setFontWeight('bold');
  const intest = [['Arrivo', 'Alloggio', 'Ospite', 'Fonte', 'Notti', 'Ospiti', 'Saldo in struttura €', 'Telefono']];
  sh.getRange(r0 + 1, 1, 1, 8).setValues(intest).setFontWeight('bold').setBackground('#efefef');
  if (arrivi.length) sh.getRange(r0 + 2, 1, arrivi.length, 8).setValues(arrivi);
  else sh.getRange(r0 + 2, 1).setValue('Nessun arrivo nei prossimi 14 giorni.');
  sh.getRange(r0 + 3 + Math.max(arrivi.length, 1), 1).setValue('Gli importi dei portali non arrivano dai calendari: se vuoi vederli qui, scrivili nella colonna "Importo €" della scheda Portali.').setFontSize(9).setFontColor('#666666');
  sh.setColumnWidth(1, 140); sh.setColumnWidths(2, 9, 110);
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
           acconto: g('Acconto €'), colazione: +g('Colazione €') || 0, canc: +g('Canc. gratuita (gg prima)') || 1, esperienze: g('Esperienze') || '', nome: g('Nome'), email: g('Email'), lingua: g('Lingua') || 'it', link: g('Link pagamento'), pagamento: g('Pagamento') === 'PayPal' ? 'PayPal' : 'Revolut',
           metodo: String(g('Pagamento') || ''), cognome: g('Cognome'), telefono: g('Telefono'), ospiti: +g('Ospiti') || 0, notti: +g('Notti') || 0 };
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
    GmailApp.sendEmail(m.to, m.subject, m.body, { from: MITTENTE, name: m.name || 'Li Guira', replyTo: m.replyTo, bcc: m.bcc });
  } else {
    MailApp.sendEmail(m);
  }
}

function it(s) { const p = String(s).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

const TESTI = {
  it: {
    bonifico: ['Dati per il bonifico: prenotazione {id}',
      'Ciao {nome},\n\ngrazie! Abbiamo bloccato {alloggio} per te, dal {arrivo} al {partenza}.\nTotale: {totale} €{colTxt}.\n{cancTxt}{espTxt}\n\nPer confermare la prenotazione fai un bonifico per l\'acconto entro il {scadenza}:\n\nImporto: {acconto} €\nIntestatario: {intestatario}\nIBAN: {iban}\nCausale: {id}\n\nAppena riceviamo il bonifico ti mandiamo la conferma. Se entro quella data non arriva, le date tornano libere.\n\nA presto,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    promemoria: ['Promemoria: bonifico per la prenotazione {id}',
      'Ciao {nome},\n\nnon abbiamo ancora ricevuto il bonifico per {alloggio}, dal {arrivo} al {partenza}. Se l\'hai già fatto, grazie: a volte serve un giorno lavorativo e ti confermiamo appena arriva.\n\nAltrimenti ecco i dati (le date restano bloccate fino al {scadenza}):\n\nImporto: {acconto} €\nIntestatario: {intestatario}\nIBAN: {iban}\nCausale: {id}\n\nA presto,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    ricevuta: ['Abbiamo ricevuto la tua richiesta {id}',
      'Ciao {nome},\n\ngrazie! Abbiamo ricevuto la tua richiesta per {alloggio}, dal {arrivo} al {partenza}.\nTotale: {totale} €{colTxt}.\n{cancTxt}{espTxt}\n\nEntro 24 ore ti mandiamo un link di pagamento sicuro ({pagamento}) per l\'acconto di {acconto} €: con il pagamento la prenotazione è confermata.\n\nA presto,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    link: ['Link di pagamento per la tua prenotazione {id}',
      'Ciao {nome},\n\necco il link per pagare l\'acconto di {acconto} € per {alloggio}, dal {arrivo} al {partenza}:\n\n{link}\n\n{comePagare} Teniamo le date per te per {ore} ore.\n\nA presto,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    confermata: ['Prenotazione confermata {id}',
      'Ciao {nome},\n\nabbiamo ricevuto il pagamento: la tua prenotazione per {alloggio}, dal {arrivo} al {partenza}, è confermata.\nCheck-in dalle 15:00, check-out entro le 10:00. Il saldo si paga in struttura.\n{cancTxt}{espTxt}\n\nTi aspettiamo!\nLi Guira · Contrada Cannavali, 84075 Stio (SA)\nWhatsApp +39 320 146 4485'],
  },
  en: {
    bonifico: ['Bank transfer details: booking {id}',
      'Hi {nome},\n\nthank you! We are holding {alloggio} for you, from {arrivo} to {partenza}.\nTotal: €{totale}{colTxt}.\n{cancTxt}{espTxt}\n\nTo confirm your booking, please make a bank transfer for the deposit by {scadenza} (Italian time):\n\nAmount: €{acconto}\nAccount holder: {intestatario}\nIBAN: {iban}\nPayment reference: {id}\n\nAs soon as we receive it, we will send you the confirmation. If it has not arrived by then, the dates will be released.\n\nSee you soon,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    promemoria: ['Reminder: bank transfer for booking {id}',
      'Hi {nome},\n\nwe have not received the bank transfer for {alloggio}, from {arrivo} to {partenza}, yet. If you have already sent it, thank you: it can take a working day and we will confirm as soon as it arrives.\n\nOtherwise, here are the details (we hold the dates until {scadenza}, Italian time):\n\nAmount: €{acconto}\nAccount holder: {intestatario}\nIBAN: {iban}\nPayment reference: {id}\n\nSee you soon,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    ricevuta: ['We received your request {id}',
      'Hi {nome},\n\nthank you! We received your request for {alloggio}, from {arrivo} to {partenza}.\nTotal: €{totale}{colTxt}.\n{cancTxt}{espTxt}\n\nWithin 24 hours we will send you a secure payment link ({pagamento}) for the €{acconto} deposit: once paid, your booking is confirmed.\n\nSee you soon,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    link: ['Payment link for your booking {id}',
      'Hi {nome},\n\nhere is the link to pay the €{acconto} deposit for {alloggio}, from {arrivo} to {partenza}:\n\n{link}\n\n{comePagare} We hold the dates for you for {ore} hours.\n\nSee you soon,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    confermata: ['Booking confirmed {id}',
      'Hi {nome},\n\nwe received your payment: your booking for {alloggio}, from {arrivo} to {partenza}, is confirmed.\nCheck-in from 3 pm, check-out by 10 am. The balance is paid on site.\n{cancTxt}{espTxt}\n\nWe look forward to welcoming you!\nLi Guira · Contrada Cannavali, 84075 Stio (SA), Italy\nWhatsApp +39 320 146 4485'],
  },
  de: {
    bonifico: ['Überweisungsdaten: Buchung {id}',
      'Hallo {nome},\n\nvielen Dank! Wir halten {alloggio} vom {arrivo} bis {partenza} für Sie frei.\nGesamtpreis: {totale} €{colTxt}.\n{cancTxt}{espTxt}\n\nUm die Buchung zu bestätigen, überweisen Sie bitte die Anzahlung bis {scadenza} (italienische Zeit):\n\nBetrag: {acconto} €\nKontoinhaber: {intestatario}\nIBAN: {iban}\nVerwendungszweck: {id}\n\nSobald die Überweisung eingeht, senden wir Ihnen die Bestätigung. Geht sie bis dahin nicht ein, werden die Daten wieder freigegeben.\n\nBis bald,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    promemoria: ['Erinnerung: Überweisung für die Buchung {id}',
      'Hallo {nome},\n\nwir haben die Überweisung für {alloggio} vom {arrivo} bis {partenza} noch nicht erhalten. Falls Sie sie schon getätigt haben, vielen Dank: Sie kann einen Werktag dauern, und wir bestätigen, sobald sie eingeht.\n\nAndernfalls hier die Daten (wir halten die Daten bis {scadenza}, italienische Zeit, frei):\n\nBetrag: {acconto} €\nKontoinhaber: {intestatario}\nIBAN: {iban}\nVerwendungszweck: {id}\n\nBis bald,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    ricevuta: ['Wir haben Ihre Anfrage {id} erhalten',
      'Hallo {nome},\n\nvielen Dank! Wir haben Ihre Anfrage für {alloggio} vom {arrivo} bis {partenza} erhalten.\nGesamtpreis: {totale} €{colTxt}.\n{cancTxt}{espTxt}\n\nInnerhalb von 24 Stunden senden wir Ihnen einen sicheren Zahlungslink ({pagamento}) für die Anzahlung von {acconto} €. Mit der Zahlung ist Ihre Buchung bestätigt.\n\nBis bald,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    link: ['Zahlungslink für Ihre Buchung {id}',
      'Hallo {nome},\n\nhier ist der Link für die Anzahlung von {acconto} € für {alloggio} vom {arrivo} bis {partenza}:\n\n{link}\n\n{comePagare} Wir halten die Daten {ore} Stunden für Sie frei.\n\nBis bald,\nLi Guira · Stio, Cilento\nWhatsApp +39 320 146 4485'],
    confermata: ['Buchung bestätigt {id}',
      'Hallo {nome},\n\nwir haben Ihre Zahlung erhalten: Ihre Buchung für {alloggio} vom {arrivo} bis {partenza} ist bestätigt.\nCheck-in ab 15 Uhr, Check-out bis 10 Uhr. Den Restbetrag zahlen Sie vor Ort.\n{cancTxt}{espTxt}\n\nWir freuen uns auf Sie!\nLi Guira · Contrada Cannavali, 84075 Stio (SA), Italien\nWhatsApp +39 320 146 4485'],
  },
};

const EXTRA = {
  it: { paypal: 'Puoi pagare con il tuo conto PayPal o con carta, anche senza conto.', revolut: 'Puoi pagare con carta o Revolut Pay.', carta: 'Puoi pagare con carta, Apple Pay o Google Pay su una pagina sicura.', tit: ' (titolare dell\'Agriturismo Li Guira)', esp: 'Esperienze', col: ' (colazione inclusa, {colazione} €)', canc: n => 'Cancellazione gratuita fino a ' + (n == 1 ? '1 giorno' : n + ' giorni') + ' prima dell\'arrivo: in quel caso ti restituiamo l\'acconto. Dopo, l\'acconto non è rimborsabile.' },
  en: { paypal: 'You can pay with your PayPal account or by card, even without an account.', revolut: 'You can pay by card or Revolut Pay.', carta: 'You can pay by card, Apple Pay or Google Pay on a secure page.', tit: ' (owner of Agriturismo Li Guira)', esp: 'Experiences', col: ' (breakfast included, €{colazione})', canc: n => 'Free cancellation up to ' + (n == 1 ? '1 day' : n + ' days') + ' before arrival, with the deposit refunded. After that, the deposit is non-refundable.' },
  de: { paypal: 'Sie können mit Ihrem PayPal-Konto oder per Karte zahlen, auch ohne Konto.', revolut: 'Sie können per Karte oder Revolut Pay zahlen.', carta: 'Sie können auf einer sicheren Seite per Karte, Apple Pay oder Google Pay zahlen.', tit: ' (Inhaberin des Agriturismo Li Guira)', esp: 'Erlebnisse', col: ' (inkl. Frühstück, {colazione} €)', canc: n => 'Kostenlose Stornierung bis ' + (n == 1 ? '1 Tag' : n + ' Tage') + ' vor Anreise, mit Rückerstattung der Anzahlung. Danach ist die Anzahlung nicht erstattbar.' },
};

function mailOspite(email, lingua, tipo, d) {
  const T = (TESTI[lingua] || TESTI.it)[tipo], X = EXTRA[lingua] || EXTRA.it;
  const dati = Object.assign({}, d, { alloggio: d.alloggio && d.nomeAlloggio ? d.nomeAlloggio : d.alloggio, arrivo: it(d.arrivo), partenza: it(d.partenza),
    colTxt: d.colazione ? X.col.replace('{colazione}', d.colazione) : '', comePagare: d.pagamento === 'PayPal' ? X.paypal : d.pagamento === 'Carta' ? X.carta : X.revolut, ore: d.ore || 48, iban: IBAN, intestatario: INTESTATARIO + X.tit, cancTxt: X.canc(d.canc || 1), espTxt: d.esperienze ? '\n\n' + X.esp + ': ' + d.esperienze : '' });
  const f = s => s.replace(/\{(\w+)\}/g, (_, k) => dati[k] != null ? dati[k] : '');
  invia({ to: email, replyTo: DESTINATARIO, name: 'Li Guira', subject: f(T[0]), body: f(T[1]) });
}

// ---------- Rubrica ospiti (foglio "Ospiti Li Guira" in Drive) ----------
// Ogni nuova richiesta aggiunge o aggiorna l'ospite. "Consenso novità" = sì solo se l'ospite ha spuntato la casella.
const OSPITI_ID = '1AV5dCF1jYQRThRb2NvdZh9YIGnqcy4fcIkIJBT2W0aM';
const OSPITI_COL = ['Nome', 'Cognome', 'Telefono / WhatsApp', 'Email', 'Lingua', 'Paese', 'Alloggio', 'Soggiorni (date)',
                    'Provenienza', 'Consenso novità', 'Data consenso', 'Ultimo contatto', 'Fonte del dato', 'Note'];

function registraOspite(o) {
  try {
    const sh = SpreadsheetApp.openById(OSPITI_ID).getSheets()[0];
    if (sh.getLastRow() === 0) {
      sh.setName('Ospiti'); sh.appendRow(OSPITI_COL); sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, OSPITI_COL.length).setFontWeight('bold').setBackground('#e3ead9');
    }
    const dati = sh.getDataRange().getValues();
    const tel = numeroPulito(o.telefono), em = String(o.email || '').toLowerCase().trim();
    let r = -1;
    for (let i = 1; i < dati.length; i++) {
      if ((em && String(dati[i][3]).toLowerCase().trim() === em) || (tel && numeroPulito(dati[i][2]) === tel)) { r = i; break; }
    }
    const quando = o.quando || new Date();
    const si = /^s[iì]/i.test(String(o.novita || ''));
    if (r < 0) {
      sh.appendRow([o.nome || '', o.cognome || '', o.telefono || '', o.email || '', String(o.lingua || '').toUpperCase(), o.paese || '',
                    o.alloggio || '', o.soggiorno || '', o.provenienza || '', si ? 'sì' : 'da chiedere', si ? quando : '', quando, o.fonte || '', o.note || '']);
      sh.getRange(sh.getLastRow(), 3).setNumberFormat('@').setValue(o.telefono || '');
      return;
    }
    const row = r + 1, cella = c => sh.getRange(row, c);
    const aggiungi = (c, v) => { if (!v) return; const old = String(dati[r][c - 1] || ''); if (!old.includes(v)) cella(c).setValue(old ? old + ' · ' + v : v); };
    if (!dati[r][2] && o.telefono) cella(3).setNumberFormat('@').setValue(o.telefono);
    if (!dati[r][3] && o.email) cella(4).setValue(o.email);
    aggiungi(7, o.alloggio); aggiungi(8, o.soggiorno); aggiungi(9, o.provenienza);
    if (si && dati[r][9] !== 'sì') { cella(10).setValue('sì'); cella(11).setValue(quando); }
    if (!(dati[r][11] instanceof Date) || dati[r][11] < quando) cella(12).setValue(quando);
  } catch (err) { console.error('registraOspite: ' + err); }
}

function numeroPulito(t) {
  let n = String(t || '').replace(/[^\d+]/g, '').replace(/^\+/, '').replace(/^00/, '');
  if (/^3\d{8,9}$/.test(n)) n = '39' + n; // cellulare italiano senza prefisso
  return n.length >= 8 ? n : '';
}

// Una volta sola: copia nella rubrica gli ospiti delle prenotazioni già presenti nel foglio.
// Dall'editor: seleziona "importaOspitiPassati" e premi Esegui.
function importaOspitiPassati() {
  const sh = foglio(), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    const g = k => v[i][C[k] - 1];
    if (!g('Email') && !g('Telefono')) continue;
    const d = x => x instanceof Date ? Utilities.formatDate(x, 'Europe/Rome', 'dd/MM/yyyy') : it(String(x));
    registraOspite({ nome: g('Nome'), cognome: g('Cognome'), telefono: String(g('Telefono')), email: g('Email'), lingua: g('Lingua'),
                     alloggio: g('Alloggio'), soggiorno: d(g('Arrivo')) + '→' + d(g('Partenza')), provenienza: 'sito',
                     novita: '', fonte: 'Prenotazione ' + g('ID') + ' (' + g('Stato') + ')', quando: g('Ricevuta il') instanceof Date ? g('Ricevuta il') : new Date() });
  }
}

// Risposta a una richiesta dal sito, approvata da Paul su Telegram (azione 'email' dal Worker).
// Parte da info@liguira.it se Gmail ha l'alias, altrimenti dalla Gmail con "rispondi a" info@; copia nascosta a info@.
function emailOspite(p) {
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.to || '') || !p.body) return out({ ok: false, errore: 'dati mancanti' });
  invia({ to: p.to, subject: p.subject || 'Agriturismo Li Guira', body: p.body, name: 'Agriturismo Li Guira', replyTo: MITTENTE, bcc: DESTINATARIO });
  return out({ ok: true });
}

// ---------- Servizi ed esperienze: registro nel foglio "Servizi ed Esperienze Li Guira" ----------
// Le esperienze e la colazione scelte sul sito diventano righe del Registro: "in attesa" finché l'acconto non è pagato,
// poi "prenotato" (o "da confermare" per quelle su richiesta); "annullato" se la prenotazione viene annullata.
const SERVIZI_ID = '1sTm6yelQWmGtDROkOcbMbZ-6plOZd2dwxCXbmklEpvQ';
function registro() { return SpreadsheetApp.openById(SERVIZI_ID).getSheetByName('Registro'); }
function registraServizi(id, p) {
  let lista = []; try { lista = JSON.parse(p.servizi || '[]'); } catch (e) {}
  if (!lista.length) return;
  const sh = registro(), d = sh.getRange('D2:D').getValues();
  let r = d.findIndex(x => x[0] === ''); r = (r < 0 ? d.length : r) + 2;
  const quando = new Date(p.arrivo + 'T12:00:00'), ospite = (p.nome + ' ' + p.cognome).trim();
  lista.forEach((x, i) => {
    const richiesta = x.t === 'richiesta';
    sh.getRange(r + i, 1, 1, 6).setValues([[quando, ospite, p.nomeAlloggio, x.s, +x.q, +x.p]]);
    sh.getRange(r + i, 11, 1, 6).setValues([['sito', richiesta ? 'da confermare' : 'in attesa', 'da pagare', 'da emettere', id,
      richiesta ? 'Su richiesta: da confermare con l\'ospite (non nel totale del soggiorno)' : 'Nel totale del soggiorno: si salda con il soggiorno']]);
  });
}
function statoServizi(id, nuovo) {
  try {
    const sh = registro(), n = sh.getLastRow(); if (n < 2) return;
    const v = sh.getRange(2, 12, n - 1, 4).getValues(); // L Stato … O ID prenotazione
    v.forEach((x, i) => {
      if (x[3] !== id) return;
      if (nuovo === 'annullato' || x[0] === 'in attesa') sh.getRange(i + 2, 12).setValue(nuovo);
    });
  } catch (err) { console.error('statoServizi: ' + err); }
}
