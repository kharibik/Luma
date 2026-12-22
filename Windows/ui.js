'use strict';
const $=id=>document.getElementById(id);
const send=(cmd,value='',id=0,pos=0)=>chrome.webview.postMessage({cmd,value,id,pos});
function el(tag,cls='',text=''){
  const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;
}
const paths={
 store:'M4 4h6V3a2 2 0 0 1 4 0v1h6v6h1a2 2 0 0 1 0 4h-1v6h-6v-1a2 2 0 0 0-4 0v1H4v-6h1a2 2 0 0 0 0-4H4Z',
 sync:'M4 10a8 8 0 0 1 14-4l2 3m0-5v5h-5M20 14a8 8 0 0 1-14 4l-2-3m0 5v-5h5',
 secret:'M2 12h20M5 12l3-9 4 1 4-1 3 9M10 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM21 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM10 17q2-2 4 0',
 guard:'M12 2 4 5v7q0 6 8 10 8-4 8-10V5ZM8.5 11.5l2.5 2.5 4.5-5',
 moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10ZM17 3v5m-2.5-2.5h5',
 skip:'M5 5l11 7-11 7zM19 5v14',
 left:'M20 12H4m7-7-7 7 7 7', right:'M4 12h16m-7-7 7 7-7 7',chev:'M6 9l6 6 6-6',
 min:'M4 12h16',max:'M5 5h14v14H5Z',restore:'M8 8V4h12v12h-4M4 8h12v12H4Z',close:'M5 5l14 14M19 5 5 19',
 reload:'M20 11a8 8 0 1 0-2 6.4M20 4v7h-7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-8H9v8H5a2 2 0 0 1-2-2Z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 star:'m12 2.4 3.1 6.2 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.5 2 9.6l6.9-1Z',
 bookmark:'M7 3h10a2 2 0 0 1 2 2v16l-7-4.3L5 21V5a2 2 0 0 1 2-2Z',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
 sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
 lock:'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm1 0V7a5 5 0 0 1 10 0v3M12 14v3',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20Z',
 history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l4 2',
 tabs:'M3 7h14v14H3ZM7 3h14v14',full:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
 folder:'M2 7a2 2 0 0 1 2-2h6l2 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z',
 edit:'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1ZM14 6l4 4',
 trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
 check:'m4 12 5 5L20 6',pic:'M3 4h18v16H3ZM4 17l6-6 4 4 3-3 4 4M16 8h.1',
 muted:'M11 4 6 9H3v6h3l5 5ZM16 9l6 6m0-6-6 6',
 sound:'M11 4 6 9H3v6h3l5 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6M12 7h.01'
};
const logos={
 more:'<g fill="currentColor" stroke="none"><circle cx="4.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19.5" cy="12" r="1.7"/></g>',
 Google:'<g stroke="none"><path fill="#4285F4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.06 5.06 0 0 1-2.2 3.34v2.76h3.56c2.09-1.92 3.3-4.75 3.3-8.11Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.3-2.64l-3.56-2.76a6.6 6.6 0 0 1-9.9-3.45H2.16v2.84A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.84 14.15A6.6 6.6 0 0 1 5.5 12c0-.75.13-1.47.34-2.15V7.01H2.16A11 11 0 0 0 1 12c0 1.79.42 3.48 1.16 4.99Z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.84 6.01l3.68 2.84A6.56 6.56 0 0 1 12 5.38Z"/></g>',
 YouTube:'<rect x=".3" y="3.7" width="23.4" height="16.6" rx="5.1" fill="#ff102c"/><path d="m10 8.3 6.3 3.7-6.3 3.7Z" fill="white"/>',
 Telegram:'<circle cx="12" cy="12" r="11.6" fill="#25a9ee"/><path fill="white" d="M5.2 11.6 18 6.65c.9-.33 1.1.25.94 1.15L17 17.35c-.15.8-.54 1.01-1.3.55l-4.5-3.3c-.46-.34-.4-.65.04-1.07l4.67-4.33c.25-.27.06-.46-.26-.25L9.2 13.1c-.45.3-.76.34-1.29.2l-2.73-.88c-.63-.21-.58-.6.02-.82Z"/>',
 VK:'<rect x=".4" y=".4" width="23.2" height="23.2" rx="7.5" fill="#087ffc"/><path fill="white" d="M3.3 7.1h3.1c.3 4 2.14 6.1 3.7 6.5V7.1H13v3.73c1.57-.16 3.21-2.05 3.75-3.73h2.95c-.41 2.06-2.2 4.08-3.45 4.95 1.23.62 3.13 2.36 3.94 5.02H17c-.65-1.77-2-3.16-4-3.38v3.38h-.35c-5.22 0-8.72-3.53-9.35-9.97Z"/>',
 GitHub:'<circle cx="12" cy="12" r="11.8" fill="#151824"/><path fill="white" d="M12 2.3a10 10 0 0 0-3.16 19.5c.5.09.68-.22.68-.49v-1.9c-2.78.61-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.46-1.1-1.46-.92-.62.06-.61.06-.61 1 .07 1.53 1.03 1.53 1.03.9 1.54 2.35 1.1 2.91.84.1-.65.36-1.1.64-1.35-2.22-.26-4.55-1.11-4.55-4.94 0-1.1.39-1.99 1.03-2.69-.11-.26-.45-1.28.1-2.66 0 0 .84-.27 2.75 1.03a9.43 9.43 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.21 2.4.1 2.66.64.7 1.03 1.59 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.93.68 1.88v2.92c0 .27.18.58.69.49A10 10 0 0 0 12 2.3Z"/>',
 Wikipedia:'<circle cx="12" cy="12" r="11.6" fill="#f3f5ff"/><path fill="#1c233a" d="M2.3 7h5.2v.65H6l4.27 8.6 1.65-3.15-2.68-5.45H8V7h4.5v.65h-1.2l1.73 3.54 1.73-3.54h-1.25V7h3.66v.65h-1.23l-2.38 4.64 1.94 4.01 3.95-8.65h-1.36V7h3.8v.65h-1.29l-5.2 10.9h-.85l-2.12-4.4-2.28 4.4h-.93L3.66 7.65H2.3Z"/>'
};
function icon(name){
  const n=document.createElementNS('http://www.w3.org/2000/svg','svg');
  n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');
  // Only application-owned SVG fragments are used here.
  n.innerHTML=logos[name]||'<path d="'+(paths[name]||'')+'"/>';return n;
}
function btn(name,title,fn,cls='btn'){
  const b=el('button',cls);b.type='button';b.title=title;b.setAttribute('aria-label',title);
  if(name)b.append(icon(name));b.onclick=fn;return b;
}
function soft(text,fn,c='soft'){const b=btn('',text,fn,c);b.textContent=text;return b}
function img(src){const i=el('img');i.draggable=false;i.alt='';i.src=src;return i}
for(const n of document.querySelectorAll('[data-icon]'))n.replaceChildren(icon(n.dataset.icon));
for(const [i,[cursor,style]] of [
 ['w','left:0;top:6px;bottom:6px;width:4px'],['e','right:0;top:6px;bottom:6px;width:4px'],
 ['n','left:6px;right:6px;top:0;height:4px'],['nw','left:0;top:0;width:7px;height:7px'],
 ['ne','right:0;top:0;width:7px;height:7px'],['s','left:6px;right:6px;bottom:0;height:4px'],
 ['sw','left:0;bottom:0;width:7px;height:7px'],['se','right:0;bottom:0;width:7px;height:7px']
].entries()){
  const edge=el('div');edge.style.cssText=style+';cursor:'+cursor+'-resize';
  edge.onpointerdown=e=>{if(!e.button)send('resize','',10+i)};$('edges').append(edge);
}

