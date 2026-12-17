(() => {
  const page = location.pathname.split("/").pop().toLowerCase();
  if (["paginal.html","login.html","login-vidafonte.html","esqueceu.html","redefinir-senha.html","adicionar-crianca.html","dentro.html","admin.html","institucional.html","offline.html"].includes(page) || document.getElementById("vf-shared-menu")) return;

  const logo = "conceito-de-design-do-logotipo-da-super-nutricao_761413-6186.avif";
  const links = [
    ["Início","paginal.html"],["Assistente IA","cooonver.html"],["Perfil","puto.html"],
    ["Comprar senha","Comprar.html"],["Medir criança","Medir.html"],["Aprender","aprender.html"],
    ["Definições","difinicoes.html"],["Acessibilidade","acessibilidade.html"],
    ["Feedback","feedback.html"],["Denúncia","Denuncia.html"],["Sobre","sobree.html"]
  ];

  const container = document.querySelector(".chat-container, .container, #container, main") || document.body;
  const candidates = [...document.querySelectorAll("header")];
  let header = candidates.find(el =>
    el.classList.contains("vf-created-original-header") ||
    el.querySelector(".logo, .brand") ||
    el.textContent.includes("VIDAFONTE")
  );

  const brandMarkup = '<div class="logo"><img src="'+logo+'" alt="VidaFonte"><div><strong>VIDAFONTE</strong><br><small>A vida e a fonte de tudo que alimenta</small></div></div>';

  if (!header) {
    header = document.createElement("header");
    header.className = "header vf-created-original-header";
    header.innerHTML = brandMarkup;
    const pageHeader = container.querySelector("header");
    if (pageHeader) pageHeader.insertAdjacentElement("beforebegin", header);
    else container.prepend(header);
  } else {
    header.classList.add("vf-created-original-header");
    if (!header.querySelector(".logo")) header.innerHTML = brandMarkup;
  }

  // Preserva o cabeçalho existente. Apenas acrescenta o menu e o botão voltar no mesmo conjunto.
  let menuWrap = header.querySelector(".vf-shared-menu-wrap");
  header.querySelectorAll(".vf-shared-menu-wrap").forEach(el => { if (el !== menuWrap) el.remove(); });
  if (!menuWrap) {
    menuWrap = document.createElement("div");
    menuWrap.className = "vf-shared-menu-wrap";
    menuWrap.innerHTML = '<button type="button" class="vf-shared-menu-btn" aria-expanded="false" aria-controls="vf-shared-menu">☰ Menu</button><nav id="vf-shared-menu" class="vf-shared-menu" hidden aria-label="Menu VidaFonte"></nav>';
    header.appendChild(menuWrap);
  }
  header.querySelectorAll(".top-info, a[href*=\"puto.html\"]").forEach(el => el.remove());
  header.classList.add("vf-has-shared-menu");
  const nav = menuWrap.querySelector("nav");
  nav.innerHTML = links.map(([label,url])=>'<a href="/'+url+'">'+label+'</a>').join("")
    + '<button type="button" class="vf-share-open">Partilhar / QR de instalação</button>'
    + '<button type="button" class="vf-logout">Sair da conta</button>';

  // Remove os antigos ícones/botões de voltar para não duplicar a mesma função.
  document.querySelectorAll(".top-voltar, .vf-original-back-row").forEach(el => el.remove());
  document.querySelectorAll(".vf-created-original-header").forEach(el => { if (el !== header) el.remove(); });

  // No chat, o botão Voltar fica dentro do cabeçalho do próprio chat.
  // Nas restantes páginas, fica uma única linha de navegação abaixo do cabeçalho comum.
  let backButton;
  if (page === "cooonver.html") {
    const actions = document.querySelector(".chat-header .header-actions");
    if (actions) {
      backButton = actions.querySelector(".vf-chat-back, #chatBackBtn, .chat-back-btn");
      if (backButton) backButton.classList.add("vf-chat-back");
      if (!backButton) {
        backButton = document.createElement("button");
        backButton.type = "button";
        backButton.className = "header-btn vf-chat-back";
        backButton.title = "Voltar";
        backButton.textContent = "←";
        actions.prepend(backButton);
      }
    }
  } else {
    let back = container.querySelector(":scope > .vf-original-back-row");
    if (!back) {
      back = document.createElement("div");
      back.className = "vf-original-back-row";
      back.innerHTML = '<button type="button" class="vf-original-back">← Voltar</button>';
      header.insertAdjacentElement("afterend", back);
    }
    backButton = back.querySelector("button");
  }

  const menuButton=menuWrap.querySelector("button");
  const closeMenu=()=>{nav.hidden=true;menuButton.setAttribute("aria-expanded","false");};
  menuButton.addEventListener("click",()=>{
    const opening=nav.hidden; nav.hidden=!opening; menuButton.setAttribute("aria-expanded",String(opening));
  });
  document.addEventListener("pointerdown",e=>{if(!nav.hidden&&!menuWrap.contains(e.target))closeMenu();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeMenu();share.hidden=true;}});

  backButton?.addEventListener("click",()=>{
    try { if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1) history.back(); else location.href="/paginal.html"; }
    catch(_){location.href="/paginal.html";}
  });

  const share=document.createElement("section");
  share.id="vf-share-panel"; share.hidden=true;
  share.innerHTML='<div class="vf-share-card" role="dialog" aria-modal="true" aria-labelledby="vf-share-title"><button type="button" class="vf-share-close" aria-label="Fechar">×</button><h2 id="vf-share-title">Partilhar VidaFonte</h2><p>Partilhe a plataforma com familiares, cuidadores e amigos.</p><input id="vf-share-url" readonly><div class="vf-share-actions"><button type="button" id="vf-copy-link">Copiar ligação</button><button type="button" id="vf-native-share">Partilhar</button></div><h3>QR Code para abrir e instalar</h3><div id="vf-qrcode"></div><small>Leia o código, abra a VidaFonte e escolha «Instalar app» ou «Adicionar ao ecrã inicial».</small></div>';
  document.body.appendChild(share);
  const appUrl=location.origin+"/paginal.html";
  share.querySelector("#vf-share-url").value=appUrl;
  const openShare=()=>{
    closeMenu();share.hidden=false;
    const target=share.querySelector("#vf-qrcode");
    if(target.childElementCount)return;
    const draw=()=>{if(window.QRCode&&!target.childElementCount)new QRCode(target,{text:appUrl,width:190,height:190,correctLevel:QRCode.CorrectLevel.M});};
    if(window.QRCode)draw();else{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";s.onload=draw;s.onerror=()=>target.textContent="QR indisponível. Partilhe a ligação.";document.head.appendChild(s);}
  };
  menuWrap.querySelector(".vf-share-open").addEventListener("click",openShare);
  share.querySelector(".vf-share-close").addEventListener("click",()=>share.hidden=true);
  share.addEventListener("click",e=>{if(e.target===share)share.hidden=true;});
  share.querySelector("#vf-copy-link").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(appUrl);alert("Ligação copiada.");}
    catch(_){const input=share.querySelector("#vf-share-url");input.select();document.execCommand("copy");alert("Ligação copiada.");}
  });
  share.querySelector("#vf-native-share").addEventListener("click",async()=>{
    if(navigator.share){try{await navigator.share({title:"VidaFonte",text:"Conheça a VidaFonte.",url:appUrl});}catch(e){if(e.name!=="AbortError")alert("Não foi possível abrir a partilha.");}}
    else{try{await navigator.clipboard.writeText(appUrl);alert("Ligação copiada.");}catch(_){alert(appUrl);}}
  });
  menuWrap.querySelector(".vf-logout").addEventListener("click",async()=>{
    try{await window.vfReady;await window.vf.signOut();}catch(_){location.href="/login.html";}
  });
})();