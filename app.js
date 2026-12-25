'use strict';
const $ = selector => document.querySelector(selector);
const choices = [...document.querySelectorAll('[name=taste]')];
const wraps = [...document.querySelectorAll('.wrap')];
const stage = $('.stage'), dialog = $('dialog'), field = $('#url');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const recipes = [
  ['Классическая', 'Курица, томаты, огурцы, салат и чесночный соус'],
  ['Острая', 'Курица, чили, халапеньо, томаты, салат и чесночный соус'],
  ['Сырная', 'Курица, чеддер, томаты, салат и чесночный соус'],
  ['BBQ', 'Курица гриль, огурцы, томаты, салат и соус барбекю'],
  ['Овощная', 'Томаты, огурцы, сладкий перец, салат и чесночный соус']
];
const demo = 'Демо · заказ не отправляется';
const copyHint = 'Скопируй ссылку или отправь её другу';
let state, version = 0, messageTimer, keyboard = false;
function readState(){
  // #01 is the two-flag link shown in the film. New links also include a flavour.
  const value = new URL(location.href).searchParams.get('v');
  if (value !== null) return /^[1-5][01]{2}$/.test(value) ? value : '110';
  return /^#[01]{2}$/.test(location.hash) ? '1' + location.hash.slice(1) : '110';
}
function linkFor(code){
  const url = location.protocol==='file:' ? new URL('https://blanyk.github.io/vitok/') : new URL(location.pathname, location.origin);
  url.searchParams.set('v',code);
  return url.href;
}
function setState(code, write = true){
  if (dialog.open) dialog.close();
  clearTimeout(messageTimer);
  const old = state;
  state = code;
  version++;
  if (write) {
    try { history.replaceState(null,'',linkFor(state)) } catch { /* sharing uses the in-memory selection */ }
  }
  const i = Number(code[0])-1, onion = code[1]==='1', apart = code[2]==='1';
  const [name, recipe] = recipes[i];
  const options = (onion ? 'С луком' : 'Без лука') + ' · ' + (apart ? 'соус отдельно' : 'соус внутри');
  const summary = name + ' · ' + options;
  if (old) stage.classList.remove('enter');
  stage.dataset.taste = code[0];
  stage.classList.toggle('no-onion',!onion);
  stage.classList.toggle('separate',apart);
  choices[i].checked = true;
  wraps.forEach((img,j)=>img.classList.toggle('current',i===j));
  $('.number span:last-child').textContent = code[0];
  $('.recipe').textContent = recipe;
  $('#onion').setAttribute('aria-checked',String(onion));
  $('#apart').setAttribute('aria-checked',String(apart));
  $('output').textContent = options;
  $('output').setAttribute('aria-label',summary);
  stage.setAttribute('aria-label','Шаурма. '+summary);
  $('footer').textContent = demo;
  $('.summary').textContent = summary;
  field.value = linkFor(code);
  const tg = new URL('https://t.me/share/url');
  tg.searchParams.set('url',field.value);
  tg.searchParams.set('text','Мой «Виток» · '+summary);
  $('.tg').href = tg.href;
  $('.notice').textContent = copyHint;
  if (old && old[0]!==code[0] && !keyboard && !motion.matches) {
    const number = $('.number span:last-child');
    number.getAnimations().forEach(a=>a.cancel());
    number.animate([{opacity:.25,transform:'translateX(-6%)'},{opacity:1,transform:'none'}],
      {duration:250,easing:'cubic-bezier(.23,1,.32,1)'});
  }
}
function cycle(dir){
  setState(String((Number(state[0])-1+dir+5)%5+1)+state.slice(1));
}
document.body.classList.add('instant');
setState(readState(),false);
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if (!keyboard) document.body.classList.remove('instant');
}));
const startVersion = version;
wraps[Number(state[0])-1].decode().then(()=>{
  if (version === startVersion && !motion.matches && !keyboard) stage.classList.add('enter');
}).catch(()=>{});
stage.addEventListener('animationend',e=>{if(e.animationName==='coil') stage.classList.remove('enter')});
for (const name of ['popstate','hashchange','pageshow']) addEventListener(name,()=>{
  const code = readState();
  if (state !== code || !choices[+code[0]-1].checked) setState(code,false);
});
addEventListener('keydown',()=>{
  keyboard=true;
  document.body.classList.add('instant');
  stage.classList.remove('enter');
});
addEventListener('pointerdown',()=>{
  keyboard=false;
  document.body.classList.remove('instant');
},{passive:true});
choices.forEach(choice=>choice.addEventListener('change',()=>setState(choice.value+state.slice(1))));
$('#onion').onclick=()=>setState(state[0]+(state[1]==='1'?'0':'1')+state[2]);
$('#apart').onclick=()=>setState(state.slice(0,2)+(state[2]==='1'?'0':'1'));
$('.prev').onclick=()=>cycle(-1);
$('.next').onclick=()=>cycle(1);
let swipe;
stage.addEventListener('pointerdown',e=>{
  if (!e.isPrimary || e.button!==0 || e.target.closest('button')) {swipe=null;return}
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointercancel',()=>{swipe=null});
stage.addEventListener('pointerup',e=>{
  if (!swipe || e.pointerId!==swipe.id) return;
  const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y;
  swipe=null;
  if (Math.abs(dx)>40 && Math.abs(dx)>1.4*Math.abs(dy)) cycle(dx<0?1:-1);
});
function openShare(){
  $('.notice').textContent=copyHint;
  dialog.showModal();
}
$('#share').onclick=openShare;
$('.close').onclick=()=>dialog.close();
dialog.addEventListener('click',event=>{
  if (event.target!==dialog) return;
  const r=dialog.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
});
field.onclick=()=>field.select();
const native=$('.native');
native.hidden=typeof navigator.share!=='function';
native.onclick=async()=>{
  try{
    await navigator.share({title:'ВИТОК',text:'Мой «Виток» · '+$('.summary').textContent,url:field.value});
  }catch(error){
    if (error.name!=='AbortError') $('.notice').textContent='Не удалось открыть приложение. Скопируй ссылку.';
  }
};
async function copy(){
  const rev=version, inDialog=dialog.open;
  try{
    await navigator.clipboard.writeText(field.value);
    if(rev!==version || inDialog!==dialog.open)return;
    const target=inDialog?$('.notice'):$('footer');
    target.textContent='Ссылка на состав скопирована';
    clearTimeout(messageTimer);
    messageTimer=setTimeout(()=>{target.textContent=inDialog?copyHint:demo},2800);
  }catch{
    if(rev!==version || inDialog!==dialog.open)return;
    if(!inDialog) openShare();
    field.focus();field.select();
    $('.notice').textContent='Скопируй выделенную ссылку вручную';
  }
}
document.querySelectorAll('.copy').forEach(button=>button.onclick=copy);
