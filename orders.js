// Usuarios y órdenes sin conexión. Las órdenes pasan de un teléfono a otro en un archivo .vto.
(function(){
const KEY='vergerTeam', VARS=['PAU','JERSEY','LOBO','MC','SP','CORT','EMP','SUN','GALA','ALL'];
const FIELDS=[['orchard','Huerta','Orchard'],['date','Fecha de aplicación','Application date','date'],['author','Elaboró la orden','Order prepared by'],['block','Bloque a tratar','Block to treat'],['tractor','Tractor','Tractor'],['sprinkler','Modelo de aspersor','Sprayer model'],['calibration','Calibración y chorros','Calibration and nozzles','area'],['water','Fuente de agua','Water source'],['notes','Instrucciones','Instructions','area']];
const t=(es,en)=>appLanguage==='es'?es:en;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let team={master:null,users:[],orders:[]};
try{team=JSON.parse(localStorage.getItem(KEY))||team}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(team));return true}catch(e){alert(t('No se pudo guardar.','Could not save.'));return false}};
let session=null;try{session=sessionStorage.getItem('vergerSession')}catch(e){}
const setSession=v=>{session=v;try{v?sessionStorage.setItem('vergerSession',v):sessionStorage.removeItem('vergerSession')}catch(e){}};
const isMaster=()=>!!team.master&&session===team.master.id;
const current=()=>isMaster()?team.master:team.users.find(u=>u.id===session);
const nameOf=id=>(team.users.find(u=>u.id===id)||{}).name||'';
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function hash(pin,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},k,256))}
const validPin=p=>/^\d{4,8}$/.test(p)||(alert(t('El PIN debe tener de 4 a 8 números.','The PIN must be 4 to 8 digits.')),false);

let view={name:'list'};
const panel=document.createElement('section');panel.id='ordersPanel';panel.className='panel hidden no-print';
document.querySelector('main').insertBefore(panel,$('paper'));
const navBtn=document.createElement('button');navBtn.id='ordersBtn';navBtn.onclick=()=>show({name:'list'});
document.querySelector('nav').insertBefore(navBtn,$('langToggle'));
const file=document.createElement('input');file.type='file';file.id='teamFile';file.className='hidden';document.querySelector('nav').appendChild(file);

function show(v){view=v;$('formPanel').classList.add('hidden');$('savedPanel').classList.add('hidden');panel.classList.remove('hidden');render();window.scrollTo(0,0)}
function button(label,fn,secondary){const b=document.createElement('button');b.type='button';b.textContent=label;if(secondary)b.className='secondary';b.onclick=fn;return b}
function bar(...buttons){const d=document.createElement('div');d.className='actions';d.append(...buttons);panel.appendChild(d)}
const back=()=>button(t('Volver','Back'),()=>show({name:'list'}),true);
function row(title,sub,...buttons){const d=document.createElement('div');d.className='report';d.innerHTML='<div><strong>'+esc(title)+'</strong><small>'+esc(sub)+'</small></div>';const a=document.createElement('div');a.className='report-actions';a.append(...buttons);d.appendChild(a);panel.appendChild(d)}
const field=(id,label,type,extra)=>'<label class="field">'+label+'<input id="'+id+'" type="'+(type||'text')+'" '+(extra||'')+'></label>';
const pinField=(id,label)=>field(id,label,'password','inputmode="numeric" maxlength="8" autocomplete="off"');
const receiveButton=()=>button(t('Abrir archivo del maestro','Open file from master'),()=>file.click(),true);

