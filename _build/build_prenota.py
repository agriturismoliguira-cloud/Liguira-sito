#!/usr/bin/env python3
"""Genera public/en/prenota/ e public/de/prenota/ dalla pagina italiana public/prenota/index.html.
Uso: python3 _build/build_prenota.py
Ogni testo italiano modificato nella pagina va aggiornato anche qui, altrimenti lo script si ferma."""
import os, sys, re, json

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public')
SRC = open(os.path.join(ROOT, 'prenota', 'index.html'), encoding='utf-8').read()

# Testi delle esperienze (nome, descrizione) e delle unità di prezzo che arrivano dall'API in italiano.
ESPT = {
 'en': {
  'colazione': ['Breakfast', 'Croissants, toast, homemade jams, fresh fruit, nuts and juice. Add it with a tick.'],
  'aperitivo': ['Sunset aperitivo', 'A board of local produce and Cilento wine under the shade sail, one evening of your stay. Included when you book on our website.'],
  'zainetto': ["The Miller's Backpack", "Map of the old mill trails of Stio and a farmhouse packed lunch."],
  'ebike': ['E-bike', 'For the trails and villages of the National Park. Half day €20, ask on site.'],
  'pasta': ['Fresh pasta class', 'Handmade pasta with local produce, and a tasting of Ostium, the olive oil from our own trees.'],
  'asado': ['Cilento asado', 'We light the fire pit on the estate for an open-air dinner.'],
  'bosco': ['Private aperitivo in the woods', 'Our bell tent among the trees all to yourselves, from the afternoon until sunset: a board of local produce, Cilento wine and a lantern.'],
 },
 'de': {
  'colazione': ['Frühstück', 'Croissants, Toast, hausgemachte Marmeladen, frisches Obst, Nüsse und Saft. Einfach mit einem Häkchen dazubuchen.'],
  'aperitivo': ['Aperitivo bei Sonnenuntergang', 'Eine Platte mit regionalen Produkten und Wein aus dem Cilento unter dem Sonnensegel, an einem Abend Ihres Aufenthalts. Inklusive bei Buchung über unsere Website.'],
  'zainetto': ['Müller-Rucksack', 'Karte der alten Mühlenwege von Stio und ein bäuerliches Lunchpaket.'],
  'ebike': ['E-Bike', 'Für die Wege und Dörfer des Nationalparks. Halber Tag 20 €, vor Ort anfragen.'],
  'pasta': ['Pasta-Kurs', 'Handgemachte Pasta mit regionalen Zutaten und eine Verkostung von Ostium, dem Olivenöl unserer eigenen Bäume.'],
  'asado': ['Asado aus dem Cilento', 'Wir entzünden die Feuerstelle auf dem Gelände für ein Abendessen unter freiem Himmel.'],
  'bosco': ['Privater Aperitivo im Wald', 'Unser Glockenzelt zwischen den Bäumen ganz für Sie allein, vom Nachmittag bis zum Sonnenuntergang: eine Platte mit regionalen Produkten, Wein aus dem Cilento und eine Laterne.'],
 },
}
UNITA = {
 'en': {'persona': 'person', 'bici al giorno': 'bike per day', 'persona a notte': 'person per night'},
 'de': {'persona': 'Person', 'bici al giorno': 'Rad pro Tag', 'persona a notte': 'Person pro Nacht'},
}

