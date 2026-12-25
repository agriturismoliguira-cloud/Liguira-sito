# Condizioni di vendita della pagina Adotta in inglese e tedesco: public/adotta/en/condizioni.html, public/adotta/de/condizioni.html
# Fonte: public/adotta/condizioni.html (versione estera, prezzi con consegna inclusa). Se cambi l'italiano, aggiorna qui.
import os
BASE = os.path.join(os.path.dirname(__file__), '..', 'public', 'adotta')
T = lambda s: f'<span class="todo">{s}</span>'

EN = f'''<div class="draft">DRAFT TO BE CHECKED BY THE ACCOUNTANT · highlighted parts still to be completed</div>
<header><div class="wrap"><a class="logo" href="./"><small>Agriturismo</small>Li Guira</a><a class="back" href="./">← Adopt an olive tree</a></div></header>
<main><div class="wrap">
<div class="eyebrow">Ostium extra virgin olive oil · Adopt an olive tree</div>
<h1>Terms of sale</h1>
<p class="updated">Last updated: {T('[publication date]')} · <a href="../condizioni.html">Italiano</a> · <a href="../de/condizioni.html">Deutsch</a></p>
<p class="note">This is a translation provided for convenience. In case of doubt, the Italian version prevails.</p>

<h2>1. Who sells</h2>
<p>The products are sold directly by the farm that produces them:</p>
<table>
<tr><th>Business</th><td>Emma Cioffi — Agriturismo Li Guira</td></tr>
<tr><th>Address</th><td>Contrada Cannavali SNC, 84075 Stio (SA), Italy</td></tr>
<tr><th>VAT number</th><td>IT09487501216</td></tr>
<tr><th>Registration</th><td>{T('[Salerno Chamber of Commerce, REA no.]')}</td></tr>
<tr><th>Certified email (PEC)</th><td>emmacioffi@lamiapec.it</td></tr>
<tr><th>Contact</th><td>WhatsApp +39 320 146 4485 · email info@liguira.it</td></tr>
</table>
<p>The sale takes place under Article 4 of Italian Legislative Decree 228/2001 (direct sale by a farmer), following notification to the Municipality of Stio on {T('[date of notification]')}.</p>

<h2>2. Products and prices</h2>
<table>
<tr><th>Product</th><th>Contents</th><th>Price</th></tr>
<tr><td>Olive tree adoption</td><td>3 tins of 3 litres (9 litres) of Ostium extra virgin olive oil, a wooden plaque with the chosen name fixed to the tree, adoption certificate, photos of the tree during 2027, exclusive discounts (section 9). Delivery included.</td><td>€249</td></tr>
<tr><td>Ostium oil box</td><td>3 tins of 3 litres (9 litres), 2026 harvest. Delivery included.</td><td>€199</td></tr>
<tr><td>0.75-litre bottles</td><td>on request</td><td>quote</td></tr>
</table>
<p>Prices are in euros and include VAT and delivery to the countries listed in section 4. The same price applies to all customers, whatever their nationality or residence.</p>
<p>The adoption does not transfer any ownership or right of use over the olive tree, which remains the property of the farm: the "adopted" tree is the one that carries the plaque and whose photos you receive.</p>

<h2>3. How to buy</h2>
<ul>
<li><strong>Reservation.</strong> You fill in the form on the page or write to us on WhatsApp. The reservation is not binding and involves no payment.</li>
<li><strong>Confirmation.</strong> We send you in writing (WhatsApp or email) a summary with the products, the total price including shipping, delivery times and payment methods, together with these terms.</li>
<li><strong>Conclusion of the contract.</strong> The contract is concluded when you accept the summary and make the payment.</li>
<li><strong>Payment.</strong> Bank transfer {T('[and/or other methods: PayPal, payment link]')}, before shipping or collection.</li>
</ul>
<p>Availability is limited to the oil of the 2026 harvest. Reservations are confirmed in order of arrival while stocks last. Once you receive the confirmation you have {T('[5]')} days to pay; after that the reservation lapses and the oil goes to the first person on the waiting list.</p>
<p><strong>Waiting list.</strong> If the oil runs out before confirmation, we let you know: you pay nothing and, if you wish, you stay on the waiting list. We contact people in order of arrival if oil becomes available. Once the order is confirmed and paid, delivery is guaranteed; if for exceptional reasons we could not deliver, we refund you in full and without delay.</p>

<h2>4. Shipping and collection</h2>
<ul>
<li>We ship from <strong>the end of January 2027</strong> by courier {T('[courier name]')}, in a double-wall cardboard box. An adoption travels in a single parcel.</li>
<li>Delivery is included to Germany, Austria, the Netherlands, Belgium and Italy. For Switzerland and other countries, on request: we tell you costs and times before confirmation; any customs duties and charges are paid by the recipient.</li>
<li>Alternatively, you can <strong>collect the oil at the farm</strong> in Stio, on a day and time agreed with us.</li>
</ul>
<p>Please check the parcel on delivery. If it is damaged or oil has leaked, write to us within {T('[7]')} days with a few photos: we replace the product or refund you.</p>

<h2>5. Product information</h2>
<table>
<tr><th>Name</th><td>Extra virgin olive oil</td></tr>
<tr><th>Category</th><td>Superior category olive oil obtained directly from olives and solely by mechanical means</td></tr>
<tr><th>Origin</th><td>{T('[origin wording as on the label, e.g. "Italian extra virgin olive oil" / "100% Italian"]')}</td></tr>
<tr><th>Brand</th><td>Ostium</td></tr>
<tr><th>Harvest</th><td>{T('[2026/2027 or month and year of milling]')}</td></tr>
<tr><th>Quantity</th><td>3 l (tin) · 0.75 l (bottle, on request)</td></tr>
<tr><th>Storage</th><td>Store in a cool, dry place, away from light and heat</td></tr>
<tr><th>Best before</th><td>{T('[best-before date, as on the label]')}</td></tr>
<tr><th>Batch</th><td>{T('[batch]')}</td></tr>
<tr><th>Nutrition information</th><td>{T('[nutrition declaration per 100 ml, as on the label]')}</td></tr>
<tr><th>Produced and packed by</th><td>{T('[responsible operator and plant, as on the label]')}</td></tr>
</table>
<p class="note">These details must match the final label on the tin.</p>

<h2>6. Right of withdrawal</h2>
<p>If you buy as a consumer, you may withdraw from the contract within <strong>14 days</strong> of delivery, without giving a reason, by writing to us on WhatsApp or at the email address in section 1. The product must be returned intact, sealed and unopened within 14 days of your notice; return costs are borne by you. We refund the price paid, including standard delivery costs, within 14 days of your notice, and may wait until we receive the product.</p>
<p>Under Article 59 of the Italian Consumer Code, the right of withdrawal does not apply:</p>
<ul>
<li>to packages that have been <strong>opened</strong> after delivery, since they are sealed foods not suitable for return for health reasons;</li>
<li>to the <strong>personalised plaque</strong> and the adoption certificate, made with the name you provided. {T('[to be confirmed: how to treat the adoption share if the withdrawal concerns only the oil]')}</li>
</ul>

<h2>7. Warranty</h2>
<p>The legal guarantee of conformity under the Italian Consumer Code applies to the product. If the oil has a defect, write to us: we replace the package or refund you.</p>

<h2>8. Invoice and receipt</h2>
<p>On request, at the time of confirmation, we issue an invoice. {T('[to be checked with the accountant: document issued for sales to private customers under the farm’s VAT scheme]')}</p>

<h2>9. Exclusive discounts for adopters</h2>
<ul>
<li><strong>10% off a stay</strong> at Agriturismo Li Guira booked directly (WhatsApp or website, not through booking portals): minimum 2 nights, valid in 2027, excluding August and Italian bank-holiday weekends; one discount for each adopted tree, not combinable with other offers.</li>
<li><strong>10% off Ostium oil</strong> bought during 2027 (three-tin box at €179 instead of €199), while the harvest lasts.</li>
<li><strong>Free weekend</strong> for those who adopt three trees, in low season, with dates and accommodation to be agreed. {T('[rules to be defined with the accountant: possible "prize promotion", Presidential Decree 430/2001]')}</li>
</ul>
<p>The discounts are personal, cannot be exchanged for cash and apply on presentation of the adoption certificate or the adopter's name.</p>

<h2>10. Complaints and applicable law</h2>
<p>For any problem, write to us: we reply within {T('[3]')} working days. The contract is governed by Italian law, without prejudice to the mandatory protections granted to consumers by the law of their country of residence. For disputes with consumers, the competent court is that of the consumer's place of residence or domicile.</p>
</div></main>
<footer><div class="wrap">Agriturismo Li Guira · Stio (SA) · <a href="/en/privacy/">Privacy</a> · <a href="./">Adopt an olive tree</a></div></footer>'''

