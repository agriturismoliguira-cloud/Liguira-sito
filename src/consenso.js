// Banner cookie + Meta Pixel (parte solo dopo il consenso) e eventi per le campagne.
// Viene aggiunto da worker.js in fondo a tutte le pagine HTML del nuovo sito.
const PIXEL = '1548454223811457';

const SCRIPT = `(function(){
var K='lg_consenso', P='${PIXEL}';
var L=(document.documentElement.lang||'it').slice(0,2);
var T={
 it:['Usiamo cookie di Meta (Facebook/Instagram) per misurare le nostre pubblicità. Le statistiche del sito non usano cookie.','Accetta','Rifiuta','Informativa','Cookie'],
 en:['We use Meta (Facebook/Instagram) cookies to measure our ads. Our site statistics use no cookies.','Accept','Decline','Privacy notice','Cookies'],
 de:['Wir verwenden Cookies von Meta (Facebook/Instagram), um unsere Werbung zu messen. Unsere Website-Statistik verwendet keine Cookies.','Akzeptieren','Ablehnen','Datenschutz','Cookies']
};T=T[L]||T.it; var PRIV=L==='en'?'/en/privacy/':L==='de'?'/de/privacy/':'/privacy/';
function get(){ try{return localStorage.getItem(K)}catch(e){return null} }
function set(v){ try{localStorage.setItem(K,v)}catch(e){} }
var avviato=false, coda=[];
function ev(nome,dati){ if(avviato) fbq('track',nome,dati||{}); else coda.push([nome,dati]); }
window.lgEvento=ev;
function avvia(){
 if(avviato) return; avviato=true;
 !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
 fbq('init',P); fbq('track','PageView');
 coda.forEach(function(c){fbq('track',c[0],c[1]||{})}); coda=[];
}
function banner(){
 if(document.getElementById('lgck')) return;
 var d=document.createElement('div'); d.id='lgck';
 d.setAttribute('style','position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;max-width:560px;margin:0 auto;background:#1f1a14;color:#f3ede2;border-radius:12px;padding:14px 16px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)');
 d.innerHTML='<div></div><div style="display:flex;gap:10px;margin-top:10px;align-items:center;flex-wrap:wrap"><button data-v="si" style="background:#c8692e;color:#fff;border:0;border-radius:8px;padding:9px 16px;font:inherit;font-weight:600;cursor:pointer"></button><button data-v="no" style="background:transparent;color:#f3ede2;border:1px solid #6b5f50;border-radius:8px;padding:9px 16px;font:inherit;cursor:pointer"></button><a href="'+PRIV+'#cookie" style="color:#d9c7a8;margin-left:auto"></a></div>';
 d.firstChild.textContent=T[0]; var b=d.querySelectorAll('button'); b[0].textContent=T[1]; b[1].textContent=T[2]; d.querySelector('a').textContent=T[3];
 d.addEventListener('click',function(e){ var v=e.target.getAttribute&&e.target.getAttribute('data-v'); if(!v) return; set(v); d.remove(); if(v==='si') avvia(); });
 document.body.appendChild(d);
}
window.lgCookie=banner;
var c=get(); if(c==='si') avvia(); else if(c!=='no') banner();
// Link "Cookie" nel piè di pagina, per cambiare scelta.
var a=document.createElement('a'); a.href='#'; a.textContent=T[4]; a.style.color='inherit'; a.onclick=function(e){e.preventDefault();banner()};
var pv=document.createElement('a'); pv.href=PRIV; pv.textContent=L==='de'?'Datenschutz':'Privacy'; pv.style.color='inherit';
var ft=document.querySelector('footer');
if(location.pathname.indexOf('/privacy/')<0){
 if(ft){ var box=ft.querySelector('.wrap > div:last-child')||ft.querySelector('div')||ft; if(!ft.querySelector('a[href*="privacy"]')){ box.appendChild(document.createTextNode(' · ')); box.appendChild(pv); } box.appendChild(document.createTextNode(' · ')); box.appendChild(a); }
 else { var q=document.createElement('p'); q.setAttribute('style','text-align:center;font-size:13px;opacity:.7;margin:28px 0 36px'); q.appendChild(pv); q.appendChild(document.createTextNode(' · ')); q.appendChild(a); document.body.appendChild(q); }
} else if(ft){ (ft.querySelector('div')||ft).appendChild(document.createTextNode(' · ')); (ft.querySelector('div')||ft).appendChild(a); }

// Eventi
var p=location.pathname;
if(p.indexOf('/adotta/')===0){
 ev('ViewContent',{content_name:'Adotta un ulivo',content_category:'olio'});
 var f=document.getElementById('f');
 if(f){
  var iniz=false; f.addEventListener('focusin',function(){ if(!iniz){iniz=true; ev('InitiateCheckout',{content_name:'Adotta un ulivo'});} });
  f.addEventListener('submit',function(){ var ok=true; f.querySelectorAll('[required]').forEach(function(el){ if(el.type==='checkbox'?!el.checked:!el.value.trim()) ok=false; });
   if(ok){ var t=document.getElementById('tot'); var v=t?parseFloat(t.textContent.replace(/[^0-9,\\.]/g,'').replace(',','.')):0; ev('Lead',{content_name:'Adotta un ulivo',value:v||0,currency:'EUR'}); } },true);
 }
}
if(/\\/prenota\\/$/.test(p)){
 var vis=function(id){var x=document.getElementById(id);return x&&!x.hidden&&x.offsetParent!==null};
 var pag=/[?&](pagato|annullato|scaduto|linkerrato)=/.test(location.search), fatto=pag, avv=pag;
 setInterval(function(){
  if(!avv&&vis('passo2')){avv=true; ev('InitiateCheckout',{content_name:'Soggiorno'});}
  if(!fatto&&vis('fatto')){fatto=true; ev('Lead',{content_name:'Prenotazione soggiorno'});}
 },1000);
 if(/[?&]pagato=/.test(location.search)) ev('Purchase',{content_name:'Acconto soggiorno',currency:'EUR',value:0});
}
})();`;

export const CONSENSO = '<script>' + SCRIPT + '</script>';
