(() => {
  const fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=submit]):not([type=button]), select, textarea")];
  if (!fields.length) return;
  const messageFor = (field) => {
    const value = field.value.trim();
    if (field.disabled) return "";
    if (field.id === "confirmar-senha") {
      return value && value !== document.getElementById("senha")?.value ? "As senhas não coincidem." : "";
    }
    if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Introduza um email válido.";
    if (field.type === "tel" && value && !/^\d{9}$/.test(value.replace(/\s+/g, ""))) return "O número deve ter 9 dígitos.";
    if (field.minLength > 0 && value.length && value.length < field.minLength) return "Mínimo de " + field.minLength + " caracteres.";
    if (field.type === "number" && value && field.min !== "" && Number(value) < Number(field.min)) return "O valor mínimo é " + field.min + ".";
    if (field.type === "number" && value && field.max !== "" && Number(value) > Number(field.max)) return "O valor máximo é " + field.max + ".";
    if (field.required && !value) return "Este campo é obrigatório.";
    return "";
  };
  function paint(field, force = false) {
    if (field.disabled) return true;
    const value = field.value.trim();
    const error = messageFor(field);
    const touched = field.dataset.vfTouched === "1" || force;
    field.classList.remove("campo-valido", "campo-invalido");
    let hint = field._vfHint;
    if (!hint && field.id) {
      hint = document.createElement("small");
      hint.dataset.vfHintFor = field.id;
      hint.className = "vf-field-hint";
      field.insertAdjacentElement("afterend", hint);
      field._vfHint = hint;
    }
    if (!touched) { if (hint) hint.textContent = ""; return !error; }
    if (error) {
      field.classList.add("campo-invalido");
      if (hint) { hint.textContent = error; hint.style.color = "#dc3545"; }
      return false;
    }
    if (value || field.required || field.tagName === "SELECT") {
      field.classList.add("campo-valido");
      if (hint) { hint.textContent = "Campo válido."; hint.style.color = "#198754"; }
    } else if (hint) hint.textContent = "";
    return true;
  }
  fields.forEach(field => {
    field.addEventListener("input", () => { field.dataset.vfTouched = "1"; paint(field); if (field.id === "senha") { const confirm = document.getElementById("confirmar-senha"); if (confirm?.dataset.vfTouched === "1") paint(confirm); } });
    field.addEventListener("change", () => { field.dataset.vfTouched = "1"; paint(field); });
    field.addEventListener("blur", () => { field.dataset.vfTouched = "1"; paint(field); });
  });
  document.querySelectorAll("button[type=submit], #btn-registar, #btn-login, #guardar-crianca").forEach(button => button.addEventListener("click", () => {
    fields.forEach(field => { field.dataset.vfTouched = "1"; paint(field, true); });
  }, true));
})();