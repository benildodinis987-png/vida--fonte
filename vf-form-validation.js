/* Validação visual comum VidaFonte */
(()=>{
 const css=`
 .vf-field-error{display:block!important;color:#b42318!important;font-size:12px!important;line-height:1.4;margin:5px 0 9px;font-weight:600}
 .vf-field-valid{display:block!important;color:#16834a!important;font-size:12px!important;line-height:1.4;margin:5px 0 9px}
 input.vf-invalid,select.vf-invalid,textarea.vf-invalid{border:2px solid #dc2626!important;background:#fff7f7!important;outline:0!important}
 input.vf-valid,select.vf-valid,textarea.vf-valid{border:2px solid #16a34a!important;background:#f5fff7!important;outline:0!important}
 `;
 const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
 const ignored=e=>!e||e.disabled||e.type==='hidden'||['submit','button','reset','image'].includes(e.type)||e.closest('[hidden]');
 const digits=s=>String(s||'').replace(/\D/g,'');
 function messageFor(e){
  const v=(e.value||'').trim(), label=e.labels?.[0]?.textContent?.trim()||e.getAttribute('aria-label')||e.placeholder||'Este campo';
  if(e.required&&!v&&e.type!=='checkbox'&&e.type!=='radio')return label+' é obrigatório.';
  if(e.required&&(e.type==='checkbox'||e.type==='radio')){if(e.type==='checkbox'&&!e.checked)return 'É necessário confirmar esta opção.';if(e.type==='radio'&&!document.querySelector('input[name="'+CSS.escape(e.name)+'"]:checked'))return 'Seleccione uma opção.';}
  if(!v)return '';
  if(e.type==='email'&&!e.validity.valid)return 'Introduza um endereço de email válido.';
  if(e.type==='tel'||/(telefone|contacto|contato|phone|whatsapp)/i.test((e.id||'')+' '+(e.name||''))){
   const d=digits(v),local=d.startsWith('258')&&d.length===12?d.slice(3):d;
   if(local.length!==9)return 'O contacto moçambicano deve ter exactamente 9 dígitos (ex.: 84xxxxxxx).';
  }
  if(/confirmar.*senha|confirm.*password/i.test(e.id||'')&&v!==document.querySelector('#senha, #nova-senha')?.value)return 'As senhas não coincidem.';
  if(e.type==='date'&&v&&new Date(v+'T00:00:00')>new Date(new Date().toDateString()))return 'A data não pode estar no futuro.';
  if(e.type==='number'&&!e.validity.valid){
   if(e.validity.rangeUnderflow)return 'O valor mínimo permitido é '+e.min+'.';
   if(e.validity.rangeOverflow)return 'O valor máximo permitido é '+e.max+'.';
   if(e.validity.stepMismatch)return 'Use um valor com o intervalo indicado.';
   return 'Introduza um número válido.';
  }
  if(e.minLength>0&&v.length<e.minLength)return 'Introduza pelo menos '+e.minLength+' caracteres.';
  if(e.maxLength>0&&v.length>e.maxLength)return 'Use no máximo '+e.maxLength+' caracteres.';
  if(e.validity.patternMismatch)return e.dataset.error||'O formato introduzido não é válido.';
  return '';
 }
 function validate(e,showValid=true){
  if(ignored(e))return true;
  const error=messageFor(e);
  e.classList.toggle('vf-invalid',!!error);e.classList.toggle('vf-valid',!error&&!!(e.value||e.checked));
  e.setAttribute('aria-invalid',String(!!error));
  let note=e.parentElement?.querySelector(':scope > .vf-validation-message');
  if(!note){note=document.createElement('small');note.className='vf-validation-message';e.insertAdjacentElement('afterend',note);}
  note.className='vf-validation-message '+(error?'vf-field-error':'vf-field-valid');
  note.textContent=error||((e.value||e.checked)&&showValid?'Dados válidos.':'');
  if(!note.textContent)note.remove();
  return !error;
 }
 function fields(root=document){return [...root.querySelectorAll('input,select,textarea')].filter(e=>!ignored(e));}
 window.vfValidateField=validate;
 window.vfSetFieldError=(e,msg)=>{if(!e)return; e.classList.add('vf-invalid');e.classList.remove('vf-valid');e.setAttribute('aria-invalid','true');let n=e.parentElement?.querySelector(':scope > .vf-validation-message');if(!n){n=document.createElement('small');n.className='vf-validation-message';e.insertAdjacentElement('afterend',n);}n.className='vf-validation-message vf-field-error';n.textContent=msg;};
 window.vfValidateAll=(root=document)=>{let ok=true;fields(root).forEach(e=>{if(!validate(e))ok=false;});const first=root.querySelector('.vf-invalid');if(first)first.focus();return ok;};
 document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea')&&!ignored(e.target))validate(e,false);});
 document.addEventListener('input',e=>{if(e.target.matches('input,textarea'))validate(e,true);});
 document.addEventListener('change',e=>{if(e.target.matches('input,select,textarea'))validate(e,true);});
 document.addEventListener('focusout',e=>{if(e.target.matches('input,select,textarea'))validate(e,true);});
 document.addEventListener('submit',e=>{if(!window.vfValidateAll(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(['btn-login','btn-registar','guardar-crianca','save-measurement','btn-recuperar','btn-guardar-senha'].includes(b.id)){
   const root=b.closest('form')||document;
   if(!window.vfValidateAll(root)){e.preventDefault();e.stopImmediatePropagation();}
  }
 },true);
})();