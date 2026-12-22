'use strict';
const $=id=>document.getElementById(id);
const el=(tag,c='',t='')=>{let n=document.createElement(tag);n.className=c;n.textContent=t;return n};
const img=src=>{let i=el('img');i.src=src;i.alt='';return i};
function button(i,t,fn,c=''){
 const b=el('button',c);b.type='button';b.setAttribute('aria-label',t);if(i)b.append(icon(i));b.onclick=fn;return b
}
function pill(t,fn,c='pill'){const b=button('',t,fn,c);b.textContent=t;return b}
function row(i,t,fn,sub=''){
 const b=button(i,t,fn,'row');b.append(t);if(sub)b.append(el('span','end',sub));return b
}
const hr=()=>el('hr');
for(const n of document.querySelectorAll('[data-i]'))n.replaceChildren(icon(n.dataset.i));
Object.assign(paths,{share:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6'});
const engines=['Google','Яндекс','DuckDuckGo'];
const initial=[['YouTube','https://www.youtube.com/'],['Telegram','https://web.telegram.org/'],['VK','https://vk.com/']].map(([title,url])=>({title,url}));
let P={engine:'Google',pins:initial.slice(),bookmarks:[],history:[],clock:true,links:true,custom:false,glass:17,dim:8};
let isWebView=false,webVersion='';
let S={id:0,tabs:[],url:'',title:'',home:true,dark:true,filter:true},port=null,layer='',hasPicture=false,edit=-1,stamp=Date.now();
const panel=$('inside');
function send(cmd,value='',id=0){if(port)port.postMessage(JSON.stringify({cmd,value,id,engine:P.engine}))}
function save(){send('save',JSON.stringify(P))}
function toast(s){material.notify(s,2400)}
function clock(){
 const d=new Date();let date=d.toLocaleDateString('ru-RU',{weekday:'long',day:'numeric',month:'long'});
 $('time').textContent=d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});$('date').textContent=date[0].toUpperCase()+date.slice(1);
}
clock();setInterval(clock,5000);
function host(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch{return u}}
function engineLogo(n){return n==='Google'?icon('Google'):el('span','engine',n==='Яндекс'?'Я':'D')}
function adjust(){
 const r=document.documentElement.style;r.setProperty('--opacity',String(P.glass/100));r.setProperty('--dim',String(P.dim/100));
}
function preferences(){
 adjust();$('engines').replaceChildren(engineLogo(P.engine),icon('chev'));$('clock').hidden=!P.clock;
 $('sky').style.backgroundImage=hasPicture&&P.custom?'url(wall?'+stamp+')':'';
 const pins=$('pins');pins.hidden=!P.links;pins.replaceChildren();
 const list=P.pins.slice();if(list.length<8)list.push(null);
 list.forEach((v,i)=>{
  let b=button('',v?v.title:'Добавить сайт',()=>v?send('open',v.url):editPin(i),'pin');
  const tile=el('div','glass'+(v?'':' add'));
  if(v){
   const brand=initial.find(a=>a.url===v.url)?.title;
   if(brand)tile.append(icon(brand));else tile.textContent=Array.from(v.title)[0].toUpperCase();
   b.oncontextmenu=e=>{e.preventDefault();editPin(i)};
  }else tile.append(icon('plus'));
  b.append(tile,el('span','cut',v?.title||'Добавить'));pins.append(b);
 });
}
function progress(n){
 const busy=n<100, line=$('line');
 S.progress=n;
 line.classList.toggle('busy',busy);
 line.style.transform='scaleX('+(busy?Math.max(0,n)/100:1)+')';
 const label=busy?'Остановить':'Обновить';
 if($('refresh').getAttribute('aria-label')!==label){
  $('refresh').replaceChildren(icon(busy?'close':'reload'));
  $('refresh').setAttribute('aria-label',label);
 }
}
function star(){$('star').classList.toggle('saved',P.bookmarks.some(a=>a.url===S.url))}
function update(m){
 S=m;document.body.classList.toggle('private',!!m.incognito);document.body.classList.toggle('web',!S.home);
 $('start').hidden=!S.home;$('addressrow').hidden=S.home;$('back').disabled=!S.canBack;
 $('count').textContent=S.tabs.length>99?'99+':String(S.tabs.length);
 $('error').hidden=!S.error;$('error').querySelector('p').textContent=S.error||'';
 $('domain').textContent=S.url.startsWith('moz-extension:')?'Настройки расширения':host(S.url);
 $('scheme').replaceChildren(icon(!S.error&&S.url.startsWith('https:')?'lock':'info'));
 progress(S.progress);star();if(layer==='tabs')renderTabs();
}
const titles={about:['info','О браузере'],store:['store','Расширения'],sync:['sync','Синхронизация'],search:['search','Поиск'],settings:['sliders','Настройки'],tabs:['tabs','Вкладки'],history:['history','История'],bookmarks:['bookmark','Закладки'],edit:['edit','Быстрая ссылка'],menu:['more','Меню'],engines:['search','Поисковая система'],links:['home','Быстрые ссылки']};
function close(notify=true){
 if(!layer)return;
 document.activeElement?.blur();layer='';
 material.close(()=>{
  panel.replaceChildren();
  if(notify)send('overlay');
 });
}
function show(k){
 if(!titles[k])return;
 const changing=!!layer;
 material.prepare(changing);
 layer=k;send('overlay',k);
 $('title').textContent=titles[k][1];$('sheetIcon').replaceChildren(icon(titles[k][0]));
 panel.replaceChildren();panel.scrollTop=0;
 if(k==='tabs')renderTabs();
 featureSheet(k);
 if(k==='menu'){
  panel.append(row('secret','Инкогнито',()=>send('private')),row('store',titles.store[1],()=>show('store')),row('sync','Синхронизация',()=>show('sync'),'Wi-Fi'),hr());
  if(!S.home){
   const forward=row('right','Вперёд',()=>{close();send('forward')});forward.disabled=!S.forward;
   panel.append(forward,row('star',P.bookmarks.some(a=>a.url===S.url)?'Убрать из закладок':'Добавить в закладки',()=>{close();bookmark()}),
      row('share','Поделиться',()=>{close();send('share')}),hr());
  }
  panel.append(row('bookmark','Закладки',()=>show('bookmarks'),String(P.bookmarks.length)),row('history','История',()=>show('history')),
  row('download','Загрузки',()=>{close();send('downloads')}),hr(),
  row('sliders','Настройки',()=>show('settings')),row('plus','Новая вкладка',()=>send('new')));
 }
 if(k==='engines')for(const v of engines){
  const b=row('',v,()=>{P.engine=v;preferences();save();close()},v===P.engine?'✓':'');b.prepend(engineLogo(v));panel.append(b);
 }
 if(k==='settings')settings();if(k==='about')about();
 if(k==='history'||k==='bookmarks'||k==='links')library(k);
 if(k==='search')search();
 if(k!=='edit')material.open(changing);
 return changing;
}
function renderTabs(){
 let list=panel.querySelector('.grid');
 if(!list){
  list=el('div','grid');
  panel.append(list,row('plus','Новая вкладка',()=>send('new')));
 }
 const prior=new Map([...list.children].map(node=>[node.dataset.id,node]));
 const changed=prior.size!==S.tabs.length||S.tabs.some((t,i)=>list.children[i]?.dataset.id!==String(t.id));
 const before=changed?new Map([...list.children].map(card=>[card,card.getBoundingClientRect()])):null;
 S.tabs.forEach((t,index)=>{
  const id=String(t.id);
  let card=prior.get(id);
  if(!card){
   card=el('div','card');card.dataset.id=id;
   const b=button('',t.title,()=>send('switch','',t.id),'view');
   b.append(el('div','cover'),el('span','cut'));
   card.append(b,button('close','Закрыть вкладку',()=>send('closeTab','',t.id),'x'));
  }
  prior.delete(id);
  card.classList.toggle('current',S.id===t.id);
  const control=card.firstElementChild,title=t.title||host(t.url);
  const caption=control.querySelector('.cut');
  if(caption.textContent!==title){
   caption.textContent=title;control.setAttribute('aria-label',title);
  }
  const coverKey=JSON.stringify([t.incognito,t.url,!!t.shot]);
  if(card.coverKey!==coverKey){
   card.coverKey=coverKey;
   let cover=el('div','cover');
   if(t.incognito)cover.append(icon('secret'));
   else if(t.url&&t.shot){cover=img('thumb/'+t.id+'?'+Date.now());cover.className='cover'}
   else if(t.url)cover.append(icon('globe'));
   else{cover.classList.add('home');cover.append(img('mark.svg'))}
   control.firstElementChild.replaceWith(cover);
  }
  if(list.children[index]!==card)list.insertBefore(card,list.children[index]||null);
 });
 for(const card of prior.values())card.remove();
 if(changed)material.cards(list,before);
}
function field(name,v=''){
 const f=el('input');f.type='text';f.autocomplete='off';f.autocapitalize='off';f.spellcheck=false;f.placeholder=name;f.value=v;f.setAttribute('aria-label',name);return f;
}
function focus(n){n.focus({preventScroll:true});n.select();send('keyboard')}
function search(){
 $('title').textContent=S.home?'Поиск · '+P.engine:'Адрес или поиск';
 const form=el('form'),line=el('div','pair'),input=field('Поиск или адрес сайта',S.url);
 input.maxLength=6000;input.enterKeyHint='go';input.inputMode='text';
 const go=button('right','Перейти',null,'bubble go');go.type='submit';line.append(input,go);
 const results=el('div');
 function fill(){
  const q=input.value.toLowerCase().trim();
  const recent=S.incognito?[]:Array.from(new Map([...P.bookmarks,...P.history].map(i=>[i.url,i])).values())
      .filter(x=>!q||(x.url+' '+x.title).toLowerCase().includes(q)).slice(0,5);
  results.replaceChildren();for(const item of recent)results.append(entry(item,P.bookmarks.some(b=>b.url===item.url)?'bookmark':'history',()=>send('open',item.url)));
 }
 input.oninput=fill;form.onsubmit=e=>{e.preventDefault();if(input.value.trim())send('open',input.value)};
 form.append(line);panel.append(form,results);fill();focus(input);
}
function editPin(i){
 const item=P.pins[i];edit=i;const changing=show('edit');$('title').textContent=item?'Изменить ссылку':'Добавить сайт';
 const form=el('form'),name=field('Название',item?.title),url=field('Адрес сайта',item?.url);
 name.id='name';name.maxLength=32;url.maxLength=2500;url.inputMode='url';url.required=true;
 const opts=el('div','pair'),saveBtn=pill('Сохранить',null,'primary');saveBtn.type='submit';
 if(item)opts.append(pill('Удалить',()=>{P.pins.splice(i,1);save();preferences();close()},'pill red'));
 opts.append(saveBtn);form.append(name,url,opts);panel.append(form);
 form.onsubmit=e=>{e.preventDefault();send('pin',url.value)};focus(name);
 material.open(changing);
}
function bookmark(){
 if(S.incognito){toast('Закладки из инкогнито не сохраняются');return}
 if(!/^https?:/.test(S.url))return;const i=P.bookmarks.findIndex(x=>x.url===S.url);
 if(i>=0){P.bookmarks.splice(i,1);toast('Закладка удалена')}
 else{P.bookmarks.unshift({url:S.url,title:S.title||host(S.url)});toast('Добавлено в закладки')}
 star();save();
}
function entry(item,i,fn,remove){
 const d=el('div','entry'),b=button(i,item.title,fn,'label');
 const stem=el('span','stem');stem.append(el('span','cut',item.title||host(item.url)),el('span','cut',host(item.url)));b.append(stem);d.append(b);
 if(remove)d.append(button('close','Удалить',remove,'remove'));
 return d;
}
function library(k){
 const links=k==='links',list=links?P.pins:P[k],find=field('Найти по названию или адресу'),box=el('div');
 if(links&&list.length<8)panel.append(row('plus','Добавить сайт',()=>editPin(list.length)));
 if(!list.length){panel.append(el('div','empty',k==='history'?'Здесь появятся посещённые сайты':links?'Сохраните первый сайт':'Нажмите звезду рядом с адресом сайта'));return}
 if(!links)panel.append(find);
 if(k==='history'){
  const clear=row('trash','Очистить историю',()=>{
    const pair=el('div','pair');pair.append(pill('Отмена',()=>show(k)),pill('Удалить всё',()=>{P.history=[];save();show(k)},'pill red'));clear.replaceWith(pair);
  });panel.append(clear);
 }
 panel.append(box);
 function fill(){
  const term=find.value.toLowerCase();box.replaceChildren();let last='';
  list.forEach((item,i)=>{
   if(!(item.title+' '+item.url).toLowerCase().includes(term))return;
   if(k==='history'){
    const date=new Date(item.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
    if(date!==last){last=date;box.append(el('div','note',date))}
   }
   box.append(entry(item,links?'edit':titles[k][0],()=>links?editPin(i):send('open',item.url),()=>{
     list.splice(i,1);save();star();if(links)preferences();if(list.length)fill();else show(k);
   }));
  });
  if(!box.childElementCount)box.append(el('div','empty','Ничего не найдено'));
 }
 find.oninput=fill;fill();
}
function settings(){
 const opt=(key,label,slider=false,native=false)=>{
  const box=el('label','setting',label),n=el('input');n.type=slider?'range':'checkbox';
  if(slider){n.min=key==='dim'?0:4;n.max=65;n.value=P[key]}
  else n.checked=native?S[key]:P[key];
  n.oninput=()=>{
   if(native){S[key]=n.checked;send(key,'',n.checked?1:0);return}
   P[key]=slider?Number(n.value):n.checked;if(slider)adjust();else preferences();save();
  };
  box.append(n);panel.append(box);
 };
 panel.append(row('search','Поисковик',()=>show('engines'),P.engine),hr());
 if(isWebView)panel.append(row('store','Встроенные дополнения',()=>show('store')));
 else opt('filter','Защита от трекеров',false,true);
 panel.append(guardControl());
 opt('dark',isWebView?'Тёмная тема WebView':'Тёмные страницы',false,true);
 panel.append(el('div','note',isWebView?'При включении Dark Reader он заменяет системное затемнение сайтов в обычных вкладках.':'Gecko блокирует известные трекеры. Вид тёмных страниц зависит от сайта.'),hr());
 opt('glass','Плотность фона',true);opt('dim','Затемнение фона',true);
 opt('clock','Часы и дата');opt('links','Ярлыки на главной');
 panel.append(row('edit','Быстрые ссылки',()=>show('links')),row('pic','Выбрать обои',()=>send('picture')));
 if(hasPicture)opt('custom','Мои обои');
 panel.append(hr(),row('info','О браузере',()=>show('about')));
}
function about(){
 if(isWebView){
  panel.append(el('div','note','Luma 2.3 · Android System WebView '+webVersion),row('store','Встроенные дополнения',()=>show('store')),
   el('div','note','Для обновления движка обновите Android System WebView на телефоне. Приватные вкладки используют отдельный временный профиль.'),
   row('moon','Dark Reader · MIT',()=>send('newUrl','https://github.com/darkreader/darkreader/blob/main/LICENSE')),
   row('skip','Проект SponsorBlock',()=>send('newUrl','https://sponsor.ajay.app/')));
  return;
 }
 panel.append(el('div','note','Luma 2.3 для Android · GeckoView 162. Сайты открывает Gecko. Локальный интерфейс использует Android System WebView.'),
   row('globe','Исходный код GeckoView',()=>send('newUrl','https://hg.mozilla.org/releases/mozilla-release/rev/fdd738b6e67272b321ff9d63b5fe032badd32d90')),
   row('info','Mozilla Public License 2.0',()=>send('newUrl','https://www.mozilla.org/MPL/2.0/')),
   el('div','note','Расширения устанавливаются по запросу из Mozilla Add-ons. Для обновления движка установите новую версию Luma. В приватных вкладках расширения отключены.'));
}
$('query').onclick=$('go').onclick=$('address').onclick=()=>show('search');
for(const id of ['menu','engines','settings','tabs'])$(id).onclick=()=>show(id);
$('home').onclick=()=>send('home');$('back').onclick=()=>send('back');$('plus').onclick=()=>send('new');
$('refresh').onclick=()=>send(S.progress<100?'stop':'reload');$('star').onclick=bookmark;$('retry').onclick=()=>send('reload');
$('close').onclick=()=>close();$('modal').onclick=e=>{if(e.target===$('modal'))close()};
material.gestures(()=>S.tabs.length>1&&!layer,direction=>{
 const i=S.tabs.findIndex(t=>t.id===S.id);
 send('switch','',S.tabs[(i+direction+S.tabs.length)%S.tabs.length].id);
},()=>close());
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&layer)close()});
function receive(m){
 switch(m.type){
  case 'store':case 'pair':featureEvent(m);break;
  case 'init':
   isWebView=m.engine==='WebView';webVersion=m.release||'';
   $('engineName').textContent=m.engine;
   document.body.classList.toggle('webview',isWebView);
   if(isWebView){
    titles.store=['store','Дополнения'];
    $('store').setAttribute('aria-label','Встроенные дополнения');
   }
   for(const k of ['accent','ink','base','tonal','alt'])if(m[k])document.documentElement.style.setProperty('--'+k,m[k]);
   try{Object.assign(P,JSON.parse(m.data))}catch{}
   hasPicture=m.wall;preferences();break;
  case 'insets':
   for(const k of ['top','bottom','left','right'])document.documentElement.style.setProperty('--'+k,m[k]+'px');
   document.body.classList.toggle('ime',m.ime);break;
  case 'state':update(m);break;
  case 'progress':progress(m.n);break;
  case 'back':close();break;
  case 'close':close(false);break;
  case 'visit':
   if(m.url.length<4096){P.history=[{title:m.title||host(m.url),url:m.url,date:Date.now()},...P.history.filter(i=>i.url!==m.url)].slice(0,200);save()}break;
  case 'pin':
   if(layer==='edit'&&edit>=0){P.pins[edit]={title:$('name').value.trim()||host(m.url),url:m.url};save();preferences();close()}break;
  case 'wall':hasPicture=true;P.custom=true;stamp=Date.now();save();preferences();show('settings');break;
 }
}
window.addEventListener('message',e=>{
 if(e.data!=='luma'||!e.ports[0]||port)return;
 port=e.ports[0];port.onmessage=ev=>receive(JSON.parse(ev.data));send('ready');
});
preferences();
material.reveal($('start'),material.transform(0,10));

