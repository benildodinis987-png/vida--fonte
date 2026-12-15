async function registrarResponsavel() {
  const nome = document.getElementById('nome-responsavel').value.trim();
  const email = document.getElementById('email').value.trim();
  const telefone = document.getElementById('telefone').value.trim();
  const senha = document.getElementById('senha').value;
  const confirmar = document.getElementById('confirmar-senha').value;
  const msg = document.getElementById('mensagem-registo');
  if (!nome || !email || senha.length < 8 || senha !== confirmar) {
    msg.textContent = 'Preencha os campos e confirme uma senha com pelo menos 8 caracteres.';
    return;
  }
  try {
    await window.vfReady;
    const { data, error } = await vf.client.auth.signUp({
      email, password: senha,
      options: { data: { full_name: nome, phone: telefone } }
    });
    if (error) throw error;
    if (data.session) location.href = 'adicionar-crianca.html';
    else msg.textContent = 'Conta criada. Confirme o seu email e depois entre para registar a criança.';
  } catch (e) {
    console.error(e); msg.textContent = e.message || 'Não foi possível criar a conta.';
  }
}
