#!/usr/bin/env python3
"""Genera la pagina Trekking nel Cilento in IT/EN/DE:
public/trekking/, public/en/hiking/, public/de/wandern/."""
import html, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
MODELLO = (PUB / 'alloggi/fienile/index.html').read_text()
CSS = re.search(r'<style>(.*?)</style>', MODELLO, re.S).group(1)
CSS = CSS.split('/* visore */')[0]
CSS += """
.hero{aspect-ratio:21/9;width:100%;object-fit:cover;margin:18px 0 6px}
@media (max-width:700px){.hero{aspect-ratio:4/3}}
.lead{color:var(--lino-2);max-width:64ch;font-size:17px;margin-top:10px}
.sez{padding:26px 0 8px}
.sez>p{color:var(--lino-2);max-width:64ch;margin-bottom:14px}
.trek{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;margin:8px 0 10px}
.trek li{background:var(--pietra);border:1px solid rgba(236,227,212,.12);padding:20px;display:flex;flex-direction:column;gap:8px}
.trek h3{font-family:var(--serif);font-weight:400;font-size:22px;line-height:1.2}
.trek .dati{display:flex;flex-wrap:wrap;gap:6px}
.trek .dati span{font-size:12px;letter-spacing:.04em;border:1px solid rgba(236,227,212,.25);padding:3px 8px;color:var(--lino-2)}
.trek .dati .liv{border-color:var(--brace);color:var(--brace-2)}
.trek p{color:var(--lino-2);font-size:15px}
.trek a{font-size:14px;margin-top:auto}
.foto3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}
.foto3 img{width:100%;aspect-ratio:4/3;object-fit:cover}
@media (max-width:700px){.foto3{grid-template-columns:1fr 1fr}.foto3 img:last-child{display:none}}
.consigli{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px 24px;margin:6px 0 10px}
.consigli li{color:var(--lino-2);font-size:15px;padding-left:16px;position:relative}
.consigli li::before{content:"";position:absolute;left:0;top:.6em;width:6px;height:6px;background:var(--brace)}
.consigli b{color:var(--lino);font-weight:500}
.chiusa{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start;padding:26px 0 56px}
.chiusa .testo{flex:999 1 420px}
"""

WIKI = {
    'terrano': 'https://es.wikiloc.com/rutas-senderismo/mulino-terrano-fiume-a-agriturismo-li-guira-verso-il-fiume-266379095',
    'mulini': 'https://loc.wiki/t/255901539',
    'campora': 'https://es.wikiloc.com/rutas-senderismo/campora-agriturismo-li-guira-verso-il-fiume-267384470',
    'silenzio': 'https://loc.wiki/t/139913855',
}

