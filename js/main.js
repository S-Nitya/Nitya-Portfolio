// Lightweight progressive enhancements. The portfolio works without JavaScript.
const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');
if (menuButton && nav) {
  const closeMenu = () => {
    nav.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
  };
  menuButton.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
}
const year = document.querySelector('#year');
if (year) year.textContent = String(new Date().getFullYear());

// Keep the static artwork and readable content when motion is unavailable.
(() => {
  const art = document.querySelector('.hero-art');
  const toggle = document.querySelector('.motion-toggle');
  if (!art || !toggle || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const root = document.documentElement;
  let paused = false, running = false, visible = false, frame = 0;
  try { paused = localStorage.getItem('portfolio-paused') === 'yes'; } catch {}
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const size = 580;
  const scale = Math.min(devicePixelRatio || 1, innerWidth < 761 ? 1.25 : 1.75);
  canvas.width = canvas.height = Math.round(size * scale);
  canvas.setAttribute('aria-hidden', 'true');
  if (ctx) {
    art.prepend(canvas);
    ctx.setTransform(scale,0,0,scale,canvas.width/2,canvas.height/2);
  }
  const {sin, cos, PI} = Math;
  const tau = PI * 2;
  let time = 0, last = 0, x = 0, y = 0, tx = 0, ty = 0;
  const radius = 167;
  // Precompute fine curved bands on a sphere. Rotate the vertices in 3D
  // and draw only the hemisphere facing the viewer.
  const bands = Array.from({length: 37}, (_, i) => {
    const lat = (i - 18) * .074;
    return Array.from({length: 113}, (_, j) => {
      const lon = tau * j / 112;
      const v = lat + cos(lat) * (.135*sin(lon*2 + lat*3) + .055*sin(lon*3 - lat*5));
      return [radius*cos(v)*cos(lon),radius*sin(v),radius*cos(v)*sin(lon)];
    });
  });
  function disc(cx,cy,r,paint) {
    ctx.fillStyle = paint;
    ctx.beginPath(); ctx.arc(cx,cy,r,0,tau); ctx.fill();
  }
  function planet() {
    const g = ctx.createRadialGradient(-80+x*23,-91+y*17,3,-30,-36,201);
    ['#bf6079','#882e4c','#5f1934','#310e21','#120812'].forEach((c,i)=>g.addColorStop(i/4,c));
    disc(0,0,radius,g);
    ctx.strokeStyle = '#edbc778c'; ctx.lineWidth = 1; ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.rotate(-.43 + x*.06);
    const a = time*.115 + x*.14, b = .27 + y*.1;
    const ca=cos(a), sa=sin(a), cb=cos(b), sb=sin(b);
    bands.forEach((band,i) => {
      let drawing = false;
      ctx.beginPath();
      for (const [u,v,w] of band) {
        const z = w*ca-u*sa;
        if (z*cb + v*sb <= 0) { drawing=false; continue; }
        const px = u*ca+w*sa, py = v*cb-z*sb;
        if (drawing) ctx.lineTo(px,py); else ctx.moveTo(px,py);
        drawing=true;
      }
      ctx.lineWidth=i%6===0 ? 1 : .7;
      ctx.strokeStyle=i%6===0 ? 'rgba(255,211,148,.28)' : 'rgba(255,198,186,.15)';
      ctx.stroke();
    });
    ctx.restore();
  }
  // Draw the rear orbit first and the nearer arc last for correct occlusion.
  function orbit(front) {
    ctx.save();
    ctx.rotate(-.42 + x*.09 + .04*sin(time*.31));
    const h = 66 + y*24 + 11*sin(time*.37);
    const angle = (time*.37 + 2.35) % tau;
    ctx.beginPath();
    ctx.ellipse(0,0,258,h,0,front ? 0 : PI,front ? PI : tau);
    ctx.lineWidth=front ? 1.65 : 1;
    ctx.strokeStyle=front ? '#ffdb92' : '#b68c50';
    ctx.stroke();
    if ((sin(angle)>=0)===front) {
      const r = 10 + 2.5*sin(angle);
      ctx.translate(258*cos(angle),h*sin(angle));
      ctx.rotate(.42);
      const gold=ctx.createRadialGradient(-r*.38,-r*.45,0,0,0,r);
      gold.addColorStop(0,'#fff9dd'); gold.addColorStop(.57,'#ebbb67'); gold.addColorStop(1,'#754121');
      ctx.shadowColor='#f5b554aa'; ctx.shadowBlur=16;
      disc(0,0,r,gold);
    }
    ctx.restore();
  }
  function render() {
    ctx.clearRect(-290,-290,size,size);
    ctx.save();
    ctx.translate(x*7,y*6);
    for(let i=0;i<39;i++) {
      const a=i*2.4+time*.018, r=184+(i*31)%88;
      const light=.34+.22*sin(time*.8+i);
      disc(r*cos(a),r*sin(a),i%7===0 ? 1.55 : .8,'rgba(255,217,148,'+light+')');
    }
    orbit(false); planet(); orbit(true);
    ctx.restore();
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if (now-last < 1000/32) return;
    time+=Math.min(now-last,70)/1000;
    last=now;
    x+=(tx-x)*.1; y+=(ty-y)*.1;
    render();
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if (ctx && running && visible && !document.hidden) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  function sync() {
    running=!paused && !reduced.matches;
    toggle.hidden=reduced.matches;
    toggle.setAttribute('aria-label',running?'Pause animations':'Play animations');
    toggle.title=toggle.getAttribute('aria-label');
    toggle.textContent=running?'Ⅱ':'▶';
    root.classList.toggle('motion-on',running);
    if (ctx && !reduced.matches) render();
    art.classList.toggle('orbital',!!ctx && !reduced.matches);
    schedule();
  }
  toggle.addEventListener('click',()=>{
    paused=!paused;
    try { localStorage.setItem('portfolio-paused',paused?'yes':'no'); } catch {}
    sync();
  });
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',schedule);
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      entry.target.classList.toggle('in-view',entry.isIntersecting);
      if(entry.target===art) { visible=entry.isIntersecting; schedule(); }
    }
  });
  observer.observe(art);
  document.querySelectorAll('.project-visual,.contact-section,.skill-group,.stat,.research-item,.leadership-card').forEach(el=>observer.observe(el));
  const hero=art.closest('.hero');
  hero.addEventListener('pointermove',e=>{
    if(!running || !fine.matches) return;
    const box=hero.getBoundingClientRect();
    tx=2*(e.clientX-box.left)/box.width-1;
    ty=2*(e.clientY-box.top)/box.height-1;
  });
  hero.addEventListener('pointerleave',()=>{tx=ty=0;});
  document.querySelectorAll('.project-card,.experience-card,.education-card,a.cert-card').forEach(card=>{
    card.addEventListener('pointermove',e=>{
      if(!running || !fine.matches) return;
      const rect=card.getBoundingClientRect();
      const u=(e.clientX-rect.left)/rect.width, v=(e.clientY-rect.top)/rect.height;
      card.style.setProperty('--pitch',((.5-v)*5)+'deg');
      card.style.setProperty('--yaw',((u-.5)*7)+'deg');
    });
    card.addEventListener('pointerleave',()=>{
      card.style.removeProperty('--pitch');
      card.style.removeProperty('--yaw');
    });
  });
  sync();
})();
