// Li Guira — configurazione del sistema di prenotazione (versione Revolut Pro).
// I PREZZI QUI SOTTO SONO PROVVISORI: vanno sostituiti con quelli veri prima di usarlo con gli ospiti.

export const APERTURA = { dal: '2027-04-03', al: '2027-11-02' }; // ultima notte possibile: 1 novembre

// Stagioni: la prima che contiene la notte vale. Date "MM-GG", estremi inclusi.
export const STAGIONI = [
  { id: 'alta',  dal: '07-15', al: '08-31', minNotti: 3 },
  { id: 'media', dal: '06-15', al: '07-14', minNotti: 2 },
  { id: 'media', dal: '09-01', al: '09-20', minNotti: 2 },
  { id: 'bassa', dal: '01-01', al: '12-31', minNotti: 2 },
];

// Prezzo a notte per alloggio (euro), per stagione. PROVVISORI.
export const ALLOGGI = [
  { id: 'casale',   nome: 'Il Casale',   ospiti: 4, prezzi: { bassa: 110, media: 130, alta: 160 } },
  { id: 'nido',     nome: 'Il Nido',     ospiti: 2, prezzi: { bassa: 70,  media: 80,  alta: 95 } },
  { id: 'ulivo',    nome: "L'Ulivo",     ospiti: 7, prezzi: { bassa: 140, media: 160, alta: 200 } },
  { id: 'gardenia', nome: 'La Gardenia', ospiti: 4, prezzi: { bassa: 90,  media: 105, alta: 130 } },
  { id: 'fienile',  nome: 'Il Fienile',  ospiti: 2, prezzi: { bassa: 70,  media: 80,  alta: 95 } },
  { id: 'quercia',  nome: 'La Quercia',  ospiti: 9, prezzi: { bassa: 200, media: 230, alta: 280 } },
];

// La Quercia è Il Nido + L'Ulivo: se uno è occupato, la Quercia non è prenotabile, e viceversa.
export const COLLEGATI = { quercia: ['nido', 'ulivo'], nido: ['quercia'], ulivo: ['quercia'] };

export const ACCONTO = 0.3;       // quota da pagare con il link Revolut per confermare
export const ORE_BLOCCO = 24;     // per quante ore una richiesta tiene ferme le date
