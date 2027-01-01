// Worker del sito Li Guira.
// - /api/chat               → assistente (src/chat.js)
// - /api/prenota/…, /ical/… → prenotazioni dirette (src/prenota.js)
// - /api/wa/…, /api/tg/…     → bozze WhatsApp approvate su Telegram (src/whatsapp.js)
// - /api/richiesta           → richieste dal modulo del sito: bozza di risposta su Telegram (src/richieste.js)
// - pagine del nuovo sito   → file in public/
// - vecchie pagine WordPress → reindirizzate alle sezioni nuove
// - tutto il resto (prenotazione Hotelier, wp-admin, wp-content…) → passa al server WordPress
import { handleChat } from './chat.js';
import { handlePrenota } from './prenota.js';
import { scheduledUliveto } from './uliveto.js';
import { CONSENSO } from './consenso.js';
import { handleWhatsApp } from './whatsapp.js';
import { nuovaRichiesta } from './richieste.js';

const CANONICAL = 'liguira.it';

// Percorsi serviti dal nuovo sito.
const NEW_EXACT = new Set(['/', '/robots.txt', '/sitemap.xml', '/index.html', '/adotta', '/en', '/en/', '/en/index.html', '/de', '/de/', '/de/index.html']);
const NEW_PREFIX = ['/privacy/', '/en/privacy/', '/de/privacy/', '/img/', '/video/', '/pdf/', '/ulivo/', '/adotta/', '/prenota/', '/alloggi/', '/en/prenota/', '/en/alloggi/', '/de/prenota/', '/de/alloggi/', '/trekking/', '/en/hiking/', '/de/wandern/'];

// Vecchie pagine del sito WordPress → sezioni del nuovo sito.
const REDIRECTS = {
  '/esperienze/': '/#esperienze',
  '/alloggi/': '/#alloggi',
  '/azienda/': '/#storia',
  '/cilento-parco-nazionale/': '/#dintorni',
  '/recensioni/': '/#ospiti',
  '/info/': '/#contatti',
  '/contact/': '/en/#contatti',
  '/en/experiences/': '/en/#esperienze',
  '/en/apartments/': '/en/#alloggi',
  '/en/apartments-in-cilento/': '/en/#alloggi',
  '/en/farm/': '/en/#storia',
  '/en/cilento-national-park/': '/en/#dintorni',
  '/en/guest-reviews/': '/en/#ospiti',
  '/en/contact/': '/en/#contatti',
  '/home-2/esperienze/': '/#esperienze',
  '/prenota-prova/': '/prenota/',
  '/adotta/privacy.html/': '/privacy/',
  '/privacy-policy/': '/privacy/',
  '/en/privacy-policy-english/': '/en/privacy/',
  '/de/de-datenschutzerklaerung/': '/de/privacy/',
  '/de/erlebnisse/': '/de/#esperienze',
  '/de/unterkunfte/': '/de/#alloggi',
  '/de/olivenhof-cilento/': '/de/#storia',
  '/de/cilento-nationalpark/': '/de/#dintorni',
  '/de/gaestebewertungen/': '/de/#ospiti',
  '/de/kontact-anreise/': '/de/#contatti',
  // Altri vecchi indirizzi segnalati come 404 da Search Console (gen 2027).
  '/it/': '/',
  '/appartamenti/': '/#alloggi',
  '/de/unterkuenfte/': '/de/#alloggi',
  '/home-2/sportenatura/': '/#esperienze',
  '/home-2/recensioni/': '/#ospiti',
  '/lagriturismo-e-online/': '/',
  '/blog/': '/',
};

// Vecchie schede delle camere WordPress (/rooms/il-fienile/…) → scheda dell'alloggio nel nuovo sito.
const ALLOGGI = ['casale', 'fienile', 'gardenia', 'nido', 'quercia', 'ulivo'];

// Parametri che non riguardano WordPress (campagne, social): la home resta quella nuova.
const TRACKING = /^(utm_\w+|fbclid|gclid|msclkid|ref|lang)$/;

