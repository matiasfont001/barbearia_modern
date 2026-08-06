const API = "/api";
const times = ["09:00","09:30","10:00","10:30","11:00","11:30","13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30","18:00","18:30","19:00"];

async function loadData() {
  const [servicesRes, barbersRes] = await Promise.all([
    fetch(`${API}/services`), fetch(`${API}/barbers`)
  ]);
  const services = await servicesRes.json();
  const barbers = await barbersRes.json();

  document.getElementById("serviceGrid").innerHTML = services.map((s,i) => `
    <article class="service">
      <div class="icon">${["✂","◈","✦","⌁"][i]}</div>
      <h3>${s.name}</h3>
      <p>${s.duration} minutos de atendimento</p>
      <span class="price">R$ ${s.price.toFixed(2).replace(".",",")}</span>
    </article>`).join("");

  document.getElementById("serviceSelect").innerHTML =
    `<option value="">Selecione</option>` +
    services.map(s => `<option value="${s.id}">${s.name} — R$ ${s.price.toFixed(2).replace(".",",")}</option>`).join("");

  document.getElementById("barberSelect").innerHTML =
    `<option value="">Selecione</option>` +
    barbers.map(b => `<option value="${b.id}">${b.name} — ${b.specialty}</option>`).join("");

  document.getElementById("barberGrid").innerHTML = barbers.map((b,i) => `
    <article class="barber">
      <div class="barber-img"></div>
      <div class="barber-info"><h3>${b.name}</h3><p>${b.specialty}</p></div>
    </article>`).join("");
}

async function updateTimes() {
  const date = document.getElementById("dateInput").value;
  const barberId = document.getElementById("barberSelect").value;
  const select = document.getElementById("timeSelect");
  if (!date || !barberId) {
    select.innerHTML = '<option value="">Selecione data e barbeiro</option>';
    return;
  }

  const res = await fetch(`${API}/appointments?date=${encodeURIComponent(date)}&barberId=${barberId}`);
  const booked = await res.json();
  const available = times.filter(t => !booked.some(a => a.time === t));
  select.innerHTML = available.length
    ? '<option value="">Selecione</option>' + available.map(t => `<option>${t}</option>`).join("")
    : '<option value="">Sem horários disponíveis</option>';
}

document.getElementById("dateInput").min = new Date().toISOString().split("T")[0];
document.getElementById("dateInput").addEventListener("change", updateTimes);
document.getElementById("barberSelect").addEventListener("change", updateTimes);

document.getElementById("bookingForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = new FormData(e.target);
  const data = Object.fromEntries(form.entries());
  const msg = document.getElementById("formMessage");
  msg.textContent = "Confirmando...";
  msg.className = "form-message";

  try {
    const res = await fetch(`${API}/appointments`, {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(data)
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || "Não foi possível agendar.");

    document.getElementById("successText").textContent =
      `${result.name}, seu ${result.service.toLowerCase()} com ${result.barber} foi reservado para ${result.date.split("-").reverse().join("/")} às ${result.time}.`;
    document.getElementById("successModal").classList.add("show");
    e.target.reset();
    updateTimes();
    msg.textContent = "";
  } catch (err) {
    msg.textContent = err.message;
    msg.className = "form-message error";
  }
});

function closeModal(){ document.getElementById("successModal").classList.remove("show"); }

loadData();