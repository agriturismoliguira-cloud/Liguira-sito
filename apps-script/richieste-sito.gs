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
  registraOspite({ nome: v('nome'), cognome: v('cognome'), telefono: v('telefono'), email: v('email'), lingua: v('lingua') || 'IT',
                   alloggio: v('alloggio'), soggiorno: fmt(v('arrivo')) + '→' + fmt(v('partenza')) + ' (richiesta)',
                   provenienza: v('provenienza'), novita: v('novita'), fonte: 'Richiesta dal sito', note: '' });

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
    'Novità e offerte: ' + (v('novita') ? 'sì, ha dato il consenso' : 'no'),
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

// ---------- Rubrica ospiti (foglio "Ospiti Li Guira" in Drive) ----------
// Ogni nuova richiesta aggiunge o aggiorna l'ospite. "Consenso novità" = sì solo se l'ospite ha spuntato la casella.
const OSPITI_ID = '1b4OfCW6c6kR_45seQBJmwExj4yFCWCdqwIAnYxyuvdQ';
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

// Una volta sola: copia nella rubrica i contatti delle richieste già arrivate.
function importaRichiestePassate() {
  const sh = foglioRichieste().getSheetByName(NOME_FOGLIO); if (!sh) return;
  const v = sh.getDataRange().getValues(), h = v[0];
  for (let i = 1; i < v.length; i++) {
    const g = k => { const j = h.indexOf(k); return j < 0 ? '' : String(v[i][j] || ''); };
    if (!g('email') && !g('telefono')) continue;
    registraOspite({ nome: g('nome'), cognome: g('cognome'), telefono: g('telefono'), email: g('email'), lingua: g('lingua') || 'IT',
                     alloggio: g('alloggio'), soggiorno: fmt(g('arrivo')) + '→' + fmt(g('partenza')) + ' (richiesta)', provenienza: g('provenienza'),
                     novita: '', fonte: 'Richiesta dal sito', quando: v[i][0] instanceof Date ? v[i][0] : new Date() });
  }
}