L = {
 'it': dict(
  path='/trekking/', lang='it', home='/', prenota='/prenota/',
  title='Trekking nel Cilento: sentieri da Stio | Agriturismo Li Guira',
  desc="Sentieri da fare a piedi partendo da Li Guira, a Stio, e i trekking più belli del Parco Nazionale del Cilento a meno di un'ora: Gole del Calore, Sammaro, Gelbison, Cervati.",
  eyebrow='Parco Nazionale del Cilento',
  h1='Trekking nel Cilento, <em>dalla porta di casa.</em>',
  lead="Stio è nel cuore del Parco Nazionale del Cilento, Vallo di Diano e Alburni. Da Li Guira si parte a piedi tra uliveti, mulini e boschi fino al fiume. In meno di un'ora di auto ci sono le gole, i borghi abbandonati e le vette più alte della Campania.",
  back='← Torna al sito',
  s1='Sentieri da Li Guira',
  s1p='Percorsi brevi che partono dall\'agriturismo o lì vicino, tracciati da noi. Vanno bene anche con i bambini, scarpe comode e un po\' d\'acqua.',
  s2='Trekking nei dintorni, in auto',
  s2p='Per una giornata intera: gole, sorgenti e vette. I tempi in auto sono indicativi, da Li Guira.',
  s3='Consigli pratici',
  track='Traccia su Wikiloc →',
  trails=[
   ('Mulino Terrano – Fiume', ['2 km', '+108 m', '45 min'], 'Facile', "Passa accanto a Li Guira e scende lungo il corso d'acqua, tra ulivi e bosco, fino al fiume.", 'terrano'),
   ('Via dei Mulini', ['1,7 km', '+60 m', '45 min'], 'Facile', 'Da Li Guira al vecchio Mulino Terrano e giù al fiume, tra mulini storici, boschi e ruscelli. Ideale per le famiglie.', 'mulini'),
   ('Campora – Li Guira – Fiume', ['3,1 km', '+103 m', '1 ora'], 'Media', 'Attraversa il bosco tra due borghi, Campora e Stio, e finisce al fiume.', 'campora'),
   ('Via del Silenzio', ['2,3 km', '+167 m', '1 ora'], 'Media', 'Sentiero CAI lungo il Torrente Silenzio, nel territorio di Laurino, sopra i 900 metri. Il più selvaggio.', 'silenzio'),
  ],
  near=[
   ('Gole del Calore, Felitto', '22 min', ['7–9 km', '+260 m', '2,5–3 ore'], 'Media', "Il fiume ha scavato un canyon tra Felitto e Magliano: sentiero lungo l'acqua fino al ponte medievale. C'è anche un giro corto di circa 3 km. D'estate si aggiunge il kayak, e a Felitto i fusilli fatti a mano."),
   ('Sorgenti del Sammaro, Sacco', '30 min', ['2,5 km', '+90 m', '1 ora'], 'Facile', "Dal borgo di Sacco si scende nella gola fino alle sorgenti dall'acqua turchese. Chi vuole camminare di più fa l'anello di 5 km. Si abbina bene a Roscigno Vecchia, il borgo abbandonato."),
   ('Monte Vesole, Trentinara', '40 min', ['4,6 km', '+270 m', '2 ore'], 'Media', "Anello fino alla vetta a 1211 metri, con vista sulla piana di Paestum e sul mare. L'ultimo tratto è roccioso. Vicino c'è la terrazza di Trentinara."),
   ('Monte Gelbison (Monte Sacro), Novi Velia', '50 min', ['7,5 km', '+600 m', '3–4 ore'], 'Impegnativa', "L'antica via dei pellegrini, lastricata, sale tra pini e faggi fino al santuario della Madonna del Monte Sacro, a 1705 metri. Dalla cima si vede tutto il Parco fino al golfo di Policastro. Acqua solo alla partenza."),
   ('Monte Cervati, Sanza', '1 ora e 15', ['11 km', '+1100 m', '4–5 ore'], 'Per esperti', 'La vetta più alta della Campania, 1899 metri. Dal paese di Sanza il sentiero della Madonna della Neve sale tra faggete e paesaggi carsici fino al santuario in cima. Da fare in estate o a inizio autunno, con buon allenamento.'),
  ],
  tips=[
   ('Quando', "primavera e autunno sono le stagioni migliori. D'estate partite presto la mattina e scegliete i percorsi con l'acqua, come il Calore e il Sammaro. D'inverno vanno bene i sentieri bassi, in quota può esserci neve."),
   ('Cosa portare', "scarpe da trekking, acqua, un cappello e pantaloni lunghi per il bosco. Sui monti il tempo cambia in fretta: una giacca leggera sempre nello zaino."),
   ('Lo Zainetto del Mugnaio', 'il nostro kit per la giornata, con prodotti locali per la sosta nel bosco. 15 €, da chiedere al check-in.'),
   ("In e-bike", "per chi vuole vedere più borghi con meno fatica in salita. 30 € al giorno, su richiesta."),
   ('Tracce e segnaletica', "molti sentieri del Parco sono segnati dal CAI. Scaricate la traccia prima di partire: in alcune valli il telefono non prende."),
   ('Chiedete a noi', "vi diciamo quale sentiero è più adatto al meteo del giorno e a chi cammina con voi."),
  ],
  s4='Dormire a Li Guira',
  s4p="Alloggi in pietra tra gli ulivi, da 2 a 9 persone, a pochi passi dai sentieri. Colazione con prodotti dell'azienda, parcheggio in tenuta, cani benvenuti. Prenotando sul sito paghi il 10% in meno che sui portali.",
  alloggi='Vedi gli alloggi', cta='Verifica disponibilità', wa='Chiedici un consiglio su WhatsApp',
  watext='Ciao! Vorrei qualche consiglio sui sentieri vicino a Li Guira.',
  alt=['Il ruscello tra le rocce sul sentiero', 'Il ponticello di legno nel bosco', 'Le montagne e le valli del Parco'],
  heroalt='Il fiume nel bosco sotto Li Guira',
 ),
 'en': dict(
  path='/en/hiking/', lang='en', home='/en/', prenota='/en/prenota/',
  title='Hiking in Cilento National Park from Stio | Agriturismo Li Guira',
  desc='Trails you can walk straight from Li Guira in Stio, and the best hikes in Cilento National Park within an hour: Calore Gorges, Sammaro springs, Monte Gelbison, Monte Cervati.',
  eyebrow='Cilento National Park',
  h1='Hiking in Cilento, <em>from the front door.</em>',
  lead='Stio lies in the heart of the Cilento, Vallo di Diano and Alburni National Park. From Li Guira you walk out through olive groves, old mills and woods down to the river. Within an hour by car you reach gorges, abandoned villages and the highest peaks in Campania.',
  back='← Back to the site',
  s1='Trails from Li Guira',
  s1p='Short routes starting at the farm or close by, mapped by us. Fine with children too: comfortable shoes and some water are enough.',
  s2='Day hikes nearby, by car',
  s2p='For a full day out: gorges, springs and summits. Driving times from Li Guira are approximate.',
  s3='Practical tips',
  track='Track on Wikiloc →',
  trails=[
   ('Mulino Terrano – River', ['2 km', '+108 m', '45 min'], 'Easy', 'Passes right by Li Guira and follows the stream through olive trees and woodland down to the river.', 'terrano'),
   ('The Mills Trail', ['1.7 km', '+60 m', '45 min'], 'Easy', 'From Li Guira to the old Terrano mill and down to the river, past historic mills, woods and brooks. Great for families.', 'mulini'),
   ('Campora – Li Guira – River', ['3.1 km', '+103 m', '1 hour'], 'Moderate', 'Crosses the forest between two villages, Campora and Stio, and ends at the river.', 'campora'),
   ('The Silent Stream', ['2.3 km', '+167 m', '1 hour'], 'Moderate', 'A CAI trail along the Silenzio stream near Laurino, above 900 metres. The wildest of them all.', 'silenzio'),
  ],
  near=[
   ('Calore Gorges, Felitto', '22 min', ['7–9 km', '+260 m', '2.5–3 h'], 'Moderate', 'The river has carved a canyon between Felitto and Magliano: a path along the water to the medieval bridge. There is also a short loop of about 3 km. Kayaking in summer, and handmade fusilli in Felitto.'),
   ('Sammaro Springs, Sacco', '30 min', ['2.5 km', '+90 m', '1 h'], 'Easy', 'From the village of Sacco you walk down into the gorge to the turquoise springs, or take the 5 km loop. Combine it with Roscigno Vecchia, the abandoned village.'),
   ('Monte Vesole, Trentinara', '40 min', ['4.6 km', '+270 m', '2 h'], 'Moderate', 'A loop to the 1,211 m summit with views over the Paestum plain and the sea. The last stretch is rocky. Trentinara, the “balcony of Cilento”, is close by.'),
   ('Monte Gelbison (Monte Sacro), Novi Velia', '50 min', ['7.5 km', '+600 m', '3–4 h'], 'Challenging', 'The old paved pilgrims’ path climbs through pine and beech woods to the sanctuary of the Madonna del Monte Sacro at 1,705 m. From the top you see the whole park down to the Gulf of Policastro. Water only at the start.'),
   ('Monte Cervati, Sanza', '1 h 15', ['11 km', '+1,100 m', '4–5 h'], 'Experienced', 'The highest peak in Campania, 1,899 m. From Sanza the Madonna della Neve trail climbs through beech forests and karst landscapes to the sanctuary on top. Best in summer or early autumn, for fit hikers.'),
  ],
  tips=[
   ('When', 'spring and autumn are best. In summer start early and choose trails with water, such as the Calore and Sammaro. In winter the lower trails are fine; there may be snow higher up.'),
   ('What to bring', 'hiking shoes, water, a hat and long trousers for the woods. Mountain weather changes fast: always pack a light jacket.'),
   ("The Miller’s Backpack", 'our day kit with local products for a picnic in the woods. €15, ask at check-in.'),
   ('By e-bike', 'see more villages with less effort on the climbs. €30 per day, on request.'),
   ('Tracks and signs', 'many park trails are marked by CAI. Download the track before you go: some valleys have no phone signal.'),
   ('Ask us', 'we’ll tell you which trail suits the day’s weather and the people walking with you.'),
  ],
  s4='Stay at Li Guira',
  s4p='Stone apartments among the olive trees, for 2 to 9 people, a few steps from the trails. Breakfast with our own produce, free parking, dogs welcome. Book on our website and pay 10% less than on booking portals.',
  alloggi='See the apartments', cta='Check availability', wa='Ask us on WhatsApp',
  watext='Hi! I would like some advice on hiking trails near Li Guira.',
  alt=['The stream between the rocks along the trail', 'A small wooden bridge in the woods', 'Mountains and valleys of the park'],
  heroalt='The river in the woods below Li Guira',
 ),
 'de': dict(
  path='/de/wandern/', lang='de', home='/de/', prenota='/de/prenota/',
  title='Wandern im Cilento: Wanderwege ab Stio | Agriturismo Li Guira',
  desc='Wanderwege direkt ab Li Guira in Stio und die schönsten Touren im Nationalpark Cilento in weniger als einer Stunde: Calore-Schlucht, Sammaro-Quellen, Monte Gelbison, Monte Cervati.',
  eyebrow='Nationalpark Cilento',
  h1='Wandern im Cilento, <em>direkt vor der Haustür.</em>',
  lead='Stio liegt mitten im Nationalpark Cilento, Vallo di Diano und Alburni. Von Li Guira aus wandern Sie zu Fuß durch Olivenhaine, vorbei an alten Mühlen und durch den Wald bis zum Fluss. In weniger als einer Stunde mit dem Auto erreichen Sie Schluchten, verlassene Dörfer und die höchsten Gipfel Kampaniens.',
  back='← Zurück zur Website',
  s1='Wanderwege ab Li Guira',
  s1p='Kurze Touren, die am Hof oder ganz in der Nähe beginnen, von uns aufgezeichnet. Auch mit Kindern gut machbar: bequeme Schuhe und etwas Wasser genügen.',
  s2='Tagestouren in der Umgebung, mit dem Auto',
  s2p='Für einen ganzen Tag: Schluchten, Quellen und Gipfel. Die Fahrzeiten ab Li Guira sind Richtwerte.',
  s3='Praktische Tipps',
  track='Track auf Wikiloc →',
  trails=[
   ('Mulino Terrano – Fluss', ['2 km', '+108 m', '45 Min.'], 'Leicht', 'Führt direkt an Li Guira vorbei und folgt dem Bach durch Olivenbäume und Wald bis zum Fluss.', 'terrano'),
   ('Weg der Mühlen', ['1,7 km', '+60 m', '45 Min.'], 'Leicht', 'Von Li Guira zur alten Terrano-Mühle und hinunter zum Fluss, vorbei an historischen Mühlen, Wäldern und Bächen. Ideal für Familien.', 'mulini'),
   ('Campora – Li Guira – Fluss', ['3,1 km', '+103 m', '1 Std.'], 'Mittel', 'Durch den Wald zwischen zwei Dörfern, Campora und Stio, bis hinunter zum Fluss.', 'campora'),
   ('Weg der Stille', ['2,3 km', '+167 m', '1 Std.'], 'Mittel', 'CAI-Weg entlang des Silenzio-Bachs bei Laurino, über 900 Meter hoch. Der wildeste von allen.', 'silenzio'),
  ],
  near=[
   ('Calore-Schlucht, Felitto', '22 Min.', ['7–9 km', '+260 m', '2,5–3 Std.'], 'Mittel', 'Der Fluss hat zwischen Felitto und Magliano eine Schlucht gegraben: ein Weg am Wasser entlang bis zur mittelalterlichen Brücke. Es gibt auch eine kurze Runde von etwa 3 km. Im Sommer Kajak, und in Felitto handgemachte Fusilli.'),
   ('Sammaro-Quellen, Sacco', '30 Min.', ['2,5 km', '+90 m', '1 Std.'], 'Leicht', 'Vom Dorf Sacco steigen Sie in die Schlucht zu den türkisfarbenen Quellen ab, oder Sie gehen die 5-km-Runde. Gut zu kombinieren mit Roscigno Vecchia, dem verlassenen Dorf.'),
   ('Monte Vesole, Trentinara', '40 Min.', ['4,6 km', '+270 m', '2 Std.'], 'Mittel', 'Rundweg zum Gipfel auf 1.211 m mit Blick über die Ebene von Paestum und das Meer. Das letzte Stück ist felsig. Ganz in der Nähe liegt Trentinara, der „Balkon des Cilento“.'),
   ('Monte Gelbison (Monte Sacro), Novi Velia', '50 Min.', ['7,5 km', '+600 m', '3–4 Std.'], 'Anspruchsvoll', 'Der alte gepflasterte Pilgerweg führt durch Kiefern- und Buchenwald zur Wallfahrtskirche Madonna del Monte Sacro auf 1.705 m. Vom Gipfel sehen Sie den ganzen Park bis zum Golf von Policastro. Wasser nur am Start.'),
   ('Monte Cervati, Sanza', '1 Std. 15', ['11 km', '+1.100 m', '4–5 Std.'], 'Für Geübte', 'Der höchste Gipfel Kampaniens, 1.899 m. Von Sanza führt der Weg der Madonna della Neve durch Buchenwälder und Karstlandschaft zur Kapelle auf dem Gipfel. Am besten im Sommer oder Frühherbst, mit guter Kondition.'),
  ],
  tips=[
   ('Wann', 'Frühling und Herbst sind ideal. Im Sommer früh starten und Wege am Wasser wählen, wie Calore und Sammaro. Im Winter sind die tieferen Wege gut begehbar, weiter oben kann Schnee liegen.'),
   ('Was mitnehmen', 'Wanderschuhe, Wasser, einen Hut und lange Hosen für den Wald. In den Bergen ändert sich das Wetter schnell: immer eine leichte Jacke einpacken.'),
   ('Der Rucksack des Müllers', 'unser Tagesset mit regionalen Produkten für die Rast im Wald. 15 €, beim Check-in erhältlich.'),
   ('Mit dem E-Bike', 'mehr Dörfer sehen, mit weniger Mühe bergauf. 30 € pro Tag, auf Anfrage.'),
   ('Tracks und Markierungen', 'viele Wege im Park sind vom CAI markiert. Laden Sie den Track vorher herunter: in manchen Tälern gibt es kein Handynetz.'),
   ('Fragen Sie uns', 'wir sagen Ihnen, welcher Weg zum Wetter des Tages und zu Ihrer Gruppe passt.'),
  ],
  s4='Übernachten auf Li Guira',
  s4p='Steinhäuser zwischen den Olivenbäumen, für 2 bis 9 Personen, nur wenige Schritte von den Wanderwegen. Frühstück mit Produkten vom Hof, kostenloser Parkplatz, Hunde willkommen. Bei Buchung über unsere Website zahlen Sie 10 % weniger als auf Buchungsportalen.',
  alloggi='Unterkünfte ansehen', cta='Verfügbarkeit prüfen', wa='Fragen Sie uns auf WhatsApp',
  watext='Hallo! Ich hätte gern ein paar Tipps zu Wanderwegen in der Nähe von Li Guira.',
  alt=['Der Bach zwischen den Felsen am Weg', 'Eine kleine Holzbrücke im Wald', 'Berge und Täler des Parks'],
  heroalt='Der Fluss im Wald unterhalb von Li Guira',
 ),
}

