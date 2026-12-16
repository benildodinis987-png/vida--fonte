/* Protege páginas e ações que exigem uma conta, sem alterar formulários ou menus. */
(function () {
  const publicPages = new Set(["", "index.html", "paginal.html", "login.html", "login-vidafonte.html", "esqueceu.html"]);
  const page = location.pathname.split("/").pop();
  const loginUrl = (target) => "login.html?return=" + encodeURIComponent(target || (location.pathname + location.search + location.hash));
  async function hasSession() {
    try {
      await window.vfReady;
      if (!window.vf) return false;
      const { data, error } = await window.vf.client.auth.getSession();
      if (data && data.session) return true;
      if (!navigator.onLine) return false;
      return false;
    } catch (_) {
      // Nunca expulsar o utilizador para o login apenas porque o servidor está offline.
      // A sessão Supabase fica guardada localmente no dispositivo.
      try {
        const key = Object.keys(localStorage).find(k => /^sb-.+-auth-token$/.test(k));
        const saved = key ? JSON.parse(localStorage.getItem(key) || "null") : null;
        return !!(saved && saved.access_token && saved.user);
      } catch (_) { return false; }
    }
  }
  if (!publicPages.has(page)) {
    hasSession().then(ok => { if (!ok) location.replace(loginUrl()); });
  }
  document.addEventListener("click", async function (event) {
    const link = event.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (!href || href.startsWith("#") || /^(https?:|mailto:|tel:|javascript:)/i.test(href)) return;
    const target = new URL(href, location.href);
    if (target.origin !== location.origin) return;
    const targetPage = target.pathname.split("/").pop();
    if (publicPages.has(targetPage)) return;
    event.preventDefault();
    if (await hasSession()) location.href = target.href;
    else location.href = loginUrl(target.pathname + target.search + target.hash);
  }, true);
})();
