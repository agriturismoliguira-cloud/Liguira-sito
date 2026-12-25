#!/usr/bin/env python3
"""Genera adotta/en/ e adotta/de/ da adotta/index.html (pagina estera DE/EN).
Uso: python3 _build/genera_adotta_lingue.py  — da rilanciare dopo ogni modifica a adotta/index.html."""
import os, re
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public')
src = open(os.path.join(ROOT, 'adotta', 'index.html'), encoding='utf-8').read()
META = {
  'en': ('Adopt an olive tree — Agriturismo Li Guira',
         'Adopt an olive tree in Cilento, Italy: 9 litres of Ostium extra virgin olive oil delivered to your home, with a name plate and certificate. Agriturismo Li Guira.'),
  'de': ('Ihr eigener Olivenbaum — Agriturismo Li Guira',
         'Adoptieren Sie einen Olivenbaum im Cilento: 9 Liter natives Olivenöl extra Ostium, nach Hause geliefert, mit Namensschild und Urkunde. Agriturismo Li Guira.'),
}
for L, (title, desc) in META.items():
    s = src
    s = s.replace('<html lang="de">', f'<html lang="{L}">', 1)
    s = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', s, count=1)
    alt = ('<link rel="canonical" href="https://liguira.it/adotta/%s/">\n'
           '<link rel="alternate" hreflang="it" href="https://liguira.it/adotta/it/">\n'
           '<link rel="alternate" hreflang="en" href="https://liguira.it/adotta/en/">\n'
           '<link rel="alternate" hreflang="de" href="https://liguira.it/adotta/de/">\n') % L
    s = s.replace('<meta name="viewport"', alt + '<meta name="viewport"', 1)
    # file nella cartella superiore
    s = re.sub(r'(src|poster|href|data-src)="(media/|condizioni\.html|privacy\.html|legal\.css)', r'\1="../\2', s)
    # link dentro i testi tradotti (stringhe JavaScript con virgolette escape)
    s = re.sub(r'href=\\"(condizioni\.html|privacy\.html)\\"', r'href=\\"../\1\\"', s)
    # condizioni di vendita tradotte (adotta/en/condizioni.html, adotta/de/condizioni.html): link del piè di pagina
    s = s.replace('href="../condizioni.html" data-t="ft_cond"', 'href="condizioni.html" data-t="ft_cond"')
    # pulsanti lingua: aprono la pagina della lingua invece di tradurre sul posto
    s = s.replace('<button data-l="de" class="on">DE</button><button data-l="en">EN</button>',
                  '<button data-l="it">IT</button><button data-l="de">DE</button><button data-l="en">EN</button>')
    s = s.replace("document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>setLang(b.dataset.l));",
                  "document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>{location.href='../'+b.dataset.l+'/';});")
    s = s.replace("setLang((navigator.language||'').slice(0,2)==='de'?'de':'en');", f"setLang('{L}');")
    assert f"setLang('{L}');" in s and "location.href='../'" in s
    os.makedirs(os.path.join(ROOT, 'adotta', L), exist_ok=True)
    open(os.path.join(ROOT, 'adotta', L, 'index.html'), 'w', encoding='utf-8').write(s)
    print(L, 'ok')
