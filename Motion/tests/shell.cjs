// Run from the repository root after building both shells.
// Uses playwright-core + a local Chrome/Edge. No web sites or real profiles.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const failures=[];
for(const css of ['Windows/style.css','Android/app/src/main/assets/app.css']){
 const source=fs.readFileSync(path.join(root,css),'utf8');
 for(const [,value] of source.matchAll(/\btransition(?:-property)?\s*:\s*([^;}]+)/gi)){
   for(const property of value.replace(/cubic-bezier\([^)]*\)/g,'').split(',')){
     assert.match(property.trim(),/^(?:opacity|transform|none)\b/,css+' '+value);
   }
 }
}
const delay=n=>new Promise(r=>setTimeout(r,n));
const shot=async(page,name)=>{
 if(!process.env.LUMA_SHOTS)return;
 await page.screenshot({path:path.join(process.env.LUMA_SHOTS,name+'.png')});
};
async function shell(browser,android) {
 const page=await browser.newPage({viewport:android?{width:412,height:884}:{width:1180,height:770},
   hasTouch:android,isMobile:android,reducedMotion:'no-preference',locale:'ru-RU'});
 page.on('pageerror',e=>{failures.push(e.stack);console.error(e.stack)});
 const assets=path.join(root,android?'Android/app/build/generated/luma/assets':'Windows');
 await page.route('**/*',route=>{
   const name=path.basename(new URL(route.request().url()).pathname)||'index.html';
   const file=name==='ui.js'?path.join(root,'deps/ui.js'):path.join(assets,name);
   return fs.existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
 });
 await page.addInitScript(android=>{
   window.calls=[];
   const animate=Element.prototype.animate;
   Element.prototype.animate=function(frames,options) {
     for(const frame of frames){
       if(Object.keys(frame).some(key=>key!=='opacity'&&key!=='transform'))throw Error('Non-compositor keyframe');
     }
     return animate.call(this,frames,options);
   };
   const tabs=[1,2,3].map((id,i)=>({id,title:['Новая вкладка','Luma · GitHub','Музыка'][i],url:i?'https://example.test/':'',home:!i}));
   const state={type:'state',id:1,active:1,home:true,tabs,url:'',progress:100,zoom:100};
   window.inject=(overrides={})=>android?receive({...state,...overrides}):window.onNative({data:{...state,...overrides}});
   if(!android)window.chrome.webview={addEventListener:(type,fn)=>window.onNative=fn,postMessage:msg=>calls.push(msg)};
   window.startShell=()=>{
     if(android){port={postMessage:s=>calls.push(JSON.parse(s))};receive({type:'init',engine:'WebView',data:'{}'})}
     window.inject();
   };
 },android);
 await page.goto('https://shell.test/index.html');
 await page.evaluate(()=>window.startShell());
 await delay(540);
 return page;
}
const coords=async(page,sel)=>{
 const box=await page.locator(sel).first().boundingBox();assert(box,sel);
 return {x:Math.round(box.x+box.width*.5),y:Math.round(box.y+box.height*.5)};
};
async function drag(page,sel,dx,dy,cancel=false) {
 const {x,y}=await coords(page,sel);
 await page.mouse.move(x,y);await page.mouse.down();
 await page.mouse.move(x+dx,y+dy,{steps:10});await delay(35);
 if(cancel)await page.keyboard.press('Escape');
 await page.mouse.up();await delay(310);
}
async function touchPan(page,cancel) {
 const cdp=await page.context().newCDPSession(page);
 const {x,y}=await coords(page,'#plus');
 const dispatch=(type,dx)=>cdp.send('Input.dispatchTouchEvent',{
   type,touchPoints:dx==null?[]:[{x:x+dx,y,id:1}]
 });
 await dispatch('touchStart',0);
 for(const offset of [10,38,72,110]){
   await delay(45);
   await dispatch('touchMove',offset);
 }
 await delay(45);
 await dispatch(cancel?'touchCancel':'touchEnd');
 await delay(410);
 await cdp.detach();
}
async function run(browser,android) {
 const page=await shell(browser,android);
 const os=android?'android':'windows';
 const check=async(fn,label)=>assert(await page.evaluate(fn),os+' '+label);
 const click=sel=>page.locator(sel).first().click({timeout:2200});
 const closed=()=>check(()=>document.querySelector('#modal,#panel').hidden,'close');
 await shot(page,os);
 const {x,y}=await coords(page,'#menu');
 await page.mouse.move(x,y);await page.mouse.down();await delay(85);
 await check(()=>document.querySelector('#menu').classList.contains('pressed'),'pressed');
 if(android)await check(()=>document.querySelector('#menu .ripple'),'ripple');
 await page.mouse.up();await delay(540);
 await shot(page,os+'-menu');
 await check(()=>!document.querySelector('#modal,#panel').hidden,'menu');
 await click('#inside .row:has-text("Настройки")');await delay(490);
 await shot(page,os+'-settings');
 await click(android?'#close':'#dismiss');await delay(230);await closed();
 await page.evaluate(()=>{show('menu');show('settings');(typeof hide==='function'?hide:close)();show('menu')});
 await delay(350);
 await check(()=>!document.querySelector('#panel,#modal').hidden&&!document.querySelector('#panel,#modal').inert,'reopen');
 await click(android?'#close':'#dismiss');await delay(240);
 if(android){
   await click('#tabs');await delay(500);await shot(page,'android-tabs');
   await check(()=>{const first=document.querySelector('.card');inject();return first===document.querySelector('.card')},'stable cards');
   await drag(page,'#handle',0,40,true);
   await check(()=>!document.querySelector('#modal').hidden,'cancel pull');
   await drag(page,'#handle',0,235);await closed();
   await drag(page,'#plus',-112,0);
   await check(()=>calls.filter(m=>m.cmd==='switch').length===1&&!calls.some(m=>m.cmd==='new'),'swipe');
   await drag(page,'#plus',118,0,true);
   await check(()=>calls.filter(m=>m.cmd==='switch').length===1,'cancel swipe');
   await touchPan(page,true);
   await check(()=>calls.filter(m=>m.cmd==='switch').length===1,'touchcancel');
   await touchPan(page,false);
   await check(()=>calls.filter(m=>m.cmd==='switch').length===2&&!calls.some(m=>m.cmd==='new'),'touch swipe');
   await page.locator('#query').tap();
   await page.waitForFunction(()=>document.activeElement?.type==='text',null,{timeout:1600});
   await click('#close');await delay(245);
   await click('#store');await delay(500);await shot(page,'android-tools');
   await click('#close');await delay(230);
   await page.evaluate(()=>{inject({home:false,url:'https://example.test/',progress:32});progress(57)});
   await check(()=>document.getElementById('line').style.transform==='scaleX(0.57)','progress');
 }else{
   await check(()=>{const first=document.querySelector('.tab');inject({zoom:110});return first===document.querySelector('.tab')},'stable tabs');
   await drag(page,'.tab',260,0,true);
   await check(()=>!calls.some(m=>['move','switch'].includes(m.cmd)),'cancel reorder');
   await drag(page,'.tab',205,0);
   await check(()=>calls.filter(m=>m.cmd==='move').length===1&&!calls.some(m=>m.cmd==='switch'),'drop once');
   await click('#provider');await delay(240);await shot(page,'windows-search');
   await page.keyboard.press('Escape');await delay(150);
   await check(()=>document.getElementById('engines').hidden,'close provider');
 }
 await page.evaluate(()=>{toast('Закладка добавлена')});
 await delay(250);await click('#toast');
 await page.emulateMedia({reducedMotion:'reduce'});await delay(80);
 await check(()=>document.querySelector('#toast').hidden,'end interrupted toast');
 await click('#menu');await click(android?'#close':'#dismiss');await closed();
 await check(()=>!document.querySelector('.pressed,.ripple')&&!document.getAnimations().length,'reduce');
 await page.locator('#menu').focus();
 await page.keyboard.press('Enter');
 await check(()=>!document.querySelector('#modal,#panel').hidden,'keyboard open');
 await page.keyboard.press('Escape');
 await closed();
 await page.evaluate(()=>{inject();show('menu')});
 await check(()=>{toast('Test');return !document.querySelector('#toast').hidden},'reduced toast');
 await click('#toast');
 await page.setViewportSize(android?{width:320,height:614}:{width:735,height:495});
 await shot(page,os+'-compact');
 await check(()=>{const el=document.querySelector('#inside');return el.scrollWidth<=el.clientWidth+1},'no horizontal overflow');
 await page.close();console.log(os,'PASS');
}
(async()=>{
 const options=process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'};
 const browser=await chromium.launch({...options,headless:true});
 try {
   for(const os of [false,true])await run(browser,os);
   assert.deepEqual(failures,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
