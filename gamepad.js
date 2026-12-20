/* Controle USB (gamepad) para todos os modos do RUA UBALDINA.
   Cada página define window.GPHOOK = {playing(), keys:{b1,b2,b3,b4,L,R,select,start: código da tecla}, dirs:'arrows'|'wasd', look(x,y,dt), fire(on), ads(on), ok()}
   Botões do controle genérico (PS2 USB): 1=cima, 2=direita, 3=baixo, 4=esquerda. */
(function(){
  const KEYV={Space:' ',ShiftLeft:'Shift',ControlLeft:'Control',Escape:'Escape',Enter:'Enter',Tab:'Tab',
    ArrowUp:'ArrowUp',ArrowDown:'ArrowDown',ArrowLeft:'ArrowLeft',ArrowRight:'ArrowRight'};
  const keyOf=c=>KEYV[c]||(c.startsWith('Key')?c.slice(3).toLowerCase():c.startsWith('Digit')?c.slice(5):c);
  function send(type,code){const ev=new KeyboardEvent(type,{key:keyOf(code),code,bubbles:true,cancelable:true});ev.gp=1;(document.activeElement&&document.activeElement!==document.body&&!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)?document.activeElement:document).dispatchEvent(ev)}
  const held=new Set();
  function setKey(code,on){if(on&&!held.has(code)){held.add(code);send('keydown',code)}else if(!on&&held.has(code)){held.delete(code);send('keyup',code)}}
  function releaseAll(){[...held].forEach(c=>setKey(c,false))}
  window.GPAD={active:false,releaseAll};

  function toast(t){let el=document.getElementById('gpToast');if(!el){el=document.createElement('div');el.id='gpToast';el.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);background:#000c;color:#39ff14;border:1px solid #39ff14;padding:8px 14px;border-radius:10px;font:600 14px system-ui,sans-serif;z-index:99999;pointer-events:none;transition:opacity .4s';document.body.appendChild(el)}el.textContent=t;el.style.opacity=1;clearTimeout(el._t);el._t=setTimeout(()=>el.style.opacity=0,2600)}
  {const cs=document.createElement('style');cs.textContent='.gpf{outline:4px solid #39ff14!important;outline-offset:3px!important;box-shadow:0 0 18px #39ff14!important}';document.head.appendChild(cs)}
  addEventListener('pointerdown',()=>{document.querySelectorAll('.gpf').forEach(e=>e.classList.remove('gpf'))},{passive:true,capture:true});
  addEventListener('gamepadconnected',()=>{toast('🎮 Controle conectado')});
  addEventListener('gamepaddisconnected',()=>{releaseAll();toast('Controle desconectado')});

  // ---------- navegação nos menus ----------
  const vis=el=>{if(!el||el.disabled)return false;const r=el.getBoundingClientRect();if(r.width<4||r.height<4)return false;const s=getComputedStyle(el);if(s.visibility==='hidden'||+s.opacity===0||s.pointerEvents==='none')return false;if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return el.offsetParent!==null;
    const x=Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),y=Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)),top=document.elementFromPoint(x,y);return !top||el.contains(top)||top.contains(el)};
  const focusables=()=>[...document.querySelectorAll('button,a[href],[tabindex="0"],[onclick],.pc,.card,[role="button"],select,input[type="range"]')].filter(e=>e.id!=='gpToast'&&!(e.tagName!=='BUTTON'&&e.querySelector('button,a[href]'))&&vis(e));
  function mark(el){document.querySelectorAll('.gpf').forEach(e=>e.classList.remove('gpf'));if(!el)return;el.classList.add('gpf');try{el.focus({preventScroll:false})}catch(e){}el.scrollIntoView&&el.scrollIntoView({block:'nearest',inline:'nearest'})}
  function cur(){const a=document.querySelector('.gpf');return a&&vis(a)?a:null}
  function move(dx,dy){const L=focusables();if(!L.length)return false;const a=cur();
    if(!a){const h=window.GPHOOK&&GPHOOK.first&&GPHOOK.first();if(h&&vis(h)){mark(h);return true}const onS=L.filter(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight});const kw=onS.find(e=>/^\s*(continuar|jogar|iniciar|começar|lutar|pronto|correr)/i.test(e.textContent||''));if(kw){mark(kw);return true}let big=L[0],ba=0;for(const e of (onS.length?onS:L)){const r=e.getBoundingClientRect(),ar=r.width*r.height;if(ar>ba*1.15){ba=ar;big=e}}mark(big);return true}
    const ra=a.getBoundingClientRect();let best=null,bs=1e9;
    for(const e of L){if(e===a||a.contains(e)||e.contains(a))continue;const r=e.getBoundingClientRect();let gap,side,off;
      if(dy){gap=dy>0?r.top-ra.bottom:ra.top-r.bottom;side=Math.max(0,r.left-ra.right,ra.left-r.right);off=Math.abs((r.left+r.right)/2-(ra.left+ra.right)/2)}
      else{gap=dx>0?r.left-ra.right:ra.left-r.right;side=Math.max(0,r.top-ra.bottom,ra.top-r.bottom);off=Math.abs((r.top+r.bottom)/2-(ra.top+ra.bottom)/2)}
      if(gap<-6)continue;const sc=Math.max(0,gap)+side*3+off*.05;if(sc<bs){bs=sc;best=e}}
    if(best)mark(best);return !!best}
  function ok(){const a=cur();if(a){if(a.tagName==='SELECT'){move(0,1);return}a.click();return}
    const L=focusables();if(window.GPHOOK&&GPHOOK.ok&&GPHOOK.ok())return;if(L.length)move(0,1);else{send('keydown','Enter');send('keyup','Enter')}}

  // ---------- leitura do controle ----------
  function hat(v){if(v==null||v<-1.05||v>1.05)return null;const t=Math.round((v+1)*3.5);if(t>7)return null;return{up:t===0||t===1||t===7,right:t>=1&&t<=3,down:t>=3&&t<=5,left:t>=5&&t<=7}}
  let prev={},last=performance.now(),seen=false,lastPlaying=null;
  function poll(now){requestAnimationFrame(poll);const dt=Math.min(.05,(now-last)/1000);last=now;
    const pads=navigator.getGamepads?[...navigator.getGamepads()].filter(g=>g&&g.connected):[];if(!pads.length)return;
    if(!seen){seen=true;toast('🎮 Controle conectado')}
    const std=pads.some(g=>g.mapping==='standard');
    const B=i=>pads.some(g=>g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.5));
    const A=i=>{let best=0;for(const g of pads){const v=g.axes[i]||0;if(i!==9&&Math.abs(v)>Math.abs(best)&&Math.abs(v)<=1.01)best=v}return best};
    const d={up:B(12)||A(1)<-.5,down:B(13)||A(1)>.5,left:B(14)||A(0)<-.5,right:B(15)||A(0)>.5};
    if(!std)for(const g of pads){const h=g.axes.length>9?hat(g.axes[9]):null;if(h)for(const k in h)if(h[k])d[k]=1}
    const s=std?{b3:B(0),b2:B(1),b4:B(2),b1:B(3),L:B(4)||B(6),R:B(5)||B(7),select:B(8),start:B(9)}
               :{b1:B(0),b2:B(1),b3:B(2),b4:B(3),L:B(4)||B(6),R:B(5)||B(7),select:B(8),start:B(9)};
    // alavanca direita (mira/câmera)
    let lx=std?A(2):A(2),ly=std?A(3):(pads[0].axes.length>5?A(5):A(3));if(!std&&Math.abs(ly)<.05&&Math.abs(A(3))>.2)ly=A(3);
    const any=Object.values(s).some(Boolean)||Object.values(d).some(Boolean);if(any)GPAD.active=true;
    const H=window.GPHOOK||{};const playing=!!(H.playing&&H.playing());
    if(playing!==lastPlaying){releaseAll();prev={};lastPlaying=playing;if(playing)document.querySelectorAll('.gpf').forEach(e=>e.classList.remove('gpf'))}
    const edge=k=>(s[k]||d[k])&&!prev[k];
    if(playing){
      const dk=H.dirs==='wasd'?{up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD'}:{up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
      for(const k in dk)setKey(dk[k],!!d[k]);
      const km=H.keys||{};for(const b in km){if(!km[b])continue;setKey(km[b],!!s[b])}
      if(H.start&&edge('start'))H.start();
      if(H.fire)H.fire(!!s.R);if(H.ads)H.ads(!!s.L);
      if(H.look){const dz=v=>Math.abs(v)>.18?(v-Math.sign(v)*.18)/.82:0;const x=dz(lx),y=dz(ly);if(x||y)H.look(x,y,dt)}
    }else{
      const c=cur();
      if(c&&(c.tagName==='SELECT'||c.type==='range')&&(edge('left')||edge('right'))){const dd=edge('left')?-1:1;
        if(c.tagName==='SELECT'){c.selectedIndex=Math.max(0,Math.min(c.options.length-1,c.selectedIndex+dd))}else{c.value=+c.value+dd*(+c.step||1)}
        c.dispatchEvent(new Event('input',{bubbles:true}));c.dispatchEvent(new Event('change',{bubbles:true}))}
      else{if(edge('left'))move(-1,0);if(edge('right'))move(1,0)}
      if(edge('up'))move(0,-1);if(edge('down'))move(0,1);
      if(edge('b3')||edge('start'))ok();
      if(edge('select')){send('keydown','Escape');send('keyup','Escape')}
      if(H.menuKeys)for(const b in H.menuKeys)if(edge(b)){send('keydown',H.menuKeys[b]);send('keyup',H.menuKeys[b])}
    }
    prev={...s,...d};
  }
  requestAnimationFrame(poll);
})();
