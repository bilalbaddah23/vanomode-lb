'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const shop=JSON.parse($('#data')?.textContent||'null');
const key='webbloom:'+shop?.handle;
let state={bag:[],saved:[]},timer;
try {state=JSON.parse(localStorage.getItem(key))||state} catch {}
function toast(msg){
 clearTimeout(timer);$('#notice').textContent=msg;$('#notice').classList.add('on');
 timer=setTimeout(()=>$('#notice').classList.remove('on'),2500);
}
function sync(write=false){
 if(!shop)return;
 if(write)try{localStorage.setItem(key,JSON.stringify(state))}catch{toast('Storage unavailable. Enable local storage to keep your bag.')}
 $('[data-count]').textContent=state.bag.reduce((sum,x)=>sum+x.qty,0);
 all('[data-save]').forEach(b=>b.setAttribute('aria-pressed',state.saved.includes(b.dataset.save)));
 if($('#saved')){
  all('.card').forEach(c=>c.hidden=!state.saved.includes(c.dataset.id));
  $('#empty').hidden=!!state.saved.length;
 }
}
sync();
window.addEventListener('pageshow',e=>{if(e.persisted&&shop){try{state=JSON.parse(localStorage.getItem(key))||state}catch{}sync();if($('#basket'))renderBag()}});
$('[data-menu]')?.addEventListener('click',function(){
 this.setAttribute('aria-expanded',$('header').classList.toggle('open'));
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('header.open'))$('[data-menu]').click()});
all('[data-save]').forEach(b=>b.onclick=()=>{
 const id=b.dataset.save,had=state.saved.includes(id);
 state.saved=had?state.saved.filter(i=>i!==id):[...state.saved,id];
 toast(had?'Removed from saved':'Saved on this device');sync(true);
});
let slide=0;
all('[data-slide]').forEach(b=>b.onclick=()=>{
 slide=(slide+3+Number(b.dataset.slide))%3;
 ['.feature','.inset'].forEach((s,i)=>{
 const a=$(s),p=shop.items[(slide+i)%3],img=a.querySelector('img');
 img.src=p.img;img.alt=p.name;a.href=p.id+'.html';
 if(!i)a.querySelector('span').firstChild.textContent=p.name+' ';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.4,transform:'scale(1.04)'},{opacity:1,transform:'scale(1)'}],{duration:440});
 });$('#number').textContent='0'+(slide+1)+' / 03';
});
if($('.filters')){
 const list=all('article'),search=$('#find'),order=$('#order');
 let category='';
 function apply(){
  let q=search?.value.trim().toLowerCase()||'';
  const visible=list.filter(c=>{
   c.hidden=(!!category&&c.dataset.cat!==category)||!c.innerText.toLowerCase().includes(q);
   return !c.hidden;
  });
  if(search){
   let sorted=[...list];
   if(order.value)sorted.sort((a,b)=>(order.value==='az'?1:-1)*a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent));
   $('.grid').append(...sorted);
   $('#results').textContent=visible.length?visible.length+' item'+(visible.length===1?'':'s'):'No matching pieces. Try another search.';
   $('#clear').hidden=!!visible.length;
  }
  all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===category));
 }
 all('[data-filter]').forEach(b=>b.onclick=()=>{category=b.dataset.filter;apply()});
 if(search){
  if(location.search==='?search')search.focus();
  search.oninput=order.onchange=apply;
  $('#clear').onclick=()=>{search.value='';category='';apply()};
 }
 apply();
}
if($('#product')){
 $('.big').onclick=()=>$('dialog').showModal();
 $('dialog').onclick=()=>$('dialog').close();
 $('#product').onsubmit=e=>{
  e.preventDefault();const form=e.currentTarget;
  const id=form.dataset.key,size=form.elements.size.value.trim(),qty=Number(form.elements.qty.value);
  const old=state.bag.find(x=>x.id===id&&x.size===size);
  if(old&&old.qty+qty>99)return toast('Please request up to 99 per option.');
  if(old)old.qty+=qty;else state.bag.push({id,size,qty});
  sync(true);location.href='bag.html';
 };
}
function renderBag(){
 const box=$('#lines');box.replaceChildren();
 $('#empty').hidden=!!state.bag.length;$('#basket').hidden=!state.bag.length;
 state.bag.forEach((item,i)=>{
  const p=shop.items.find(x=>x.id===item.id);
  const row=document.createElement('div');row.className='line';
  row.innerHTML='<a href="'+p.id+'.html"><img alt="" src="'+p.img+'"></a><div><a href="'+p.id+'.html">'+p.name+'</a><p></p><button aria-label="Decrease quantity">−</button><span>'+item.qty+'</span><button aria-label="Increase quantity">+</button></div><button>Remove</button>';
  row.querySelector('p').textContent=item.size||'Ask about options';
  row.querySelectorAll('button').forEach((b,j)=>{
   b.disabled=(j===0&&item.qty===1)||(j===1&&item.qty===99);
   b.onclick=()=>{if(j===2)state.bag.splice(i,1);else item.qty+=j===0?-1:1;sync(true);renderBag()};
  });
  box.append(row);
 });
 message();
}
function message(){
 const msg=['Hi '+shop.brand+'! Could you confirm price and availability for these items?',...state.bag.map(x=>{
 const p=shop.items.find(i=>i.id===x.id);
 return x.qty+' × '+p.name+(x.size?' ('+x.size+')':'')+'\n'+p.post;
 }),$('#notes').value.trim()].filter(Boolean).join('\n\n');
 $('textarea').value=msg;
 if(shop.wa!=='-')$('aside a[href*="wa.me"]').href='https://wa.me/'+shop.wa+'?text='+encodeURIComponent(msg);
}
if($('#basket')){
 renderBag();$('#notes').oninput=message;
 $('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('textarea').value);toast('Copied. Paste your request in the shop chat.')}catch{$('textarea').select();toast('Message selected. Use Copy on your device.')}};
}
