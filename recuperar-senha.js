document.addEventListener('DOMContentLoaded', () => {
  const button = document.getElementById('btn-recuperar');
  const emailInput = document.getElementById('email-recuperacao');
  const message = document.getElementById('mensagem-recuperacao');
  if (!button) return;

  button.addEventListener('click', async () => {
    const email = emailInput.value.trim();
    message.textContent = '';
    if (!email || !emailInput.checkValidity()) {
      message.textContent = 'Introduza um endereço de email válido.';
      emailInput.classList.add('campo-invalido');
      emailInput.focus();
      return;
    }
    emailInput.classList.remove('campo-invalido');
    emailInput.classList.add('campo-valido');
    button.disabled = true;
    button.textContent = 'A ENVIAR...';
    try {
      await window.vfReady;
      const redirectTo = new URL('redefinir-senha.html', window.location.href).href;
      const { error } = await vf.client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      message.textContent = 'Se existir uma conta associada a este email, receberá uma mensagem com o link para redefinir a senha. Verifique também a pasta de spam.';
    } catch (error) {
      console.error('Erro na recuperação:', error);
      message.textContent = error.message || 'Não foi possível iniciar a recuperação. Tente novamente.';
    } finally {
      button.disabled = false;
      button.textContent = 'ENVIAR LINK DE RECUPERAÇÃO';
    }
  });
});