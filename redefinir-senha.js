document.addEventListener('DOMContentLoaded', async () => {
  const button = document.getElementById('btn-guardar-senha');
  const password = document.getElementById('nova-senha');
  const confirm = document.getElementById('confirmar-nova-senha');
  const message = document.getElementById('mensagem-nova-senha');
  if (!button) return;

  try {
    await window.vfReady;
    const { data: { session }, error } = await vf.client.auth.getSession();
    if (error) throw error;
    if (!session) {
      message.textContent = 'O link não é válido ou já expirou. Solicite um novo link de recuperação.';
      button.disabled = true;
    }
  } catch (error) {
    console.error(error);
    message.textContent = 'Não foi possível validar o link. Solicite um novo link de recuperação.';
    button.disabled = true;
  }

  button.addEventListener('click', async () => {
    message.textContent = '';
    if (password.value.length < 8) {
      message.textContent = 'A senha deve ter pelo menos 8 caracteres.';
      password.classList.add('campo-invalido');
      return;
    }
    if (password.value !== confirm.value) {
      message.textContent = 'As senhas não coincidem.';
      confirm.classList.add('campo-invalido');
      return;
    }
    password.classList.remove('campo-invalido');
    confirm.classList.remove('campo-invalido');
    button.disabled = true;
    try {
      await window.vfReady;
      const { error } = await vf.client.auth.updateUser({ password: password.value });
      if (error) throw error;
      message.textContent = 'Senha alterada com sucesso. Já pode entrar com a nova senha.';
      password.value = '';
      confirm.value = '';
      setTimeout(() => { window.location.href = 'login.html'; }, 1800);
    } catch (error) {
      console.error('Erro ao atualizar senha:', error);
      message.textContent = error.message || 'Não foi possível alterar a senha. Solicite um novo link.';
      button.disabled = false;
    }
  });
});