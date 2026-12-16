// Recupera o email apenas quando o utilizador escolhe "Lembrar de mim".
(function setupRememberMe(){
  const email=document.getElementById('email-login'), remember=document.getElementById('lembrar-mim');
  if(!email||!remember)return;
  try {const saved=localStorage.getItem('vf_remember_email');if(saved){email.value=saved;remember.checked=true;}}
  catch(e){console.warn('Não foi possível recuperar o email guardado.',e);}
  remember.addEventListener('change',()=>{
    try {if(remember.checked){const value=email.value.trim().toLowerCase();if(value)localStorage.setItem('vf_remember_email',value);}else localStorage.removeItem('vf_remember_email');}
    catch(e){console.warn('Não foi possível guardar a preferência.',e);}
  });
  email.addEventListener('change',()=>{if(remember.checked){try{localStorage.setItem('vf_remember_email',email.value.trim().toLowerCase());}catch(e){}}});
})();
(async function restoreOfflineSession(){
  if(navigator.onLine)return;
  const msg=document.getElementById("mensagem");
  try{await window.vfReady;const {data}=await window.vf.client.auth.getSession();if(data?.session?.user){if(msg)msg.textContent="Sessão encontrada neste dispositivo. A abrir a VidaFonte em modo offline...";const requested=new URLSearchParams(location.search).get("return");const target=requested&&requested.startsWith("/")&&!requested.startsWith("//")?requested:"paginal.html";location.replace(target);}else if(msg)msg.textContent="Sem internet e sem sessão guardada. Ligue a internet para iniciar sessão neste dispositivo.";}
  catch(_){if(msg)msg.textContent="Não foi possível recuperar a sessão offline. Ligue a internet e tente novamente.";}
})();
const query=new URLSearchParams(location.search);
if(query.get("conta")==="criada"){const msg=document.getElementById("mensagem");if(msg)msg.textContent="Conta criada. Confirme o email recebido, se solicitado, e depois entre para registar a criança.";}
document.getElementById('btn-login').addEventListener('click',async()=>{
  const email=document.getElementById('email-login').value.trim().toLowerCase(),password=document.getElementById('senha').value,msg=document.getElementById('mensagem'),remember=document.getElementById('lembrar-mim');
  msg.textContent='';
  if(!email){msg.textContent='Introduza o email da sua conta.';document.getElementById('email-login').focus();return;}
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)){msg.textContent='Email inválido. Corrija para o formato nome@exemplo.com.';document.getElementById('email-login').focus();return;}
  if(!password){msg.textContent='Introduza a sua senha.';document.getElementById('senha').focus();return;}
  try{
    await window.vfReady;if(!window.vf)throw new Error('O serviço de autenticação não carregou. Actualize a página e tente novamente.');
    const {error}=await window.vf.client.auth.signInWithPassword({email,password});
    if(error)throw error;
    try{if(remember?.checked)localStorage.setItem('vf_remember_email',email);else localStorage.removeItem('vf_remember_email');}catch(_){}
    const children=await window.vf.listChildren(),requested=new URLSearchParams(location.search).get('return'),target=requested&&requested.startsWith("/")&&!requested.startsWith("//")?requested:'paginal.html';
    location.href=children.length?target:'adicionar-crianca.html';
  }catch(e){console.error(e);msg.textContent=/invalid login credentials/i.test(e.message||'')?'Email ou senha incorrectos. Verifique os dados. Se não se lembrar da senha, use “Esqueceu a senha?”.':(e.message||'Falha no login. Verifique a ligação e tente novamente.');}
});