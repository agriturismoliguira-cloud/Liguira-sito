# Genera l'informativa privacy del sito (IT/EN/DE): public/privacy/, public/en/privacy/, public/de/privacy/
import os, html
BASE = os.path.join(os.path.dirname(__file__), '..', 'public')
AGG = {'it': '25 dicembre 2026', 'en': '25 December 2026', 'de': '25. Dezember 2026'}

T = {
'it': dict(
 title='Privacy e cookie — Agriturismo Li Guira', back='← Torna al sito', home='/', eyebrow='Informativa ai sensi degli artt. 13 e 14 del Regolamento UE 2016/679 (GDPR)',
 h1='Privacy e cookie', upd='Ultimo aggiornamento', sections=[
 ('Titolare del trattamento', ['<p>Emma Cioffi, titolare dell\'Agriturismo Li Guira, Contrada Cannavali SNC, 84075 Stio (SA), Italia · P.IVA IT09487501216 · PEC emmacioffi@lamiapec.it. Per qualsiasi domanda sui tuoi dati: <a href="mailto:info@liguira.it">info@liguira.it</a> · WhatsApp +39 320 146 4485.</p>']),
 ('Quali dati trattiamo', ['<ul>'
  '<li><strong>Prenotazione di un soggiorno</strong>: nome e cognome, email, telefono, date, alloggio, numero di ospiti, extra scelti, note e lingua.</li>'
  '<li><strong>Adozione di un ulivo e acquisto dell\'olio</strong>: nome e cognome, email, telefono/WhatsApp, prodotto e quantità, consegna, Paese, nome per la targhetta e note; alla conferma, indirizzo di spedizione ed eventuali dati per la fattura.</li>'
  '<li><strong>Pagamenti</strong>: importo, data e stato del pagamento. I dati della carta li inserisci su Stripe o PayPal e noi non li vediamo mai. Con il bonifico vediamo i dati che compaiono sul nostro estratto conto.</li>'
  '<li><strong>Messaggi</strong> che ci invii via WhatsApp, email o con l\'assistente del sito.</li>'
  '<li><strong>Al tuo arrivo</strong>: i dati del documento d\'identità degli ospiti, che la legge ci obbliga a comunicare alla Questura (Alloggiati Web) e, in forma anonima, all\'ISTAT.</li>'
  '<li><strong>Dati tecnici</strong>: indirizzo IP e informazioni sul browser, trattati dai nostri fornitori per far funzionare e proteggere il sito.</li></ul>']),
 ('Perché li usiamo e su quale base', ['<table><tr><th>Finalità</th><th>Base giuridica</th></tr>'
  '<tr><td>Rispondere alle richieste, gestire prenotazioni, pagamenti, consegne, soggiorni, sconti e promozioni che hai scelto</td><td>Misure precontrattuali ed esecuzione del contratto (art. 6.1.b)</td></tr>'
  '<tr><td>Registrazione degli ospiti (Alloggiati Web), statistiche ISTAT, adempimenti fiscali e contabili</td><td>Obbligo di legge (art. 6.1.c)</td></tr>'
  '<tr><td>Sicurezza del sito e prevenzione di abusi</td><td>Legittimo interesse (art. 6.1.f)</td></tr>'
  '<tr><td>Misurare le nostre inserzioni su Facebook e Instagram (Meta Pixel)</td><td>Il tuo consenso (art. 6.1.a), revocabile in ogni momento</td></tr>'
  '<tr><td>Mandarti ogni tanto novità e offerte di Li Guira, via email o WhatsApp, se hai spuntato la casella apposita</td><td>Il tuo consenso (art. 6.1.a), revocabile in ogni momento: basta rispondere STOP o scriverci</td></tr></table>'
  '<p>Non vendiamo i tuoi dati e non ti mandiamo promozioni senza il tuo consenso.</p>']),
 ('Per quanto tempo li conserviamo', ['<ul>'
  '<li>Richieste e prenotazioni non concluse: 12 mesi.</li>'
  '<li>Nome e contatti per le novità: finché non revochi il consenso, e comunque non oltre 3 anni dall\'ultimo contatto.</li>'
  '<li>Prenotazioni, vendite e dati per la fattura: 10 anni, come previsto dalle norme fiscali.</li>'
  '<li>Dati comunicati alla Questura: non li conserviamo oltre quanto previsto dalla legge.</li>'
  '<li>Conversazioni con l\'assistente del sito: non le archiviamo. Messaggi WhatsApp: la cronologia usata per preparare le risposte resta nei nostri sistemi per circa 3 giorni; la chat resta poi nell\'app WhatsApp.</li></ul>']),
 ('Chi altro tratta i dati', ['<p>Ci affidiamo ad alcuni fornitori che trattano i dati per nostro conto, solo per le finalità indicate:</p><ul>'
  '<li><strong>Cloudflare</strong>: hosting e sicurezza del sito, statistiche di visita senza cookie.</li>'
  '<li><strong>Google</strong>: registro delle prenotazioni (Google Fogli), email, caratteri tipografici (Google Fonts) e mappa.</li>'
  '<li><strong>Stripe</strong> e <strong>PayPal</strong>: pagamenti con carta o PayPal.</li>'
  '<li><strong>Anthropic</strong>: l\'assistente del sito e le bozze di risposta ai messaggi WhatsApp, che controlliamo sempre prima di inviarle.</li>'
  '<li><strong>Meta (WhatsApp)</strong>, <strong>Telnyx</strong> e <strong>Telegram</strong>: ricezione e gestione dei messaggi WhatsApp.</li>'
  '<li><strong>Booking.com, Airbnb e Agriturismo.it</strong>: ricevono solo le date occupate, per evitare doppie prenotazioni.</li>'
  '<li>Corriere, banca, commercialista e, per gli obblighi di legge, Questura e ISTAT.</li></ul>'
  '<p>Alcuni fornitori possono trattare i dati fuori dall\'Unione Europea (ad esempio negli Stati Uniti). In questi casi il trasferimento avviene con le garanzie previste dal GDPR, come l\'EU-US Data Privacy Framework o le clausole contrattuali standard.</p>']),
 ('Cookie e statistiche', ['<p id="cookie"><strong>Statistiche.</strong> Contiamo le visite con Cloudflare Web Analytics, che non usa cookie e non ti identifica. Non serve il consenso.</p>'
  '<p><strong>Funzionamento.</strong> Il sito salva nel tuo browser solo la scelta che fai nel banner. Durante il pagamento, Stripe e PayPal possono usare cookie tecnici necessari per la sicurezza del pagamento. La mappa di Google Maps nella pagina principale è fornita da Google, che può impostare propri cookie.</p>'
  '<p><strong>Pubblicità (Meta Pixel).</strong> Solo se clicchi "Accetta" nel banner, il sito carica il pixel di Meta Platforms Ireland Ltd., che usa cookie per misurare i risultati delle nostre inserzioni su Facebook e Instagram: ad esempio se hai visitato una pagina, iniziato a compilare un modulo o inviato una richiesta. Per questi dati Meta agisce anche come titolare autonomo secondo la propria <a href="https://www.facebook.com/privacy/policy/">informativa</a>. Se rifiuti, il pixel non viene caricato.</p>'
  '<p>Puoi cambiare idea in qualsiasi momento con il link "Cookie" in fondo alle pagine.</p>']),
 ('I tuoi diritti', ['<p>Puoi chiederci in qualsiasi momento di accedere ai tuoi dati, correggerli, cancellarli, limitarne il trattamento, opporti o riceverli in un formato leggibile (artt. 15–22 GDPR), e revocare il consenso, scrivendo a <a href="mailto:info@liguira.it">info@liguira.it</a>. Hai anche il diritto di presentare reclamo al Garante per la protezione dei dati personali (<a href="https://www.garanteprivacy.it">garanteprivacy.it</a>) o all\'autorità del tuo Paese.</p>'
  '<p>Fornire i dati è facoltativo, ma senza i dati necessari non possiamo gestire la prenotazione o l\'ordine. Non prendiamo decisioni automatizzate che ti riguardano.</p>']),
 ]),
'en': dict(
 title='Privacy and cookies — Agriturismo Li Guira', back='← Back to the website', home='/en/', eyebrow='Information under Articles 13 and 14 of Regulation (EU) 2016/679 (GDPR)',
 h1='Privacy and cookies', upd='Last updated', sections=[
 ('Data controller', ['<p>Emma Cioffi, owner of Agriturismo Li Guira, Contrada Cannavali SNC, 84075 Stio (SA), Italy · VAT IT09487501216 · PEC emmacioffi@lamiapec.it. For any question about your data: <a href="mailto:info@liguira.it">info@liguira.it</a> · WhatsApp +39 320 146 4485.</p>']),
 ('What data we process', ['<ul>'
  '<li><strong>Booking a stay</strong>: first and last name, email, phone, dates, accommodation, number of guests, chosen extras, notes and language.</li>'
  '<li><strong>Adopting an olive tree and buying oil</strong>: name, email, phone/WhatsApp, product and quantity, delivery, country, name for the plaque and notes; on confirmation, delivery address and any invoicing details.</li>'
  '<li><strong>Payments</strong>: amount, date and payment status. You enter your card details on Stripe or PayPal and we never see them. For bank transfers we see the details shown on our bank statement.</li>'
  '<li><strong>Messages</strong> you send us via WhatsApp, email or the website assistant.</li>'
  '<li><strong>On arrival</strong>: guests\' identity document details, which Italian law requires us to report to the police (Alloggiati Web) and, anonymously, to ISTAT (national statistics).</li>'
  '<li><strong>Technical data</strong>: IP address and browser information, processed by our providers to run and protect the website.</li></ul>']),
 ('Why we use it and on what legal basis', ['<table><tr><th>Purpose</th><th>Legal basis</th></tr>'
  '<tr><td>Answering requests, handling bookings, payments, deliveries, stays, and the discounts and offers you chose</td><td>Pre-contractual steps and performance of a contract (Art. 6(1)(b))</td></tr>'
  '<tr><td>Guest registration (Alloggiati Web), ISTAT statistics, tax and accounting obligations</td><td>Legal obligation (Art. 6(1)(c))</td></tr>'
  '<tr><td>Website security and abuse prevention</td><td>Legitimate interest (Art. 6(1)(f))</td></tr>'
  '<tr><td>Measuring our ads on Facebook and Instagram (Meta Pixel)</td><td>Your consent (Art. 6(1)(a)), which you can withdraw at any time</td></tr>'
  '<tr><td>Sending you occasional news and offers from Li Guira by email or WhatsApp, if you ticked the box for it</td><td>Your consent (Art. 6(1)(a)), which you can withdraw at any time: just reply STOP or write to us</td></tr></table>'
  '<p>We do not sell your data and we do not send you promotions without your consent.</p>']),
 ('How long we keep it', ['<ul>'
  '<li>Requests and bookings that are not completed: 12 months.</li>'
  '<li>Name and contact details for news and offers: until you withdraw your consent, and no longer than 3 years after our last contact.</li>'
  '<li>Bookings, sales and invoicing data: 10 years, as required by Italian tax law.</li>'
  '<li>Data reported to the police: not kept longer than the law requires.</li>'
  '<li>Conversations with the website assistant: not archived. WhatsApp messages: the history used to prepare replies stays in our systems for about 3 days; the chat itself then remains in the WhatsApp app.</li></ul>']),
 ('Who else processes the data', ['<p>We rely on a few providers who process data on our behalf, only for the purposes above:</p><ul>'
  '<li><strong>Cloudflare</strong>: website hosting and security, cookie-free visit statistics.</li>'
  '<li><strong>Google</strong>: booking register (Google Sheets), email, fonts (Google Fonts) and map.</li>'
  '<li><strong>Stripe</strong> and <strong>PayPal</strong>: card and PayPal payments.</li>'
  '<li><strong>Anthropic</strong>: the website assistant and draft replies to WhatsApp messages, which we always check before sending.</li>'
  '<li><strong>Meta (WhatsApp)</strong>, <strong>Telnyx</strong> and <strong>Telegram</strong>: receiving and handling WhatsApp messages.</li>'
  '<li><strong>Booking.com, Airbnb and Agriturismo.it</strong>: they only receive the booked dates, to avoid double bookings.</li>'
  '<li>Courier, bank, accountant and, for legal obligations, the police and ISTAT.</li></ul>'
  '<p>Some providers may process data outside the European Union (for example in the United States). In these cases the transfer relies on the safeguards provided by the GDPR, such as the EU-US Data Privacy Framework or standard contractual clauses.</p>']),
 ('Cookies and statistics', ['<p id="cookie"><strong>Statistics.</strong> We count visits with Cloudflare Web Analytics, which uses no cookies and does not identify you. No consent is needed.</p>'
  '<p><strong>Operation.</strong> The website only stores in your browser the choice you make in the banner. During payment, Stripe and PayPal may use technical cookies needed for payment security. The Google Maps map on the home page is provided by Google, which may set its own cookies.</p>'
  '<p><strong>Advertising (Meta Pixel).</strong> Only if you click "Accept" in the banner does the website load the pixel of Meta Platforms Ireland Ltd., which uses cookies to measure the results of our ads on Facebook and Instagram: for example whether you visited a page, started filling in a form or sent a request. For this data Meta also acts as an independent controller under its own <a href="https://www.facebook.com/privacy/policy/">privacy policy</a>. If you decline, the pixel is not loaded.</p>'
  '<p>You can change your mind at any time with the "Cookies" link at the bottom of the pages.</p>']),
 ('Your rights', ['<p>You can ask us at any time to access, correct or delete your data, restrict or object to its processing, or receive it in a readable format (Articles 15–22 GDPR), and withdraw your consent, by writing to <a href="mailto:info@liguira.it">info@liguira.it</a>. You also have the right to lodge a complaint with the Italian Data Protection Authority (<a href="https://www.garanteprivacy.it">garanteprivacy.it</a>) or the authority in your country.</p>'
  '<p>Providing data is optional, but without the necessary data we cannot handle your booking or order. We do not make automated decisions about you.</p>']),
 ]),
'de': dict(
 title='Datenschutz und Cookies — Agriturismo Li Guira', back='← Zurück zur Website', home='/de/', eyebrow='Informationen nach Art. 13 und 14 der Verordnung (EU) 2016/679 (DSGVO)',
 h1='Datenschutz und Cookies', upd='Zuletzt aktualisiert', sections=[
 ('Verantwortliche', ['<p>Emma Cioffi, Inhaberin des Agriturismo Li Guira, Contrada Cannavali SNC, 84075 Stio (SA), Italien · USt-IdNr. IT09487501216 · PEC emmacioffi@lamiapec.it. Bei Fragen zu Ihren Daten: <a href="mailto:info@liguira.it">info@liguira.it</a> · WhatsApp +39 320 146 4485.</p>']),
 ('Welche Daten wir verarbeiten', ['<ul>'
  '<li><strong>Buchung eines Aufenthalts</strong>: Vor- und Nachname, E-Mail, Telefon, Daten, Unterkunft, Anzahl der Gäste, gewählte Extras, Anmerkungen und Sprache.</li>'
  '<li><strong>Adoption eines Olivenbaums und Kauf von Öl</strong>: Name, E-Mail, Telefon/WhatsApp, Produkt und Menge, Lieferung, Land, Name für das Schild und Anmerkungen; bei der Bestätigung Lieferadresse und ggf. Rechnungsdaten.</li>'
  '<li><strong>Zahlungen</strong>: Betrag, Datum und Zahlungsstatus. Ihre Kartendaten geben Sie bei Stripe oder PayPal ein; wir sehen sie nie. Bei Überweisungen sehen wir die Angaben auf unserem Kontoauszug.</li>'
  '<li><strong>Nachrichten</strong>, die Sie uns per WhatsApp, E-Mail oder über den Assistenten der Website senden.</li>'
  '<li><strong>Bei Ihrer Ankunft</strong>: die Ausweisdaten der Gäste, die wir nach italienischem Recht der Polizei (Alloggiati Web) und anonymisiert dem Statistikamt ISTAT melden müssen.</li>'
  '<li><strong>Technische Daten</strong>: IP-Adresse und Browserinformationen, die unsere Dienstleister für Betrieb und Schutz der Website verarbeiten.</li></ul>']),
 ('Zwecke und Rechtsgrundlagen', ['<table><tr><th>Zweck</th><th>Rechtsgrundlage</th></tr>'
  '<tr><td>Anfragen beantworten, Buchungen, Zahlungen, Lieferungen, Aufenthalte sowie gewählte Rabatte und Angebote abwickeln</td><td>Vorvertragliche Maßnahmen und Vertragserfüllung (Art. 6 Abs. 1 lit. b)</td></tr>'
  '<tr><td>Gästemeldung (Alloggiati Web), ISTAT-Statistik, steuerliche und buchhalterische Pflichten</td><td>Rechtliche Verpflichtung (Art. 6 Abs. 1 lit. c)</td></tr>'
  '<tr><td>Sicherheit der Website und Missbrauchsschutz</td><td>Berechtigtes Interesse (Art. 6 Abs. 1 lit. f)</td></tr>'
  '<tr><td>Messung unserer Werbung auf Facebook und Instagram (Meta Pixel)</td><td>Ihre Einwilligung (Art. 6 Abs. 1 lit. a), jederzeit widerrufbar</td></tr>'
  '<tr><td>Gelegentliche Neuigkeiten und Angebote von Li Guira per E-Mail oder WhatsApp, wenn Sie das entsprechende Kästchen angekreuzt haben</td><td>Ihre Einwilligung (Art. 6 Abs. 1 lit. a), jederzeit widerrufbar: einfach mit STOP antworten oder uns schreiben</td></tr></table>'
  '<p>Wir verkaufen Ihre Daten nicht und senden Ihnen ohne Ihre Einwilligung keine Werbung.</p>']),
 ('Speicherdauer', ['<ul>'
  '<li>Nicht abgeschlossene Anfragen und Buchungen: 12 Monate.</li>'
  '<li>Name und Kontaktdaten für Neuigkeiten: bis zum Widerruf Ihrer Einwilligung, höchstens 3 Jahre nach dem letzten Kontakt.</li>'
  '<li>Buchungen, Verkäufe und Rechnungsdaten: 10 Jahre, wie im italienischen Steuerrecht vorgesehen.</li>'
  '<li>Der Polizei gemeldete Daten: nicht länger als gesetzlich vorgesehen.</li>'
  '<li>Gespräche mit dem Assistenten der Website: werden nicht archiviert. WhatsApp-Nachrichten: der Verlauf zur Vorbereitung der Antworten bleibt etwa 3 Tage in unseren Systemen; der Chat selbst bleibt danach in der WhatsApp-App.</li></ul>']),
 ('Wer die Daten außerdem verarbeitet', ['<p>Wir arbeiten mit einigen Dienstleistern, die Daten in unserem Auftrag und nur für die genannten Zwecke verarbeiten:</p><ul>'
  '<li><strong>Cloudflare</strong>: Hosting und Sicherheit der Website, Besuchsstatistik ohne Cookies.</li>'
  '<li><strong>Google</strong>: Buchungsregister (Google Tabellen), E-Mail, Schriftarten (Google Fonts) und Karte.</li>'
  '<li><strong>Stripe</strong> und <strong>PayPal</strong>: Zahlungen per Karte oder PayPal.</li>'
  '<li><strong>Anthropic</strong>: der Assistent der Website und Antwortentwürfe für WhatsApp-Nachrichten, die wir vor dem Senden immer prüfen.</li>'
  '<li><strong>Meta (WhatsApp)</strong>, <strong>Telnyx</strong> und <strong>Telegram</strong>: Empfang und Bearbeitung von WhatsApp-Nachrichten.</li>'
  '<li><strong>Booking.com, Airbnb und Agriturismo.it</strong>: erhalten nur die belegten Daten, um Doppelbuchungen zu vermeiden.</li>'
  '<li>Paketdienst, Bank, Steuerberater sowie, für gesetzliche Pflichten, Polizei und ISTAT.</li></ul>'
  '<p>Einige Dienstleister können Daten außerhalb der Europäischen Union verarbeiten (zum Beispiel in den USA). In diesen Fällen erfolgt die Übermittlung mit den Garantien der DSGVO, etwa dem EU-US Data Privacy Framework oder Standardvertragsklauseln.</p>']),
 ('Cookies und Statistik', ['<p id="cookie"><strong>Statistik.</strong> Wir zählen Besuche mit Cloudflare Web Analytics, das keine Cookies verwendet und Sie nicht identifiziert. Eine Einwilligung ist nicht nötig.</p>'
  '<p><strong>Betrieb.</strong> Die Website speichert in Ihrem Browser nur Ihre Auswahl im Banner. Bei der Zahlung können Stripe und PayPal technisch notwendige Cookies für die Zahlungssicherheit verwenden. Die Google-Maps-Karte auf der Startseite wird von Google bereitgestellt, das eigene Cookies setzen kann.</p>'
  '<p><strong>Werbung (Meta Pixel).</strong> Nur wenn Sie im Banner auf „Akzeptieren“ klicken, lädt die Website das Pixel der Meta Platforms Ireland Ltd., das Cookies verwendet, um die Ergebnisse unserer Werbung auf Facebook und Instagram zu messen: etwa ob Sie eine Seite besucht, ein Formular begonnen oder eine Anfrage gesendet haben. Für diese Daten ist Meta auch eigenständig verantwortlich, gemäß seiner <a href="https://www.facebook.com/privacy/policy/">Datenschutzrichtlinie</a>. Wenn Sie ablehnen, wird das Pixel nicht geladen.</p>'
  '<p>Sie können Ihre Entscheidung jederzeit über den Link „Cookies“ unten auf den Seiten ändern.</p>']),
 ('Ihre Rechte', ['<p>Sie können jederzeit Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Widerspruch oder Datenübertragbarkeit verlangen (Art. 15–22 DSGVO) und Ihre Einwilligung widerrufen, per E-Mail an <a href="mailto:info@liguira.it">info@liguira.it</a>. Sie haben außerdem das Recht, sich bei der italienischen Datenschutzbehörde (<a href="https://www.garanteprivacy.it">garanteprivacy.it</a>) oder der Behörde Ihres Landes zu beschweren.</p>'
  '<p>Die Angabe von Daten ist freiwillig; ohne die nötigen Daten können wir Ihre Buchung oder Bestellung jedoch nicht bearbeiten. Wir treffen keine automatisierten Entscheidungen über Sie.</p>']),
 ]),
}
CSS = open(os.path.join(BASE, 'adotta', 'legal.css')).read()
LANGS = {'it': 'privacy', 'en': 'en/privacy', 'de': 'de/privacy'}
for l, d in T.items():
    alt = ''.join(f'<link rel="alternate" hreflang="{x}" href="https://liguira.it/{p}/">' for x, p in LANGS.items())
    corpo = ''.join(f'<h2>{h}</h2>' + ''.join(b) for h, b in d['sections'])
    pagina = f'''<!DOCTYPE html>
<html lang="{l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{d['title']}</title>
<link rel="canonical" href="https://liguira.it/{LANGS[l]}/">{alt}
<style>{CSS}</style>
</head>
<body>
<header><div class="wrap"><a class="logo" href="{d['home']}"><small>Agriturismo</small>Li Guira</a><a class="back" href="{d['home']}">{d['back']}</a></div></header>
<main><div class="wrap">
<div class="eyebrow">{d['eyebrow']}</div>
<h1>{d['h1']}</h1>
<p class="updated">{d['upd']}: {AGG[l]} · <a href="/privacy/">IT</a> · <a href="/en/privacy/">EN</a> · <a href="/de/privacy/">DE</a></p>
{corpo}
</div></main>
<footer><div class="wrap">Agriturismo Li Guira · Contrada Cannavali SNC, 84075 Stio (SA) · <a href="mailto:info@liguira.it">info@liguira.it</a></div></footer>
</body>
</html>
'''
    out = os.path.join(BASE, LANGS[l]); os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w').write(pagina)
    print(l, len(pagina))
