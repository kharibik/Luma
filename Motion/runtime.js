'use strict';

// Compiled into the trusted shell only. Each platform supplies its own timing and gestures.
function createMotion(tokens) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set();
  const byNode = new WeakMap();
  const curveCache = new Map();
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const transform = (x=0, y=0, s=1) => 'translate3d('+x+'px,'+y+'px,0) scale('+s+')';
  const reset = {transform:'none',opacity:'1'};

  // Unit-mass damped oscillator. Sample once per profile, then hand the
  // curve to the compositor. Effects use critical damping and never overshoot.
  function timing(profile) {
    if (!profile.frequency) return profile;
    if (curveCache.has(profile)) return curveCache.get(profile);
    const {frequency:w, damping:z, duration} = profile;
    const d = w * Math.sqrt(1-z*z);
    const samples = Array.from({length:61}, (_,i) => {
      if (!i || i===60) return i ? 1 : 0;
      const t = duration*i/60000;
      const wave = z===1 ? 1+w*t : Math.cos(d*t)+z*w/d*Math.sin(d*t);
      return +(1-Math.exp(-w*z*t)*wave).toFixed(5);
    });
    const curve = 'linear('+samples.join(',')+')';
    const result = {duration, easing: CSS.supports('animation-timing-function',curve) ? curve : profile.fallback};
    curveCache.set(profile,result);
    return result;
  }

  function cancel(node,key='transform') {
    const job=byNode.get(node)?.[key];
    if (job) {
      job.animation.cancel();
      active.delete(job);
      delete byNode.get(node)[key];
    }
  }
  function play(node,key,from,to,profile,done,delay=0) {
    if (!(key in reset)) throw new TypeError('Unsupported motion property');
    let tracks=byNode.get(node);
    if (!tracks) byNode.set(node,tracks={});
    // Only sample presentation state when interrupting, never on a pointer move.
    if (tracks[key]) {
      if (!reduced.matches) from=getComputedStyle(node)[key];
      cancel(node,key);
    }
    node.style[key]=to===reset[key]?'':to;
    if (reduced.matches || !node.animate || from===to) { done?.(); return; }
    const animation=node.animate([{[key]:from},{[key]:to}],{...timing(profile),delay,fill:'backwards'});
    const job={animation,finish(){
      if (tracks[key]!==job) return;
      delete tracks[key];
      active.delete(job);
      done?.();
    }};
    active.add(job);
    tracks[key]=job;
    animation.onfinish=job.finish;
  }
  reduced.addEventListener('change',()=>{
    if (!reduced.matches) return;
    for (const job of [...active]) { job.animation.cancel(); job.finish(); }
  });
  const move=(node,from,to='none',profile=tokens.enter,done,delay)=>play(node,'transform',from,to,profile,done,delay);
  const fade=(node,from='0',to='1',profile=tokens.effects,done,delay)=>play(node,'opacity',from,to,profile,done,delay);
  function set(node,value) { cancel(node); node.style.transform=value; }
  function reveal(node,from,delay=0) {
    fade(node,'0','1',tokens.effects,null,delay);
    move(node,from,'none',tokens.enter,null,delay);
  }

  // Controls inside lists and newly created sheets share the same input paths.
  const selector='button,[role=button],[role=tab],label.setting,label.addon,input,select';
  let press=null, trigger=null;
  function target(e) {
    const node=e.target.closest?.(selector);
    if (!node || node.matches(':disabled') || node.closest('[inert]')) return null;
    return node.closest('label.setting,label.addon')||node;
  }
  function release(cancelled=false) {
    if (!press) return;
    const {node,visual,down,wave}=press;
    press=null;
    node.classList.remove('pressed');
    if (wave) {
      fade(wave,'0.16','0',tokens.effects,()=>wave.remove());
    }
    if (visual && down) {
      if (cancelled && !node.isConnected) {cancel(visual);visual.style.transform='';return;}
      move(visual,down,'none',tokens.settle);
    }
  }
  function begin(e,key=false) {
    const node=target(e);
    if (!node) return;
    release(true);
    const visual=tokens.visual(node);
    const down=visual ? transform(0,0,tokens.scale(node)) : null;
    const wave=!reduced.matches && tokens.ripple?.(node,key?null:e,move,fade);
    node.classList.add('pressed');
    if (down) move(visual,'none',down,tokens.press);
    press={node,visual,down,wave,id:e.pointerId,x:e.clientX,y:e.clientY,key};
  }
  document.addEventListener('pointerdown',e=>{
    if (e.isPrimary && !e.button) begin(e);
  },true);
  document.addEventListener('pointermove',e=>{
    if (press?.id===e.pointerId && Math.hypot(e.clientX-press.x,e.clientY-press.y)>9) release(true);
  },{capture:true,passive:true});
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    document.addEventListener(name,e=>{if(press?.id===e.pointerId) release(name!=='pointerup');},true);
  }
  document.addEventListener('pointerout',e=>{
    if (press?.id===e.pointerId && !press.node.contains(e.relatedTarget)) release(true);
  },true);
  document.addEventListener('keydown',e=>{
    if (!e.repeat && ['Enter',' '].includes(e.key) && !e.target.matches('input:not([type=checkbox]),select,textarea')) begin(e,true);
    if (e.key==='Escape') release(true);
  },true);
  document.addEventListener('keyup',e=>{if(press?.key && ['Enter',' '].includes(e.key)) release();},true);
  window.addEventListener('blur',()=>release(true));
  document.addEventListener('focusout',()=>{if(press?.key) release(true);});
  document.addEventListener('click',e=>{
    trigger=target(e);
    // Keep an origin only for the synchronous activation that owns this click.
    setTimeout(()=>{trigger=null;},0);
  },true);

  // Threshold and velocity tracking are shared. Platform handlers own hit testing,
  // visual translation, projected destination and the actual command on release.
  function pan(root,axis,start) {
    let drag=null, frame=0, block=null;
    const delta=e=>axis==='x'?e.clientX-drag.x:e.clientY-drag.y;
    function paint() {
      frame=0;
      if (drag?.moving) drag.handler.draw(drag.offset);
    }
    function finish(e,cancelled) {
      if (!drag || (e?.pointerId!=null && e.pointerId!==drag.id)) return;
      const item=drag;
      cancelAnimationFrame(frame);
      frame=0;
      if (item.moving && !cancelled && e) { item.offset=delta(e); paint(); }
      drag=null;
      if (root.hasPointerCapture(item.id)) root.releasePointerCapture(item.id);
      if (!item.moving) return;
      block={id:item.id,time:performance.now()};
      const v=cancelled || reduced.matches || performance.now()-item.last>95 ? 0 : item.speed;
      item.handler.end(item.offset,v,cancelled);
    }
    root.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button || drag) return;
      block=null;
      const handler=start(e);
      if (handler) drag={handler,id:e.pointerId,x:e.clientX,y:e.clientY,offset:0,speed:0,last:performance.now()};
    });
    window.addEventListener('pointermove',e=>{
      if (!drag || e.pointerId!==drag.id) return;
      const next=delta(e);
      if (!drag.moving) {
        const cross=axis==='x'?e.clientY-drag.y:e.clientX-drag.x;
        if (Math.abs(cross)>7 && Math.abs(cross)>Math.abs(next)) {finish(e,true);return;}
        if (Math.abs(next)<6) return;
        release(true);
        if (drag.handler.begin?.()===false) {drag=null;return;}
        drag.moving=true;
        root.setPointerCapture(e.pointerId);
      }
      const now=performance.now(),dt=Math.max(4,now-drag.last);
      drag.speed=clamp(.45*drag.speed+.55*(next-drag.offset)/dt,-2,2);
      drag.last=now; drag.offset=next;
      if (!frame) frame=requestAnimationFrame(paint);
    },{passive:true});
    root.addEventListener('click',e=>{
      if (block && e.detail && performance.now()-block.time<500 && (e.pointerId==null || e.pointerId===block.id)) {
        e.preventDefault(); e.stopImmediatePropagation(); block=null;
      }
    },true);
    window.addEventListener('pointerup',e=>finish(e,false),true);
    window.addEventListener('pointercancel',e=>finish(e,true),true);
    // Element blur during focus transfer must not cancel a new drag.
    for (const event of ['blur','resize']) window.addEventListener(event,()=>finish(null,true));
    root.addEventListener('lostpointercapture',e=>{if(e.target===root) finish(e,true);});
    window.addEventListener('keydown',e=>{
      if (e.key!=='Escape' || !drag) return;
      if (drag.moving) { e.preventDefault(); e.stopPropagation(); }
      finish(null,true);
    },true);
    return ()=>finish(null,true);
  }

  const toast=document.getElementById('toast');
  let timer;
  function dismiss() {
    clearTimeout(timer);
    if (toast.hidden || toast.inert) return;
    toast.inert=true;
    move(toast,'none',transform(0,6),tokens.exit);
    fade(toast,'1','0',tokens.exit,()=>{toast.hidden=true;});
  }
  toast.onclick=dismiss;
  function notify(message,ms) {
    clearTimeout(timer);
    toast.querySelector('[role=status]').textContent=message;
    toast.inert=false; toast.hidden=false;
    reveal(toast,transform(0,10,.99));
    timer=setTimeout(dismiss,ms);
  }
  return {move,fade,set,pan,cancel,transform,clamp,reveal,notify,
    get origin(){return trigger;},get reduced(){return reduced.matches;}};
}
