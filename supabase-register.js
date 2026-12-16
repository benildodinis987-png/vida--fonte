async function registrarResponsavel() {
  const nome = document.getElementById('nome-responsavel').value.trim();
  const email = document.getElementById('email').value.trim();
  const telefone = document.getElementById('telefone').value.trim();
  const senha = document.getElementById('senha').value;
  const confirmar = document.getElementById('confirmar-senha').value;
  const msg = document.getElementById('mensagem-registo');
  if (window.vfValidateAll && !window.vfValidateAll(document)) return;
  if (!nome || !email || senha.length < 6 || senha !== confirmar) {
    msg.textContent = 'Preencha os campos e confirme uma senha com pelo menos 6 caracteres.';
    return;
  }
  try {
    await window.vfReady;
    if (!window.vf) throw new Error('O sistema de registo não foi carregado. Actualize a página e tente novamente.');
    const { data, error } = await window.vf.client.auth.signUp({
      email, password: senha,
      options: { data: { full_name: nome, phone: telefone } }
    });
    if (error) throw error;
    if (data.session) location.href = 'adicionar-crianca.html';
    else msg.textContent = 'Conta criada. Confirme o seu email e depois entre para registar a criança.';
  } catch (e) {
    console.error(e); msg.textContent = e.message || 'Não foi possível criar a conta.'; if(window.vfSetFieldError){const target=/email/i.test(e.message||'')?document.getElementById('email'):/password|senha/i.test(e.message||'')?document.getElementById('senha'):document.getElementById('nome-responsavel');window.vfSetFieldError(target,e.message||'Verifique este campo.');}
  }
}
