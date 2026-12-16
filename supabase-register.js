async function registrarResponsavel() {
  const nomeEl=document.getElementById('nome-responsavel'), emailEl=document.getElementById('email'), phoneEl=document.getElementById('telefone');
  const nome=nomeEl.value.trim(), email=emailEl.value.trim().toLowerCase(), telefone=phoneEl.value.replace(/\\D/g,''), senha=document.getElementById('senha').value, confirmar=document.getElementById('confirmar-senha').value;
  const msg=document.getElementById('mensagem-registo');
  msg.textContent='';
  const fail=(field,message)=>{field.classList.remove('campo-valido');field.classList.add('campo-invalido');field.dataset.vfTouched='1';let hint=field._vfHint;if(!hint){hint=document.createElement('small');hint.className='vf-field-hint';field.insertAdjacentElement('afterend',hint);field._vfHint=hint;}hint.textContent=message;hint.style.color='#dc3545';field.focus();msg.textContent=message;return false;};
  if(!nome) return fail(nomeEl,'Introduza o nome completo do encarregado.');
  if(nome.split(/\\s+/).filter(Boolean).length<2) return fail(nomeEl,'Introduza pelo menos dois nomes, por exemplo: Ana Maria.');
  if(nome.length<5) return fail(nomeEl,'O nome parece incompleto. Introduza pelo menos 5 caracteres.');
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return fail(emailEl,'Email inválido. Corrija para o formato nome@exemplo.com.');
  if(!window.vfPhoneIsValid(telefone)) return fail(phoneEl,'Telefone inválido. Use 9 dígitos e um dos prefixos: 88, 86, 87, 82, 83, 85 ou 84.');
  if(senha.length<6) return fail(document.getElementById('senha'),'A senha deve ter pelo menos 6 caracteres.');
  if(senha!==confirmar) return fail(document.getElementById('confirmar-senha'),'As senhas não coincidem. Repita a senha criada.');
  try {
    await window.vfReady;
    if(!window.vf) throw new Error('O serviço de registo não carregou. Verifique a internet e actualize a página.');
    const {data: existingPhone,error: phoneError}=await window.vf.client.from('profiles').select('id').eq('phone',telefone).limit(1);
    if(phoneError) throw new Error('Não foi possível verificar se o telefone já está registado. Tente novamente; se persistir, será necessário activar a consulta de duplicados na base de dados.');
    if(existingPhone?.length) return fail(phoneEl,'Este número já está associado a uma conta. Use outro número de telefone.');
    const {data: existingName,error: nameError}=await window.vf.client.from('profiles').select('id').ilike('full_name',nome).limit(1);
    if(nameError) throw new Error('Não foi possível verificar se o nome já existe. Tente novamente.');
    if(existingName?.length) return fail(nomeEl,'Já existe uma conta com este nome completo. Confirme se escreveu correctamente ou contacte o suporte se for realmente o seu nome.');
    const {data,error}=await window.vf.client.auth.signUp({email,password:senha,options:{data:{full_name:nome,phone:telefone}}});
    if(error) {
      if(/already registered|user already exists/i.test(error.message||'')) return fail(emailEl,'Este email já está registado. Entre na sua conta ou recupere a senha.');
      throw error;
    }
    location.href=data.session?'adicionar-crianca.html':'login.html?conta=criada';
  } catch(e) {
    console.error(e);
    msg.textContent=e.message||'Não foi possível criar a conta. Verifique os dados e tente novamente.';
  }
}