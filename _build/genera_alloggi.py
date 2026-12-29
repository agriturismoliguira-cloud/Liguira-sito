#!/usr/bin/env python3
"""Genera le schede degli alloggi (public/alloggi/<id>/index.html) dal modello della scheda del Nido.
Uso: python3 _build/genera_alloggi.py"""
import os, re, json, html

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public')
TPL = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scheda_modello.html'), encoding='utf-8').read()

A = {
 'nido': dict(nome='Il Nido', eyebrow='Alloggio per due',
   fatti=['2 ospiti', '1 camera', 'letto matrimoniale', '1 bagno', 'primo piano'],
   titolo='Un rifugio <em>per due.</em>',
   testo=["<i>Con L'Ulivo, era la casa delle estati di famiglia.</i> Il Nido è un appartamento al primo piano, sopra l'antica stalla della tenuta del Cinquecento. Si entra nel soggiorno con il camino in mattoni e le poltrone, accanto la cucina con il tavolo da pranzo.",
          "La camera, luminosa e silenziosa, ha il letto matrimoniale, l'armadio e uno scrittoio sotto lo specchio. Il bagno è rivestito di maioliche colorate. Intorno ci sono 40 ettari di uliveto e bosco, e la sera il cielo senza luci."],
   servizi=['Soggiorno con camino in mattoni', 'Cucina attrezzata con forno', 'Camera con letto matrimoniale', 'Bagno privato con maioliche', 'Wi-Fi veloce, spazio per lavorare', 'Riscaldamento', 'Cani benvenuti', 'Parcheggio gratuito in tenuta'],
   nota="Il Nido si può prenotare anche insieme all'Ulivo come <a href=\"/alloggi/quercia/\">La Quercia</a>, fino a 9 ospiti.",
   foto=[('nido/01', 'Il soggiorno con il camino e la cucina'), ('nido/02', 'Il soggiorno'), ('nido/03', 'La cucina attrezzata'), ('nido/04', 'La camera matrimoniale'), ('nido/05', 'La camera, con lo scrittoio'), ('nido/06', 'Armadio e scrittoio'), ('nido/07', 'Il bagno con le maioliche')]),
 'casale': dict(nome='Il Casale', eyebrow='Il cuore storico della tenuta',
   fatti=['4 ospiti', '2 camere', '2 letti matrimoniali', '2 bagni', 'su due livelli'],
   titolo='Il rifugio delle pecore, <em>del Cinquecento.</em>',
   testo=["<i>Il rifugio per le pecore del Cinquecento</i> è oggi la casa più ampia di Li Guira: una torre in pietra su due livelli, con due ingressi e la scala esterna che sale alla terrazza panoramica con il barbecue.",
          "Dentro, un grande salotto sotto le travi di legno, la zona pranzo con la scala a chiocciola e la cucina. Due camere con letto matrimoniale (uno alla francese) e due bagni: uno ha la finestra che guarda le montagne."],
   servizi=['Grande salotto con travi a vista', 'Cucina attrezzata e zona pranzo', 'Due camere matrimoniali', 'Due bagni', 'Terrazza panoramica con barbecue', 'Wi-Fi veloce', 'Riscaldamento', 'Cani benvenuti', 'Parcheggio gratuito in tenuta', 'Letto singolo aggiuntivo su richiesta'],
   nota='',
   foto=[('casale/09', 'Il Casale, con la scala in pietra e l\u2019arco'), ('casale/12', 'Il terrazzo con le poltrone e la vista sugli ulivi'), ('casale/19', 'Il tavolo in pietra e il barbecue sulla terrazza'), ('casale/13', 'Il pergolato con vista sulle montagne'), ('casale/14', 'La parete in pietra con le carte antiche'), ('casale/15', 'La nicchia in pietra con l\u2019anfora'), ('casale/16', 'La parete in pietra con l\u2019antica bilancia di rame'), ('casale/01', 'Il salotto sotto le travi'), ('casale/11', 'Il salotto e la scala a chiocciola'), ('casale/02', 'La torre in pietra con la scala esterna'), ('casale/03', 'Il salotto'), ('casale/04', 'La zona pranzo e la scala a chiocciola'), ('casale/05', 'La cucina'), ('casale/10', 'La cucina sotto il tetto in legno'), ('casale/06', 'La prima camera matrimoniale'), ('casale/07', 'La seconda camera'), ('casale/08', 'Il bagno con vista sulle montagne'), ('casale/17', 'Il lavabo sul piano in legno'), ('casale/18', 'Il bagno con la finestra sulle montagne')]),
 'gardenia': dict(nome='La Gardenia', eyebrow='Per piccole famiglie',
   fatti=['4 ospiti', '1 camera', 'matrimoniale + 2 singoli', '1 bagno', 'piano terra'],
   titolo='Un tempo <em>la legnaia.</em>',
   testo=["<i>Un tempo qui si teneva la legna per l'inverno.</i> La Gardenia è al piano terra, con la porta sul giardino: un soggiorno con cucina attrezzata, il tavolo da pranzo e il divano, sotto i soffitti alti e le travi di legno.",
          "La camera è una sola, ampia, con il letto matrimoniale e due letti singoli: pensata per una famiglia con due bambini o per due coppie di amici. Il bagno ha la doccia e le maioliche colorate."],
   servizi=['Cucina attrezzata con forno', 'Soggiorno con divano e tavolo da pranzo', 'Camera con matrimoniale e 2 singoli', 'Bagno con doccia e maioliche', 'Porta sul giardino', 'Wi-Fi veloce', 'Riscaldamento', 'Cani benvenuti', 'Parcheggio gratuito in tenuta'],
   nota='',
   foto=[('gardenia/08', 'La Gardenia, con il portico al sole'), ('gardenia/01', 'Il soggiorno con la cucina'), ('gardenia/02', 'La camera, con il matrimoniale e due singoli'), ('gardenia/03', 'La camera'), ('gardenia/04', 'La camera, verso la finestra'), ('gardenia/09', 'La camera sotto le travi'), ('gardenia/10', 'La camera, con il matrimoniale e i due singoli'), ('gardenia/05', 'La cucina attrezzata'), ('gardenia/06', 'L\u2019angolo divano'), ('gardenia/07', 'Il bagno con le maioliche')]),
 'fienile': dict(nome='Il Fienile', eyebrow='Alloggio per due',
   fatti=['2 ospiti', '1 camera', 'letto matrimoniale', 'bagno accessibile', 'piano terra'],
   titolo='La stalla delle mucche, <em>oggi una camera.</em>',
   testo=["<i>Era la stalla delle mucche: le travi sono quelle di allora.</i> Il Fienile è una camera al piano terra, con il soffitto in legno, il letto matrimoniale, l'armadio e uno scrittoio.",
          "Davanti alla porta c'è il portico in pietra con un tavolino all'aperto, per la colazione o un bicchiere la sera. Il bagno è accessibile alle persone con disabilità. Non ha cucina: la colazione si può chiedere a parte."],
   servizi=['Camera con letto matrimoniale', 'Soffitto con travi di legno', 'Frigorifero in camera', 'Bagno accessibile con doccia', 'Portico in pietra con tavolino', 'Wi-Fi veloce', 'Riscaldamento', 'Cani benvenuti', 'Parcheggio gratuito in tenuta'],
   nota='',
   foto=[('fienile/01', 'Il portico con l\u2019arco in pietra, davanti alla camera'), ('fienile/02', 'La camera con il letto matrimoniale'), ('fienile/03', 'La camera, sotto le travi'), ('fienile/04', 'La camera'), ('fienile/05', 'La camera, con armadio e finestra'), ('fienile/06', 'La camera, con armadio e scrittoio'), ('fienile/07', 'Lo scrittoio con il frigorifero'), ('fienile/08', 'Il bagno accessibile'), ('fienile/09', 'La doccia con le maioliche'), ('fienile/10', 'Il tavolino sotto il portico')]),
 'ulivo': dict(nome="L'Ulivo", eyebrow='Per famiglie e gruppi',
   fatti=['7 ospiti', '2 camere', '2 bagni', 'primo piano'],
   titolo="L'ulivo secolare <em>davanti alla porta.</em>",
   testo=["<i>Prende il nome dall'ulivo secolare davanti alla porta.</i> L'Ulivo è un ampio appartamento al primo piano, pensato per famiglie numerose o gruppi di amici che passano le giornate fuori, tra sentieri, fiume e tavoli all'aperto.",
          "Una camera ha il letto matrimoniale e due singoli, l'altra il matrimoniale e un singolo. I bagni sono due, entrambi con doccia e maioliche. Non ha cucina: la colazione si può chiedere a parte, oppure si prenota insieme al Nido come La Quercia."],
   servizi=['Camera con matrimoniale e 2 singoli', 'Camera con matrimoniale e 1 singolo', 'Due bagni con doccia', 'Wi-Fi veloce', 'Riscaldamento', 'Cani benvenuti', 'Parcheggio gratuito in tenuta'],
   nota="Con il Nido diventa <a href=\"/alloggi/quercia/\">La Quercia</a>, fino a 9 ospiti, con cucina e camino.",
   foto=[('ulivo/01', 'La camera con il matrimoniale e due singoli'), ('ulivo/02', 'La camera e il bagno'), ('ulivo/03', 'La camera grande'), ('ulivo/04', 'La seconda camera'), ('ulivo/05', 'La camera grande, verso l\u2019ingresso'), ('ulivo/06', 'Uno dei due bagni')]),
 'quercia': dict(nome='La Quercia', eyebrow='Per gruppi fino a 9',
   fatti=['9 ospiti', '3 camere', '3 bagni', 'cucina e camino', 'primo piano'],
   titolo="Il Nido e L'Ulivo, <em>insieme.</em>",
   testo=["<i>Come la quercia secolare ai margini del terreno.</i> La Quercia unisce Il Nido e L'Ulivo in un'unica casa per i gruppi più numerosi: tre camere, tre bagni, la cucina e il soggiorno con il camino in mattoni.",
          "Le camere sono quelle del Nido (matrimoniale) e dell'Ulivo (matrimoniale con due singoli, matrimoniale con un singolo). È la soluzione per due famiglie in viaggio insieme o per un gruppo di amici."],
   servizi=['Soggiorno con camino in mattoni', 'Cucina attrezzata con forno', 'Tre camere, fino a 9 ospiti', 'Tre bagni', 'Wi-Fi veloce', 'Riscaldamento', 'Cani benvenuti', 'Parcheggio gratuito in tenuta'],
   nota="Si può prenotare solo quando Il Nido e L'Ulivo sono entrambi liberi.",
   foto=[('nido/01', 'Il soggiorno con il camino (Il Nido)'), ('nido/03', 'La cucina (Il Nido)'), ('ulivo/01', 'La camera grande (L\u2019Ulivo)'), ('nido/04', 'La camera matrimoniale (Il Nido)'), ('ulivo/04', 'La seconda camera (L\u2019Ulivo)'), ('nido/07', 'Il bagno con le maioliche (Il Nido)'), ('ulivo/05', 'Un bagno dell\u2019Ulivo')]),
}

