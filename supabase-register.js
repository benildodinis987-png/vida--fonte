async function registrarResponsavel() {
  const nome = document.getElementById('nome-responsavel').value.trim();
  const email = document.getElementById('email').value.trim();
  const telefone = document.getElementById('telefone').value.trim();
  const senha = document.getElementById('senha').value;
  const confirmar = document.getElementById('confirmar-senha').value;
  const msg = document.getElementById('mensagem-registo');
  if (!nome || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (telefone && !/^\d{9}$/.test(telefone.replace(/\s+/g,''))) || senha.length < 6 || senha !== confirmar) {
    msg.textContent = 'Corrija os campos assinalados antes de continuar.';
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
    if (data.session) {
      location.href = 'adicionar-crianca.html';
    } else {
      location.href = 'login.html?conta=criada';
    }
  } catch (e) {
    console.error(e);
    msg.textContent = e.message || 'Não foi possível criar a conta.';
  }
}