# (italiano, inglese, tedesco)
T = [
('<html lang="it">', '<html lang="en">', '<html lang="de">'),
('content="Prenota direttamente il tuo soggiorno a Li Guira, Stio (Cilento): miglior prezzo garantito, 10% di sconto e aperitivo al tramonto incluso."',
 'content="Book your stay at Li Guira, Stio (Cilento, Italy) directly: best price guaranteed, 10% off and a sunset aperitivo included."',
 'content="Buchen Sie Ihren Aufenthalt in Li Guira, Stio (Cilento, Italien) direkt: bester Preis, 10 % Rabatt und Aperitivo bei Sonnenuntergang inklusive."'),
('<link rel="canonical" href="https://liguira.it/prenota/">', '<link rel="canonical" href="https://liguira.it/en/prenota/">', '<link rel="canonical" href="https://liguira.it/de/prenota/">'),
('<title>Prenota — Agriturismo Li Guira</title>', '<title>Book — Agriturismo Li Guira</title>', '<title>Buchen – Agriturismo Li Guira</title>'),
('<a class="logo" href="/">Li Guira</a>', '<a class="logo" href="/en/">Li Guira</a>', '<a class="logo" href="/de/">Li Guira</a>'),
('<a href="/prenota/" hreflang="it" aria-current="true">IT</a><a href="/en/prenota/" hreflang="en">EN</a><a href="/de/prenota/" hreflang="de">DE</a>',
 '<a href="/prenota/" hreflang="it">IT</a><a href="/en/prenota/" hreflang="en" aria-current="true">EN</a><a href="/de/prenota/" hreflang="de">DE</a>',
 '<a href="/prenota/" hreflang="it">IT</a><a href="/en/prenota/" hreflang="en">EN</a><a href="/de/prenota/" hreflang="de" aria-current="true">DE</a>'),
('<div class="eyebrow">Prenotazione diretta</div>', '<div class="eyebrow">Book direct</div>', '<div class="eyebrow">Direkt buchen</div>'),
('<h1>Prenota il tuo soggiorno <em>a Li Guira.</em></h1>', '<h1>Book your stay <em>at Li Guira.</em></h1>', '<h1>Buchen Sie Ihren Aufenthalt <em>in Li Guira.</em></h1>'),
("Scegli le date e vedi subito cosa è libero. Paghi online l'acconto del 30% con carta o PayPal e la prenotazione è subito confermata. Cancellazione gratuita fino al giorno prima dell'arrivo (7 giorni prima ad agosto). Aperti dal 3 aprile al 7 novembre.",
 "Choose your dates and see straight away what is free. Pay the 30% deposit online by card or PayPal and your booking is confirmed at once. Free cancellation until the day before arrival (7 days before in August). Open from 3 April to 7 November.",
 "Wählen Sie Ihre Daten und sehen Sie sofort, was frei ist. Sie zahlen die Anzahlung von 30 % online per Karte oder PayPal, und Ihre Buchung ist sofort bestätigt. Kostenlose Stornierung bis zum Tag vor der Anreise (im August bis 7 Tage vorher). Geöffnet vom 3. April bis 7. November."),
('<label>Arrivo<input type="date" id="arrivo" required></label>', '<label>Arrival<input type="date" id="arrivo" required></label>', '<label>Anreise<input type="date" id="arrivo" required></label>'),
('<label>Partenza<input type="date" id="partenza" required></label>', '<label>Departure<input type="date" id="partenza" required></label>', '<label>Abreise<input type="date" id="partenza" required></label>'),
('<label>Ospiti<select id="ospiti"></select></label>', '<label>Guests<select id="ospiti"></select></label>', '<label>Gäste<select id="ospiti"></select></label>'),
('<button class="btn" type="submit">Verifica disponibilità</button>', '<button class="btn" type="submit">Check availability</button>', '<button class="btn" type="submit">Verfügbarkeit prüfen</button>'),
('<h2>I nostri alloggi</h2>', '<h2>Our apartments</h2>', '<h2>Unsere Unterkünfte</h2>'),
('>Scegli le date qui sopra per vedere disponibilità e prezzo esatto.</p>', '>Choose your dates above to see availability and the exact price.</p>', '>Wählen Sie oben Ihre Daten, um Verfügbarkeit und genauen Preis zu sehen.</p>'),
('<h2>Le esperienze</h2>', '<h2>Experiences</h2>', '<h2>Erlebnisse</h2>'),
(">Si aggiungono al momento della prenotazione. L'aperitivo al tramonto è incluso per chi prenota sul sito.</p>",
 ">Add them when you book. The sunset aperitivo is included when you book on our website.</p>",
 ">Sie werden bei der Buchung hinzugefügt. Der Aperitivo bei Sonnenuntergang ist bei Buchung über unsere Website inklusive.</p>"),
('<h2 id="titoloRis">Alloggi per le tue date</h2>', '<h2 id="titoloRis">Apartments for your dates</h2>', '<h2 id="titoloRis">Unterkünfte für Ihre Daten</h2>'),
('<h2>I tuoi dati</h2>', '<h2>Your details</h2>', '<h2>Ihre Daten</h2>'),
('<label>Nome<input name="nome"', '<label>First name<input name="nome"', '<label>Vorname<input name="nome"'),
('<label>Cognome<input name="cognome"', '<label>Last name<input name="cognome"', '<label>Nachname<input name="cognome"'),
('<label>Email<input name="email"', '<label>Email<input name="email"', '<label>E-Mail<input name="email"'),
('<label>Telefono / WhatsApp<input', '<label>Phone / WhatsApp<input', '<label>Telefon / WhatsApp<input'),
('alt="Il vassoio della colazione"', 'alt="The breakfast tray"', 'alt="Das Frühstückstablett"'),
("> Aggiungi la colazione con prodotti dell'azienda e del territorio</span>", "> Add breakfast with produce from our farm and the area</span>", "> Frühstück mit Produkten vom Hof und aus der Region hinzufügen</span>"),
("<legend>Come preferisci pagare l'acconto?</legend>", "<legend>How would you like to pay the deposit?</legend>", "<legend>Wie möchten Sie die Anzahlung bezahlen?</legend>"),
('> Carta, Apple Pay o Google Pay</label>', '> Card, Apple Pay or Google Pay</label>', '> Karte, Apple Pay oder Google Pay</label>'),
('> Link via email (Revolut)</label>', '> Link by email (Revolut)</label>', '> Link per E-Mail (Revolut)</label>'),
('<h3>Arricchisci il soggiorno</h3>', '<h3>Make more of your stay</h3>', '<h3>Mehr aus Ihrem Aufenthalt machen</h3>'),
('<label class="full">Note (orario di arrivo, cani, richieste)', '<label class="full">Notes (arrival time, dogs, requests)', '<label class="full">Anmerkungen (Ankunftszeit, Hunde, Wünsche)'),
('id="invia">Invia la richiesta</button>', 'id="invia">Book now</button>', 'id="invia">Jetzt buchen</button>'),
('id="indietro">Cambia alloggio</button>', 'id="indietro">Change apartment</button>', 'id="indietro">Unterkunft ändern</button>'),
('<h2 id="fattoTitolo">Richiesta inviata</h2>', '<h2 id="fattoTitolo">Request sent</h2>', '<h2 id="fattoTitolo">Anfrage gesendet</h2>'),
('aria-label="Foto e dettagli"><button class="x" type="button" aria-label="Chiudi">', 'aria-label="Photos and details"><button class="x" type="button" aria-label="Close">', 'aria-label="Fotos und Details"><button class="x" type="button" aria-label="Schließen">'),
('''title="Foto e dettagli dell'alloggio"''', 'title="Photos and details of the apartment"', 'title="Fotos und Details der Unterkunft"'),
# --- script
("var LANG='it', PRE_L='', ESPT={}, UNITA={};", "@L@", "@L@"),
("    casale:'Su due livelli: due camere, due bagni, salotto e terrazza panoramica con barbecue.',",
 "    casale:'On two levels: two bedrooms, two bathrooms, a living room and a panoramic terrace with barbecue.',",
 "    casale:'Auf zwei Ebenen: zwei Schlafzimmer, zwei Bäder, Wohnzimmer und Panoramaterrasse mit Grill.',"),
("    nido:'Primo piano, cucina-soggiorno con il camino di sempre. Pensato per le coppie.',",
 "    nido:'First floor, kitchen-living room with the old family fireplace. Made for couples.',",
 "    nido:'Erster Stock, Wohnküche mit dem alten Kamin. Ideal für Paare.',"),
("    ulivo:'Ampio appartamento con due bagni, per famiglie numerose o gruppi di amici.',",
 "    ulivo:'A spacious apartment with two bathrooms, for large families or groups of friends.',",
 "    ulivo:'Geräumige Wohnung mit zwei Bädern, für große Familien oder Freundesgruppen.',"),
("    gardenia:'Piano terra, travi in legno e cucina attrezzata, con la porta sul giardino.',",
 "    gardenia:'Ground floor, wooden beams and a fitted kitchen, with its door onto the garden.',",
 "    gardenia:'Erdgeschoss, Holzbalken und ausgestattete Küche, mit Tür zum Garten.',"),
("    fienile:'Camera al piano terra con bagno accessibile alle persone con disabilità.',",
 "    fienile:'Ground-floor room with a wheelchair-accessible bathroom.',",
 "    fienile:'Zimmer im Erdgeschoss mit barrierefreiem Bad.',"),
('''    quercia:"Il Nido e L'Ulivo insieme: tre bagni e cucina grande per i gruppi."''',
 '''    quercia:"Il Nido and L'Ulivo together: three bathrooms and a big kitchen for groups."''',
 '''    quercia:"Il Nido und L'Ulivo zusammen: drei Bäder und eine große Küche für Gruppen."'''),
("var MOTIVO = {ospiti:'Troppi ospiti per questo alloggio', occupato:'Già prenotato in queste date', minimo:'Soggiorno minimo: {n} notti'};",
 "var MOTIVO = {ospiti:'Too many guests for this apartment', occupato:'Already booked on these dates', minimo:'Minimum stay: {n} nights'};",
 "var MOTIVO = {ospiti:'Zu viele Gäste für diese Unterkunft', occupato:'An diesen Daten bereits gebucht', minimo:'Mindestaufenthalt: {n} Nächte'};"),
(r"var ERR = {date:'Scegli le date di arrivo e partenza.', ordine:'La partenza deve essere dopo l\u2019arrivo.', passato:'Le date sono nel passato.',",
 r"var ERR = {date:'Choose your arrival and departure dates.', ordine:'Departure must be after arrival.', passato:'These dates are in the past.',",
 r"var ERR = {date:'Wählen Sie An- und Abreisedatum.', ordine:'Die Abreise muss nach der Anreise liegen.', passato:'Diese Daten liegen in der Vergangenheit.',"),
(r"chiuso:'Siamo aperti dal 3 aprile all\u20198 novembre 2027 (ultima notte il 7).', lungo:'Per soggiorni oltre 30 notti scrivici su WhatsApp.',",
 r"chiuso:'We are open from 3 April to 8 November 2027 (last night 7 November).', lungo:'For stays of more than 30 nights, message us on WhatsApp.',",
 r"chiuso:'Wir haben vom 3. April bis 8. November 2027 geöffnet (letzte Nacht am 7.).', lungo:'Für Aufenthalte über 30 Nächte schreiben Sie uns per WhatsApp.',"),
("servizio:'Il calendario non risponde in questo momento. Riprova tra poco o scrivici su WhatsApp.',",
 "servizio:'The calendar is not responding right now. Please try again shortly or message us on WhatsApp.',",
 "servizio:'Der Kalender antwortet gerade nicht. Bitte versuchen Sie es gleich noch einmal oder schreiben Sie uns per WhatsApp.',"),
("occupato:'Nel frattempo queste date sono state prenotate. Scegline altre.', contatti:'Controlla nome, cognome ed email.',",
 "occupato:'These dates have just been booked. Please choose others.', contatti:'Please check your name and email.',",
 "occupato:'Diese Daten wurden gerade gebucht. Bitte wählen Sie andere.', contatti:'Bitte prüfen Sie Vorname, Nachname und E-Mail.',"),
("'non configurato':'Le prenotazioni online non sono attive in questo momento: scrivici su WhatsApp o a info@liguira.it.'};",
 "'non configurato':'Online booking is not available right now: message us on WhatsApp or write to info@liguira.it.'};",
 "'non configurato':'Die Online-Buchung ist gerade nicht verfügbar: Schreiben Sie uns per WhatsApp oder an info@liguira.it.'};"),
("msg('Questo alloggio non è disponibile per le date scelte.');", "msg('This apartment is not available on the dates you chose.');", "msg('Diese Unterkunft ist an den gewählten Daten nicht verfügbar.');"),
(r"var eur = function(n){return n.toLocaleString('it-IT')+' \u20ac'};", r"var eur = function(n){return '\u20ac'+n.toLocaleString('en-GB')};", r"var eur = function(n){return n.toLocaleString('de-DE')+' \u20ac'};"),
("sp.textContent='  fino a '+a.ospiti+' ospiti';", "sp.textContent='  up to '+a.ospiti+' guests';", "sp.textContent='  bis zu '+a.ospiti+' Gäste';", 2),
("dl.textContent='Foto e dettagli';", "dl.textContent='Photos and details';", "dl.textContent='Fotos und Details';", 2),
("pr.innerHTML='<span>da </span><strong></strong><span> a notte</span>';", "pr.innerHTML='<span>from </span><strong></strong><span> per night</span>';", "pr.innerHTML='<span>ab </span><strong></strong><span> pro Nacht</span>';"),
("bt.textContent='Scegli le date';", "bt.textContent='Choose dates';", "bt.textContent='Daten wählen';"),
("d.esperienze=[{id:'colazione',nome:'Colazione',", "d.esperienze=[{id:'colazione',nome:'Breakfast',", "d.esperienze=[{id:'colazione',nome:'Frühstück',"),
(r"pz.textContent=e.tipo==='incluso'?'Incluso':(e.prezzo+' \u20ac a '+e.unita+(e.min?' (min. '+e.min+')':''));",
 r"pz.textContent=e.tipo==='incluso'?'Included':('\u20ac'+e.prezzo+' per '+e.unita+(e.min?' (min. '+e.min+')':''));",
 r"pz.textContent=e.tipo==='incluso'?'Inklusive':(e.prezzo+' \u20ac pro '+e.unita+(e.min?' (mind. '+e.min+')':''));"),
("o.textContent=i+(i===1?' ospite':' ospiti');", "o.textContent=i+(i===1?' guest':' guests');", "o.textContent=i+(i===1?' Gast':' Gäste');"),
(r"""$('lista').innerHTML='<p style="color:var(--cenere)">Controllo il calendario\u2026</p>';""",
 r"""$('lista').innerHTML='<p style="color:var(--cenere)">Checking the calendar\u2026</p>';""",
 r"""$('lista').innerHTML='<p style="color:var(--cenere)">Kalender wird geprüft\u2026</p>';"""),
("msg(ERR[d.errore]||'Qualcosa non va. Riprova.');", "msg(ERR[d.errore]||'Something went wrong. Please try again.');", "msg(ERR[d.errore]||'Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.');"),
(r"$('titoloRis').textContent='Dal '+fmt(d.arrivo)+' al '+fmt(d.partenza)+' \u00b7 '+d.notti+(d.notti===1?' notte':' notti');",
 r"$('titoloRis').textContent=fmt(d.arrivo)+' \u2192 '+fmt(d.partenza)+' \u00b7 '+d.notti+(d.notti===1?' night':' nights');",
 r"$('titoloRis').textContent='Vom '+fmt(d.arrivo)+' bis '+fmt(d.partenza)+' \u00b7 '+d.notti+(d.notti===1?' Nacht':' Nächte');"),
(r"pr.lastChild.textContent='totale \u00b7 prezzo diretto, 10% in meno dei portali';",
 r"pr.lastChild.textContent='total \u00b7 direct price, 10% less than on booking sites';",
 r"pr.lastChild.textContent='gesamt \u00b7 Direktpreis, 10 % günstiger als auf Buchungsportalen';"),
("bt.textContent='Scegli';", "bt.textContent='Select';", "bt.textContent='Auswählen';"),
("s.textContent=(MOTIVO[a.motivo]||'Non disponibile')", "s.textContent=(MOTIVO[a.motivo]||'Not available')", "s.textContent=(MOTIVO[a.motivo]||'Nicht verfügbar')"),
("msg('Nessun alloggio libero per queste date. Prova altre date o scrivici su WhatsApp.');",
 "msg('Nothing is free on these dates. Try other dates or message us on WhatsApp.');",
 "msg('An diesen Daten ist nichts frei. Versuchen Sie andere Daten oder schreiben Sie uns per WhatsApp.');"),
("g.textContent='Incluso';", "g.textContent='Included';", "g.textContent='Inklusive';"),
(r"lab.appendChild(document.createTextNode(e.prezzo+' \u20ac a '+e.unita+(e.min?' (min. '+e.min+')':'')+(e.tipo==='richiesta'?' \u00b7 da confermare':'')));",
 r"lab.appendChild(document.createTextNode('\u20ac'+e.prezzo+' per '+e.unita+(e.min?' (min. '+e.min+')':'')+(e.tipo==='richiesta'?' \u00b7 to be confirmed':'')));",
 r"lab.appendChild(document.createTextNode(e.prezzo+' \u20ac pro '+e.unita+(e.min?' (mind. '+e.min+')':'')+(e.tipo==='richiesta'?' \u00b7 nach Bestätigung':'')));"),
("s1.setAttribute('aria-label','Numero di bici');", "s1.setAttribute('aria-label','Number of bikes');", "s1.setAttribute('aria-label','Anzahl der Räder');"),
("opzioni(s1,1,mb,'bici','bici',mb);", "opzioni(s1,1,mb,'bike','bikes',mb);", "opzioni(s1,1,mb,'Rad','Räder',mb);"),
("s2.setAttribute('aria-label','Numero di giorni'); opzioni(s2,1,stato.notti,'giorno','giorni',1);",
 "s2.setAttribute('aria-label','Number of days'); opzioni(s2,1,stato.notti,'day','days',1);",
 "s2.setAttribute('aria-label','Anzahl der Tage'); opzioni(s2,1,stato.notti,'Tag','Tage',1);"),
("s3.setAttribute('aria-label','Numero di persone'); opzioni(s3,e.min||1,stato.ospiti,'persona','persone',stato.ospiti);",
 "s3.setAttribute('aria-label','Number of people'); opzioni(s3,e.min||1,stato.ospiti,'person','people',stato.ospiti);",
 "s3.setAttribute('aria-label','Anzahl der Personen'); opzioni(s3,e.min||1,stato.ospiti,'Person','Personen',stato.ospiti);"),
("+(stato.ospiti==1?' ospite':' ospiti');", "+(stato.ospiti==1?' guest':' guests');", "+(stato.ospiti==1?' Gast':' Gäste');"),
(r"t.appendChild(document.createTextNode('Totale '+eur(tot)+(col||ie.f?' (con gli extra scelti)':'')+' \u00b7 acconto da pagare per confermare: '+eur(acc)));",
 r"t.appendChild(document.createTextNode('Total '+eur(tot)+(col||ie.f?' (with the extras you chose)':'')+' \u00b7 deposit to pay to confirm: '+eur(acc)));",
 r"t.appendChild(document.createTextNode('Gesamt '+eur(tot)+(col||ie.f?' (mit den gewählten Extras)':'')+' \u00b7 Anzahlung zur Bestätigung: '+eur(acc)));"),
("t.appendChild(document.createTextNode('Esperienze da confermare: '+eur(ie.r)+', da pagare a parte.'))",
 "t.appendChild(document.createTextNode('Experiences to be confirmed: '+eur(ie.r)+', paid separately.'))",
 "t.appendChild(document.createTextNode('Erlebnisse nach Bestätigung: '+eur(ie.r)+', separat zu bezahlen.'))"),
(r"$('colPrezzo').textContent='9 \u20ac a persona a notte: '+eur(stato.colazione)+' per '+stato.ospiti+(stato.ospiti==1?' persona':' persone')+' e '+stato.notti+(stato.notti==1?' notte':' notti');",
 r"$('colPrezzo').textContent='\u20ac9 per person per night: '+eur(stato.colazione)+' for '+stato.ospiti+(stato.ospiti==1?' person':' people')+' and '+stato.notti+(stato.notti==1?' night':' nights');",
 r"$('colPrezzo').textContent='9 \u20ac pro Person und Nacht: '+eur(stato.colazione)+' für '+stato.ospiti+(stato.ospiti==1?' Person':' Personen')+' und '+stato.notti+(stato.notti==1?' Nacht':' Nächte');"),
(r"$('condizioni').textContent='Paghi subito l\u2019acconto del 30% con carta o PayPal e la prenotazione \u00e8 confermata (con Revolut ti mandiamo il link via email e le date restano bloccate per 24 ore); il saldo e la tassa di soggiorno si pagano in struttura. Cancellazione gratuita fino a '+(g==1?'1 giorno':g+' giorni')+' prima dell\u2019arrivo, con rimborso dell\u2019acconto'+(g>1?' (regola per i soggiorni in agosto)':'')+'; dopo, l\u2019acconto non è rimborsabile.';",
 r"$('condizioni').textContent='You pay the 30% deposit now by card or PayPal and your booking is confirmed (with Revolut we email you a link and hold the dates for 24 hours); the balance and the local tourist tax are paid on site. Free cancellation until '+(g==1?'1 day':g+' days')+' before arrival, with a refund of the deposit'+(g>1?' (rule for stays in August)':'')+'; after that the deposit is non-refundable.';",
 r"$('condizioni').textContent='Sie zahlen jetzt die Anzahlung von 30 % per Karte oder PayPal, und Ihre Buchung ist bestätigt (bei Revolut senden wir Ihnen einen Link per E-Mail und halten die Daten 24 Stunden frei); der Restbetrag und die Kurtaxe werden vor Ort bezahlt. Kostenlose Stornierung bis '+(g==1?'1 Tag':g+' Tage')+' vor der Anreise, mit Rückerstattung der Anzahlung'+(g>1?' (Regel für Aufenthalte im August)':'')+'; danach ist die Anzahlung nicht erstattungsfähig.';"),
(r"$('fattoTitolo').textContent='Ultimo passo: paga l\u2019acconto';", r"$('fattoTitolo').textContent='Last step: pay the deposit';", r"$('fattoTitolo').textContent='Letzter Schritt: Anzahlung bezahlen';"),
(r"$('fattoTesto').textContent='Il codice della tua prenotazione è '+d.id+'. Paga ora l\u2019acconto di '+eur(d.acconto)+' con PayPal o con la tua carta: appena il pagamento va a buon fine la prenotazione è confermata e ricevi la conferma via email.';",
 r"$('fattoTesto').textContent='Your booking code is '+d.id+'. Pay the deposit of '+eur(d.acconto)+' now with PayPal or your card: as soon as the payment goes through, your booking is confirmed and you receive the confirmation by email.';",
 r"$('fattoTesto').textContent='Ihr Buchungscode ist '+d.id+'. Bezahlen Sie jetzt die Anzahlung von '+eur(d.acconto)+' mit PayPal oder Ihrer Karte: Sobald die Zahlung erfolgt ist, ist Ihre Buchung bestätigt und Sie erhalten die Bestätigung per E-Mail.';"),
(r"$('ppMsg').textContent='Pagamento in corso\u2026';", r"$('ppMsg').textContent='Processing payment\u2026';", r"$('ppMsg').textContent='Zahlung wird verarbeitet\u2026';"),
("$('ppMsg').textContent='Il pagamento è stato rifiutato: prova con un altro metodo.';", "$('ppMsg').textContent='The payment was declined: please try another method.';", "$('ppMsg').textContent='Die Zahlung wurde abgelehnt: Bitte versuchen Sie eine andere Zahlungsart.';"),
("$('fattoTitolo').textContent='Prenotazione confermata';", "$('fattoTitolo').textContent='Booking confirmed';", "$('fattoTitolo').textContent='Buchung bestätigt';", 2),
(r"$('fattoTesto').textContent='Grazie! Abbiamo ricevuto l\u2019acconto di '+eur(d.acconto)+'. La tua prenotazione '+d.id+' è confermata: trovi il riepilogo nella tua email. A presto a Li Guira!';",
 r"$('fattoTesto').textContent='Thank you! We have received your deposit of '+eur(d.acconto)+'. Your booking '+d.id+' is confirmed: you will find the summary in your email. See you soon at Li Guira!';",
 r"$('fattoTesto').textContent='Vielen Dank! Wir haben Ihre Anzahlung von '+eur(d.acconto)+' erhalten. Ihre Buchung '+d.id+' ist bestätigt: Die Zusammenfassung finden Sie in Ihrer E-Mail. Bis bald in Li Guira!';"),
("$('ppMsg').textContent='Pagamento annullato. Le date restano bloccate per 24 ore: puoi riprovare qui, oppure ti mandiamo un link via email.'",
 "$('ppMsg').textContent='Payment cancelled. We hold the dates for 24 hours: you can try again here, or we will email you a link.'",
 "$('ppMsg').textContent='Zahlung abgebrochen. Wir halten die Daten 24 Stunden frei: Sie können es hier erneut versuchen, oder wir senden Ihnen einen Link per E-Mail.'"),
("$('ppMsg').textContent='Il pagamento non è riuscito. Riprova, oppure scrivici su WhatsApp: le date restano bloccate per 24 ore.'",
 "$('ppMsg').textContent='The payment did not go through. Please try again, or message us on WhatsApp: we hold the dates for 24 hours.'",
 "$('ppMsg').textContent='Die Zahlung ist fehlgeschlagen. Bitte versuchen Sie es erneut oder schreiben Sie uns per WhatsApp: Wir halten die Daten 24 Stunden frei.'"),
("&locale=it_IT&", "&locale=en_GB&", "&locale=de_DE&"),
("$('ppMsg').textContent='PayPal non si è caricato: ti mandiamo il link di pagamento via email entro 24 ore.'",
 "$('ppMsg').textContent='PayPal did not load: we will email you a payment link within 24 hours.'",
 "$('ppMsg').textContent='PayPal wurde nicht geladen: Wir senden Ihnen innerhalb von 24 Stunden einen Zahlungslink per E-Mail.'"),
(r"$('fattoTitolo').textContent='Ti portiamo al pagamento\u2026';", r"$('fattoTitolo').textContent='Taking you to payment\u2026';", r"$('fattoTitolo').textContent='Weiter zur Zahlung\u2026';"),
("$('fattoTesto').textContent='Codice prenotazione '+d.id+'. Acconto da pagare: '+eur(d.acconto)+'.';",
 "$('fattoTesto').textContent='Booking code '+d.id+'. Deposit to pay: '+eur(d.acconto)+'.';",
 "$('fattoTesto').textContent='Buchungscode '+d.id+'. Zu zahlende Anzahlung: '+eur(d.acconto)+'.';"),
("$('fattoTitolo').textContent='Richiesta inviata'; $('fattoTesto').textContent='Non siamo riusciti ad aprire il pagamento. Le date restano bloccate per 24 ore: ti mandiamo il link di pagamento via email. Codice: '+d.id+'.'",
 "$('fattoTitolo').textContent='Request sent'; $('fattoTesto').textContent='We could not open the payment page. We hold the dates for 24 hours and will email you a payment link. Code: '+d.id+'.'",
 "$('fattoTitolo').textContent='Anfrage gesendet'; $('fattoTesto').textContent='Die Zahlungsseite konnte nicht geöffnet werden. Wir halten die Daten 24 Stunden frei und senden Ihnen einen Zahlungslink per E-Mail. Code: '+d.id+'.'"),
("$('fattoTitolo').textContent='Pagamento annullato'; $('fattoTesto').textContent='Nessun addebito. Le date della prenotazione '+ann+' restano bloccate per 24 ore: ti mandiamo un link di pagamento via email, oppure scrivici su WhatsApp.';",
 "$('fattoTitolo').textContent='Payment cancelled'; $('fattoTesto').textContent='You have not been charged. We hold the dates of booking '+ann+' for 24 hours: we will email you a payment link, or message us on WhatsApp.';",
 "$('fattoTitolo').textContent='Zahlung abgebrochen'; $('fattoTesto').textContent='Es wurde nichts abgebucht. Wir halten die Daten der Buchung '+ann+' 24 Stunden frei: Wir senden Ihnen einen Zahlungslink per E-Mail, oder schreiben Sie uns per WhatsApp.';"),
(r"$('fattoTitolo').textContent='Verifica del pagamento\u2026';", r"$('fattoTitolo').textContent='Checking the payment\u2026';", r"$('fattoTitolo').textContent='Zahlung wird geprüft\u2026';"),
(r"$('fattoTesto').textContent='Grazie! Abbiamo ricevuto l\u2019acconto di '+eur(+v.importo)+'. La tua prenotazione '+v.id+' è confermata: trovi il riepilogo nella tua email. A presto a Li Guira!'",
 r"$('fattoTesto').textContent='Thank you! We have received your deposit of '+eur(+v.importo)+'. Your booking '+v.id+' is confirmed: you will find the summary in your email. See you soon at Li Guira!'",
 r"$('fattoTesto').textContent='Vielen Dank! Wir haben Ihre Anzahlung von '+eur(+v.importo)+' erhalten. Ihre Buchung '+v.id+' ist bestätigt: Die Zusammenfassung finden Sie in Ihrer E-Mail. Bis bald in Li Guira!'"),
("$('fattoTitolo').textContent='Pagamento in verifica'; $('fattoTesto').textContent='Non vediamo ancora il pagamento. Se hai pagato, riceverai la conferma via email a breve; altrimenti scrivici su WhatsApp.'",
 "$('fattoTitolo').textContent='Payment being checked'; $('fattoTesto').textContent='We cannot see the payment yet. If you have paid, you will receive the confirmation by email shortly; otherwise message us on WhatsApp.'",
 "$('fattoTitolo').textContent='Zahlung wird geprüft'; $('fattoTesto').textContent='Wir sehen die Zahlung noch nicht. Wenn Sie bezahlt haben, erhalten Sie in Kürze die Bestätigung per E-Mail; andernfalls schreiben Sie uns per WhatsApp.'"),
("$('fattoTitolo').textContent='Pagamento in verifica'; $('fattoTesto').textContent='Riceverai la conferma via email a breve.'",
 "$('fattoTitolo').textContent='Payment being checked'; $('fattoTesto').textContent='You will receive the confirmation by email shortly.'",
 "$('fattoTitolo').textContent='Zahlung wird geprüft'; $('fattoTesto').textContent='Sie erhalten in Kürze die Bestätigung per E-Mail.'"),
(r"$('invia').textContent='Invio\u2026';", r"$('invia').textContent='Sending\u2026';", r"$('invia').textContent='Wird gesendet\u2026';"),
("$('invia').textContent='Invia la richiesta';", "$('invia').textContent='Book now';", "$('invia').textContent='Jetzt buchen';", 2),
("msg(ERR[d.errore]||'Invio non riuscito. Riprova o scrivici su WhatsApp.');", "msg(ERR[d.errore]||'Sending failed. Please try again or message us on WhatsApp.');", "msg(ERR[d.errore]||'Senden fehlgeschlagen. Bitte versuchen Sie es erneut oder schreiben Sie uns per WhatsApp.');"),
(r"$('fattoTesto').textContent='Grazie! Il codice della tua richiesta è '+d.id+'. Abbiamo bloccato le date per 24 ore: a breve ricevi via email il link di pagamento'+(document.querySelector('input[name=pagamento]:checked').value==='paypal'?' PayPal':'')+' per l\u2019acconto di '+eur(d.acconto)+'. Con il pagamento la prenotazione è confermata.';",
 r"$('fattoTesto').textContent='Thank you! Your request code is '+d.id+'. We are holding the dates for 24 hours: you will shortly receive by email the'+(document.querySelector('input[name=pagamento]:checked').value==='paypal'?' PayPal':'')+' payment link for the deposit of '+eur(d.acconto)+'. Your booking is confirmed once it is paid.';",
 r"$('fattoTesto').textContent='Vielen Dank! Ihr Anfragecode ist '+d.id+'. Wir halten die Daten 24 Stunden frei: Sie erhalten in Kürze per E-Mail den'+(document.querySelector('input[name=pagamento]:checked').value==='paypal'?' PayPal-':'')+'Zahlungslink für die Anzahlung von '+eur(d.acconto)+'. Mit der Zahlung ist Ihre Buchung bestätigt.';"),
]

