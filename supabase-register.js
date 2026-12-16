async function registrarResponsavel() {
  const nomeEl=document.getElementById('nome-responsavel');
  const emailEl=document.getElementById('email');
  const phoneEl=document.getElementById('telefone');
  const senhaEl=document.getElementById('senha');
  const confirmarEl=document.getElementById('confirmar-senha');
  const nome=nomeEl.value.trim().replace(/\s+/g,' ');
  const email=emailEl.value.trim().toLowerCase();
  const telefone=phoneEl.value.replace(/\D/g,'');
  const senha=senhaEl.value;
  const confirmar=confirmarEl.value;
  const msg=document.getElementById('mensagem-registo');
  const button=document.getElementById('btn-registar');
  msg.textContent='';
  const fail=(field,message)=>{
    field.classList.remove('campo-valido');field.classList.add('campo-invalido');
    field.dataset.vfTouched='1';
    let hint=field._vfHint;
    if(!hint){hint=document.createElement('small');hint.className='vf-field-hint';field.insertAdjacentElement('afterend',hint);field._vfHint=hint;}
    hint.textContent=message;hint.style.color='#dc3545';field.focus();msg.textContent=message;return false;
  };
  if(nome.split(/\s+/).filter(Boolean).length<2) return fail(nomeEl,'Introduza o nome completo com pelo menos dois nomes, por exemplo: Ana Maria.');
  if(nome.length<5) return fail(nomeEl,'O nome está incompleto. Introduza o nome e o apelido.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(emailEl,'Email inválido. Use o formato nome@exemplo.com.');
  if(!window.vfPhoneIsValid(telefone)) return fail(phoneEl,'Telefone inválido. Introduza 9 dígitos começados por 88, 86, 87, 82, 83, 85 ou 84.');
  if(senha.length<6) return fail(senhaEl,'A senha deve ter pelo menos 6 caracteres.');
  if(senha!==confirmar) return fail(confirmarEl,'As senhas não coincidem. Repita a senha.');
  button.disabled=true;button.textContent='A CRIAR CONTA...';
  try {
    await window.vfReady;
    if(!window.vf) throw new Error('O serviço de registo não carregou. Actualize a página e tente novamente.');
    const {data,error}=await window.vf.client.auth.signUp({email,password:senha,options:{data:{full_name:nome,phone:telefone}}});
    if(error) {
      if(/already registered|user already exists|email address.*already/i.test(error.message||'')) {
        emailEl.classList.remove('campo-valido');
        emailEl.classList.add('campo-invalido');
        msg.textContent='Este email já está associado a uma conta. Não é permitido criar outra conta com o mesmo email. Vá ao login para entrar ou recupere a senha.';
        emailEl.focus();
        return;
      }
      if(/duplicate key|unique constraint|already exists/i.test(error.message||'')) {
        phoneEl.classList.remove('campo-valido');
        phoneEl.classList.add('campo-invalido');
        msg.textContent='Este telefone já está associado a outra conta. Utilize um número diferente.';
        phoneEl.focus();
        return;
      }
      throw error;
    }
    if(data?.user) {
      msg.textContent=data.session?'Conta criada. A abrir o registo da criança...':'Conta criada. Confirme o email, se o Supabase exigir confirmação. A seguir, entre para continuar.';
      location.replace(data.session?'adicionar-crianca.html':'login.html?conta=criada');
      return;
    }
    throw new Error('O serviço não confirmou a criação da conta. Tente novamente.');
  } catch(e) {
    console.error('Erro no registo VidaFonte:',e);
    msg.textContent=e.message||'Não foi possível criar a conta. Verifique os dados e tente novamente.';
  } finally {
    button.disabled=false;button.textContent='CRIAR CONTA';
  }
}