const engines={Google:'https://www.google.com/search?q=',Яндекс:'https://yandex.ru/search/?text=',DuckDuckGo:'https://duckduckgo.com/?q='};
const defaults=[
 ['YouTube','https://www.youtube.com/'],['Telegram','https://web.telegram.org/'],['VK','https://vk.com/'],
 ['GitHub','https://github.com/'],['Wikipedia','https://ru.wikipedia.org/']
].map(([title,url])=>({title,url}));
function load(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{toast('Не удалось сохранить изменения')}}
let prefs={engine:'Google',clock:true,links:true,glass:17,dark:8,custom:false,...load('prefs',{})};
let pins=load('pins',defaults.slice()),favorites=load('favorites',[]),visits=load('visits',[]),jobs=[];
let state={tabs:[],active:0,url:''},panel='',engineVersion='',picture=false,dragged=false,prevRender='';
const input=$('address'),query=$('query'),inside=$('inside');
function toast(text){fluent.notify(text,2400)}
function clock(){
 const n=new Date(),date=n.toLocaleDateString('ru-RU',{weekday:'long',month:'long',day:'numeric'});
 $('time').textContent=n.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
 $('date').textContent=date[0].toUpperCase()+date.slice(1);
}
clock();setInterval(clock,10000);
function colors(){
 document.documentElement.style.setProperty('--glass',prefs.glass/100);
 document.documentElement.style.setProperty('--dark',prefs.dark/100);
}
function engineIcon(key){
 if(key==='Google')return icon('Google');
 const n=el('span','engineLogo',key==='Яндекс'?'Я':'D');
 n.style.cssText='display:grid;place-items:center;background:'+(key==='Яндекс'?'#eb3223':'#ec6838')+';border-radius:50%;font-weight:650;font-size:17px';
 return n;
}
function apply(){
 colors();$('clock').hidden=!prefs.clock;$('links').hidden=!prefs.links;
 $('sky').style.backgroundImage=picture&&prefs.custom?'url(background?'+stamp+')':'';
 const name=prefs.engine;
 $('provider').replaceChildren(engineIcon(name),icon('chev'));
 $('provider').title='Поисковик · '+name;
 query.placeholder=(name==='Яндекс'?'Поиск в Яндексе':'Поиск в '+name)+' или введите адрес';
 $('engines').replaceChildren();
 for(const key of Object.keys(engines)){
  const b=btn('',key,()=>{prefs.engine=key;save('prefs',prefs);apply();fluent.provider(false);query.focus()},'choice');
  b.append(engineIcon(key),key);if(key===name)b.append(icon('check'));$('engines').append(b);
 }
}
let stamp=Date.now();apply();
$('provider').onclick=()=>fluent.provider($('engines').hidden||$('engines').inert);
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#provider,#engines'))fluent.provider(false);
});
function target(raw,allowQuery=true){
 let v=raw.trim();if(!v)return '';
 const local=/^(localhost|127(?:\.\d+){3}|0\.0\.0\.0|\[::1\])([:/?#]|$)/i.test(v);
 const absolute=/^https?:\/\//i.test(v);
 const host=/^([^\s/:?#]+\.[^\s/:?#]+|\[[0-9a-f:]+\])(?::\d+)?(?:[/?#]|$)/i.test(v);
 if(absolute||host||local||(!allowQuery&&!/\s/.test(v))){
  try{
    const u=new URL(absolute?v:(local?'http://':'https://')+v);
    if(u.hostname&&!u.username&&!u.password&&u.href.length<=16384)return u.href;
  }catch{}
 }
 if(!allowQuery||absolute||/^(about|javascript|file|data|chrome|edge|vbscript):/i.test(v))return '';
 const result=engines[prefs.engine]+encodeURIComponent(v);return result.length>16384?'':result;
}
function openURL(url,mode='open'){
 if(!url){toast('Проверьте адрес или длину запроса');return}
 if(mode!=='background'){hide();query.value='';input.blur();query.blur()}
 send(mode,url);
}
for(const [form,field] of [[$('urlbar'),input],[$('searchbar'),query]]){
 form.onsubmit=e=>{e.preventDefault();if(field.value.trim())openURL(target(field.value))};
 field.onkeydown=e=>{if(e.key==='Enter'&&e.altKey){e.preventDefault();openURL(target(field.value),'new')}};
}
input.onfocus=()=>{requestAnimationFrame(()=>input.select())};
input.onblur=()=>{input.value=state.url};
function renderLinks(){
 const area=$('links');area.replaceChildren();
 for(const [i,item] of [...pins,...(pins.length<6?[null]:[])].entries()){
  const l=el('div','link');l.role='button';l.tabIndex=0;
  l.title=item?item.url:'Добавить сайт';
  const tile=el('div','lens');
  if(item){
   const brand=defaults.find(x=>x.url===item.url);
   tile.append(brand?icon(brand.title):el('div','monogram',item.title[0].toUpperCase()));
   l.onclick=e=>openURL(item.url,e.ctrlKey?'background':'open');
   l.onauxclick=e=>{if(e.button===1)openURL(item.url,'background')};
   l.oncontextmenu=e=>{e.preventDefault();editPin(i)};
   l.append(btn('edit','Изменить ярлык',e=>{e.stopPropagation();editPin(i)},'edit'));
  }else{
   const plus=icon('plus');plus.classList.add('add');tile.append(plus);l.onclick=()=>editPin(i);
  }
  l.onkeydown=e=>{if(e.target===l&&['Enter',' '].includes(e.key)){e.preventDefault();l.click()}};
  l.append(tile,el('label','',item?.title||'Добавить'));area.append(l);
 }
}
renderLinks();
fluent.reveal($('hero'),fluent.transform(0,8));
function favicon(t){return t.loading?el('span','loading'):t.home?img('mark.svg'):t.icon?img(t.icon):icon('globe')}
function tabIcon(){
 const saved=favorites.some(x=>x.url===state.url);
 $('favorite').classList.toggle('saved',saved);
 $('favorite').title=!state.url?'Закладки':(saved?'Удалить из закладок':'Добавить в закладки')+' (Ctrl+D)';
}
// Keep controls and pointer state alive across title, audio and progress updates.
function renderTabs(){
 const hash=JSON.stringify([state.active,state.tabs]);
 if(hash===prevRender||dragged)return false;
 prevRender=hash;
 const tray=$('tabs'),old=new Map([...tray.children].map(n=>[n.dataset.id,n]));
 const changed=tray.childElementCount!==state.tabs.length ||
    state.tabs.some((t,i)=>tray.children[i]?.dataset.id!==String(t.id));
 const first=changed?fluent.positions(tray):null;
 state.tabs.forEach((t,index)=>{
  const id=String(t.id);
  let tab=old.get(id);
  if(!tab){
   tab=el('div','tab');tab.role='tab';tab.tabIndex=0;tab.dataset.id=id;
   tab.append(el('span','siteIcon'),el('span','tabtitle'),
     btn('close','Закрыть вкладку',e=>{e.stopPropagation();send('close','',t.id)},'x'));
   tab.onclick=()=>{hide();send('switch','',t.id)};
   tab.onkeydown=e=>{if(['Enter',' '].includes(e.key)&&e.target===tab){e.preventDefault();tab.click()}};
   tab.onauxclick=e=>{if(e.button===1)send('close','',t.id)};
  }
  old.delete(id);
  tab.classList.toggle('selected',t.id===state.active);
  tab.classList.toggle('secret',!!t.incognito);
  tab.setAttribute('aria-selected',String(t.id===state.active));
  if(tab.title!==t.title){tab.title=t.title;tab.querySelector('.tabtitle').textContent=t.title}
  const logo=tab.firstElementChild,signature=JSON.stringify([t.incognito,t.loading,t.home,t.icon]);
  if(logo.signature!==signature){logo.signature=signature;logo.replaceChildren(t.incognito?icon('secret'):favicon(t))}
  let audio=tab.querySelector('.sound');
  if(t.muted||t.audio){
   if(!audio){
    audio=btn('','',e=>{e.stopPropagation();send('mute','',t.id)},'sound');
    tab.insertBefore(audio,tab.lastElementChild);
   }
   const title=t.muted?'Включить звук':'Выключить звук';
   if(audio.title!==title){audio.title=title;audio.setAttribute('aria-label',title);audio.replaceChildren(icon(t.muted?'muted':'sound'))}
  }else audio?.remove();
  if(tray.children[index]!==tab)tray.insertBefore(tab,tray.children[index]||null);
 });
 for(const node of old.values())node.remove();
 if(changed)fluent.layout(tray,first);
 return true;
}
fluent.reorder($('tabs'),value=>{dragged=value},(id,index,moved)=>{
 if(moved&&state.tabs.some(t=>t.id===id)&&index<state.tabs.length)send('move','',id,index);
 else renderTabs();
});
$('tabs').onwheel=e=>{e.preventDefault();$('tabs').scrollLeft+=e.deltaY||e.deltaX};
function update(s){
 const change=state.active!==s.active,urlChange=state.url!==s.url,zoom=state.zoom!==s.zoom;
 state=s;document.body.classList.toggle('private',!!s.incognito);
 if(change){hide();query.value='';input.blur()}
 if(change||urlChange||document.activeElement!==input)input.value=s.url;
 $('start').hidden=!!s.url;
 document.body.classList.toggle('web',!!s.url);
 document.body.classList.toggle('busy',s.loading);
 $('back').disabled=!s.back;$('forward').disabled=!s.forward;
 $('reload').replaceChildren(icon(s.loading?'close':'reload'));
 $('reload').title=s.loading?'Остановить загрузку':'Обновить (Ctrl+R)';
 $('protocol').replaceChildren(icon(!s.url?'search':s.url.startsWith('https://')?'lock':'info'));
 $('protocol').title=!s.url?'':s.url.startsWith('https://')?'HTTPS':'Соединение без HTTPS';
 tabIcon();const tabsChanged=renderTabs();
 if(change&&!dragged)document.querySelector('.tab.selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
 if(panel==='tabs'&&tabsChanged)tabList();
 if(panel==='menu'&&(zoom||urlChange))menu();
}
function favorite(){
 if(state.incognito){toast('Закладки из инкогнито не сохраняются');return}
 if(!/^https?:/.test(state.url)){show('bookmarks');return}
 const idx=favorites.findIndex(x=>x.url===state.url);
 if(idx>=0){favorites.splice(idx,1);toast('Закладка удалена')}
 else{favorites.unshift({url:state.url,title:state.tabs.find(x=>x.id===state.active).title});toast('Добавлено в закладки')}
 save('favorites',favorites);tabIcon();if(panel==='bookmarks')library(false);
}
function hide(){
 if(!panel)return;
 fluent.hidePanel(()=>send('panel','',0));
 document.querySelectorAll('.btn.on').forEach(x=>x.classList.remove('on'));panel='';
}
const titles={store:['store','Расширения'],sync:['sync','Синхронизация'],bookmarks:['bookmark','Закладки'],history:['history','История'],downloads:['download','Загрузки'],tabs:['tabs','Вкладки'],settings:['sliders','Настройки'],menu:['more','Меню'],edit:['edit','Ярлык']};
function show(name){
 if(panel===name&&name!=='edit'){hide();return}
 const changing=!!panel;
 panel=name;
 const [mark,title]=titles[name];
 $('panelIcon').replaceChildren(icon(mark));document.querySelector('h2').textContent=title;
 fluent.showPanel(changing);
 document.querySelectorAll('.btn.on').forEach(x=>x.classList.remove('on'));
 $(name==='tabs'?'listTabs':name)?.classList.add('on');
 if(!changing)send('panel','',346);
 inside.replaceChildren();inside.scrollTop=0;
 featureSheet(name);if(name==='menu')menu();
 if(name==='settings')settings();
 if(name==='tabs')tabList();
 if(name==='bookmarks'||name==='history')library(name==='history');
 if(name==='downloads')transfers();
}
function row(name,text,key,fn){
 const b=btn(name,text,fn,'row');b.append(text);if(key)b.append(el('kbd','',key));return b;
}
const line=()=>el('hr');
function menu(){
 const zoom=el('div','setting');zoom.append('Масштаб',btn('minus','Уменьшить',()=>send('minus')),soft(state.zoom+'%',()=>send('reset')),btn('plus','Увеличить',()=>send('plus')),btn('full','На весь экран (F11)',()=>{hide();send('full')}));
 inside.replaceChildren(row('plus','Новая вкладка','Ctrl+T',()=>send('new')),
 row('secret','Инкогнито','Ctrl+Shift+N',()=>send('private')),
 row('store','Расширения','',()=>show('store')),row('sync','Синхронизация','Wi-Fi',()=>show('sync')),
 row('restore','Открыть закрытую','Ctrl+Shift+T',()=>{hide();send('restore')}),line(),
 row('bookmark','Закладки','Ctrl+B',()=>show('bookmarks')),row('history','История','Ctrl+H',()=>show('history')),
 row('download','Загрузки','Ctrl+J',()=>show('downloads')),line());
 if(state.url)inside.append(zoom,line());
 inside.append(row('sliders','Настройки','Ctrl+,',()=>show('settings')),
 row('close','Закрыть Luma','Alt+F4',()=>send('quit')));
}
function entry(name,sub,graphic,fn,tool){
 const r=el('div','entry'),b=fn?btn('',sub||name,fn,''):el('div');
 const lines=el('div','lines');lines.append(el('span','cut',name));
 if(sub)lines.append(el('span','cut',sub));b.append(graphic,lines);r.append(b);
 if(tool)r.append(tool);return r;
}
function empty(sign,text){const div=el('div','empty');div.append(icon(sign),text);return div}
function tabList(){
 if(!inside.childElementCount)inside.append(row('plus','Новая вкладка','Ctrl+T',()=>send('new')),line());
 const prior=new Map([...inside.querySelectorAll('.entry')].map(n=>[n.dataset.id,n]));
 state.tabs.forEach((t,index)=>{
  const id=String(t.id);
  let n=prior.get(id);
  if(!n){
   n=entry(t.title,'',el('span','siteIcon'),()=>{hide();send('switch','',t.id)},btn('close','Закрыть',()=>send('close','',t.id)));
   n.dataset.id=id;
  }
  prior.delete(id);
  const label=n.querySelector('.cut'),logo=n.querySelector('.siteIcon');
  if(label.textContent!==t.title){
   label.textContent=t.title;n.firstElementChild.setAttribute('aria-label',t.title);
  }
  const signature=JSON.stringify([t.incognito,t.loading,t.home,t.icon]);
  if(logo.signature!==signature){logo.signature=signature;logo.replaceChildren(t.incognito?icon('secret'):favicon(t))}
  n.classList.toggle('selected',t.id===state.active);
  if(inside.children[index+2]!==n)inside.insertBefore(n,inside.children[index+2]||null);
 });
 for(const stale of prior.values())stale.remove();
}
function field(name,value=''){
 const f=el('input','field');f.placeholder=name;f.value=value;f.autocomplete='off';f.setAttribute('aria-label',name);return f;
}
function library(history){
 const list=history?visits:favorites,search=field('Поиск по названию или адресу'),box=el('div');
 inside.replaceChildren();
 if(!history&&/^https?:/.test(state.url)&&!state.incognito)inside.append(row('star',favorites.some(x=>x.url===state.url)?'Удалить текущую закладку':'Добавить эту страницу','Ctrl+D',favorite),line());
 if(!list.length){inside.append(empty(history?'history':'bookmark',history?'Здесь появятся посещённые сайты':'На открытой странице нажмите Ctrl+D, чтобы сохранить её здесь.'));return}
 inside.append(search,box);
 const fill=()=>{
  box.replaceChildren();const q=search.value.toLowerCase();let lastDay='';
  for(const item of list){
   if(!(item.title+' '+item.url).toLowerCase().includes(q))continue;
   if(history){
    const d=new Date(item.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
    if(lastDay!==d){lastDay=d;box.append(el('div','caption',d))}
   }
   const r=entry(item.title,item.url,icon(history?'history':'bookmark'),e=>openURL(item.url,e.ctrlKey?'background':'open'),btn('close','Удалить',()=>{
    list.splice(list.indexOf(item),1);save(history?'visits':'favorites',list);tabIcon();fill();if(!list.length)library(history);
   }));
   r.firstChild.onauxclick=e=>{if(e.button===1)openURL(item.url,'background')};box.append(r);
  }
  if(!box.childElementCount)box.append(empty('search','Ничего не найдено'));
 };
 search.oninput=fill;fill();
 if(history){
  const clear=row('trash','Очистить историю','',()=>{
   const opts=el('div','opts');opts.append(soft('Отмена',()=>library(true)),soft('Удалить всё',()=>{
    visits=[];save('visits',visits);send('clearHistory');library(true);
   },'soft red'));clear.replaceWith(opts);
  });inside.insertBefore(clear,box);
 }
}
function bytes(n){return n>1048576?(n/1048576).toFixed(1)+' МБ':Math.ceil(n/1024)+' КБ'}
function transfers(){
 $('downloads').classList.remove('fresh');inside.replaceChildren();
 if(!jobs.length){inside.append(empty('download','Здесь появятся загрузки за этот сеанс'));return}
 for(const j of jobs){
  const running=j.state==='InProgress';
  const sub=running?bytes(j.done)+(j.total?' из '+bytes(j.total):''):j.state==='Completed'?'Готово · '+bytes(j.done):'Прервано';
  inside.append(entry(j.name,sub,icon('download'),null,btn(running?'close':'folder',running?'Отменить':'Открыть папку',()=>send(running?'cancel':'folder','',j.id))));
 }
}
let cookieGuard=true;
function guardControl(){
 const row=el('label','setting'),toggle=el('input');toggle.type='checkbox';toggle.checked=cookieGuard;
 toggle.className='guard-toggle';toggle.setAttribute('aria-label','Cookie Guard');
 toggle.onchange=()=>{cookieGuard=toggle.checked;send('cookieGuard','',cookieGuard?1:0);toast('Изменения применятся при загрузке страницы')};
 row.append(el('strong','','Cookie Guard'),toggle);
 const block=el('div','guard-box');
 block.append(row,el('div','subtle','Отклоняет необязательные cookie при явном выборе и включает строгую защиту WebView2 от трекеров. Если сайт работает неверно, отключите и обновите страницу.'));
 return block;
}
function settings(){
 const group=(title,control)=>{const label=el('label','setting');label.append(el('strong','',title),control);inside.append(label)};
 function option(title,key,slider=false){
  const n=el('input');n.type=slider?'range':'checkbox';
  if(slider){n.min=key==='glass'?3:0;n.max=key==='glass'?54:65;n.value=prefs[key]}else n.checked=prefs[key];
  n.oninput=()=>{prefs[key]=slider?Number(n.value):n.checked;save('prefs',prefs);if(slider)colors();else apply()};
  group(title,n);
 }
 inside.replaceChildren();
 const choice=el('select');for(const key of Object.keys(engines))choice.add(new Option(key,key));choice.value=prefs.engine;
 choice.onchange=()=>{prefs.engine=choice.value;save('prefs',prefs);apply()};
 group('Поисковик',choice);inside.append(line(),guardControl(),line());
 option('Плотность фона','glass',true);option('Затемнение фона','dark',true);
 option('Часы и дата','clock');option('Быстрые ссылки','links');
 inside.append(line(),row('pic','Выбрать свои обои','',()=>send('picture')));
 if(picture)option('Мои обои','custom');
 inside.append(row('reload','Сбросить оформление','',()=>{Object.assign(prefs,{glass:17,dark:8,clock:true,links:true,custom:false});save('prefs',prefs);apply();settings()}),
 line(),el('div','subtle','Luma 2.3  ·  WebView2 '+engineVersion));
}
function editPin(i){
 const item=pins[i];show('edit');
 document.querySelector('h2').textContent=item?'Изменить ярлык':'Добавить сайт';
 const form=el('form'),name=field('Название',item?.title),url=field('Адрес сайта',item?.url);
 name.maxLength=40;url.maxLength=4096;url.required=true;
 const opts=el('div','opts'),ok=soft('Сохранить',null,'primary');ok.type='submit';
 if(item)opts.append(soft('Удалить',()=>{pins.splice(i,1);commit()},'soft red'));
 opts.append(ok);form.append(name,url,opts);
 function commit(){save('pins',pins);renderLinks();hide()}
 form.onsubmit=e=>{
  e.preventDefault();const link=target(url.value,false);if(!link){toast('Укажите адрес сайта');url.focus();return}
  pins[i]={url:link,title:name.value.trim()||new URL(link).hostname};commit();
 };
 inside.append(form);name.focus();
}
for(const k of ['new','maximize','minimize','quit','back','forward','home'])$(k).onclick=()=>{hide();send(k)};
for(const k of ['downloads','menu','bookmarks'])$(k).onclick=()=>show(k);
$('reload').onclick=()=>send(state.loading?'stop':'reload');
$('customize').onclick=()=>show('settings');$('favorite').onclick=favorite;
$('listTabs').onclick=()=>show('tabs');$('veil').onclick=hide;$('dismiss').onclick=hide;
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(panel)hide();else if(!$('engines').hidden)fluent.provider(false);
  else if(document.activeElement===input){input.value=state.url;input.blur()}
  else if(document.activeElement===query){query.value='';query.blur()}
  else if(state.loading)send('stop');
 }
});
function command(action){
 if(action==='address'){hide();input.focus();input.select()}
 else if(action==='blur'){input.blur();query.blur()}
 else if(action==='favorite')favorite();
 else if(action==='refresh'){clock();query.value='';input.value='';input.focus()}
 else if(titles[action])show(action);
}
chrome.webview.addEventListener('message',e=>{
 const m=e.data;
 switch(m.type){
  case 'store':case 'pair':featureEvent(m);break;
  case 'init':case 'window':
   if(m.type==='init'){cookieGuard=m.cookieGuard!==false;engineVersion=m.engine;picture=m.picture;apply()}
   document.body.classList.toggle('max',m.maximized);
   $('maximize').replaceChildren(icon(m.maximized?'restore':'max'));
   $('maximize').title=m.maximized?'Восстановить':'Развернуть';break;
  case 'guard':cookieGuard=m.enabled;document.querySelectorAll('.guard-toggle').forEach(n=>n.checked=cookieGuard);break;
  case 'state':update(m);break;
  case 'action':command(m.name);break;
  case 'toast':toast(m.text);break;
  case 'picture':picture=true;stamp=Date.now();prefs.custom=true;save('prefs',prefs);apply();if(panel==='settings')settings();break;
  case 'visit':
   visits=[{url:m.url,title:m.title||m.url,date:Date.now()},...visits.filter(x=>x.url!==m.url)].slice(0,300);
   save('visits',visits);if(panel==='history')library(true);break;
  case 'download':
   if(jobs.some(j=>j.id===m.id))jobs=jobs.map(j=>j.id===m.id?m:j);else jobs.unshift(m);
   if(panel==='downloads')transfers();else $('downloads').classList.add('fresh');break;
 }
});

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
 pane.append(guardControl(),line(),list,section,note('Расширения работают в обычных вкладках. Для обновления переустановите расширение.'));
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
function featureSheet(k){
 if(k==='store'){if(storeBusy)renderStore();else storeAction('store')}
 if(k==='sync')renderPair();
}
const badge=el('div','privateHint','Инкогнито');
badge.prepend(icon('secret'));$('start').append(badge);
$('store').onclick=()=>show('store');


send('ready');
