// Se já existe uma sessão guardada, não pedir novamente email e senha sem internet.
(async function restoreOfflineSession(){
  if (navigator.onLine) return;
  const msg = document.getElementById("mensagem");
  try {
    await window.vfReady;
    const { data } = await window.vf.client.auth.getSession();
    if (data?.session?.user) {
      if (msg) msg.textContent = "Sessão encontrada neste dispositivo. A abrir a VidaFonte em modo offline...";
      const requested = new URLSearchParams(location.search).get("return");
      const safeTarget = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : "paginal.html";
      location.replace(safeTarget);
    } else if (msg) {
      msg.textContent = "Sem internet e sem sessão guardada. Ligue a internet uma vez para iniciar sessão neste dispositivo.";
    }
  } catch (_) {
    if (msg) msg.textContent = "Não foi possível recuperar a sessão offline. Ligue a internet e abra a VidaFonte para preparar este dispositivo.";
  }
})();

document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('email-login').value.trim();
  const password = document.getElementById('senha').value;
  const msg = document.getElementById('mensagem');
  msg.textContent = '';
  try {
    await window.vfReady;
    if (!window.vf) throw new Error('O sistema de autenticação não foi carregado. Actualize a página e tente novamente.');
    if (!email || !password) throw new Error('Preencha o email e a senha.');
    const { error } = await window.vf.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const children = await window.vf.listChildren();
    const requested = new URLSearchParams(location.search).get('return');
    const safeTarget = requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : 'paginal.html';
    location.href = children.length ? safeTarget : 'adicionar-crianca.html';
  } catch (e) { console.error(e); msg.textContent = e.message || 'Falha no login.'; if(window.vfSetFieldError){ const target=/email/i.test(e.message||'')?document.getElementById('email-login'):document.getElementById('senha'); window.vfSetFieldError(target, /invalid login credentials/i.test(e.message||'')?'Email ou senha incorrectos. Verifique os dados e tente novamente.':(e.message||'Não foi possível entrar.')); }}
});
