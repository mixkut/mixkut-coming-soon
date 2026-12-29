{
const all=(s,r=document)=>[...r.querySelectorAll(s)];
const quiet=me=>{for(const m of [...all('video'),...players])if(m!==me)m.pause()};
const players=[];

// Listening test: two bars before, two after, twice. The song runs forward.
const BARS=3.871,LEN=15.484;
for(const box of all('.hear')){
  const tests=JSON.parse(box.querySelector('script').textContent),deck=box.querySelector('.deck'),cv=box.querySelector('canvas'),say=box.querySelector('.say'),
    zones=all('.zones button',box),tabs=all('.tabs button',box),play=box.querySelector('.play'),note=box.querySelector('.note'),a=new Audio();
  let t=tests[0],raf=0;a.preload='none';players.push(a);
  const draw=()=>{
    const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w)return;
    cv.width=w*d;cv.height=h*d;const c=cv.getContext('2d');c.scale(d,d);
    const g=c.createLinearGradient(0,h,0,0);g.addColorStop(0,'#1FA896');g.addColorStop(.5,'#6F6BE8');g.addColorStop(1,'#F0588A');
    const n=Math.min(200,Math.floor(w/4.2)),s=w/n,now=a.currentTime/LEN;
    for(let i=0;i<n;i++){
      const from=Math.floor(i*200/n),to=Math.max(from+1,Math.floor((i+1)*200/n)),v=Math.max(...t.peaks.slice(from,to))/99,p=i/n,after=Math.floor(p*4)%2,bh=Math.max(3,v*h*.96);
      c.globalAlpha=now&&p>now?.42:1;c.fillStyle=after?g:'#A79CC2';
      c.beginPath();c.roundRect(i*s,(h-bh)/2,Math.max(1.5,s-1.7),bh,2);c.fill();
    }
    c.globalAlpha=1;if(now){c.fillStyle='#120A2A';c.fillRect(Math.min(w-2,now*w),0,2,h)}
  };
  const show=()=>{
    const i=Math.min(3,Math.floor((a.currentTime+.02)/BARS)),live=a.currentTime>0;
    zones.forEach((z,k)=>z.classList.toggle('now',live&&k===i));
    const text=live?t.say[i%2]:t.idle;if(say.textContent!==text)say.textContent=text;draw();
  };
  const tick=()=>{show();if(!a.paused)raf=requestAnimationFrame(tick)};
  const load=x=>{a.pause();t=x;a.src=x.src;note.textContent=x.note;tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===x.id));cv.setAttribute('aria-label','Sound wave of '+x.name+': before, after, before, after');show()};
  const start=s=>{if(s!=null){if(a.readyState)a.currentTime=s;else a.addEventListener('loadedmetadata',()=>{a.currentTime=s},{once:true})}
    a.play().catch(()=>{say.textContent='The sound could not start. Press play once more.'})};
  play.onclick=()=>a.paused?start():a.pause();
  zones.forEach((z,i)=>z.onclick=()=>start(i*BARS+.005));
  cv.onclick=e=>start(e.offsetX/cv.clientWidth*LEN);
  tabs.forEach(b=>b.onclick=()=>{load(tests.find(x=>x.id===b.dataset.t));start()});
  a.onplay=()=>{quiet(a);deck.classList.add('on');play.setAttribute('aria-label','Pause');cancelAnimationFrame(raf);tick()};
  a.onpause=()=>{deck.classList.remove('on');play.setAttribute('aria-label','Play before and after')};
  a.onended=()=>{a.currentTime=0;show()};a.onseeked=show;
  load(t);new ResizeObserver(draw).observe(cv);
}
for(const v of all('video'))v.onplay=()=>quiet(v);

// YouTube videos. YouTube counts a view only when its own play button is pressed, so its player
// is loaded as the visitor gets near it, never autoplayed, and nothing is laid on top of it.
let api;
const ytApi=()=>api??=new Promise((ok,no)=>{
  window.onYouTubeIframeAPIReady=()=>ok(window.YT);
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=no;document.head.append(s);
});
const ownFile=box=>{
  const v=document.createElement('video');
  Object.assign(v,{controls:true,playsInline:true,preload:'none',poster:box.dataset.poster,src:box.dataset.src,onplay:()=>quiet(v)});
  v.setAttribute('aria-label',box.dataset.label);box.classList.remove('yt');box.replaceChildren(v);
};
const youtube=box=>{
  const f=document.createElement('iframe');
  box.dataset.poster=box.querySelector('img').getAttribute('src');
  f.title=box.dataset.label;f.allow='encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  f.src='https://www.youtube-nocookie.com/embed/'+box.dataset.id+'?'+new URLSearchParams({rel:0,playsinline:1,enablejsapi:1,origin:location.origin});
  box.replaceChildren(f);
  ytApi().then(YT=>{
    const me={pause(){player.pauseVideo?.()}},player=new YT.Player(f,{events:{
      onStateChange:x=>{if(x.data===1)quiet(me)},
      // Private, deleted or not allowed on other sites: play our own file instead
      onError:x=>{if([100,101,150].includes(x.data)){players.splice(players.indexOf(me),1);ownFile(box)}}
    }});
    players.push(me);
  }).catch(()=>{});
};
const near=new IntersectionObserver(es=>{for(const x of es)if(x.isIntersecting){near.unobserve(x.target);youtube(x.target)}},{rootMargin:'300px'});
for(const box of all('.yt'))near.observe(box);

