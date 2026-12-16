(() => {
  const phonePrefixes = ["88","86","87","82","83","85","84"];
  const fields = [...document.querySelectorAll("input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=submit]):not([type=button]), select, textarea")];
  const normalizePhone = value => value.replace(/\\D/g, "");
  const messageFor = field => {
    const value = (field.value || "").trim();
    if (field.disabled) return "";
    if (["nome-responsavel","nome-crianca"].includes(field.id) && value && value.split(/\\s+/).filter(Boolean).length < 2) return "Introduza o nome completo, com pelo menos dois nomes (por exemplo: Ana Maria).";
    if (field.id === "confirmar-senha") return value && value !== document.getElementById("senha")?.value ? "As senhas não coincidem. Digite novamente a mesma senha." : "";
    if (field.id === "confirmar-nova-senha") return value && value !== document.getElementById("nova-senha")?.value ? "As senhas não coincidem. Repita a nova senha." : "";
    if (field.type === "email" && value && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value)) return "Email inválido. Use um endereço no formato nome@exemplo.com.";
    if (field.type === "tel" && value) {
      const phone = normalizePhone(value);
      if (!/^\\d{9}$/.test(phone)) return "Número inválido. Introduza exactamente 9 dígitos, sem indicativo do país.";
      if (!phonePrefixes.includes(phone.slice(0,2))) return "Prefixo não aceite. O número deve começar por 88, 86, 87, 82, 83, 85 ou 84.";
    }
    if (field.type === "password" && field.minLength > 0 && value.length && value.length < field.minLength) return "Senha demasiado curta. Introduza pelo menos " + field.minLength + " caracteres.";
    if (field.minLength > 0 && field.type !== "password" && value.length && value.length < field.minLength) return "Texto demasiado curto. Introduza pelo menos " + field.minLength + " caracteres.";
    if (field.type === "number" && value && field.min !== "" && Number(value) < Number(field.min)) return "Valor abaixo do permitido. O mínimo é " + field.min + ".";
    if (field.type === "number" && value && field.max !== "" && Number(value) > Number(field.max)) return "Valor acima do permitido. O máximo é " + field.max + ".";
    if (field.required && !value) return "Campo obrigatório. Preencha esta informação para continuar.";
    return "";
  };
  function paint(field, force=false) {
    if (field.disabled) return true;
    const value=(field.value||"").trim(), error=messageFor(field), touched=field.dataset.vfTouched==="1"||force;
    field.classList.remove("campo-valido","campo-invalido");
    let hint=field._vfHint;
    if(!hint && field.id){hint=document.createElement("small");hint.className="vf-field-hint";field.insertAdjacentElement("afterend",hint);field._vfHint=hint;}
    if(!touched){if(hint)hint.textContent="";return !error;}
    if(error){field.classList.add("campo-invalido");if(hint){hint.textContent=error;hint.style.color="#dc3545";}return false;}
    if(value || field.required || field.tagName==="SELECT"){field.classList.add("campo-valido");if(hint){hint.textContent="Campo válido.";hint.style.color="#198754";}}
    else if(hint)hint.textContent="";
    return true;
  }
  fields.forEach(field=>{
    field.addEventListener("input",()=>{field.dataset.vfTouched="1";paint(field);if(["senha","nova-senha"].includes(field.id)){const confirm=document.getElementById(field.id==="senha"?"confirmar-senha":"confirmar-nova-senha");if(confirm?.dataset.vfTouched==="1")paint(confirm);}});
    field.addEventListener("change",()=>{field.dataset.vfTouched="1";paint(field);});
    field.addEventListener("blur",()=>{field.dataset.vfTouched="1";paint(field);});
  });
  document.querySelectorAll("#btn-registar,#btn-login,#guardar-crianca,button[type=submit]").forEach(button=>button.addEventListener("click",()=>{
    fields.forEach(field=>{field.dataset.vfTouched="1";paint(field,true);});
  },true));
  window.vfValidateField = field => paint(field,true);
  window.vfPhoneIsValid = value => {const p=normalizePhone(value||"");return /^\\d{9}$/.test(p)&&phonePrefixes.includes(p.slice(0,2));};
})();