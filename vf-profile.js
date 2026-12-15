/* Perfil VidaFonte: dados da criança e do responsável através do Supabase. */
document.addEventListener("DOMContentLoaded", async () => {
  const el = id => document.getElementById(id);
  const setText = (id, value) => { if (el(id)) el(id).textContent = value ?? "—"; };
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
    const childName = child?.full_name || "Nenhuma criança registada";
    const parts = childName.trim().split(/\s+/);

    setText("nomeCompleto", childName);
    setText("sobrenome", child ? (parts.length > 1 ? parts.slice(1).join(" ") : "—") : "—");
    setText("dataNascimento", child?.date_of_birth ? new Date(child.date_of_birth + "T00:00:00").toLocaleDateString("pt-PT") : "—");
    setText("telefone", profile.phone || "—");
    setText("email", user.email || "—");
    setText("peso", latest?.peso ? latest.peso + " kg" : "Sem medição");
    setText("altura", latest?.altura ? latest.altura + " cm" : "Sem medição");
    // Não mostrar a inicial do nome como se fosse uma fotografia.
    if (el("avatar")) el("avatar").replaceChildren();

    setText("responsavelNome", profile.full_name || "—");
    setText("responsavelTelefone", profile.phone || "—");
    setText("responsavelEmail", user.email || "—");

    const form = el("formPerfil");
    const edit = el("btnEditar");
    if (edit && form) edit.addEventListener("click", () => {
      el("perfilNome").value = profile.full_name || "";
      el("perfilTelefone").value = profile.phone || "";
      form.hidden = false;
      edit.hidden = true;
      el("perfilNome").focus();
    });
    el("cancelarPerfil")?.addEventListener("click", () => {
      form.hidden = true;
      edit.hidden = false;
      setText("perfilMensagem", "");
    });
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      const save = el("guardarPerfil");
      const name = el("perfilNome").value.trim();
      const phone = el("perfilTelefone").value.trim();
      if (!name) { setText("perfilMensagem", "Indique o nome completo."); return; }
      save.disabled = true;
      setText("perfilMensagem", "A guardar...");
      try {
        const updated = await vf.updateProfile({ full_name: name, phone });
        profile.full_name = updated.full_name;
        profile.phone = updated.phone;
        setText("responsavelNome", profile.full_name);
        setText("responsavelTelefone", profile.phone || "—");
        setText("perfilMensagem", "Perfil actualizado com sucesso.");
        form.hidden = true;
        edit.hidden = false;
      } catch (error) {
        console.error("Erro ao actualizar perfil:", error);
        setText("perfilMensagem", "Não foi possível guardar. Verifique a ligação e tente novamente.");
      } finally { save.disabled = false; }
    });

    el("btnLogout")?.addEventListener("click", async () => {
      if (confirm("Pretende terminar a sessão?")) await vf.signOut();
    });
    el("badgeHistorico")?.addEventListener("click", () => location.href = "Medir.html");
  } catch (error) {
    console.error("VidaFonte perfil:", error);
    const box = el("infoCard");
    if (box && !el("profile-load-error")) {
      const msg = document.createElement("p");
      msg.id = "profile-load-error";
      msg.textContent = "Não foi possível carregar os dados. Verifique a ligação e tente novamente.";
      msg.setAttribute("role", "alert");
      box.appendChild(msg);
    }
  }
});
