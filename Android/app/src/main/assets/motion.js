'use strict';

const material = (() => {
  const spatial={duration:460,frequency:18.5,damping:.77,fallback:'cubic-bezier(.15,.83,.26,1.08)'};
  const settle={duration:335,frequency:26,damping:.69,fallback:'cubic-bezier(.16,.88,.25,1.16)'};
  const effects={duration:236,frequency:33,damping:1,fallback:'cubic-bezier(.2,0,0,1)'};
  const exit={duration:185,easing:'cubic-bezier(.36,0,.72,.34)'};
  const ink={duration:370,easing:'cubic-bezier(.18,.65,.25,1)'};
  function visual(node) {
    if (node.matches('.pin')) return node.querySelector('.glass');
    if (node.id==='plus') return node.querySelector('.bubble');
    return node;
  }
  function ripple(node,event,move,fade) {
    if (node.matches('input,select')) return;
    const host=visual(node);
    const rect=host.getBoundingClientRect();
    const x=event ? event.clientX-rect.left : rect.width/2;
    const y=event ? event.clientY-rect.top : rect.height/2;
    const radius=Math.hypot(Math.max(x,rect.width-x),Math.max(y,rect.height-y));
    const wave=document.createElement('span');
    wave.className='ripple'; wave.ariaHidden='true';
    // The mask is the control itself. The unit circle is translated and scaled
    // without changing its layout or painting a new radial gradient each frame.
    host.append(wave);
    const offset='translate3d('+x+'px,'+y+'px,0) ';
    move(wave,offset+'scale(.08)',offset+'scale('+radius/50+')',ink);
    fade(wave,'0','.16',{duration:65,easing:'linear'});
    return wave;
  }
  const m=createMotion({
    enter:spatial,settle,effects,exit,ripple,visual,
    press:{duration:83,easing:'cubic-bezier(.2,.8,.25,1)'},
    scale:n=>n.matches('.row,.view,.setting,.addon,.label,input,#query,#address,#toast') ? .983 : .93
  });
  const modal=document.getElementById('modal'), sheet=document.getElementById('sheet');
  const body=document.getElementById('inside'), heading=document.getElementById('heading');
  const surface=document.getElementById('surface'),scrim=document.getElementById('scrim');
  const safe=document.getElementById('safe');
  let anchor, opener, swipe, stopPull, oldHeight, showing=false;
  function prepare(changing) {
    if (changing) {oldHeight=sheet.offsetHeight;return;}
    opener=m.origin||document.activeElement;
    anchor=opener?.closest('#search,#omnibox')||opener;
    safe.inert=true;
    modal.inert=modal.hidden=false;
    showing=true;
  }
  function open(changing) {
    if (changing) {
      // Invert the layout delta on the background alone, anchored at the bottom.
      const height=sheet.offsetHeight, dy=height-oldHeight;
      if (dy && height) {
        m.move(surface,'translateY('+dy/2+'px) scaleY('+oldHeight/height+')');
        m.move(heading,m.transform(0,m.clamp(dy,-30,42)));
      }
      m.reveal(body,m.transform(0,14,.99),36);
      m.fade(heading,'0','1',effects,null,28);
      return;
    }
    const source=anchor?.isConnected && anchor!==document.body ? anchor.getBoundingClientRect() : null;
    const box=sheet.getBoundingClientRect();
    let x=0,y=box.height*.24,sx=.87,sy=.72;
    if (source && source.width && box.height) {
      x=source.left+source.width/2-box.left-box.width/2;
      y=source.top+source.height/2-box.top-box.height/2;
      sx=m.clamp(source.width/box.width,.16,.96);
      sy=m.clamp(source.height/box.height,.09,.75);
    }
    m.fade(scrim);
    m.fade(sheet);
    m.move(sheet,m.transform(0,Math.min(32,box.height*.06)));
    // Morph a plain tonal surface from the launcher. Text never stretches.
    m.move(surface,'translate3d('+x+'px,'+y+'px,0) scale('+sx+','+sy+')');
    m.reveal(heading,m.transform(0,14),85);
    m.reveal(body,m.transform(0,20),110);
  }
  function close(done) {
    showing=false;
    stopPull?.();
    modal.inert=true;
    const off=swipe||0;
    swipe=0;
    m.fade(scrim,scrim.style.opacity||'1','0',exit);
    m.move(sheet,m.transform(0,off),m.transform(0,off+(off>12?110:48),.98),exit);
    m.fade(sheet,'1','0',exit,()=>{
      modal.hidden=true;
      safe.inert=false;
      if (opener?.isConnected && opener!==document.body && !opener.matches('input')) opener.focus({preventScroll:true});
      done();
    });
  }
  function gestures(canSwitch,choose,hide) {
    const dock=document.getElementById('dock');
    let width,offset;
    m.pan(dock,'x',()=>{
      if (!canSwitch()) return;
      return {
        begin(){width=dock.clientWidth;offset=0;},
        draw(dx) {
          offset=dx/(1+Math.abs(dx)/(width*.45));
          m.set(dock,m.transform(offset));
        },
        end(dx,v,cancelled) {
          const projected=dx+v*85;
          const commit=!cancelled && canSwitch() && Math.abs(projected)>Math.min(width*.22,74) && Math.sign(projected)===Math.sign(dx);
          m.move(dock,m.transform(offset),'none',settle);
          if (commit) choose(dx<0?1:-1);
        }
      };
    });
    stopPull=m.pan(document.getElementById('handle'),'y',e=>{
      if (e.target.closest('button')) return;
      let height;
      return {
        begin(){height=sheet.offsetHeight;return showing;},
        draw(dy) {
          swipe=m.clamp(dy<0?dy*.12:dy,-16,height);
          m.set(sheet,m.transform(0,swipe));
          m.cancel(scrim,'opacity');
          scrim.style.opacity=String(m.clamp(1-swipe/height,.12,1));
        },
        end(dy,v,cancelled) {
          if (!showing) return;
          if (!cancelled && dy>12 && dy+v*125>height*.34) {hide();return;}
          m.move(sheet,m.transform(0,swipe||0),'none',settle);
          m.fade(scrim,scrim.style.opacity||'.95');
          swipe=0;
        }
      };
    });
  }
  function cards(grid,before) {
    const last=[...grid.children].map(card=>[card,card.getBoundingClientRect()]);
    for (const [card,r] of last) {
      const first=before.get(card);
      if (!first) m.reveal(card,m.transform(0,14,.95),32);
      else if (first.left!==r.left || first.top!==r.top) m.move(card,m.transform(first.left-r.left,first.top-r.top));
    }
  }
  return {prepare,open,close,gestures,cards,notify:m.notify,reveal:m.reveal,transform:m.transform};
})();
