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

// Respect the visitor's motion preference throughout the page.
(() => {
  if (!('IntersectionObserver' in window)) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(hover: hover) and (pointer: fine)');
  const sync=()=>document.documentElement.classList.toggle('motion-on',!reduced.matches);
  reduced.addEventListener('change',sync);
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries) entry.target.classList.toggle('in-view',entry.isIntersecting);
  });
  document.querySelectorAll('.contact-section,.skill-group,.research-item,.leadership-card').forEach(el=>observer.observe(el));
  document.querySelectorAll('.project-card,.experience-card,.education-card,a.cert-card').forEach(card=>{
    card.addEventListener('pointermove',e=>{
      if(reduced.matches || !fine.matches) return;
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
