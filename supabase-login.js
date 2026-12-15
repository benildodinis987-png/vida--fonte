document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('email-login').value.trim();
  const password = document.getElementById('senha').value;
  const msg = document.getElementById('mensagem');
  msg.textContent = '';
  try {
    await window.vfReady;
    const { error } = await vf.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const children = await vf.listChildren();
    const requested = new URLSearchParams(location.search).get('return');
    const safeTarget = requested && requested.startsWith('/') && !requested.startsWith('//') ? requested : 'paginal.html';
    location.href = children.length ? safeTarget : 'adicionar-crianca.html';
  } catch (e) { console.error(e); msg.textContent = e.message || 'Falha no login.'; }
});