// Archivo para un usuario: su acceso y todas sus órdenes vigentes.
async function sendTo(u){
 const data={app:'Verger Thompson',type:'team',version:1,issuedAt:Date.now(),masterId:team.master.id,user:u,orders:team.orders.filter(o=>o.userId===u.id)};
 const f=new File([JSON.stringify(data)],'Ordenes-'+u.name.replace(/[^a-z0-9_-]/gi,'_')+'.vto',{type:'application/octet-stream'});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
 const url=URL.createObjectURL(f),a=document.createElement('a');a.href=url;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 alert(t('Se descargó ','Downloaded ')+f.name+'.');
}
const str=v=>String(v??'');
function clean(d,userId){const o={id:str(d.id),userId};FIELDS.forEach(([k])=>o[k]=str(d[k]));o.variety=(Array.isArray(d.variety)?d.variety:[]).filter(v=>VARS.includes(v));o.products=[0,1,2,3,4].map(i=>{const p=(d.products||[])[i]||{};return{name:str(p.name),mix:str(p.mix),qty:str(p.qty)}});return o}
function receive(text){
 let d;try{d=JSON.parse(text);if(d.type!=='team'||!d.masterId||!d.user.id||!d.user.name||!d.user.hash||!d.user.salt||!Array.isArray(d.orders))throw 0}catch(e){alert(t('Este archivo no es de órdenes de Verger Thompson.','This is not a Verger Thompson orders file.'));return}
 if(team.master){alert(t('Este es el teléfono del maestro; no necesita abrir este archivo.','This is the master phone; it does not need to open this file.'));return}
 const old=team.users.find(u=>u.id===d.user.id);
 if(team.masterId&&team.masterId!==d.masterId){alert(t('Este archivo es de otro maestro.','This file comes from a different master.'));return}
 if(old&&old.issuedAt>d.issuedAt){alert(t('Este archivo es más antiguo que el que ya tienes.','This file is older than the one you already have.'));return}
 const user={id:str(d.user.id),name:str(d.user.name),salt:str(d.user.salt),hash:str(d.user.hash),issuedAt:Number(d.issuedAt)||0};
 team.masterId=str(d.masterId);team.users=[...team.users.filter(u=>u.id!==user.id),user];
 team.orders=[...d.orders.map(o=>clean(o,user.id)),...team.orders.filter(o=>o.userId!==user.id)];
 if(store()){setSession(null);show({name:'list'});alert(t('Archivo recibido. Entra con tu PIN.','File received. Sign in with your PIN.'))}
}
file.onchange=()=>{const f=file.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{receive(r.result);file.value=''};r.readAsText(f)};