# --- Traduzioni (stesso ordine di fatti, servizi e foto dell'italiano).
TR = {
 'en': {
  'nido': dict(eyebrow='Apartment for two',
   fatti=['2 guests', '1 bedroom', 'double bed', '1 bathroom', 'first floor'],
   titolo='A hideaway <em>for two.</em>',
   testo=["<i>Together with L'Ulivo, this was the family's summer house.</i> Il Nido is a first-floor apartment above the old cowshed of the 16th-century estate. You step into the living room with its brick fireplace and armchairs, with the kitchen and dining table beside it.",
          "The bedroom, bright and quiet, has a double bed, a wardrobe and a desk under the mirror. The bathroom is lined with colourful hand-painted tiles. All around are 40 hectares of olive grove and woodland, and at night a sky without lights."],
   servizi=['Living room with brick fireplace', 'Fitted kitchen with oven', 'Bedroom with double bed', 'Private bathroom with painted tiles', 'Fast Wi-Fi, room to work', 'Heating', 'Dogs welcome', 'Free parking on the estate'],
   nota="Il Nido can also be booked together with L'Ulivo as <a href=\"/en/alloggi/quercia/\">La Quercia</a>, for up to 9 guests.",
   foto=['The living room with the fireplace and the kitchen', 'The living room', 'The fitted kitchen', 'The double bedroom', 'The bedroom, with the desk', 'Wardrobe and desk', 'The bathroom with painted tiles']),
  'casale': dict(eyebrow='The historic heart of the estate',
   fatti=['4 guests', '2 bedrooms', '2 double beds', '2 bathrooms', 'on two levels'],
   titolo='A 16th-century <em>sheep shelter.</em>',
   testo=["<i>The 16th-century sheep shelter</i> is now the largest house at Li Guira: a stone tower on two levels, with two entrances and an outside staircase up to the panoramic terrace with barbecue.",
          "Inside there is a large living room under the wooden beams, a dining area with a spiral staircase, and the kitchen. Two bedrooms with double beds (one a small French double) and two bathrooms, one with a window looking out at the mountains."],
   servizi=['Large living room with exposed beams', 'Fitted kitchen and dining area', 'Two double bedrooms', 'Two bathrooms', 'Panoramic terrace with barbecue', 'Fast Wi-Fi', 'Heating', 'Dogs welcome', 'Free parking on the estate', 'Extra single bed on request'],
   nota='',
   foto=['The Casale, with its stone staircase and arch', 'The terrace with the armchairs and the view over the olive grove', 'The stone table and the barbecue on the terrace', 'The pergola with a view of the mountains', 'The stone wall with the old documents', 'The stone niche with the amphora', 'The stone wall with the old copper scale', 'The living room under the beams', 'The living room and the spiral staircase', 'The stone tower with the outside staircase', 'The living room', 'The dining area and the spiral staircase', 'The kitchen', 'The kitchen under the wooden roof', 'The first double bedroom', 'The second bedroom', 'The bathroom with a view of the mountains', 'The washbasin on the wooden top', 'The bathroom with the window on the mountains']),
  'gardenia': dict(eyebrow='For small families',
   fatti=['4 guests', '1 bedroom', 'double + 2 singles', '1 bathroom', 'ground floor'],
   titolo='Once <em>the woodshed.</em>',
   testo=["<i>This is where the firewood was kept for the winter.</i> La Gardenia is on the ground floor, with its door onto the garden: a living room with a fitted kitchen, dining table and sofa, under high ceilings and wooden beams.",
          "There is one large bedroom with a double bed and two single beds, made for a family with two children or two couples of friends. The bathroom has a shower and colourful painted tiles."],
   servizi=['Fitted kitchen with oven', 'Living room with sofa and dining table', 'Bedroom with a double and 2 singles', 'Bathroom with shower and painted tiles', 'Door onto the garden', 'Fast Wi-Fi', 'Heating', 'Dogs welcome', 'Free parking on the estate'],
   nota='',
   foto=['The Gardenia, with its sunny porch', 'The living room with the kitchen', 'The bedroom, with the double and two singles', 'The bedroom', 'The bedroom, towards the window', 'The bedroom under the beams', 'The bedroom, with the double and the two singles', 'The fitted kitchen', 'The sofa corner', 'The bathroom with painted tiles']),
  'fienile': dict(eyebrow='Room for two',
   fatti=['2 guests', '1 bedroom', 'double bed', 'accessible bathroom', 'ground floor'],
   titolo='Once the cowshed, <em>now a bedroom.</em>',
   testo=["<i>This was the cowshed: the beams are the original ones.</i> Il Fienile is a ground-floor room with a wooden ceiling, a double bed, a wardrobe and a desk.",
          "In front of the door is the stone porch with a small table outside, for breakfast or a glass in the evening. The bathroom is wheelchair-accessible. There is no kitchen: breakfast can be booked separately."],
   servizi=['Bedroom with double bed', 'Wooden-beamed ceiling', 'Fridge in the room', 'Accessible bathroom with shower', 'Stone porch with a small table', 'Fast Wi-Fi', 'Heating', 'Dogs welcome', 'Free parking on the estate'],
   nota='',
   foto=['The stone-arched porch in front of the room', 'The bedroom with the double bed', 'The bedroom, under the beams', 'The bedroom', 'The bedroom, with wardrobe and window', 'The bedroom, with wardrobe and desk', 'The desk with the fridge', 'The accessible bathroom', 'The shower with painted tiles', 'The small table under the porch']),
  'ulivo': dict(eyebrow='For families and groups',
   fatti=['7 guests', '2 bedrooms', '2 bathrooms', 'first floor'],
   titolo='The ancient olive tree <em>by the door.</em>',
   testo=["<i>It takes its name from the centuries-old olive tree in front of the door.</i> L'Ulivo is a spacious first-floor apartment, made for large families or groups of friends who spend their days outdoors, on the trails, by the river and at tables in the open air.",
          "One bedroom has a double bed and two singles, the other a double and a single. There are two bathrooms, both with shower and painted tiles. There is no kitchen: breakfast can be booked separately, or you can book it together with Il Nido as La Quercia."],
   servizi=['Bedroom with a double and 2 singles', 'Bedroom with a double and 1 single', 'Two bathrooms with shower', 'Fast Wi-Fi', 'Heating', 'Dogs welcome', 'Free parking on the estate'],
   nota="Together with Il Nido it becomes <a href=\"/en/alloggi/quercia/\">La Quercia</a>, for up to 9 guests, with a kitchen and fireplace.",
   foto=['The bedroom with the double and two singles', 'The bedroom and the bathroom', 'The large bedroom', 'The second bedroom', 'The large bedroom, towards the entrance', 'One of the two bathrooms']),
  'quercia': dict(eyebrow='For groups of up to 9',
   fatti=['9 guests', '3 bedrooms', '3 bathrooms', 'kitchen and fireplace', 'first floor'],
   titolo="Il Nido and L'Ulivo, <em>together.</em>",
   testo=["<i>Named after the ancient oak at the edge of the land.</i> La Quercia joins Il Nido and L'Ulivo into one house for larger groups: three bedrooms, three bathrooms, the kitchen and the living room with the brick fireplace.",
          "The bedrooms are those of Il Nido (double) and L'Ulivo (double with two singles, double with one single). It is the answer for two families travelling together or a group of friends."],
   servizi=['Living room with brick fireplace', 'Fitted kitchen with oven', 'Three bedrooms, up to 9 guests', 'Three bathrooms', 'Fast Wi-Fi', 'Heating', 'Dogs welcome', 'Free parking on the estate'],
   nota="It can only be booked when Il Nido and L'Ulivo are both free.",
   foto=['The living room with the fireplace (Il Nido)', 'The kitchen (Il Nido)', "The large bedroom (L'Ulivo)", 'The double bedroom (Il Nido)', "The second bedroom (L'Ulivo)", 'The bathroom with painted tiles (Il Nido)', "A bathroom in L'Ulivo"]),
 },
 'de': {
  'nido': dict(eyebrow='Unterkunft für zwei',
   fatti=['2 Gäste', '1 Schlafzimmer', 'Doppelbett', '1 Bad', 'erster Stock'],
   titolo='Ein Rückzugsort <em>für zwei.</em>',
   testo=["<i>Zusammen mit L'Ulivo war es das Sommerhaus der Familie.</i> Il Nido ist eine Wohnung im ersten Stock, über dem alten Stall des Anwesens aus dem 16. Jahrhundert. Man betritt das Wohnzimmer mit dem gemauerten Kamin und den Sesseln, daneben die Küche mit dem Esstisch.",
          "Das Schlafzimmer, hell und ruhig, hat ein Doppelbett, einen Kleiderschrank und einen Schreibtisch unter dem Spiegel. Das Bad ist mit bunten Majolikafliesen ausgekleidet. Ringsum liegen 40 Hektar Olivenhain und Wald, und nachts ein Himmel ohne Lichter."],
   servizi=['Wohnzimmer mit gemauertem Kamin', 'Ausgestattete Küche mit Backofen', 'Schlafzimmer mit Doppelbett', 'Eigenes Bad mit Majolikafliesen', 'Schnelles WLAN, Platz zum Arbeiten', 'Heizung', 'Hunde willkommen', 'Kostenloses Parken auf dem Gelände'],
   nota="Il Nido kann auch zusammen mit L'Ulivo als <a href=\"/de/alloggi/quercia/\">La Quercia</a> gebucht werden, für bis zu 9 Gäste.",
   foto=['Das Wohnzimmer mit Kamin und Küche', 'Das Wohnzimmer', 'Die ausgestattete Küche', 'Das Doppelzimmer', 'Das Schlafzimmer mit dem Schreibtisch', 'Kleiderschrank und Schreibtisch', 'Das Bad mit Majolikafliesen']),
  'casale': dict(eyebrow='Das historische Herz des Anwesens',
   fatti=['4 Gäste', '2 Schlafzimmer', '2 Doppelbetten', '2 Bäder', 'auf zwei Ebenen'],
   titolo='Ein Schafstall <em>aus dem 16. Jahrhundert.</em>',
   testo=["<i>Der Schafstall aus dem 16. Jahrhundert</i> ist heute das größte Haus von Li Guira: ein Steinturm auf zwei Ebenen, mit zwei Eingängen und einer Außentreppe, die zur Panoramaterrasse mit Grill hinaufführt.",
          "Drinnen ein großes Wohnzimmer unter Holzbalken, der Essbereich mit der Wendeltreppe und die Küche. Zwei Schlafzimmer mit Doppelbett (eines ein französisches Bett) und zwei Bäder, eines mit Fenster zu den Bergen."],
   servizi=['Großes Wohnzimmer mit sichtbaren Balken', 'Ausgestattete Küche und Essbereich', 'Zwei Doppelzimmer', 'Zwei Bäder', 'Panoramaterrasse mit Grill', 'Schnelles WLAN', 'Heizung', 'Hunde willkommen', 'Kostenloses Parken auf dem Gelände', 'Zusätzliches Einzelbett auf Anfrage'],
   nota='',
   foto=['Das Casale mit Steintreppe und Bogen', 'Die Terrasse mit den Sesseln und Blick auf den Olivenhain', 'Der Steintisch und der Grill auf der Terrasse', 'Die Pergola mit Blick auf die Berge', 'Die Steinwand mit den alten Urkunden', 'Die Steinnische mit der Amphore', 'Die Steinwand mit der alten Kupferwaage', 'Das Wohnzimmer unter den Balken', 'Das Wohnzimmer und die Wendeltreppe', 'Der Steinturm mit der Außentreppe', 'Das Wohnzimmer', 'Der Essbereich und die Wendeltreppe', 'Die Küche', 'Die Küche unter dem Holzdach', 'Das erste Doppelzimmer', 'Das zweite Schlafzimmer', 'Das Bad mit Blick auf die Berge', 'Das Waschbecken auf der Holzplatte', 'Das Bad mit Fenster zu den Bergen']),
  'gardenia': dict(eyebrow='Für kleine Familien',
   fatti=['4 Gäste', '1 Schlafzimmer', 'Doppelbett + 2 Einzelbetten', '1 Bad', 'Erdgeschoss'],
   titolo='Früher <em>das Holzlager.</em>',
   testo=["<i>Hier wurde früher das Brennholz für den Winter gelagert.</i> La Gardenia liegt im Erdgeschoss, mit Tür zum Garten: ein Wohnraum mit ausgestatteter Küche, Esstisch und Sofa, unter hohen Decken und Holzbalken.",
          "Es gibt ein großes Schlafzimmer mit Doppelbett und zwei Einzelbetten, gedacht für eine Familie mit zwei Kindern oder zwei befreundete Paare. Das Bad hat eine Dusche und bunte Majolikafliesen."],
   servizi=['Ausgestattete Küche mit Backofen', 'Wohnraum mit Sofa und Esstisch', 'Schlafzimmer mit Doppelbett und 2 Einzelbetten', 'Bad mit Dusche und Majolikafliesen', 'Tür zum Garten', 'Schnelles WLAN', 'Heizung', 'Hunde willkommen', 'Kostenloses Parken auf dem Gelände'],
   nota='',
   foto=['Die Gardenia mit der sonnigen Veranda', 'Der Wohnraum mit der Küche', 'Das Schlafzimmer mit Doppelbett und zwei Einzelbetten', 'Das Schlafzimmer', 'Das Schlafzimmer, zum Fenster hin', 'Das Zimmer unter den Balken', 'Das Zimmer mit dem Doppelbett und den zwei Einzelbetten', 'Die ausgestattete Küche', 'Die Sofaecke', 'Das Bad mit Majolikafliesen']),
  'fienile': dict(eyebrow='Zimmer für zwei',
   fatti=['2 Gäste', '1 Schlafzimmer', 'Doppelbett', 'barrierefreies Bad', 'Erdgeschoss'],
   titolo='Früher der Kuhstall, <em>heute ein Zimmer.</em>',
   testo=["<i>Hier war der Kuhstall: Die Balken sind noch die von damals.</i> Il Fienile ist ein Zimmer im Erdgeschoss mit Holzdecke, Doppelbett, Kleiderschrank und Schreibtisch.",
          "Vor der Tür liegt der Steinportikus mit einem kleinen Tisch im Freien, für das Frühstück oder ein Glas am Abend. Das Bad ist barrierefrei. Es gibt keine Küche: Frühstück kann separat gebucht werden."],
   servizi=['Zimmer mit Doppelbett', 'Decke mit Holzbalken', 'Kühlschrank im Zimmer', 'Barrierefreies Bad mit Dusche', 'Steinportikus mit kleinem Tisch', 'Schnelles WLAN', 'Heizung', 'Hunde willkommen', 'Kostenloses Parken auf dem Gelände'],
   nota='',
   foto=['Der Portikus mit Steinbogen vor dem Zimmer', 'Das Zimmer mit dem Doppelbett', 'Das Zimmer unter den Balken', 'Das Zimmer', 'Das Zimmer mit Kleiderschrank und Fenster', 'Das Zimmer mit Kleiderschrank und Schreibtisch', 'Der Schreibtisch mit dem Kühlschrank', 'Das barrierefreie Bad', 'Die Dusche mit Majolikafliesen', 'Der kleine Tisch unter dem Portikus']),
  'ulivo': dict(eyebrow='Für Familien und Gruppen',
   fatti=['7 Gäste', '2 Schlafzimmer', '2 Bäder', 'erster Stock'],
   titolo='Der alte Olivenbaum <em>vor der Tür.</em>',
   testo=["<i>Benannt nach dem jahrhundertealten Olivenbaum vor der Tür.</i> L'Ulivo ist eine geräumige Wohnung im ersten Stock, gedacht für große Familien oder Freundesgruppen, die ihre Tage draußen verbringen: auf den Wegen, am Fluss und an Tischen im Freien.",
          "Ein Schlafzimmer hat ein Doppelbett und zwei Einzelbetten, das andere ein Doppelbett und ein Einzelbett. Es gibt zwei Bäder, beide mit Dusche und Majolikafliesen. Es gibt keine Küche: Frühstück kann separat gebucht werden, oder man bucht zusammen mit Il Nido als La Quercia."],
   servizi=['Schlafzimmer mit Doppelbett und 2 Einzelbetten', 'Schlafzimmer mit Doppelbett und 1 Einzelbett', 'Zwei Bäder mit Dusche', 'Schnelles WLAN', 'Heizung', 'Hunde willkommen', 'Kostenloses Parken auf dem Gelände'],
   nota="Zusammen mit Il Nido wird daraus <a href=\"/de/alloggi/quercia/\">La Quercia</a>, für bis zu 9 Gäste, mit Küche und Kamin.",
   foto=['Das Schlafzimmer mit Doppelbett und zwei Einzelbetten', 'Das Schlafzimmer und das Bad', 'Das große Schlafzimmer', 'Das zweite Schlafzimmer', 'Das große Schlafzimmer, zum Eingang hin', 'Eines der beiden Bäder']),
  'quercia': dict(eyebrow='Für Gruppen bis zu 9',
   fatti=['9 Gäste', '3 Schlafzimmer', '3 Bäder', 'Küche und Kamin', 'erster Stock'],
   titolo="Il Nido und L'Ulivo, <em>zusammen.</em>",
   testo=["<i>Benannt nach der jahrhundertealten Eiche am Rand des Grundstücks.</i> La Quercia verbindet Il Nido und L'Ulivo zu einem Haus für größere Gruppen: drei Schlafzimmer, drei Bäder, die Küche und das Wohnzimmer mit dem gemauerten Kamin.",
          "Die Schlafzimmer sind die von Il Nido (Doppelbett) und L'Ulivo (Doppelbett mit zwei Einzelbetten, Doppelbett mit einem Einzelbett). Die Lösung für zwei Familien, die zusammen reisen, oder für eine Gruppe von Freunden."],
   servizi=['Wohnzimmer mit gemauertem Kamin', 'Ausgestattete Küche mit Backofen', 'Drei Schlafzimmer, bis zu 9 Gäste', 'Drei Bäder', 'Schnelles WLAN', 'Heizung', 'Hunde willkommen', 'Kostenloses Parken auf dem Gelände'],
   nota="Nur buchbar, wenn Il Nido und L'Ulivo beide frei sind.",
   foto=['Das Wohnzimmer mit Kamin (Il Nido)', 'Die Küche (Il Nido)', "Das große Schlafzimmer (L'Ulivo)", 'Das Doppelzimmer (Il Nido)', "Das zweite Schlafzimmer (L'Ulivo)", 'Das Bad mit Majolikafliesen (Il Nido)', "Ein Bad in L'Ulivo"]),
 },
}

