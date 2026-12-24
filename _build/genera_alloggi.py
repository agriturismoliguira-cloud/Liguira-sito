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
   foto=[('casale/09', 'Il Casale, con la scala in pietra e l\u2019arco'), ('casale/01', 'Il salotto sotto le travi'), ('casale/11', 'Il salotto e la scala a chiocciola'), ('casale/02', 'La torre in pietra con la scala esterna'), ('casale/03', 'Il salotto'), ('casale/04', 'La zona pranzo e la scala a chiocciola'), ('casale/05', 'La cucina'), ('casale/10', 'La cucina sotto il tetto in legno'), ('casale/06', 'La prima camera matrimoniale'), ('casale/07', 'La seconda camera'), ('casale/08', 'Il bagno con vista sulle montagne')]),
 'gardenia': dict(nome='La Gardenia', eyebrow='Per piccole famiglie',
   fatti=['4 ospiti', '1 camera', 'matrimoniale + 2 singoli', '1 bagno', 'piano terra'],
   titolo='Un tempo <em>la legnaia.</em>',
   testo=["<i>Un tempo qui si teneva la legna per l'inverno.</i> La Gardenia è al piano terra, con la porta sul giardino: un soggiorno con cucina attrezzata, il tavolo da pranzo e il divano, sotto i soffitti alti e le travi di legno.",
          "La camera è una sola, ampia, con il letto matrimoniale e due letti singoli: pensata per una famiglia con due bambini o per due coppie di amici. Il bagno ha la doccia e le maioliche colorate."],
   servizi=['Cucina attrezzata con forno', 'Soggiorno con divano e tavolo da pranzo', 'Camera con matrimoniale e 2 singoli', 'Bagno con doccia e maioliche', 'Porta sul giardino', 'Wi-Fi veloce', 'Riscaldamento', 'Cani benvenuti', 'Parcheggio gratuito in tenuta'],
   nota='',
   foto=[('gardenia/01', 'Il soggiorno con la cucina'), ('gardenia/02', 'La camera, con il matrimoniale e due singoli'), ('gardenia/03', 'La camera'), ('gardenia/04', 'La camera, verso la finestra'), ('gardenia/05', 'La cucina attrezzata'), ('gardenia/06', 'L\u2019angolo divano'), ('gardenia/07', 'Il bagno con le maioliche')]),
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

for id_, a in A.items():
    s = TPL
    rep = {
        '{{ID}}': id_, '{{NOME}}': a['nome'], '{{NOME_ATTR}}': html.escape(a['nome']), '{{EYEBROW}}': a['eyebrow'],
        '{{FATTI}}': ''.join(f'<span>{f}</span>' for f in a['fatti']),
        '{{TITOLO}}': a['titolo'],
        '{{TESTO}}': '\n      '.join(f'<p>{p}</p>' for p in a['testo']),
        '{{SERVIZI}}': ''.join(f'\n        <li>{x}</li>' for x in a['servizi'] + ['Colazione su richiesta, 9 € a persona']),
        '{{NOTA}}': ('Check-in dalle 15:00, check-out entro le 10:00. ' + a['nota']).strip(),
        '{{DESCR}}': html.escape(re.sub('<[^>]+>', '', a['testo'][0])[:155]),
        '{{FOTO}}': json.dumps(a['foto'], ensure_ascii=False),
    }
    for k, v in rep.items():
        s = s.replace(k, v)
    assert '{{' not in s, id_
    for f, _ in a['foto']:
        assert os.path.exists(os.path.join(ROOT, 'img', 'alloggi', f + '.jpg')), f
    os.makedirs(os.path.join(ROOT, 'alloggi', id_), exist_ok=True)
    open(os.path.join(ROOT, 'alloggi', id_, 'index.html'), 'w', encoding='utf-8').write(s)
    print(id_, 'ok', len(a['foto']), 'foto')
