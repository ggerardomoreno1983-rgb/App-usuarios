// Los reportes se comparten como archivo .rpt.
(function(){
const t=(es,en)=>appLanguage==='es'?es:en;
async function sendRpt(){
  if(!$('operator').value.trim()){$('operator').focus();alert(t('Escribe el nombre del operador.','Enter the operator name.'));return}
  const o=values();currentId=o.id;
  const file=new File([JSON.stringify({app:'Verger Thompson',type:'report',version:1,report:o})],safeFilename(o)+'.rpt',{type:'application/octet-stream'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  }
  const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  alert(t('Se descargó '+file.name+'. Adjúntalo como documento en WhatsApp o en tu correo.','Downloaded '+file.name+'. Attach it as a document in WhatsApp or email.'));
}
window.shareReport=sendRpt;

})();