UI = {
 'it': dict(PAESE='', L_TUTTI='← Tutti gli alloggi', L_ALTRE='Altre foto', L_COSA='Cosa trovi', L_DIRETTA='Prenotazione diretta',
            L_BOX="Sul sito paghi il 10% in meno che sui portali, e trovi un benvenuto con prodotti locali.", L_VERIFICA='Verifica disponibilità',
            L_WA='Scrivici su WhatsApp', L_FOTO='Foto', L_CHIUDI='Chiudi', L_PREC='Foto precedente', L_SUCC='Foto successiva', L_APRI='Apri foto',
            L_SCEGLI='Scegli questo alloggio', COLAZ='Colazione su richiesta, 9 € a persona', ORARI='Check-in dalle 15:00, check-out entro le 10:00.'),
 'en': dict(PAESE=', Italy', L_TUTTI='← All apartments', L_ALTRE='More photos', L_COSA="What you'll find", L_DIRETTA='Book direct',
            L_BOX='On our website you pay 10% less than on booking sites, and a welcome gift of local produce awaits you.', L_VERIFICA='Check availability',
            L_WA='Message us on WhatsApp', L_FOTO='Photos', L_CHIUDI='Close', L_PREC='Previous photo', L_SUCC='Next photo', L_APRI='Open photo',
            L_SCEGLI='Choose this apartment', COLAZ='Breakfast on request, €9 per person', ORARI='Check-in from 3 pm, check-out by 10 am.'),
 'de': dict(PAESE=', Italien', L_TUTTI='← Alle Unterkünfte', L_ALTRE='Weitere Fotos', L_COSA='Was Sie erwartet', L_DIRETTA='Direkt buchen',
            L_BOX='Auf unserer Website zahlen Sie 10 % weniger als auf Buchungsportalen, und es erwartet Sie ein Willkommensgeschenk mit regionalen Produkten.', L_VERIFICA='Verfügbarkeit prüfen',
            L_WA='Per WhatsApp schreiben', L_FOTO='Fotos', L_CHIUDI='Schließen', L_PREC='Vorheriges Foto', L_SUCC='Nächstes Foto', L_APRI='Foto öffnen',
            L_SCEGLI='Diese Unterkunft wählen', COLAZ='Frühstück auf Anfrage, 9 € pro Person', ORARI='Check-in ab 15 Uhr, Check-out bis 10 Uhr.'),
}

