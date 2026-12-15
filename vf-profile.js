/* Perfil VidaFonte: autenticação e dados através do Supabase. */
document.addEventListener("DOMContentLoaded", async () => {
  const el = id => document.getElementById(id);
  try {
    await window.vfReady;
    const { data: { user }, error: authError } = await vf.client.auth.getUser();
    if (authError || !user) {
      location.replace("login.html?return=" + encodeURIComponent("puto.html"));
      return;
    }
    const [profile, children] = await Promise.all([vf.getProfile(), vf.listChildren()]);
    const child = children.find(c => c.id === localStorage.getItem("vf_selected_child")) || children[0] || null;
    if (child) localStorage.setItem("vf_selected_child", child.id);

    const measurements = child ? await vf.listMeasurements(child.id) : [];
    const latest = measurements.length ? measurements[measurements.length - 1] : null;
    const fullName = child?.full_name || profile.full_name || user.email || "Utilizador";
    const parts = fullName.trim().split(/\s+/);
    if (el("nomeCompleto")) el("nomeCompleto").textContent = fullName;
    if (el("sobrenome")) el("sobrenome").textContent = parts.length > 1 ? parts.slice(1).join(" ") : "—";
    if (el("dataNascimento")) el("dataNascimento").textContent = child?.date_of_birth ? new Date(child.date_of_birth + "T00:00:00").toLocaleDateString("pt-PT") : "—";
    if (el("telefone")) el("telefone").textContent = profile.phone || "—";
    if (el("email")) el("email").textContent = user.email || "—";
    if (el("peso")) el("peso").textContent = latest?.peso ? latest.peso + " kg" : "Sem medição";
    if (el("altura")) el("altura").textContent = latest?.altura ? latest.altura + " cm" : "Sem medição";
    if (el("avatar")) el("avatar").textContent = (fullName[0] || "V").toUpperCase();

    const edit = el("btnEditar");
    if (edit) edit.addEventListener("click", async () => {
      const name = prompt("Nome do responsável:", profile.full_name || "");
      if (name === null) return;
      const phone = prompt("Telefone:", profile.phone || "");
      if (phone === null) return;
      try {
        await vf.updateProfile({ full_name: name.trim(), phone: phone.trim() });
        alert("Perfil atualizado.");
        location.reload();
      } catch (e) { alert("Não foi possível atualizar o perfil: " + (e.message || e)); }
    });
    const logout = el("btnLogout");
    if (logout) logout.addEventListener("click", async () => {
      if (confirm("Pretende terminar a sessão?")) await vf.signOut();
    });
    const history = el("badgeHistorico");
    if (history) history.addEventListener("click", () => location.href = "Medir.html");
  } catch (e) {
    console.error("VidaFonte perfil:", e);
    const box = el("infoCard");
    if (box) {
      const msg = document.createElement("p");
      msg.textContent = "Não foi possível carregar os dados do perfil. Verifique a ligação e tente novamente.";
      msg.setAttribute("role", "alert");
      box.appendChild(msg);
    }
  }
});