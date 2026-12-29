// Li Guira — configurazione del sistema di prenotazione (versione Revolut Pro).

export const APERTURA = { dal: '2027-04-03', al: '2027-11-08' }; // ultima notte possibile: 7 novembre

// Periodi (stessi prezzi e notti minime di Booking, Airbnb e agriturismo.it, listino 2027).
// Date "MM-GG" riferite alle notti, estremi inclusi. Vale il primo periodo che contiene la notte.
export const STAGIONI = [
  { id: 'ferragosto', minNotti: 4, date: [['08-12', '08-17']] },
  { id: 'agosto',     minNotti: 3, date: [['08-01', '08-11'], ['08-18', '08-22']] },
  { id: 'luglio',     minNotti: 2, date: [['07-01', '07-31'], ['08-23', '08-31']] },
  { id: 'giugno',     minNotti: 2, date: [['04-23', '04-25'], ['04-30', '05-02'], ['05-28', '06-30'], ['09-01', '09-30']] },
  { id: 'castagna',   minNotti: 2, date: [['10-29', '11-01']] },
  { id: 'bassa',      minNotti: 1, date: [['11-02', '11-07']] },
  { id: 'base',       minNotti: 1, date: [['01-01', '12-31']] }, // aprile, maggio, ottobre
];

// Prezzo a notte per alloggio (euro).
const P = (base, giugno, luglio, agosto, ferragosto, castagna, bassa) => ({ base, giugno, luglio, agosto, ferragosto, castagna, bassa });
export const ALLOGGI = [
  { id: 'fienile',  nome: 'Il Fienile',  ospiti: 2, prezzi: P(68, 79, 85, 89, 98, 89, 58) },
  { id: 'nido',     nome: 'Il Nido',     ospiti: 2, prezzi: P(85, 96, 105, 109, 120, 109, 72) },
  { id: 'gardenia', nome: 'La Gardenia', ospiti: 4, prezzi: P(108, 122, 130, 138, 152, 138, 92) },
  { id: 'casale',   nome: 'Il Casale',   ospiti: 4, prezzi: P(136, 157, 168, 175, 193, 175, 116) },
  { id: 'ulivo',    nome: "L'Ulivo",     ospiti: 7, prezzi: P(187, 213, 229, 239, 263, 239, 160) },
  { id: 'quercia',  nome: 'La Quercia',  ospiti: 9, prezzi: P(238, 267, 285, 295, 325, 295, 200) },
];

// Sconto per chi prenota sul sito rispetto ai portali (0 = stesso prezzo di Booking; 0.1 = -10%).
export const SCONTO_DIRETTO = 0.1;

// Colazione opzionale: euro a persona a notte (non scontata).
export const COLAZIONE = 9;

// Cancellazione gratuita fino a N giorni prima dell'arrivo (agosto: 7 giorni). Dopo, l'acconto non si rimborsa.
export const CANCELLAZIONE = { giorni: 1, giorniAgosto: 7 };

// La Quercia è Il Nido + L'Ulivo: se uno è occupato, la Quercia non è prenotabile, e viceversa.
export const COLLEGATI = { quercia: ['nido', 'ulivo'], nido: ['quercia'], ulivo: ['quercia'] };

export const ACCONTO = 0.3;       // quota da pagare con il link Revolut per confermare
export const ORE_BLOCCO = 24;     // per quante ore una richiesta tiene ferme le date

// Esperienze proposte nella pagina di prenotazione.
//   tipo 'incluso'  → compare come regalo per chi prenota sul sito
//   tipo 'fisso'    → si somma al totale e all'acconto
//   tipo 'richiesta'→ da confermare: non entra nel totale, si paga in struttura o con il link
export const ESPERIENZE = [
  { id: 'benvenuto', nome: 'Benvenuto con prodotti locali', tipo: 'incluso',
    desc: 'Al vostro arrivo trovate un piccolo benvenuto con prodotti del territorio. Incluso per chi prenota sul sito.' },
  { id: 'aperitivo', nome: 'La Marenna, aperitivo al tramonto', tipo: 'fisso', prezzo: 18, unita: 'persona',
    desc: 'Lo spuntino dei contadini cilentani, sul prato al tramonto: tagliere di prodotti del territorio e un calice di vino paesano.' },
  { id: 'zainetto', nome: 'Zainetto del Mugnaio', tipo: 'fisso', prezzo: 15, unita: 'persona',
    desc: 'Mappa dei sentieri dei mulini di Stio e pranzo al sacco contadino.' },
  { id: 'ebike', nome: 'E-bike', tipo: 'fisso', prezzo: 30, unita: 'bici al giorno', max: 2,
    desc: 'Per i sentieri e i borghi del Parco. Mezza giornata a 20 €, da chiedere in struttura.' },
  { id: 'pasta', nome: 'Corso di pasta fresca', tipo: 'richiesta', prezzo: 45, unita: 'persona', min: 2,
    desc: "Pasta fatta a mano con prodotti locali e degustazione dell'olio Ostium dei nostri ulivi." },
  { id: 'asado', nome: 'Asado cilentano', tipo: 'richiesta', prezzo: 50, unita: 'persona', min: 2,
    desc: 'Accendiamo la brace in tenuta per una cena all\u2019aria aperta.' },
  { id: 'bosco', nome: 'Aperitivo privato nel bosco', tipo: 'richiesta', prezzo: 35, unita: 'persona', min: 2,
    desc: 'La nostra tenda tra gli alberi tutta per voi, dal pomeriggio al tramonto: tagliere di prodotti locali, vino cilentano e lanterna.' },
];

// PayPal Checkout: pagamento immediato dell'acconto nella pagina di prenotazione.
// Il Client ID è pubblico; il Secret sta solo su Cloudflare (variabile segreta PAYPAL_SECRET).
// Per passare ai pagamenti veri: ambiente 'live' e Client ID dell'app Live.
export const PAYPAL = {
  ambiente: 'live',
  clientId: 'BAALu9qvSp8QGDsUy2vArPIMDi0H17H8TWnNgYttyhhIWRaq2wUVeBl5huyihBv1NnWcoCOOb1c-hVtci0',
};
