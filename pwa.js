(() => {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((registration) => registration.update()).catch((error) => {
      console.error("VidaFonte: não foi possível ativar o modo offline.", error);
    });
  });

  let installPrompt = null;
  const installButton = document.createElement("button");
  installButton.type = "button";
  installButton.textContent = "Instalar VidaFonte";
  installButton.setAttribute("aria-label", "Instalar a aplicação VidaFonte");
  installButton.style.cssText = "position:fixed;left:12px;bottom:14px;z-index:9998;padding:11px 15px;border:0;border-radius:12px;background:#176b42;color:#fff;font:600 14px system-ui;box-shadow:0 3px 12px #0003;display:none";
  document.addEventListener("DOMContentLoaded", () => {
    document.body.appendChild(installButton);
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    installButton.style.display = "block";
  });

  installButton.addEventListener("click", async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.style.display = "none";
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installButton.style.display = "none";
  });

  window.addEventListener("online", () => {
    document.documentElement.dataset.connection = "online";
  });
  window.addEventListener("offline", () => {
    document.documentElement.dataset.connection = "offline";
  });
})();