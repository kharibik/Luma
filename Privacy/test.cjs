// Local regression cases. Run with playwright-core and installed Chrome.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const buttons='<button>Accept all</button><button>Reject all</button>';
const banner=html=>'<section role="dialog">We use cookies '+html+'</section>';
const cases=[
 ['english',banner(buttons),'Reject all'],
 ['russian','<dialog open>Мы используем файлы cookie <button>Принять всё</button><button>Только необходимые</button></dialog>','Только необходимые'],
 ['delayed','', 'Reject all',html=>setTimeout(()=>document.body.insertAdjacentHTML('beforeend',html),100)],
 ['positive only',banner('<button>Accept all</button>'),''],
 ['not a banner','<div>Cookies '+buttons+'</div>',''],
 ['unrelated','<dialog open>Delete files? '+buttons+'</dialog>',''],
 ['form',banner('<form>'+buttons+'</form>'),''],
 ['hidden',banner(buttons.replace('<button>Reject','<button hidden>Reject')),''],
 ['duplicate',banner(buttons+'<button>Decline all</button>'),''],
 ['interacted',banner(buttons),'',()=>window.dispatchEvent(new Event('pointerdown'))],
 ['cancelled',banner(buttons),'',()=>window.dispatchEvent(new Event('luma-cookie-stop'))],
 ['already configured',banner('<input type="checkbox" checked>'+buttons),''],
 ['no follow links',banner('<button>Accept all</button><a href="/reject">Reject all</a>'),''],
 ['misleading',banner(buttons.replace('<button>Reject','<button aria-label="Accept all">Reject')),''],
 ['disabled',banner(buttons.replace('<button>Reject','<button disabled>Reject')),'']
];
(async()=>{
 const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'});
 try{
  const page=await browser.newPage();
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
  for(const [name,markup,expected,action] of cases){
   await page.goto('https://guard.test/');
   await page.evaluate(html=>{
    document.body.innerHTML=html;window.clicked=[];
    document.addEventListener('click',e=>{e.preventDefault();clicked.push(e.target.innerText)});
   },markup);
   await page.addScriptTag({path:path.join(__dirname,'cookie-guard.js')});
   if(action)await page.evaluate(action,banner(buttons));
   await page.waitForTimeout(540);
   assert.deepEqual(await page.evaluate(()=>clicked),expected?[expected]:[],name);
  }
  console.log('Cookie Guard PASS',cases.length);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