DE = f'''<div class="draft">ENTWURF, VOM STEUERBERATER ZU PRÜFEN · markierte Stellen noch zu ergänzen</div>
<header><div class="wrap"><a class="logo" href="./"><small>Agriturismo</small>Li Guira</a><a class="back" href="./">← Olivenbaum adoptieren</a></div></header>
<main><div class="wrap">
<div class="eyebrow">Natives Olivenöl extra Ostium · Olivenbaum-Adoption</div>
<h1>Verkaufsbedingungen</h1>
<p class="updated">Zuletzt aktualisiert: {T('[Datum der Veröffentlichung]')} · <a href="../condizioni.html">Italiano</a> · <a href="../en/condizioni.html">English</a></p>
<p class="note">Diese Übersetzung dient der Information. Im Zweifel gilt die italienische Fassung.</p>

<h2>1. Verkäufer</h2>
<p>Die Produkte werden direkt von dem landwirtschaftlichen Betrieb verkauft, der sie erzeugt:</p>
<table>
<tr><th>Betrieb</th><td>Emma Cioffi — Agriturismo Li Guira</td></tr>
<tr><th>Sitz</th><td>Contrada Cannavali SNC, 84075 Stio (SA), Italien</td></tr>
<tr><th>USt-IdNr.</th><td>IT09487501216</td></tr>
<tr><th>Registrierung</th><td>{T('[Handelskammer Salerno, REA-Nr.]')}</td></tr>
<tr><th>Zertifizierte E-Mail (PEC)</th><td>emmacioffi@lamiapec.it</td></tr>
<tr><th>Kontakt</th><td>WhatsApp +39 320 146 4485 · E-Mail info@liguira.it</td></tr>
</table>
<p>Der Verkauf erfolgt nach Art. 4 des italienischen Gesetzesdekrets 228/2001 (Direktverkauf durch den landwirtschaftlichen Unternehmer), nach Mitteilung an die Gemeinde Stio vom {T('[Datum der Mitteilung]')}.</p>

<h2>2. Produkte und Preise</h2>
<table>
<tr><th>Produkt</th><th>Inhalt</th><th>Preis</th></tr>
<tr><td>Olivenbaum-Adoption</td><td>3 Kanister à 3 Liter (9 Liter) natives Olivenöl extra Ostium, Holzschild mit dem gewählten Namen am Baum, Adoptionsurkunde, Fotos des Baumes im Lauf des Jahres 2027, exklusive Rabatte (Punkt 9). Lieferung inklusive.</td><td>249 €</td></tr>
<tr><td>Öl-Box Ostium</td><td>3 Kanister à 3 Liter (9 Liter), Ernte 2026. Lieferung inklusive.</td><td>199 €</td></tr>
<tr><td>Flaschen à 0,75 Liter</td><td>auf Anfrage</td><td>Angebot</td></tr>
</table>
<p>Die Preise verstehen sich in Euro inklusive Mehrwertsteuer und Lieferung in die unter Punkt 4 genannten Länder. Für alle Kunden gilt derselbe Preis, unabhängig von Staatsangehörigkeit oder Wohnsitz.</p>
<p>Die Adoption überträgt kein Eigentums- oder Nutzungsrecht am Olivenbaum, der Eigentum des Betriebs bleibt: Der „adoptierte“ Baum ist derjenige, der das Schild trägt und von dem Sie Fotos erhalten.</p>

<h2>3. So kaufen Sie</h2>
<ul>
<li><strong>Reservierung.</strong> Sie füllen das Formular auf der Seite aus oder schreiben uns per WhatsApp. Die Reservierung ist unverbindlich und mit keiner Zahlung verbunden.</li>
<li><strong>Bestätigung.</strong> Wir senden Ihnen schriftlich (WhatsApp oder E-Mail) eine Zusammenfassung mit Produkten, Gesamtpreis einschließlich Versand, Lieferzeit und Zahlungsarten, zusammen mit diesen Bedingungen.</li>
<li><strong>Vertragsschluss.</strong> Der Vertrag kommt zustande, wenn Sie die Zusammenfassung annehmen und die Zahlung leisten.</li>
<li><strong>Zahlung.</strong> Banküberweisung {T('[und/oder weitere Zahlungsarten: PayPal, Zahlungslink]')}, vor Versand oder Abholung.</li>
</ul>
<p>Die Verfügbarkeit ist auf das Öl der Ernte 2026 begrenzt. Reservierungen werden in der Reihenfolge des Eingangs bestätigt, solange der Vorrat reicht. Nach der Bestätigung haben Sie {T('[5]')} Tage Zeit für die Zahlung; danach verfällt die Reservierung und das Öl geht an die erste Person auf der Warteliste.</p>
<p><strong>Warteliste.</strong> Ist das Öl vor der Bestätigung ausverkauft, sagen wir Ihnen Bescheid: Sie zahlen nichts und bleiben auf Wunsch auf der Warteliste. Wird wieder Öl frei, melden wir uns in der Reihenfolge des Eingangs. Ist die Bestellung bestätigt und bezahlt, ist die Lieferung garantiert; könnten wir aus außergewöhnlichen Gründen nicht liefern, erstatten wir den vollen Betrag unverzüglich.</p>

<h2>4. Versand und Abholung</h2>
<ul>
<li>Wir versenden ab <strong>Ende Januar 2027</strong> mit {T('[Name des Paketdienstes]')} in einem doppelwelligen Karton. Eine Adoption wird in einem einzigen Paket verschickt.</li>
<li>Die Lieferung ist nach Deutschland, Österreich, in die Niederlande, nach Belgien und Italien inklusive. Für die Schweiz und andere Länder auf Anfrage: Kosten und Lieferzeit teilen wir Ihnen vor der Bestätigung mit; etwaige Zölle und Einfuhrabgaben trägt der Empfänger.</li>
<li>Alternativ können Sie das Öl nach Absprache von Tag und Uhrzeit <strong>auf dem Hof</strong> in Stio <strong>abholen</strong>.</li>
</ul>
<p>Bitte prüfen Sie das Paket bei der Zustellung. Ist es beschädigt oder ist Öl ausgelaufen, schreiben Sie uns innerhalb von {T('[7]')} Tagen mit einigen Fotos: Wir ersetzen das Produkt oder erstatten den Betrag.</p>

<h2>5. Produktinformationen</h2>
<table>
<tr><th>Bezeichnung</th><td>Natives Olivenöl extra</td></tr>
<tr><th>Kategorie</th><td>Olivenöl der höchsten Güteklasse, direkt aus Oliven ausschließlich mit mechanischen Verfahren gewonnen</td></tr>
<tr><th>Herkunft</th><td>{T('[Herkunftsangabe wie auf dem Etikett, z. B. „Italienisches natives Olivenöl extra“ / „100 % italienisch“]')}</td></tr>
<tr><th>Marke</th><td>Ostium</td></tr>
<tr><th>Ernte</th><td>{T('[2026/2027 oder Monat und Jahr der Pressung]')}</td></tr>
<tr><th>Menge</th><td>3 l (Kanister) · 0,75 l (Flasche, auf Anfrage)</td></tr>
<tr><th>Aufbewahrung</th><td>Kühl und trocken, vor Licht und Wärme geschützt lagern</td></tr>
<tr><th>Mindestens haltbar bis</th><td>{T('[MHD, wie auf dem Etikett]')}</td></tr>
<tr><th>Los</th><td>{T('[Los]')}</td></tr>
<tr><th>Nährwerte</th><td>{T('[Nährwertdeklaration je 100 ml, wie auf dem Etikett]')}</td></tr>
<tr><th>Hergestellt und abgefüllt von</th><td>{T('[verantwortlicher Lebensmittelunternehmer und Betrieb, wie auf dem Etikett]')}</td></tr>
</table>
<p class="note">Diese Angaben müssen mit dem endgültigen Etikett des Kanisters übereinstimmen.</p>

<h2>6. Widerrufsrecht</h2>
<p>Wenn Sie als Verbraucher kaufen, können Sie den Vertrag innerhalb von <strong>14 Tagen</strong> ab Lieferung ohne Angabe von Gründen widerrufen, per WhatsApp oder an die unter Punkt 1 genannte E-Mail-Adresse. Das Produkt ist unversehrt, versiegelt und ungeöffnet innerhalb von 14 Tagen nach Ihrer Mitteilung zurückzusenden; die Kosten der Rücksendung tragen Sie. Wir erstatten den gezahlten Preis einschließlich der Standard-Lieferkosten innerhalb von 14 Tagen nach Ihrer Mitteilung und können die Erstattung bis zum Erhalt des Produkts zurückhalten.</p>
<p>Gemäß Art. 59 des italienischen Verbrauchergesetzbuchs besteht kein Widerrufsrecht:</p>
<ul>
<li>für Packungen, die nach der Lieferung <strong>geöffnet</strong> wurden, da es sich um versiegelte Lebensmittel handelt, die aus Gründen des Gesundheitsschutzes nicht zur Rückgabe geeignet sind;</li>
<li>für das <strong>personalisierte Schild</strong> und die Adoptionsurkunde, die mit dem von Ihnen angegebenen Namen angefertigt werden. {T('[zu klären: Behandlung des Adoptionsanteils, wenn der Widerruf nur das Öl betrifft]')}</li>
</ul>

<h2>7. Gewährleistung</h2>
<p>Für das Produkt gilt die gesetzliche Gewährleistung nach dem italienischen Verbrauchergesetzbuch. Hat das Öl einen Mangel, schreiben Sie uns: Wir ersetzen die Packung oder erstatten den Betrag.</p>

<h2>8. Rechnung und Beleg</h2>
<p>Auf Wunsch stellen wir bei der Bestätigung eine Rechnung aus. {T('[mit dem Steuerberater zu prüfen: Beleg für Verkäufe an Privatkunden je nach Umsatzsteuerregelung des Betriebs]')}</p>

<h2>9. Exklusive Rabatte für Paten</h2>
<ul>
<li><strong>10 % auf einen Aufenthalt</strong> im Agriturismo Li Guira bei Direktbuchung (WhatsApp oder Website, nicht über Buchungsportale): mindestens 2 Nächte, gültig 2027, außer im August und an verlängerten Wochenenden mit italienischen Feiertagen; ein Rabatt pro adoptiertem Baum, nicht mit anderen Angeboten kombinierbar.</li>
<li><strong>10 % auf Ostium-Öl</strong>, das Sie 2027 kaufen (Box mit drei Kanistern für 179 € statt 199 €), solange die Ernte reicht.</li>
<li><strong>Geschenktes Wochenende</strong> für alle, die drei Bäume adoptieren, in der Nebensaison, Termin und Unterkunft nach Absprache. {T('[Regelung mit dem Steuerberater festzulegen: mögliche „Prämienaktion“, DPR 430/2001]')}</li>
</ul>
<p>Die Rabatte sind persönlich, nicht in Geld umtauschbar und gelten gegen Vorlage der Adoptionsurkunde oder Nennung des Namens des Paten.</p>

<h2>10. Beschwerden und anwendbares Recht</h2>
<p>Bei Problemen schreiben Sie uns: Wir antworten innerhalb von {T('[3]')} Werktagen. Der Vertrag unterliegt italienischem Recht, unbeschadet der zwingenden Verbraucherschutzvorschriften Ihres Wohnsitzlandes. Für Streitigkeiten mit Verbrauchern ist das Gericht am Wohnsitz oder gewöhnlichen Aufenthaltsort des Verbrauchers zuständig.</p>
</div></main>
<footer><div class="wrap">Agriturismo Li Guira · Stio (SA) · <a href="/de/privacy/">Datenschutz</a> · <a href="./">Olivenbaum adoptieren</a></div></footer>'''

for lang, corpo, titolo in [('en', EN, 'Terms of sale'), ('de', DE, 'Verkaufsbedingungen')]:
    pagina = f'''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titolo} — Agriturismo Li Guira</title>
<link rel="stylesheet" href="../legal.css">
</head>
<body>
{corpo}
</body>
</html>
'''
    open(os.path.join(BASE, lang, 'condizioni.html'), 'w').write(pagina)
    print(lang, len(pagina))
