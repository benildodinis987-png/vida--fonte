(() => {
  const current = location.pathname.split("/").pop().toLowerCase();
  if (current === "paginal.html" || current === "index.html") return;
  if (document.getElementById("vf-global-toolbar")) return;

  const appUrl = location.origin + "/paginal.html";
  const logoUrl = "/conceito-de-design-do-logotipo-da-super-nutricao_761413-6186.avif";

  const shell = document.createElement("div");
  shell.id = "vf-global-toolbar";
  shell.innerHTML = `
    <div class="vf-header-main">
      <a class="vf-header-brand" href="/paginal.html" aria-label="VidaFonte, página inicial">
        <img src="${logoUrl}" alt="Logótipo VidaFonte">
        <span><strong>VIDAFONTE</strong><small>A vida e a fonte de tudo que alimenta</small></span>
      </a>
      <button type="button" class="vf-nav-menu" aria-expanded="false" aria-controls="vf-nav-dropdown">☰ Menu</button>
      <nav class="vf-nav-dropdown" id="vf-nav-dropdown" aria-label="Menu principal" hidden>
        <a href="/paginal.html">Início</a>
        <a href="/cooonver.html">Assistente IA</a>
        <a href="/puto.html">Perfil</a>
        <a href="/Comprar.html">Comprar senha</a>
        <a href="/Medir.html">Medir criança</a>
        <a href="/aprender.html">Aprender (Quiz)</a>
        <a href="/difinicoes.html">Definições</a>
        <a href="/acessibilidade.html">Acessibilidade</a>
        <a href="/feedback.html">Feedback</a>
        <a href="/Denuncia.html">Denúncia</a>
        <a href="/sobree.html">Sobre a VidaFonte</a>
        <button type="button" class="vf-share-open">Partilhar / QR de instalação</button>
        <button type="button" class="vf-logout">Sair da conta</button>
      </nav>
    </div>
    <div class="vf-header-backrow"><button type="button" class="vf-nav-back">← Voltar</button></div>
  `;
  // Coloca o cabeçalho dentro do contentor principal quando existir, como no layout original.
  const mount = document.querySelector(".container") || document.body;
  mount.prepend(shell);

  // Remove cabeçalhos antigos que repetem apenas a marca, preservando cabeçalhos funcionais (ex.: chat).
  document.querySelectorAll("header").forEach(header => {
    if (header.querySelector(".logo") || /VIDAFONTE/i.test(header.textContent)) header.remove();
  });
  document.querySelector(".top-voltar")?.remove();
  document.querySelector(".top-info")?.remove();

  const share = document.createElement("section");
  share.id = "vf-share-panel";
  share.hidden = true;
  share.innerHTML = `
    <div class="vf-share-card" role="dialog" aria-modal="true" aria-labelledby="vf-share-title">
      <button type="button" class="vf-share-close" aria-label="Fechar">×</button>
      <h2 id="vf-share-title">Partilhar VidaFonte</h2>
      <p>Partilhe a plataforma com familiares, cuidadores e amigos.</p>
      <input id="vf-share-url" readonly>
      <div class="vf-share-actions">
        <button type="button" id="vf-copy-link">Copiar ligação</button>
        <button type="button" id="vf-native-share">Partilhar</button>
      </div>
      <h3>QR Code para abrir e instalar</h3>
      <div id="vf-qrcode" aria-label="QR Code da VidaFonte"></div>
      <small>Leia o código, abra a VidaFonte no Chrome e escolha «Instalar app» ou «Adicionar ao ecrã inicial».</small>
    </div>`;
  document.body.appendChild(share);
  share.querySelector("#vf-share-url").value = appUrl;

  const menuButton = shell.querySelector(".vf-nav-menu");
  const dropdown = shell.querySelector(".vf-nav-dropdown");
  const closeMenu = () => {
    dropdown.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
  };
  menuButton.addEventListener("click", () => {
    const open = dropdown.hidden;
    dropdown.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("pointerdown", event => {
    if (!dropdown.hidden && !shell.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMenu();
      share.hidden = true;
    }
  });

  shell.querySelector(".vf-nav-back").addEventListener("click", () => {
    try {
      if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) history.back();
      else location.href = "/paginal.html";
    } catch (_) { location.href = "/paginal.html"; }
  });

  const openShare = () => {
    closeMenu();
    share.hidden = false;
    if (document.getElementById("vf-qrcode").childElementCount) return;
    const renderQr = () => {
      if (window.QRCode && !document.getElementById("vf-qrcode").childElementCount) {
        new QRCode(document.getElementById("vf-qrcode"), { text: appUrl, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
      }
    };
    if (window.QRCode) renderQr();
    else {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
      script.onload = renderQr;
      script.onerror = () => { document.getElementById("vf-qrcode").textContent = "Não foi possível carregar o QR Code. Use a ligação para partilhar."; };
      document.head.appendChild(script);
    }
  };
  shell.querySelector(".vf-share-open").addEventListener("click", openShare);
  share.querySelector(".vf-share-close").addEventListener("click", () => share.hidden = true);
  share.addEventListener("click", event => { if (event.target === share) share.hidden = true; });

  share.querySelector("#vf-copy-link").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      alert("Ligação copiada.");
    } catch (_) {
      const input = share.querySelector("#vf-share-url");
      input.select();
      document.execCommand("copy");
      alert("Ligação copiada.");
    }
  });
  share.querySelector("#vf-native-share").addEventListener("click", async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "VidaFonte", text: "Conheça a VidaFonte, plataforma de saúde preventiva e acompanhamento infantil.", url: appUrl }); }
      catch (error) { if (error.name !== "AbortError") alert("Não foi possível abrir a partilha."); }
    } else {
      try { await navigator.clipboard.writeText(appUrl); alert("Ligação copiada para partilhar."); }
      catch (_) { alert(appUrl); }
    }
  });

  shell.querySelector(".vf-logout").addEventListener("click", async () => {
    try { await window.vfReady; await window.vf.signOut(); }
    catch (_) { location.href = "/login.html"; }
  });
})();