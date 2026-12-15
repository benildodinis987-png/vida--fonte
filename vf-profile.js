/* Perfil VidaFonte: dados da criança e do responsável através do Supabase. */
document.addEventListener("DOMContentLoaded", async () => {
  const el = id => document.getElementById(id);
  const setText = (id, value) => { if (el(id)) el(id).textContent = value ?? "—"; };
  try {
    await window.vfReady;
    if (!window.vf) throw new Error("O módulo Supabase não foi inicializado. Verifique o carregamento de vf-supabase.js.");
    const { data: { user }, error: authError } = await window.vf.client.auth.getUser();
    if (authError || !user) {
      location.replace("login.html?return=" + encodeURIComponent("puto.html"));
      return;
    }

    const [profile, children] = await Promise.all([window.vf.getProfile(), window.vf.listChildren()]);
    const child = children.find(c => c.id === localStorage.getItem("vf_selected_child")) || children[0] || null;
    if (child) localStorage.setItem("vf_selected_child", child.id);

    const measurements = child ? await window.vf.listMeasurements(child.id) : [];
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

    // A fotografia funciona como acesso ao perfil da criança.
    const avatar = el("avatar");
    const childPanel = el("childProfilePanel");
    const childForm = el("childProfileForm");
    const childMessage = el("childProfileMessage");
    if (avatar) {
      avatar.replaceChildren();
      avatar.classList.add("avatar-action");
      avatar.setAttribute("aria-label", child ? "Ver ou alterar o perfil de " + childName : "Adicionar uma criança");
      avatar.title = child ? "Ver ou alterar perfil da criança" : "Adicionar criança";
      if (child) {
        avatar.textContent = "＋";
        avatar.addEventListener("click", () => {
          el("childNameInput").value = child.full_name || "";
          el("childDobInput").value = child.date_of_birth || "";
          el("childSexInput").value = child.sex || "not_specified";
          el("childNeighborhoodInput").value = child.neighborhood || "";
          childMessage.textContent = "Consulte ou altere os dados desta criança.";
          childPanel.hidden = false;
          childPanel.scrollIntoView({behavior:"smooth",block:"nearest"});
        });
      } else {
        avatar.textContent = "＋";
        avatar.addEventListener("click", () => location.href = "adicionar-crianca.html");
      }
    }
    const closeChildPanel = () => { if (childPanel) childPanel.hidden = true; };
    el("fecharChildProfile")?.addEventListener("click", closeChildPanel);
    el("cancelChildProfile")?.addEventListener("click", closeChildPanel);
    el("addAnotherChild")?.addEventListener("click", () => location.href = "adicionar-crianca.html");
    childForm?.addEventListener("submit", async event => {
      event.preventDefault();
      if (!child) return;
      const save = el("saveChildProfile");
      const name = el("childNameInput").value.trim();
      const dob = el("childDobInput").value;
      const age = (Date.now() - new Date(dob + "T00:00:00").getTime()) / (365.2425 * 86400000);
      if (!name || !dob || age < 0 || age >= 10) {
        childMessage.textContent = "Indique nome e data válidos. A criança deve ter menos de 10 anos.";
        return;
      }
      save.disabled = true;
      childMessage.textContent = "A guardar alterações...";
      try {
        const updatedChild = await window.vf.updateChild(child.id, {
          full_name:name, date_of_birth:dob,
          sex:el("childSexInput").value,
          neighborhood:el("childNeighborhoodInput").value.trim() || null
        });
        Object.assign(child, updatedChild);
        setText("nomeCompleto", updatedChild.full_name);
        const nameParts = updatedChild.full_name.trim().split(/\\s+/);
        setText("sobrenome", nameParts.length > 1 ? nameParts.slice(1).join(" ") : "—");
        setText("dataNascimento", new Date(updatedChild.date_of_birth + "T00:00:00").toLocaleDateString("pt-PT"));
        avatar.setAttribute("aria-label", "Ver ou alterar o perfil de " + updatedChild.full_name);
        childMessage.textContent = "Perfil da criança actualizado.";
        closeChildPanel();
      } catch (error) {
        console.error("Erro ao actualizar criança:", error);
        childMessage.textContent = "Não foi possível guardar. Verifique a ligação e as permissões.";
      } finally { save.disabled = false; }
    });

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
        const updated = await window.vf.updateProfile({ full_name: name, phone });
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
      if (confirm("Pretende terminar a sessão?")) await window.vf.signOut();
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