// Cloudflare Web Analytics (senza cookie) + banner cookie con Meta Pixel (src/consenso.js) su tutte le pagine HTML del nuovo sito.
const WEB_ANALYTICS = '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "e474d49dd8784c179c8234a4399ee4d1"}\'></script>';
function conStatistiche(r) {
  if (!(r.headers.get('content-type') || '').includes('text/html')) return r;
  return new HTMLRewriter()
    .on('head', { element(e) { e.append('<meta name="facebook-domain-verification" content="rx202l34oislrbmi2xwll99bvpjllj">', { html: true }); } })
    .on('body', { element(e) { e.append(WEB_ANALYTICS + CONSENSO, { html: true }); } })
    .transform(r);
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(scheduledUliveto(event, env));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/chat') return handleChat(request, env);
    if (path.startsWith('/api/prenota/') || path.startsWith('/ical/')) return handlePrenota(request, env, ctx);
    if (path.startsWith('/api/wa/') || path.startsWith('/api/tg/')) return handleWhatsApp(request, env, ctx);
    if (path === '/api/richiesta') return nuovaRichiesta(request, env, ctx);

    // Anteprima su *.workers.dev: solo il nuovo sito, niente WordPress dietro.
    if (url.hostname.endsWith('.workers.dev')) return env.ASSETS.fetch(request);

    // liguira.com e www → liguira.it (stesso percorso).
    if (url.hostname !== CANONICAL) {
      url.hostname = CANONICAL;
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }

    // /adotta/ → pagina nella lingua del browser (italiano, tedesco, altrimenti inglese)
    if (path === '/adotta' || path === '/adotta/' || path === '/adotta/index.html') {
      const al = (request.headers.get('Accept-Language') || '').toLowerCase().slice(0, 2);
      const l = al === 'it' ? 'it' : al === 'de' ? 'de' : 'en';
      return Response.redirect('https://' + CANONICAL + '/adotta/' + l + '/' + url.search, 302);
    }

    // Vecchie pagine di prenotazione Hotelier (in tutte le lingue) → nuova pagina di prenotazione.
    const hot = path.match(/^\/(?:(en|de)\/)?hotelier[^/]*(?:\/|$)/i);
    if (hot) return Response.redirect('https://' + CANONICAL + (hot[1] ? '/' + hot[1].toLowerCase() : '') + '/prenota/', 301);

    const key = path.endsWith('/') ? path : path + '/';
    if (REDIRECTS[key]) return Response.redirect('https://' + CANONICAL + REDIRECTS[key], 301);

    const room = path.match(/^\/(?:(en|de)\/)?rooms\/([^/]+)/i);
    if (room) {
      const a = ALLOGGI.find(n => room[2].toLowerCase().includes(n));
      const pre = room[1] ? '/' + room[1].toLowerCase() : '';
      return Response.redirect('https://' + CANONICAL + pre + (a ? '/alloggi/' + a + '/' : '/#alloggi'), 301);
    }

    // Vecchi articoli del blog WordPress (/2025/03/25/…) → home.
    if (/^\/20\d\d\//.test(path)) return Response.redirect('https://' + CANONICAL + '/', 301);

    // /prenota, /en/prenota, /alloggi… senza slash finale → stessa pagina con lo slash (altrimenti finirebbero a WordPress).
    if (NEW_PREFIX.includes(path + '/')) return Response.redirect('https://' + CANONICAL + path + '/' + url.search, 301);

    // Ultima foto dell'uliveto, caricata dalla telecamera sul server stream.liguira.it.
    if (path === '/ulivo/ultima.jpg' || path === '/ulivo/ora.txt') {
      const r = await fetch('https://stream.liguira.it' + path, { cf: { cacheTtl: 120, cacheEverything: true } });
      if (!r.ok) return new Response('Foto non disponibile', { status: 404 });
      const h = new Headers(r.headers);
      h.set('Cache-Control', 'public, max-age=120');
      return new Response(r.body, { status: 200, headers: h });
    }

    const wpQuery = [...url.searchParams.keys()].some(k => !TRACKING.test(k));
    const isNew = (NEW_EXACT.has(path) && !(path === '/' && wpQuery)) || NEW_PREFIX.some(p => path.startsWith(p));
    if (isNew) return conStatistiche(await env.ASSETS.fetch(request));

    // Tutto il resto resta a WordPress (prenotazioni, pannello, immagini del vecchio sito).
    return fetch(request);
  },
};
