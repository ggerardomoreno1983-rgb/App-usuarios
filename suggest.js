// Recuerda lo escrito en reportes y órdenes guardados, y lo sugiere al tocar la casilla.
(function(){
const KEY='vergerMemory';
const GROUPS={orchard:['orchard'],operator:['operator'],author:['author'],tractor:['tractor'],sprinkler:['sprinkler'],product:['p1','p2','p3','p4','p5','name0','name1','name2','name3','name4'],block:['block'],water:['water'],calibration:['calibration'],equipment:['equipment']};
const groupOf=id=>{const k=id.replace(/^or-/,'');return Object.keys(GROUPS).find(g=>GROUPS[g].includes(k))};
let memory=null;
try{memory=JSON.parse(localStorage.getItem(KEY))}catch(e){}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(memory))}catch(e){}};
function add(group,value){const v=String(value||'').trim();if(!v)return;memory[group]=[v,...(memory[group]||[]).filter(x=>x.toLowerCase()!==v.toLowerCase())].slice(0,50)}
function remember(o){
  Object.entries(GROUPS).forEach(([g,keys])=>keys.forEach(k=>add(g,o[k])));
  (o.products||[]).forEach(p=>add('product',p.name));persist();
}
window.rememberValues=remember;
// La primera vez aprende de lo que ya estaba guardado.
if(!memory){memory={};let orders=[];try{orders=JSON.parse(localStorage.getItem('vergerOrders')||'[]')}catch(e){}[...allReports(),...orders].reverse().forEach(remember);persist()}
const save=window.saveReport;window.saveReport=function(){save();if($('operator').value.trim())remember(values())};

const box=document.createElement('span');box.className='no-print';box.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:4px';
function show(input){
  const group=groupOf(input.id);box.innerHTML='';if(!group){box.remove();return}
  const typed=input.value.trim().toLowerCase();
  (memory[group]||[]).filter(v=>v.toLowerCase().includes(typed)&&v.toLowerCase()!==typed).slice(0,6).forEach(v=>{
    const chip=document.createElement('span');chip.style.cssText='display:inline-flex;max-width:100%;background:#e5ece7;border-radius:18px;overflow:hidden';
    const make=(text,fn)=>{const b=document.createElement('button');b.type='button';b.tabIndex=-1;b.textContent=text;b.style.cssText='border:0;background:none;color:#183b2b;padding:9px 12px;min-height:40px;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';b.onpointerdown=e=>e.preventDefault();b.onclick=e=>{e.preventDefault();fn()};chip.appendChild(b);return b};
    make(v,()=>{input.value=v;box.remove()});
    const x=make('×',()=>{if(confirm((appLanguage==='es'?'¿Olvidar “':'Forget “')+v+(appLanguage==='es'?'”?':'”?'))){memory[group]=memory[group].filter(y=>y!==v);persist();show(input)}});
    x.style.flex='none';x.setAttribute('aria-label',(appLanguage==='es'?'Olvidar ':'Forget ')+v);
    box.appendChild(chip);
  });
  if(!box.children.length){box.remove();return}
  const table=input.closest('.table-scroll');
  if(table)table.after(box);else input.after(box);
}
document.addEventListener('focusin',e=>{if(e.target.matches('input,textarea'))show(e.target)});
document.addEventListener('input',e=>{if(e.target.matches('input,textarea'))show(e.target)});
document.addEventListener('focusout',()=>setTimeout(()=>{const a=document.activeElement;if(!a||!a.matches('input,textarea'))box.remove()},250));
document.querySelectorAll('input,textarea').forEach(i=>i.setAttribute('autocomplete','off'));
})();
