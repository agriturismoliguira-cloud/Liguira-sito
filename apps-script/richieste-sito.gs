/**
 * Li Guira — Richieste di disponibilità dal sito.
 * Ogni richiesta del modulo del sito:
 *   1. viene aggiunta come riga al foglio "Richieste sito" (creato da solo al primo invio);
 *   2. arriva come email a info@liguira.it, con "Rispondi" che va direttamente all'ospite.
 *
 * Installazione: incolla tutto in un nuovo progetto su script.google.com,
 * poi Esegui il deployment → Nuovo deployment → App web
 * (Esegui come: Me · Chi può accedere: Chiunque) e copia l'URL dell'app web.
 */

const DESTINATARIO = 'info@liguira.it';
const NOME_FOGLIO = 'Richieste sito';
const CAMPI = ['nome', 'cognome', 'email', 'telefono', 'arrivo', 'partenza', 'adulti', 'bambini',
               'alloggio', 'animali', 'esperienze', 'provenienza', 'note', 'lingua'];

function doPost(e) {
  const p = (e && e.parameters) || {};
  const v = k => (p[k] || []).join(', ').toString().slice(0, 2000);

  // Trappola anti-spam: se il campo nascosto è compilato, è un programma automatico.
  if (v('sito-web')) return risposta('ok');
  if (!v('email') || !v('nome') || !v('arrivo') || !v('partenza')) return risposta('dati mancanti');

  // 1. Foglio
  const ss = foglioRichieste();
  const sh = ss.getSheetByName(NOME_FOGLIO) || ss.insertSheet(NOME_FOGLIO);
  if (sh.getLastRow() === 0) sh.appendRow(['Ricevuta il'].concat(CAMPI));
  sh.appendRow([new Date()].concat(CAMPI.map(v)));

  // 2. Email
  const notti = Math.round((new Date(v('partenza')) - new Date(v('arrivo'))) / 864e5);
  const oggetto = 'Richiesta disponibilità: ' + v('nome') + ' ' + v('cognome') + ', ' +
                  fmt(v('arrivo')) + ' → ' + fmt(v('partenza')) + (notti > 0 ? ' (' + notti + ' notti)' : '');
  const righe = [
    'Nuova richiesta dal sito Li Guira.',
    '',
    'Nome: ' + v('nome') + ' ' + v('cognome') + '   (lingua: ' + (v('lingua') || 'IT') + ')',
    'Email: ' + v('email'),
    'Telefono: ' + (v('telefono') || '—'),
    '',
    'Arrivo: ' + fmt(v('arrivo')) + '   Partenza: ' + fmt(v('partenza')) + (notti > 0 ? '   (' + notti + ' notti)' : ''),
    'Adulti: ' + v('adulti') + '   Bambini: ' + v('bambini'),
    'Alloggio preferito: ' + v('alloggio'),
    'Animali: ' + v('animali'),
    'Esperienze: ' + (v('esperienze') || '—'),
    'Ci ha trovato tramite: ' + (v('provenienza') || '—'),
    '',
    'Note:',
    v('note') || '—',
    '',
    'Rispondi a questa email per scrivere direttamente all\'ospite.'
  ];
  MailApp.sendEmail({ to: DESTINATARIO, replyTo: v('email'), name: 'Sito Li Guira', subject: oggetto, body: righe.join('\n') });

  return risposta('ok');
}

// Il foglio "Richieste sito – Li Guira" viene creato in Drive al primo invio e poi riusato.
function foglioRichieste() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (err) {} }
  const ss = SpreadsheetApp.create('Richieste sito – Li Guira');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function fmt(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  return m ? m[3] + '/' + m[2] + '/' + m[1] : d;
}

function risposta(t) {
  return ContentService.createTextOutput(t);
}

// Prova manuale dall'editor: seleziona "prova" e premi Esegui. Arriva un'email di prova.
function prova() {
  doPost({ parameters: {
    nome: ['Prova'], cognome: ['Sito'], email: [DESTINATARIO], telefono: [''],
    arrivo: ['2027-05-01'], partenza: ['2027-05-04'], adulti: ['2'], bambini: ['0'],
    alloggio: ['Il Nido (2 ospiti)'], animali: ['No'], esperienze: ['E-bike'], provenienza: ['Google'], note: ['Messaggio di prova']
  }});
}