// Days to launch, 10 AM New York time on February 16
const days=Math.ceil((Date.parse('2027-02-16T15:00:00Z')-Date.now())/864e5);
for(const e of all('.days'))e.textContent=days>1?days+' days to go':days===1?'Tomorrow':'';

// Sign-up
const forms=all('form.join');
for(const f of forms)f.onsubmit=async e=>{
  e.preventDefault();const m=f.parentElement.querySelector('.fine'),b=f.querySelector('button'),v=f.email.value.trim(),tips=f.parentElement.querySelector('.tips input')?.checked===true;
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){m.textContent="That email doesn't look right. Check it and try again.";f.email.focus();return}
  b.disabled=true;m.textContent='One moment...';let saved=true;
  try{
    if(!window.PREVIEW){const r=await fetch('https://beta.mixkut.com/api/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:v,company:f.company.value,tips,page:'home'})});if(!r.ok)throw 0;saved=(await r.json()).tips!==false}
    const then=!tips?'':saved?"We'll email you on February 16, and send you mixing tips.":"We'll email you on February 16. Your choice for mixing tips didn't save. Write to support@mixkut.com and we'll add you.";
    for(const x of forms){const p=x.parentElement;if(then)p.querySelector('.then').textContent=then;p.querySelector('.tips')?.setAttribute('hidden','');x.hidden=p.querySelector('.fine').hidden=true;p.querySelector('.done').hidden=false}
    document.body.classList.add('joined');window.fbq?.('track','Lead');all('.bar').forEach(x=>x.remove());const d=f.parentElement.querySelector('.done');d.focus();
  }catch{m.textContent="That didn't go through. Try again, or write to support@mixkut.com."}
  b.disabled=false;
};
for(const b of all('.share'))b.onclick=async()=>{
  const u='https://mixkut.com/',s=b.nextElementSibling;
  if(navigator.share){try{await navigator.share({title:'MixKut',text:'Hears your whole song. Fixes what you choose. Tells you why.',url:u});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(u);s.textContent='Link copied. Paste it to a friend.'}catch{s.textContent='Copy this link: mixkut.com'}
};
document.addEventListener('click',e=>{
  const l=e.target.closest('a.tojoin');
  if(l){e.preventDefault();const i=forms.filter(f=>f.offsetParent)[0]?.email;if(i){i.scrollIntoView({block:'center'});i.focus({preventScroll:true})}else if(document.body.classList.contains('joined'))scrollTo(0,0);else location.href=window.PREVIEW?'#home':'./'}
  for(const m of all('.menu[open]'))if(!m.contains(e.target)||e.target.closest('a'))m.open=false;
});

// Phone: the sign-up button follows you once the form is out of sight
const bar=document.querySelector('.bar');
if(bar){const seen=new Set();const io=new IntersectionObserver(es=>{for(const x of es)x.isIntersecting?seen.add(x.target):seen.delete(x.target);bar.classList.toggle('up',!seen.size&&scrollY>200&&forms.some(f=>f.offsetParent))});forms.forEach(f=>io.observe(f))}
}

// First screen: sparks drift up and the plugin follows the pointer a little. Off when the visitor asks for less motion or it's off screen.
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(const st of document.querySelectorAll('.stage')){
  const t=st.querySelector('.tilt'),c=document.createElement('canvas'),x=c.getContext('2d'),r=Math.random,col=getComputedStyle(st).getPropertyValue('--a').trim();
  let W=0,H=0,P=[],on=false,last=0;c.setAttribute('aria-hidden','true');st.prepend(c);
  const born=o=>Object.assign(o,{x:W*(.3+r()*.7),y:H*(.35+r()*.6),vx:(r()-.35)*.5,vy:-.15-r()*.7,l:r()*9+2,a:r(),w:r()<.25});
  new ResizeObserver(()=>{W=c.width=st.clientWidth;H=c.height=st.clientHeight;P=Array.from({length:W<700?24:56},()=>born({}))}).observe(st);
  let raf=0;
  const go=now=>{raf=0;if(!on||document.hidden)return;if(now-last>30){last=now;const k=1+.8*Math.max(0,1-(now/1000%.492)/.2);x.clearRect(0,0,W,H);x.lineWidth=1.6;for(const p of P){p.x+=p.vx*k;p.y+=p.vy*k;p.a-=.004;if(p.a<=0||p.y<0){born(p);p.a=.5+r()*.5}x.globalAlpha=p.a*.9;x.strokeStyle=p.w?'#120A2A':col;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*p.l,p.y-p.vy*p.l);x.stroke()}}run()};
  const run=()=>{if(!raf&&on&&!document.hidden)raf=requestAnimationFrame(go)};
  new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;run()}).observe(st);
  document.addEventListener('visibilitychange',run);
  if(matchMedia('(hover:hover)').matches)st.addEventListener('pointermove',e=>{const u=e.clientX/innerWidth-.5,v=e.clientY/innerHeight-.5;t.style.transform=`perspective(1700px) rotateY(${-21+u*12}deg) rotateX(${9-v*8}deg) rotateZ(2deg)`});
}