def lingue(lang, id_):
    out = []
    for L in ('it', 'en', 'de'):
        pre = '' if L == 'it' else '/' + L
        cur = ' aria-current="true"' if L == lang else ''
        out.append(f'<a href="{pre}/alloggi/{id_}/" hreflang="{L}"{cur}>{L.upper()}</a>')
    return '<nav class="lingue">' + ''.join(out) + '</nav>'

for lang in ('it', 'en', 'de'):
    u = UI[lang]; pre = '' if lang == 'it' else '/' + lang
    for id_, base in A.items():
        a = dict(base)
        if lang != 'it':
            t = TR[lang][id_]
            for k in ('fatti', 'servizi', 'foto'):
                assert len(t[k]) == len(base[k]), (lang, id_, k)
            a.update({k: t[k] for k in ('eyebrow', 'fatti', 'titolo', 'testo', 'servizi', 'nota')})
            a['foto'] = [(f, c) for (f, _), c in zip(base['foto'], t['foto'])]
        s = TPL
        rep = {
            '{{LANG}}': lang, '{{PRE}}': pre, '{{LINGUE}}': lingue(lang, id_),
            '{{ID}}': id_, '{{NOME}}': a['nome'], '{{NOME_ATTR}}': html.escape(a['nome']), '{{EYEBROW}}': a['eyebrow'],
            '{{FATTI}}': ''.join(f'<span>{f}</span>' for f in a['fatti']),
            '{{TITOLO}}': a['titolo'],
            '{{TESTO}}': '\n      '.join(f'<p>{p}</p>' for p in a['testo']),
            '{{SERVIZI}}': ''.join(f'\n        <li>{x}</li>' for x in a['servizi'] + [u['COLAZ']]),
            '{{NOTA}}': (u['ORARI'] + ' ' + a['nota']).strip(),
            '{{DESCR}}': html.escape(re.sub('<[^>]+>', '', a['testo'][0])[:155]),
            '{{FOTO}}': json.dumps(a['foto'], ensure_ascii=False),
        }
        rep.update({'{{' + k + '}}': v for k, v in u.items() if k not in ('COLAZ', 'ORARI')})
        for k, v in rep.items():
            s = s.replace(k, v)
        assert '{{' not in s, (lang, id_, re.findall(r'\{\{\w+\}\}', s))
        for f, _ in a['foto']:
            assert os.path.exists(os.path.join(ROOT, 'img', 'alloggi', f + '.jpg')), f
        d = os.path.join(ROOT, *( [lang] if lang != 'it' else [] ), 'alloggi', id_)
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(s)
        print(lang, id_, 'ok', len(a['foto']), 'foto')
