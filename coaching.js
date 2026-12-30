'use strict';
const one = sel => document.querySelector(sel);
const all = sel => Array.from(document.querySelectorAll(sel));
const menu = one('.menu'), nav = one('#site-nav'), header = one('.site-header');
function dismissMenu(){
  nav.classList.remove('is-open');
  menu.setAttribute('aria-expanded','false');
}
new MutationObserver(()=>{
  menu.setAttribute('aria-label',menu.getAttribute('aria-expanded')==='true'?'Close menu':'Open menu');
}).observe(menu,{attributes:true,attributeFilter:['aria-expanded']});
document.addEventListener('click',e=>{if(!menu.contains(e.target)) dismissMenu()});
header.addEventListener('focusout',e=>{
  if(e.relatedTarget && !header.contains(e.relatedTarget)) dismissMenu();
});
menu.addEventListener('keydown',e=>{
  if(e.key==='Tab' && !e.shiftKey && nav.classList.contains('is-open')){
    e.preventDefault();
    nav.querySelector('a').focus();
  }
});
const links=all('.main-nav a[href^="#"]');
const destinations=links.map(link=>one(link.hash));
let current, queued=false;
function highlight(){
  queued=false;
  const cut=header.offsetHeight+Math.min(145,innerHeight*.28);
  const section=destinations.filter(el=>el.getBoundingClientRect().top<=cut).pop()||null;
  if(current===section) return;
  current=section;
  links.forEach(link=>{
    if(section && link.hash==='#'+section.id) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(highlight)}},{passive:true});
window.addEventListener('resize',()=>{if(innerWidth>960) dismissMenu();highlight()});
highlight();

function revealDestination(){
  const el=document.getElementById(location.hash.slice(1));
  const detail=el?.closest('details');
  if(detail && !detail.open){
    detail.open=true;
    requestAnimationFrame(()=>el.scrollIntoView({block:'start'}));
  }
}
window.addEventListener('hashchange',revealDestination);
revealDestination();
if(one('.gallery')){
  const images=all('.gallery img');
  const dots=all('.slide-switch button[aria-pressed]');
  const rotate=one('.rotate');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let slide=0, timer, rotating=!calm.matches;
  function selectSlide(next){
    slide=next;
    images.forEach((img,i)=>img.classList.toggle('current',slide===i));
    dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(slide===i)));
  }
  function play(enabled){
    rotating=enabled;
    clearInterval(timer);
    rotate.classList.toggle('stopped',!enabled);
    rotate.setAttribute('aria-label',enabled?'Pause slideshow':'Play slideshow');
    if(enabled && !document.hidden) timer=setInterval(()=>selectSlide((slide+1)%images.length),8500);
  }
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>{play(false);selectSlide(i)}));
  rotate.addEventListener('click',()=>play(!rotating));
  document.addEventListener('visibilitychange',()=>play(rotating));
  calm.addEventListener('change',e=>play(!e.matches));
  play(rotating);
}

if (one('#enquiry-form') && new URLSearchParams(location.search).get('topic')==='footwear') {
  const service = one('#f-service'), goals = one('#f-goals');
  if (!service.value) service.value='General Enquiry';
  const title=one('#enquire-h'), intro=one('.contact-copy > p');
  const initial={title:title.textContent, intro:intro.textContent, placeholder:goals.placeholder};
  function showContext(){
    const shoes=service.value==='General Enquiry';
    goals.placeholder=shoes?'Which shoes do you wear now, and what do you use them for?':initial.placeholder;
    title.textContent=shoes?'Ask about footwear.':initial.title;
    intro.textContent=shoes?'Tell me what you wear now and what you want to use your next pair for.':initial.intro;
  }
  showContext();
  service.addEventListener('change',showContext);
  all('[data-enquire]').forEach(button=>button.addEventListener('click',showContext));
}