function render(){
 navBtn.textContent=t('Órdenes','Orders');
 if(!current()){
  const people=[...(team.master?[team.master]:[]),...team.users];
  if(!people.length){
   panel.innerHTML='<h2>'+t('Configurar este teléfono','Set up this phone')+'</h2><p class="muted">'+t('Trabajador: abre el archivo que te envió el maestro. Maestro: crea tu acceso.','Worker: open the file the master sent you. Master: create your access.')+'</p>';
   bar(receiveButton());
   panel.insertAdjacentHTML('beforeend','<div class="grid" style="margin-top:18px">'+field('m-name',t('Nombre del maestro','Master name'))+pinField('m-pin',t('PIN (4 a 8 números)','PIN (4 to 8 digits)'))+'</div>');
   bar(button(t('Crear usuario maestro','Create master user'),async()=>{const name=$('m-name').value.trim(),pin=$('m-pin').value;if(!name){$('m-name').focus();return}if(!validPin(pin))return;const salt=newId();team.master={id:newId(),name,salt,hash:await hash(pin,salt)};if(store()){setSession(team.master.id);show({name:'list'})}}));return;
  }
  panel.innerHTML='<h2>'+t('Entrar','Sign in')+'</h2><div class="grid"><label class="field">'+t('Usuario','User')+'<select id="login-user">'+people.map(u=>'<option value="'+esc(u.id)+'">'+esc(u.name)+'</option>').join('')+'</select></label>'+pinField('login-pin','PIN')+'</div>';
  bar(button(t('Entrar','Sign in'),async()=>{const u=people.find(x=>x.id===$('login-user').value);if(await hash($('login-pin').value,u.salt)!==u.hash){alert(t('PIN incorrecto.','Wrong PIN.'));return}setSession(u.id);show({name:'list'})}),...(team.master?[]:[receiveButton()]));return;
 }
 if(view.name==='users'&&isMaster()){
  const editing=view.user;
  panel.innerHTML='<h2>'+t('Usuarios','Users')+'</h2><div class="grid">'+field('new-name',t('Nombre','Name'),'text','value="'+esc(editing&&editing.name)+'"')+pinField('new-pin',editing?t('PIN nuevo','New PIN'):t('PIN (4 a 8 números)','PIN (4 to 8 digits)'))+'</div>';
  bar(button(editing?t('Guardar cambios','Save changes'):t('Dar de alta','Add user'),async()=>{const name=$('new-name').value.trim(),pin=$('new-pin').value;if(!name){$('new-name').focus();return}if(!validPin(pin))return;const salt=newId(),u={id:editing?editing.id:newId(),name,salt,hash:await hash(pin,salt)};const i=team.users.findIndex(x=>x.id===u.id);if(i<0)team.users.push(u);else team.users[i]=u;if(store())show({name:'users'})}),back());
  team.users.forEach(u=>row(u.name,team.orders.filter(o=>o.userId===u.id).length+t(' órdenes',' orders'),button(t('Enviar','Send'),()=>sendTo(u)),button(t('Editar','Edit'),()=>show({name:'users',user:u})),button(t('Borrar','Delete'),()=>{if(!confirm(t('¿Borrar este usuario y sus órdenes?','Delete this user and their orders?')))return;team.users=team.users.filter(x=>x.id!==u.id);team.orders=team.orders.filter(o=>o.userId!==u.id);store();show({name:'users'})})));
 }else if(view.name==='edit'&&isMaster()){
  const o=view.order;
  panel.innerHTML='<h2>'+t('Elaborar orden','Create order')+'</h2><label class="field">'+t('Para el usuario','For user')+'<select id="or-user"><option value="">—</option>'+team.users.map(u=>'<option value="'+esc(u.id)+'"'+(u.id===o.userId?' selected':'')+'>'+esc(u.name)+'</option>').join('')+'</select></label><div class="grid" style="margin-top:10px">'+FIELDS.map(([k,es,en,type])=>'<label class="field'+(type==='area'?' full':'')+'">'+t(es,en)+(type==='area'?'<textarea id="or-'+k+'">'+esc(o[k])+'</textarea>':'<input id="or-'+k+'" type="'+(type||'text')+'" value="'+esc(o[k])+'">')+'</label>').join('')+'</div><div class="field" style="margin-top:12px">'+t('Variedades','Varieties')+'<div class="checks">'+VARS.map(v=>'<label><input type="checkbox" name="or-variety" value="'+v+'"'+((o.variety||[]).includes(v)?' checked':'')+'> '+v+'</label>').join('')+'</div></div>'+[0,1,2,3,4].map(i=>{const p=(o.products||[])[i]||{};return '<h2 style="margin:16px 0 8px">'+t('Producto ','Product ')+(i+1)+'</h2><div class="grid">'+[['name','Nombre','Name'],['mix','Mezcla en tanque','Tank mix'],['qty','Cantidad por hectárea','Quantity per hectare']].map(([k,es,en])=>'<label class="field">'+t(es,en)+'<input id="or-'+k+i+'" value="'+esc(p[k])+'"></label>').join('')+'</div>'}).join('');
  bar(button(t('Guardar orden','Save order'),()=>{const n={id:o.id,userId:$('or-user').value};FIELDS.forEach(([k])=>n[k]=$('or-'+k).value.trim());if(!n.userId||!n.orchard){alert(t('Elige el usuario y escribe la huerta.','Choose the user and enter the orchard.'));return}n.variety=[...document.querySelectorAll('input[name="or-variety"]:checked')].map(x=>x.value);n.products=[0,1,2,3,4].map(i=>({name:$('or-name'+i).value.trim(),mix:$('or-mix'+i).value.trim(),qty:$('or-qty'+i).value.trim()}));window.rememberValues?.(n);team.orders=[n,...team.orders.filter(x=>x.id!==n.id)];if(store())show({name:'detail',order:n})}),back());
 }else if(view.name==='detail'){
  const o={...view.order,operator:nameOf(view.order.userId)},lines=[[t('Para','For'),o.operator]];
  FIELDS.forEach(([k,es,en])=>{if(o[k])lines.push([t(es,en),o[k]])});
  if(o.variety.length)lines.push([t('Variedades','Varieties'),o.variety.join(', ')]);
  o.products.forEach((p,i)=>{if(p.name||p.mix||p.qty)lines.push([t('Producto ','Product ')+(i+1),[p.name,p.mix&&t('mezcla en tanque: ','tank mix: ')+p.mix,p.qty&&t('por hectárea: ','per hectare: ')+p.qty].filter(Boolean).join(' · ')])});
  panel.innerHTML='<h2>'+t('Orden de fumigación','Spray order')+'</h2>'+lines.map(([a,b])=>'<p style="margin:0 0 10px;white-space:pre-wrap"><b>'+esc(a)+':</b> '+esc(b)+'</p>').join('');
  bar(button(t('Crear reporte con esta orden','Start report from this order'),()=>toReport(o)));
  if(isMaster())bar(button(t('Enviar al usuario','Send to user'),()=>sendTo(team.users.find(u=>u.id===o.userId))),button(t('Editar','Edit'),()=>show({name:'edit',order:view.order}),true),button(t('Borrar','Delete'),()=>{if(confirm(t('¿Borrar esta orden?','Delete this order?'))){team.orders=team.orders.filter(x=>x.id!==o.id);store();show({name:'list'})}},true));
  bar(back());
 }else{
  view={name:'list'};
  panel.innerHTML='<h2>'+t('Órdenes de fumigación','Spray orders')+'</h2><p class="muted">'+esc(current().name)+'</p>';
  const top=isMaster()?[button(t('＋ Elaborar orden','＋ Create order'),()=>show({name:'edit',order:{id:newId(),date:today(),author:team.master.name}})),button(t('Usuarios','Users'),()=>show({name:'users'}),true)]:[receiveButton()];
  bar(...top,button(t('Cerrar sesión','Sign out'),()=>{setSession(null);show({name:'list'})},true));
  const list=team.orders.filter(o=>isMaster()||o.userId===session);
  if(!list.length)panel.insertAdjacentHTML('beforeend','<p class="muted">'+t('Todavía no hay órdenes.','There are no orders yet.')+'</p>');
  list.forEach(o=>row(o.orchard,o.date+(isMaster()?' · '+nameOf(o.userId):''),button(t('Abrir','Open'),()=>show({name:'detail',order:o}))));
 }
}
function toReport(o){
 newReport();
 const set=(id,v)=>$(id).value=v||'';
 ['orchard','operator','block','tractor','sprinkler','calibration','water'].forEach(k=>set(k,o[k]));
 (o.products||[]).forEach((p,i)=>{set('p'+(i+1),p.name);set('mix'+(i+1),p.mix);set('qty'+(i+1),p.qty)});
 document.querySelectorAll('input[name="variety"]').forEach(x=>x.checked=(o.variety||[]).includes(x.value));
}
const wrap=(name,after)=>{const f=window[name];window[name]=function(...a){const r=f.apply(this,a);after();return r}};
['newReport','showForm','showSaved'].forEach(n=>wrap(n,()=>panel.classList.add('hidden')));
wrap('applyLanguage',()=>{if(view.name==='edit'||view.name==='users')navBtn.textContent=t('Órdenes','Orders');else render()});
render();
})();
