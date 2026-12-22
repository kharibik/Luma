// Luma Cookie Guard. Never store consent, read cookie values or send telemetry.
// Fail open to the user whenever the site does not offer a clear refusal.
(() => {
  'use strict';
  if (!/^https?:$/.test(location.protocol) || window.top !== window) return;
  const roots = [
    '#onetrust-banner-sdk', '#CybotCookiebotDialog', '#didomi-host',
    '#cookie-law-info-bar', '.cky-consent-container', '.cc-window', '#usercentrics-root',
    '#cookie-banner', '#cookie-consent', '.cookie-banner', '.cookie-consent',
    '[id*="cookie-banner" i]', '[class*="cookie-banner" i]',
    '[aria-label*="cookie" i]', '[role="dialog"]', '[role="alertdialog"]', 'dialog[open]'
  ].join(',');
  const decline = new Set([
    'отклонить все', 'отклонить все файлы cookie', 'отклонить все cookie',
    'отклонить необязательные', 'только необходимые', 'только обязательные',
    'только необходимые cookie', 'разрешить только необходимые', 'только необходимые файлы cookie',
    'отказаться от всех', 'отказаться от необязательных', 'продолжить без согласия',
    'reject all', 'reject all cookies', 'reject optional cookies', 'decline all', 'decline all cookies',
    'deny all', 'necessary only', 'only necessary', 'essential only', 'only essential',
    'only necessary cookies', 'allow only necessary', 'allow necessary cookies only',
    'accept necessary only', 'only essential cookies', 'continue without accepting',
    'alle ablehnen', 'nur notwendige', 'tout refuser', 'continuer sans accepter',
    'rechazar todo', 'rechazar todas', 'rifiuta tutti', 'recusar todos', 'alles weigeren'
  ]);
  const positive = /^(?:accept(?: all(?: cookies)?)?|allow all(?: cookies)?|agree|accept cookies|i agree|принять(?: все)?(?: файлы)?(?: cookie)?|разрешить все|согласен|alle akzeptieren|tout accepter|aceptar todo|aceptar todas|accetta tutti|aceitar todos|alles accepteren)$/;
  const clean = s => (s || '').replace(/\s+/g,' ').trim().toLowerCase().replace(/ё/g,'е');
  const label = n => clean(n.tagName==='INPUT' ? n.value : n.innerText || n.getAttribute('aria-label'));
  function visible(n) {
    if (n.closest('[inert],[hidden],[aria-hidden=true]') || n.matches(':disabled,[aria-disabled=true]')) return false;
    const rect=n.getBoundingClientRect();
    if (rect.width<4 || rect.height<4 || rect.bottom<=0 || rect.top>=innerHeight ||
        rect.right<=0 || rect.left>=innerWidth) return false;
    for (let p=n; p; p=p.parentElement) {
      const css=getComputedStyle(p);
      if (css.visibility!=='visible' || css.pointerEvents==='none' || +css.opacity<.25) return false;
    }
    const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    return hit && n.contains(hit);
  }
  let stopped=false, timer,deadline;
  const observer=new MutationObserver(schedule);
  function stop(){
    stopped=true;
    clearTimeout(deadline);clearTimeout(timer);observer.disconnect();
    for(const name of ['pagehide','pointerdown','keydown','luma-cookie-stop'])
      window.removeEventListener(name,stop,true);
  }
  function scan(){
    timer=0;
    if(stopped || document.hidden)return;
    for (const root of [...document.querySelectorAll(roots)].slice(0,32)) {
      if (root.matches('a,button,input') || root.closest('form') ||
          root.querySelector('form,input:not([type=button]):not([type=hidden]),textarea,select,[contenteditable=true]')) continue;
      const text=clean(root.textContent);
      if (text.length>6500 || !/(?:\bcookies?\b|куки|куки-файл)/i.test(text)) continue;
      const buttons=[...root.querySelectorAll('button,input[type=button]')].filter(n=>
        !n.form && !n.closest('a,form') && !n.hasAttribute('formaction') &&
        (!n.hasAttribute('aria-label') || clean(n.getAttribute('aria-label'))===label(n)));
      if (buttons.length>12 || !buttons.some(n=>positive.test(label(n))&&visible(n))) continue;
      const matches=buttons.filter(n=>decline.has(label(n)) && visible(n));
      if (matches.length!==1) continue;
      stop();
      matches[0].click();
      return;
    }
  }
  function schedule(){
    if(!timer&&!stopped)timer=setTimeout(scan,240);
  }
  function start(){
    if(stopped)return;
    for(const name of ['pagehide','pointerdown','keydown','luma-cookie-stop'])
      window.addEventListener(name,stop,true);
    deadline=setTimeout(stop,12000);
    observer.observe(document.documentElement,{subtree:true,childList:true});
    schedule();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
