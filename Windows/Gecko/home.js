'use strict';
(async()=>{
 const $=s=>document.getElementById(s);
 const defaults={guard:true,showClock:true,engine:'Google',pins:[
   ['YouTube','https://youtube.com'],['Telegram','https://web.telegram.org'],
   ['VK','https://vk.com'],['GitHub','https://github.com'],['Wikipedia','https://ru.wikipedia.org']
 ]};
 const store=browser.storage.local;
 const state=await store.get(defaults);
 function guard(value){
   $('guard').checked=value;
   if($('privacy'))$('privacy').textContent='Cookie Guard · '+(value?'Вкл':'Выкл');
 }
 guard(state.guard);
 $('guard').onchange=()=>store.set({guard:$('guard').checked});
 browser.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.guard)guard(changes.guard.newValue)});
 if(!$('settings'))return;
 const providers={Google:'https://www.google.com/search?q=','Яндекс':'https://yandex.ru/search/?text=',DuckDuckGo:'https://duckduckgo.com/?q='};
 $('provider').value=state.engine;
 $('provider').onchange=()=>store.set({engine:$('provider').value});
 function link(text){
   try{
    const url=new URL(text);
    if(['https:','http:'].includes(url.protocol)&&!url.username&&!url.password)return url.href;
   }catch{}
 }
 $('search').onsubmit=e=>{
   e.preventDefault();
   const q=$('query').value.trim();
   if(!q)return;
   const dest=link(q)||(/^[^\s/:?#]+\.[^\s/?#]+/.test(q)&&link('https://'+q));
   location.assign(dest||providers[$('provider').value]+encodeURIComponent(q));
 };
 function time(){
   const date=new Date();
   $('clock').textContent=date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
   const day=date.toLocaleDateString('ru-RU',{weekday:'long',month:'long',day:'numeric'});
   $('date').textContent=day[0].toUpperCase()+day.slice(1);
   $('date').hidden=$('clock').hidden=!$('showClock').checked;
 }
 $('showClock').checked=state.showClock;
 $('showClock').onchange=()=>{time();store.set({showClock:$('showClock').checked})};
 time();setInterval(time,10000);
 $('privacy').onclick=$('prefs').onclick=()=>{$('prefs').setAttribute('aria-expanded','true');$('settings').showModal()};
 $('settings').onclose=()=>$('prefs').setAttribute('aria-expanded','false');
 function pins(){
   $('pins').replaceChildren();$('links').replaceChildren();
   state.pins.forEach(([title,url],i)=>{
     if(!link(url))return;
     const a=document.createElement('a'),icon=document.createElement('i');
     icon.textContent=Array.from(title)[0].toUpperCase();a.href=url;a.title=url;a.append(icon,title);$('links').append(a);
     const row=document.createElement('div'),remove=document.createElement('button');row.className='row';remove.textContent='×';
     remove.setAttribute('aria-label','Удалить '+title);
     remove.onclick=()=>{state.pins.splice(i,1);store.set({pins:state.pins});pins()};
     row.append(title,remove);$('pins').append(row);
   });
   $('add').style.display=state.pins.length>=6?'none':'';
 }
 $('title').oninput=$('url').oninput=()=>$('url').setCustomValidity('');
 $('add').onsubmit=e=>{
   e.preventDefault();
   const url=link($('url').value),title=$('title').value.trim();
   if(!url||!title){$('url').setCustomValidity('Введите название и адрес HTTP или HTTPS');$('url').reportValidity();return}
   state.pins.push([title,url]);store.set({pins:state.pins});e.target.reset();pins();
 };
 pins();
})();