// The store and pairing sheet run only in the trusted local interface.
const phone=!!$('dock'), pane=$('inside');
const current=()=>phone?S:state, visible=()=>phone?layer:panel;
const actionButton=(label,fn,style='')=>(phone?pill:soft)(label,fn,'act '+style);
const note=text=>el('div','explain',text);
const addons=[
 ['uBlock Origin'+(phone?'':' Lite'),'Блокировка рекламы и трекеров','ddkjiahejlhfcafbddmgiahcphecmpfh','ublock-origin','uBlock0@raymondhill.net','guard'],
 ['Dark Reader','Тёмная тема для сайтов','eimadpbcbfnmbkopoojfekhnkhdbieeh','darkreader','addon@darkreader.org','moon'],
 ['SponsorBlock','Пропуск рекламных вставок YouTube','mnjggcdmjocbbbhaepdhchncahnbgone','sponsorblock','sponsorBlocker@ajay.app','skip']
];
let items=[],storeStatus='',storeBusy=false,storeLink='',pairState={},remote=[],address='',secret='';
function storeAction(cmd,id=''){
 if(storeBusy)return;
 storeBusy=true;storeStatus=cmd==='install'?'Загрузка и проверка расширения…':cmd==='store'?'Проверяем установленные расширения…':'Применяем…';
 renderStore();send(cmd,id);
}
function getId(link){
 try{
  const u=new URL(link.trim());
  if(u.protocol!=='https:')return '';
  const match=phone?u.hostname==='addons.mozilla.org'&&u.pathname.match(/\/(?:firefox|android)\/addon\/([\w-]+)(?:\/|$)/i)
   :u.hostname==='chromewebstore.google.com'&&u.pathname.match(/^\/detail\/(?:[^/]+\/)?([a-p]{32})\/?$/);
  return match?match[1]:'';
 }catch{return ''}
}
function renderStore(){
 if(visible()!=='store')return;
 const marketplace=phone?'Mozilla Add-ons':'Chrome Web Store';
 const url=phone?'https://addons.mozilla.org/ru/android/':'https://chromewebstore.google.com/category/extensions';
 const list=el('div','catalog');
 function card(title,subtitle,id,glyph,item){
  const c=el('div','addon'),h=el('div','addonHead'),symbol=el('span','symbol '+glyph),words=el('div','words');
  symbol.append(icon(glyph));words.append(el('strong','',title),el('small','',subtitle));
  h.append(symbol,words);c.append(h);
  const controls=el('div','actions');
  if(item){
   if(item.enabled&&item.options){
    const settings=actionButton('',()=>storeAction('options',item.id),'gear');
    settings.title='Открыть настройки';settings.setAttribute('aria-label','Настройки '+title);settings.append(icon('sliders'));
    controls.append(settings);
   }
   controls.append(actionButton(item.enabled?'Выключить':'Включить',()=>storeAction('toggle',item.id),item.enabled?'enabled':'bright'),
    actionButton('Удалить',e=>{const b=e.currentTarget;b.textContent='Подтвердить';b.onclick=()=>storeAction('remove',item.id)},'danger'));
  }else controls.append(actionButton('Установить',()=>storeAction('install',id),'bright'));
  c.append(controls);list.append(c);
 }
 for(const [title,subtitle,chrome,slug,guid,glyph] of addons){
  const item=items.find(i=>i.id===(phone?guid:chrome));
  card(title,subtitle,phone?slug:chrome,glyph,item);
 }
 for(const x of items)if(!addons.some(a=>a[phone?4:2]===x.id))card(x.name,x.enabled?'Включено':'Выключено',x.id,'store',x);
 const from=field('Ссылка из '+marketplace,(!current().incognito&&getId(current().url)?current().url:storeLink));
 from.oninput=()=>storeLink=from.value;from.inputMode='url';from.className='exInput';
 const add=()=>{let id=getId(from.value);if(!id){toast('Нужна ссылка на страницу расширения');return}storeLink='';storeAction('install',id)};
 from.onkeydown=e=>{if(e.key==='Enter')add()};
 const section=el('div','extra');
 section.append(actionButton('Открыть '+marketplace+' ↗',()=>send(phone?'newUrl':'new',url),'linkout'),
  note(phone?'Откройте страницу дополнения для Firefox на Android и вернитесь сюда.':'Откройте страницу расширения и вернитесь сюда. Поддерживаются совместимые расширения Manifest V3.'),
  from,actionButton('Установить по ссылке',add));
 pane.replaceChildren();
 if(storeStatus)pane.append(note(storeStatus));
 pane.append(guardControl(),hr(),list,section,note('Расширения работают в обычных вкладках. Для обновления переустановите расширение.'));
 for(const b of pane.querySelectorAll('button'))b.disabled=storeBusy;
}
function clean(rows,limit){
 const links=new Map();if(!Array.isArray(rows))return [];
 for(const x of rows){
  if(links.size>=limit)break;
  if(!x||x.incognito||typeof x.url!=='string'||x.url.length>4096)continue;
  try{
   const u=new URL(x.url);
   if(!/^https?:$/.test(u.protocol)||!u.hostname||u.password||u.username||u.hostname.endsWith('.invalid'))continue;
   if(!links.has(u.href))links.set(u.href,{url:u.href,title:String(x.title||u.hostname).slice(0,150)});
  }catch{}
 }
 return [...links.values()];
}
function exchange(){
 const data=JSON.stringify({version:2,bookmarks:clean(phone?P.bookmarks:favorites,1000),tabs:clean(current().tabs,100)});
 if(new TextEncoder().encode(data).length>1048576){toast('Для одного обмена слишком много ссылок');return}
 if(phone){
  address=$('ip').value.trim();secret=$('key').value.toUpperCase().replace(/[\s-]/g,'');
  if(!/^\d{1,3}(\.\d{1,3}){3}$/.test(address)||!/^[0-9A-F]{16}$/.test(secret)){toast('Проверьте IP и 16 символов ключа');return}
  send('pair',JSON.stringify({ip:address,pin:secret,data}));
 }else send('pair',data);
 pairState={waiting:true,status:'Подключение…'};renderPair();
}
function renderPair(){
 if(visible()!=='sync')return;
 const p=pairState,b=el('div','extra');
 b.append(el('strong','',phone?'Соединиться с Windows':'Подключить Android'));
 b.append(note('Оба устройства должны быть в одной домашней сети. Закладки объединятся, обычные вкладки появятся списком. Инкогнито, история и пароли не передаются.'));
 if(p.status)b.append(note(p.status));
 if(p.ip||p.code){
  if(p.ip)b.append(el('div','pairLabel','IP компьютера'),el('div','code',p.ip));
  b.append(el('div','pairLabel',p.code?'Код подтверждения':'Одноразовый ключ'),el('div','code',p.code||p.pin.match(/.{4}/g).join(' ')));
 }
 if(!p.waiting&&!p.code&&!p.ip){
  if(phone){
   b.append(note('На ПК откройте «Синхронизация» и нажмите «Начать обмен».'));
   const ip=field('IP компьютера',address),key=field('Одноразовый ключ');
   ip.id='ip';key.id='key';ip.className=key.className='exInput';ip.inputMode='text';key.autocapitalize='characters';
   b.append(ip,key);
  }
  b.append(actionButton(phone?'Подключиться':'Начать обмен',exchange,'bright'));
 }else if(!phone)b.append(actionButton('Отменить',()=>send('unpair')));
 pane.replaceChildren(b);
 if(remote.length){
  const tabs=el('div','extra');
  tabs.append(el('strong','',phone?'Вкладки компьютера':'Вкладки телефона'));
  for(const x of remote){
   const b=actionButton(x.title,()=>send(phone?'newUrl':'new',x.url),'externalTab');
   b.append(el('small','',new URL(x.url).hostname));tabs.append(b);
  }
  tabs.append(actionButton('Убрать список',()=>{remote=[];renderPair()}));pane.append(tabs);
 }
}
function featureEvent(m){
 if(m.type==='store'){
  storeBusy=false;storeStatus=m.status||'';items=m.items||items;renderStore();
  if(storeStatus&&visible()!=='store')toast(storeStatus);
 }else if(m.type==='pair'){
  pairState=m;
  if(m.data){
   try{
    const peer=JSON.parse(m.data);
    if(peer.version!==2||!Array.isArray(peer.tabs)||!Array.isArray(peer.bookmarks))throw Error();
    const local=phone?P.bookmarks:favorites,seen=new Set(local.map(x=>x.url));
    const extra=clean(peer.bookmarks,1000).filter(x=>!seen.has(x.url));
    if(phone&&JSON.stringify(P).length+JSON.stringify(extra).length>1900000)throw Error();
    local.push(...extra);remote=clean(peer.tabs,100);
    if(phone){save();star()}else{save('favorites',favorites);tabIcon()}
    pairState={status:'Готово. Новых закладок — '+extra.length+', вкладок с другого устройства — '+remote.length+'.'};
   }catch{pairState={status:'Не удалось импортировать ссылки. Проверьте версии Luma и размер закладок.'}}
  }
  renderPair();if(visible()!=='sync'&&pairState.status)toast(pairState.status);
 }
}
function guardControl(){
 const card=el('label','addon'),head=el('div','addonHead'),control=el('input'),symbol=el('span','symbol guard');
 symbol.append(icon('shield'));control.type='checkbox';control.checked=S.cookieGuard!==false;
 control.setAttribute('aria-label','Cookie Guard');
 control.onchange=()=>{
  S.cookieGuard=control.checked;send('cookieGuard','',control.checked?1:0);
  toast('Изменения применятся при загрузке страницы');
 };
 head.append(symbol,el('strong','','Cookie Guard'),control);
 card.append(head,el('div','toolText','Отклоняет необязательные cookie, если на баннере есть явная кнопка отказа. Иначе оставляет выбор вам.'));
 const group=el('div','catalog localTools');group.append(card);return group;
}
function showTools(){
 const area=el('div','catalog localTools');
 const tools=[
   ['filter','Фильтр рекламы','Блокирует запросы к известным рекламным доменам и трекерам.','guard'],
   ['reader','Dark Reader','Затемняет страницы с помощью встроенной библиотеки Dark Reader.','moon'],
   ['sponsor','SponsorBlock','Пропускает отмеченные спонсорские вставки на YouTube. Сервису передаются IP и первые 4 символа хеша ID ролика.','skip']
 ];
 for(const [key,name,detail,glyph] of tools){
  const card=el('label','addon'), head=el('div','addonHead'), logo=el('span','symbol '+glyph);
  const title=el('strong','',name),toggle=el('input');toggle.type='checkbox';
  toggle.setAttribute('aria-label',name);toggle.checked=!!S[key];
  toggle.onchange=()=>{
   S[key]=toggle.checked;send('tool',key,toggle.checked?1:0);
   if(key==='filter'&&!S.home)toast('Обновите страницу для применения фильтра');
  };
  logo.append(icon(glyph));head.append(logo,title,toggle);
  card.append(head,el('div','toolText',detail));area.append(card);
 }
 panel.append(guardControl(),hr(),area,el('div','note','Это встроенные функции WebView. В инкогнито Dark Reader и SponsorBlock отключены. Для расширений Firefox, включая uBlock Origin, откройте Luma GeckoView.'));
}
function featureSheet(k){
 if(k==='store'&&isWebView){showTools();return}
 if(k==='store'){if(storeBusy)renderStore();else storeAction('store')}
 if(k==='sync')renderPair();
}
const badge=el('div','privateHint','Инкогнито');
badge.prepend(icon('secret'));$('start').append(badge);
$('store').onclick=()=>show('store');