ITALIANO = [' il ', ' della ', ' degli ', ' sono ', ' per le ', ' alloggio', ' ospiti', 'Prenota', ' con il ', ' che ', 'Scegli', 'acconto', 'giorni']

def build(lang):
    i = 1 if lang == 'en' else 2
    s = SRC
    for row in T:
        it, tr = row[0], row[i]
        n = row[3] if len(row) > 3 else 1
        c = s.count(it)
        if c != n:
            sys.exit(f'[{lang}] testo italiano trovato {c} volte invece di {n}: {it[:90]}')
        if tr == '@L@':
            tr = f"var LANG='{lang}', PRE_L='/{lang}', ESPT={json.dumps(ESPT[lang], ensure_ascii=False)}, UNITA={json.dumps(UNITA[lang], ensure_ascii=False)};"
        s = s.replace(it, tr)
    out = os.path.join(ROOT, lang, 'prenota')
    os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(s)
    vis = re.sub(r'<style.*?</style>|<[^>]+>', ' ', s, flags=re.S)
    vis = re.sub(r"ESPT=\{.*?\}, UNITA=\{.*?\};", '', vis)
    for w in ITALIANO:
        k = vis.count(w)
        if k: print(f'[{lang}] attenzione, "{w.strip()}" compare {k} volte')
    print(lang, 'ok', len(s))

for L in ('en', 'de'):
    build(L)
