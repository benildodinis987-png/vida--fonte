(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const facility = $("hospital");
  const childSelect = $("criancaConsulta");
  const dateInput = $("dataConsulta");
  const timeSelect = $("horaConsulta");
  const specialty = $("especialidade");
  const priceLabel = $("preco");
  const message = $("mensagemCompra");
  const resultCard = $("cartaoSenha");
  const confirmButton = $("btnConfirmar");
  const paymentButtons = [...document.querySelectorAll("[data-payment]")];

  const prices = {
    "Centro de Saúde de Ingonane": 1,
    "Centro de Saúde de Cariaco": 1,
    "Centro de Saúde de Natite": 1,
    "Centro de Saúde de Mahate": 1,
    "Centro de Saúde de Maringanha": 1,
    "Centro de Saúde de Muxara": 1,
    "Chuiba Centro de Saúde Urbano C": 1,
    "Hospital Provincial de Cabo Delgado": 100
  };

  let selectedPayment = "";
  let children = [];
  let busy = false;

  function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  dateInput.min = localDateString();

  function showMessage(text, type = "") {
    message.textContent = text;
    message.className = "form-message" + (type ? " " + type : "");
  }

  function updatePrice() {
    const value = prices[facility.value];
    priceLabel.textContent = Number.isFinite(value) ? String(value) : "--";
  }

  function buildTimeSlots() {
    const selectedDate = dateInput.value;
    timeSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = selectedDate ? "Escolha um horário" : "Escolha a data primeiro";
    timeSelect.appendChild(placeholder);
    if (!selectedDate) return;

    const today = localDateString();
    const now = new Date();
    for (let minutes = 7 * 60; minutes <= 14 * 60 + 40; minutes += 20) {
      const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
      const minute = String(minutes % 60).padStart(2, "0");
      const value = `${hour}:${minute}`;
      if (selectedDate === today && minutes <= now.getHours() * 60 + now.getMinutes()) continue;
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      timeSelect.appendChild(option);
    }
    if (timeSelect.options.length === 1) {
      placeholder.textContent = "Não há horários futuros nesta data";
    }
  }

  async function loadChildren() {
    try {
      await window.vfReady;
      if (!window.vf) throw new Error("O serviço da VidaFonte não foi iniciado.");
      await window.vf.requireUser();
      children = await window.vf.listChildren();
      childSelect.replaceChildren();
      const first = document.createElement("option");
      first.value = "";
      first.textContent = children.length ? "Escolha a criança" : "Nenhuma criança registada";
      childSelect.appendChild(first);
      children.forEach(child => {
        const option = document.createElement("option");
        option.value = child.id;
        option.textContent = child.full_name || "Criança sem nome";
        childSelect.appendChild(option);
      });
      $("estadoCriancas").textContent = children.length
        ? "Seleccione a criança para quem pretende marcar a consulta."
        : "Registe primeiro uma criança na sua conta para solicitar uma consulta.";
    } catch (error) {
      childSelect.replaceChildren(new Option("Não foi possível carregar", ""));
      $("estadoCriancas").textContent = error.message || "Não foi possível carregar as crianças. Inicie sessão novamente.";
    }
  }

  function selectPayment(method) {
    selectedPayment = method;
    paymentButtons.forEach(button => {
      const active = button.dataset.payment === method;
      button.classList.toggle("selected", active);
      button.setAttribute("aria-pressed", String(active));
    });
    $("metodoSelecionado").textContent = "Método seleccionado: " + method;
    showMessage("");
  }

  function createBookingCode() {
    const token = crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
    return "VF-" + localDateString().replace(/-/g, "") + "-" + token;
  }

  function renderBooking(booking) {
    resultCard.replaceChildren();
    const card = document.createElement("div");
    card.className = "senha-result";
    const heading = document.createElement("h3");
    heading.textContent = "Pedido de senha registado";
    card.appendChild(heading);

    const rows = [
      ["Referência", booking.booking_code],
      ["Unidade sanitária", booking.facility_name],
      ["Criança", children.find(c => c.id === booking.child_id)?.full_name || "Criança registada"],
      ["Especialidade", booking.specialty],
      ["Data", booking.appointment_date],
      ["Hora pretendida", String(booking.appointment_time).slice(0, 5)],
      ["Valor", booking.price_mzn + " MT"],
      ["Pagamento", booking.payment_method],
      ["Estado do pagamento", "Pendente de integração/confirmacão"],
      ["Estado do pedido", "Solicitado"]
    ];
    rows.forEach(([label, value]) => {
      const p = document.createElement("p");
      const strong = document.createElement("strong");
      strong.textContent = label + ": ";
      p.append(strong, document.createTextNode(String(value)));
      card.appendChild(p);
    });
    const note = document.createElement("p");
    note.className = "form-note";
    note.textContent = "Guarde esta referência. O pedido foi registado, mas ainda não é um comprovativo de pagamento nem uma confirmação da unidade sanitária.";
    card.appendChild(note);
    const print = document.createElement("button");
    print.type = "button";
    print.className = "confirm print-button";
    print.textContent = "Imprimir pedido";
    print.addEventListener("click", () => window.print());
    card.appendChild(print);
    resultCard.appendChild(card);
  }

  async function submitBooking() {
    if (busy) return;
    showMessage("");
    resultCard.replaceChildren();

    const facilityName = facility.value;
    const childId = childSelect.value;
    const date = dateInput.value;
    const time = timeSelect.value;
    const specialtyValue = specialty.value;
    const price = prices[facilityName];

    if (!facilityName) return showMessage("Seleccione a unidade sanitária.", "error");
    if (!childId) return showMessage("Seleccione a criança.", "error");
    if (!date) return showMessage("Seleccione a data da consulta.", "error");
    if (date < localDateString()) return showMessage("A data não pode estar no passado.", "error");
    if (!time) return showMessage("Seleccione um horário disponível.", "error");
    if (!specialtyValue) return showMessage("Seleccione a especialidade.", "error");
    if (!selectedPayment) return showMessage("Seleccione o método de pagamento pretendido.", "error");
    if (!Number.isFinite(price)) return showMessage("Não foi possível determinar o preço desta unidade.", "error");

    busy = true;
    confirmButton.disabled = true;
    confirmButton.textContent = "A registar pedido...";
    try {
      await window.vfReady;
      const user = await window.vf.requireUser();
      const booking = {
        booking_code: createBookingCode(),
        user_id: user.id,
        child_id: childId,
        facility_name: facilityName,
        specialty: specialtyValue,
        appointment_date: date,
        appointment_time: time,
        price_mzn: price,
        payment_method: selectedPayment,
        payment_status: "pending",
        booking_status: "requested"
      };
      const { data, error } = await window.vf.client
        .from("consultation_bookings")
        .insert(booking)
        .select("*")
        .single();
      if (error) throw error;
      renderBooking(data);
      showMessage("Pedido guardado com sucesso. O pagamento continua pendente.", "success");
      confirmButton.textContent = "Pedido registado";
      confirmButton.disabled = true;
      return;
    } catch (error) {
      console.error("VidaFonte: erro ao registar pedido de consulta", error);
      const detail = error?.message || "Erro desconhecido.";
      if (/consultation_bookings/i.test(detail) && /does not exist|schema cache|relation/i.test(detail)) {
        showMessage("A tabela de pedidos ainda não existe na base de dados. Execute a migração SQL consultation_bookings antes de utilizar esta página.", "error");
      } else if (/row-level security|permission denied|not allowed/i.test(detail)) {
        showMessage("A base de dados bloqueou o registo. Verifique as políticas de segurança da tabela consultation_bookings.", "error");
      } else {
        showMessage("Não foi possível registar o pedido: " + detail, "error");
      }
    } finally {
      if (!resultCard.hasChildNodes()) {
        busy = false;
        confirmButton.disabled = false;
        confirmButton.textContent = "Tentar registar novamente";
      }
    }
  }

  facility.addEventListener("change", updatePrice);
  dateInput.addEventListener("change", buildTimeSlots);
  paymentButtons.forEach(button => button.addEventListener("click", () => selectPayment(button.dataset.payment)));
  confirmButton.addEventListener("click", submitBooking);

  updatePrice();
  buildTimeSlots();
  loadChildren();
})();