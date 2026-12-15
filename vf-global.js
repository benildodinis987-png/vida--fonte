(() => {
  if (document.getElementById("vf-global-toolbar")) return;
  const current = location.pathname.split("/").pop().toLowerCase();
  const appUrl = location.origin + "/paginal.html";
  const profileUrl = location.origin + "/puto.html";

  const bar = document.createElement("nav");
  bar.id = "vf-global-toolbar";
  bar.setAttribute("aria-label", "Navegação VidaFonte");
  const hasLogo = !!document.querySelector(".logo img, header img[alt*='Logo' i]");
  bar.innerHTML = `
    <button type="button" class="vf-nav-back" aria-label="Voltar" title="Voltar">‹</button>
    ${hasLogo ? "" : '<a class="vf-nav-brand" href="/paginal.html">🌱 <strong>VIDAFONTE</strong></a>'}
    <span class="vf-nav-spacer"></span>
    <a class="vf-nav-profile" href="/puto.html" aria-label="Perfil" title="Perfil">👤</a>
    <button type="button" class="vf-nav-menu" aria-expanded="false">☰ Menu</button>
    <div class="vf-nav-dropdown" hidden>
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
    </div>
  `;
  document.body.prepend(bar);

  const share = document.createElement("section");
  share.id = "vf-share-panel";
  share.hidden = true;
  share.innerHTML = `
    <div class="vf-share-card" role="dialog" aria-modal="true" aria-labelledby="vf-share-title">
      <button type="button" class="vf-share-close" aria-label="Fechar">×</button>
      <h2 id="vf-share-title">Partilhar VidaFonte</h2>
      <p>Partilhe a plataforma com familiares, cuidadores e amigos.</p>
      <input id="vf-share-url" readonly value="${appUrl}">
      <div class="vf-share-actions">
        <button type="button" id="vf-copy-link">Copiar ligação</button>
        <button type="button" id="vf-native-share">Partilhar</button>
      </div>
      <h3>QR Code para abrir e instalar</h3>
      <div id="vf-qrcode" aria-label="QR Code da VidaFonte"></div>
      <small>Abra a ligação no Chrome e escolha «Instalar app» ou «Adicionar ao ecrã inicial».</small>
    </div>`;
  document.body.appendChild(share);

  const menuButton = bar.querySelector(".vf-nav-menu");
  const dropdown = bar.querySelector(".vf-nav-dropdown");
  menuButton.addEventListener("click", () => {
    const open = dropdown.hidden;
    dropdown.hidden = !open;
    menuButton.setAttribute("aria-expanded", String(open));
  });
  bar.querySelector(".vf-nav-back").addEventListener("click", () => {
    try {
      if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) history.back();
      else location.href = "/paginal.html";
    } catch (_) { location.href = "/paginal.html"; }
  });
  bar.querySelector(".vf-share-open").addEventListener("click", () => {
    dropdown.hidden = true;
    share.hidden = false;
    if (!window.__vfQrLoaded) {
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
      script.onload = () => {
        window.__vfQrLoaded = true;
        if (!document.getElementById("vf-qrcode").childElementCount) new QRCode(document.getElementById("vf-qrcode"), { text: appUrl, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
      };
      document.head.appendChild(script);
    } else if (!document.getElementById("vf-qrcode").childElementCount) {
      new QRCode(document.getElementById("vf-qrcode"), { text: appUrl, width: 190, height: 190, correctLevel: QRCode.CorrectLevel.M });
    }
  });
  share.querySelector(".vf-share-close").addEventListener("click", () => share.hidden = true);
  share.addEventListener("click", e => { if (e.target === share) share.hidden = true; });
  share.querySelector("#vf-copy-link").addEventListener("click", async () => {
    const input = document.getElementById("vf-share-url");
    try { await navigator.clipboard.writeText(appUrl); alert("Ligação copiada."); }
    catch (_) { input.select(); document.execCommand("copy"); alert("Ligação copiada."); }
  });
  share.querySelector("#vf-native-share").addEventListener("click", async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "VidaFonte", text: "Conheça a VidaFonte, plataforma de saúde preventiva e acompanhamento infantil.", url: appUrl }); }
      catch (e) { if (e.name !== "AbortError") alert("Não foi possível abrir a partilha."); }
    } else {
      try { await navigator.clipboard.writeText(appUrl); alert("A ligação foi copiada para partilhar."); }
      catch (_) { alert(appUrl); }
    }
  });
  bar.querySelector(".vf-logout").addEventListener("click", async () => {
    try { await window.vfReady; await window.vf.signOut(); }
    catch (_) { location.href = "/login.html"; }
  });
  if (current === "comprar.html") {
    const oldBack = document.querySelector(".top-voltar");
    const oldProfile = document.querySelector(".top-info");
    if (oldBack) oldBack.remove();
    if (oldProfile) oldProfile.remove();
  }
})();