def esc(s): return html.escape(s, quote=True)

def pagina(k):
    d = L[k]
    alt = ''.join(f'<link rel="alternate" hreflang="{x}" href="https://liguira.it{L[x]["path"]}">' for x in L)
    alt += f'<link rel="alternate" hreflang="x-default" href="https://liguira.it{L["it"]["path"]}">'
    lingue = ''.join(f'<a href="{L[x]["path"]}" hreflang="{x}"' + (' aria-current="true"' if x == k else '') + f'>{x.upper()}</a>' for x in L)
    trails = ''.join(
        f'<li><h3>{esc(n)}</h3><div class="dati"><span class="liv">{esc(liv)}</span>' + ''.join(f'<span>{esc(x)}</span>' for x in dati) +
        f'</div><p>{esc(t)}</p><a href="{WIKI[w]}" target="_blank" rel="noopener">{d["track"]}</a></li>'
        for n, dati, liv, t, w in d['trails'])
    near = ''.join(
        f'<li><h3>{esc(n)}</h3><div class="dati"><span class="liv">{esc(liv)}</span><span>🚗 {esc(auto)}</span>' + ''.join(f'<span>{esc(x)}</span>' for x in dati) +
        f'</div><p>{esc(t)}</p></li>'
        for n, auto, dati, liv, t in d['near'])
    tips = ''.join(f'<li><b>{esc(a)}:</b> {esc(b)}</li>' for a, b in d['tips'])
    from urllib.parse import quote
    wa = 'https://wa.me/393201464485?text=' + quote(d['watext'])
    pre = '../' * d['path'].strip('/').count('/') + '../'
    img = lambda f: f'{pre}img/{f}'
    return f'''<!doctype html>
<html lang="{d['lang']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="canonical" href="https://liguira.it{d['path']}">
{alt}
<title>{esc(d['title'])}</title>
<meta name="description" content="{esc(d['desc'])}">
<meta property="og:title" content="{esc(d['title'])}">
<meta property="og:description" content="{esc(d['desc'])}">
<meta property="og:image" content="https://liguira.it/img/sentiero-gole.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..500&family=Archivo:wght@400;500;600&display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body>
<header><div class="wrap"><a class="logo" href="{d['home']}">Li Guira</a><div class="hd"><nav class="lingue">{lingue}</nav><a href="{d['home']}">{d['back']}</a></div></div></header>
<main class="wrap">
  <section class="intro">
    <div class="eyebrow">{d['eyebrow']}</div>
    <h1>{d['h1']}</h1>
    <p class="lead">{esc(d['lead'])}</p>
    <img class="hero" src="{img('fiume-pozza.jpg')}" alt="{esc(d['heroalt'])}">
  </section>
  <section class="sez">
    <h2>{d['s1']}</h2>
    <p>{esc(d['s1p'])}</p>
    <ul class="trek">{trails}</ul>
    <div class="foto3"><img src="{img('sentiero-pozza.jpg')}" alt="{esc(d['alt'][0])}" loading="lazy"><img src="{img('sentiero-ponticello.jpg')}" alt="{esc(d['alt'][1])}" loading="lazy"><img src="{img('sentiero-gole.jpg')}" alt="{esc(d['alt'][2])}" loading="lazy"></div>
  </section>
  <section class="sez">
    <h2>{d['s2']}</h2>
    <p>{esc(d['s2p'])}</p>
    <ul class="trek">{near}</ul>
  </section>
  <section class="sez">
    <h2>{d['s3']}</h2>
    <ul class="consigli">{tips}</ul>
  </section>
  <section class="chiusa">
    <div class="testo"><h2>{d['s4']}</h2><p style="color:var(--lino-2);max-width:62ch">{esc(d['s4p'])}</p></div>
    <aside class="box">
      <a class="btn" href="{d['prenota']}">{d['cta']}</a>
      <a class="btn btn-ghost" href="{d['home']}#alloggi">{d['alloggi']}</a>
      <a class="btn btn-ghost" href="{wa}" target="_blank" rel="noopener">{d['wa']}</a>
    </aside>
  </section>
</main>
<footer><div class="wrap"><div>Agriturismo Li Guira · Contrada Cannavali, 84075 Stio (SA) · WhatsApp 320 146 4485</div><div style="font-size:12px;opacity:.75;margin-top:6px">Emma Cioffi, impresa individuale · P.IVA/VAT IT09487501216 · REA SA 483282 · PEC emmacioffi@lamiapec.it · CIN IT065145B5ZWXXJ8OE</div></div></footer>
</body>
</html>
'''

for k, d in L.items():
    out = PUB / d['path'].strip('/') / 'index.html'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(pagina(k))
    print('scritto', out.relative_to(ROOT))
