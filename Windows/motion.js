'use strict';

const fluent = (() => {
  const crisp = 'cubic-bezier(.10,.90,.20,1)';
  const enter = {duration:207,easing:crisp};
  const settle = {duration:162,easing:'cubic-bezier(.16,.78,.26,1)'};
  const exit = {duration:117,easing:'cubic-bezier(.45,0,.8,.42)'};
  const effects = {duration:133,easing:'cubic-bezier(0,0,.2,1)'};
  const m = createMotion({
    enter,settle,exit,effects,
    press:{duration:63,easing:'cubic-bezier(.2,.8,.4,1)'},
    scale:n=>n.matches('.row,.tab,.choice,.setting,#toast') ? .985:.974,
    visual(n) {
      if (n.matches('input,select')) return n.closest('form#urlbar,form#searchbar')||n;
      return n.querySelector(':scope > .lens')||n;
    }
  });
  const panel=document.getElementById('panel'), veil=document.getElementById('veil');
  const menu=document.getElementById('engines');
  let opener;
  function showPanel(changing) {
    if (!changing) opener=m.origin||document.activeElement;
    panel.hidden=veil.hidden=false;
    panel.inert=veil.inert=false;
    if (changing) {
      m.reveal(document.getElementById('inside'),m.transform(11,0));
      m.fade(panel.querySelector('.heading'));
    } else {
      m.fade(veil);
      m.reveal(panel,m.transform(14,-3,.985));
    }
  }
  function hidePanel(done) {
    if (panel.contains(document.activeElement)) opener?.focus({preventScroll:true});
    panel.inert=veil.inert=true;
    m.fade(veil,'1','0',exit);
    m.move(panel,'none',m.transform(10,-2,.99),exit);
    m.fade(panel,'1','0',exit,()=>{
      panel.hidden=veil.hidden=true;
      done();
    });
  }
  function provider(open) {
    const button=document.getElementById('provider');
    button.setAttribute('aria-expanded',String(open));
    if (!open) {
      if (menu.hidden || menu.inert) return;
      menu.inert=true;
      m.move(menu,'none',m.transform(0,-4,.99),exit);
      m.fade(menu,'1','0',exit,()=>{menu.hidden=true;});
      return;
    }
    menu.inert=menu.hidden=false;
    const bar=document.getElementById('searchbar');
    const above=bar.getBoundingClientRect().bottom+menu.offsetHeight+12>innerHeight;
    // One static placement after measuring the open menu.
    menu.classList.toggle('above',above);
    m.reveal(menu,m.transform(0,above?6:-6,.98));
  }
  function positions(tray) {
    return new Map([...tray.children].map(node=>[node,node.getBoundingClientRect().left]));
  }
  function layout(tray,first) {
    const last=positions(tray);
    for (const [node,x] of last) {
      if (!first.has(node)) m.reveal(node,m.transform(0,4,.97));
      else if (Math.abs(first.get(node)-x)>.25) {
        m.move(node,m.transform(first.get(node)-x),'none',settle);
      }
    }
  }
  function reorder(tray,changed,commit) {
    m.pan(tray,'x',event=>{
      const tab=event.target.closest('.tab');
      if (!tab || event.target.closest('button')) return;
      let nodes,from,step,slot,lo,hi;
      const project=dx=>m.clamp(from+Math.round(dx/step),0,nodes.length-1);
      return {
        begin() {
          nodes=[...tray.children]; from=slot=nodes.indexOf(tab);
          if (nodes.length<2 || from<0) return false;
          // All geometry is read before the first drag frame.
          step=nodes[1].offsetLeft-nodes[0].offsetLeft;
          if (!step) return false;
          lo=-from*step; hi=(nodes.length-1-from)*step;
          changed(true);
          tab.classList.add('moving');
          return true;
        },
        draw(dx) {
          m.set(tab,m.transform(m.clamp(dx,lo,hi)));
          const next=project(dx);
          if (next===slot) return;
          slot=next;
          nodes.forEach((item,i)=>{
            if (item===tab) return;
            const x=i>from && i<=slot ? -step : i<from && i>=slot ? step : 0;
            const to=x?m.transform(x):'none';
            if ((item.style.transform||'none')!==to) m.move(item,item.style.transform||'none',to,settle);
          });
        },
        end(dx,v,cancelled) {
          const index=cancelled ? from : project(dx+m.clamp(v*62,-step*.7,step*.7));
          const first=positions(tray);
          tab.classList.remove('moving');
          for (const item of nodes) m.set(item,'');
          if (index!==from) tray.insertBefore(tab,index<from?nodes[index]:nodes[index].nextSibling);
          layout(tray,first);
          changed(false);
          commit(Number(tab.dataset.id),index,from!==index);
        }
      };
    });
  }
  return {...m,showPanel,hidePanel,provider,positions,layout,reorder};
})();
