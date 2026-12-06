const CATEGORIES = [
  {
    id: "sisanje-njega",
    title: "Šišanje, pranje, feniranje i njega",
    services: [
      { id: "s1", name: "Muško šišanje + pranje", duration: 35, price: 15 },
      { id: "s2", name: "Žensko šišanje, pranje i feniranje", duration: 60, price: 30 },
      { id: "s3", name: "Feniranje / svečana frizura", duration: 60, price: 35 },
      { id: "s4", name: "Dubinska njega / botox kose", duration: 60, price: 50 },
      { id: "s5", name: "Keratinsko ispravljanje kose", duration: 150, price: 140 },
      { id: "s6", name: "Nadogradnja kose (konsultacije i ugradnja)", duration: 120, price: 120 }
    ]
  },
  {
    id: "boje-tehnike",
    title: "Bojenje, posvjetljivanje i tehnike",
    services: [
      { id: "b1", name: "Preliv", duration: 45, price: 35 },
      { id: "b2", name: "Pramenovi", duration: 120, price: 85 },
      { id: "b3", name: "Dekolorizacija", duration: 120, price: 90 },
      { id: "b4", name: "Balayage", duration: 180, price: 130 },
      { id: "b5", name: "AirTouch", duration: 180, price: 150 }
    ]
  }
];

const TIMES = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30", "18:00"];

let currentTab = "all";
let selectedIds = new Set(["s1"]);
let selectedTime = null;
let bookedTimesForCurrentDate = [];

const tabsEl = document.getElementById("tabs");
const listEl = document.getElementById("servicesList");
const slotsEl = document.getElementById("slotsList");
const bookedNoteEl = document.getElementById("bookedNote");
const summaryEl = document.getElementById("summaryBox");
const confirmEl = document.getElementById("confirmBox");
const errorEl = document.getElementById("errorBox");
const bookBtn = document.getElementById("bookBtn");
const dateField = document.getElementById("dateField");

const today = new Date();
const yyyy = today.getFullYear();
const mm = String(today.getMonth() + 1).padStart(2, "0");
const dd = String(today.getDate()).padStart(2, "0");
dateField.value = `${yyyy}-${mm}-${dd}`;

function flatServices() {
  return CATEGORIES.flatMap((c) => c.services);
}

function showError(msg) {
  confirmEl.style.display = "none";
  errorEl.style.display = "block";
  errorEl.textContent = msg;
}

function showSuccess(msg) {
  errorEl.style.display = "none";
  confirmEl.style.display = "block";
  confirmEl.textContent = msg;
}

function renderTabs() {
  const items = [
    { id: "all", title: "Sve usluge" },
    ...CATEGORIES.map((c) => ({ id: c.id, title: c.title }))
  ];

  tabsEl.innerHTML = items.map((item) => `
    <button type="button" class="tab-btn ${currentTab === item.id ? "active" : ""}" data-tab="${item.id}">
      ${item.title}
    </button>
  `).join("");

  tabsEl.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentTab = btn.dataset.tab;
      renderTabs();
      renderServices();
    });
  });
}

function renderServices() {
  const visible = currentTab === "all"
    ? CATEGORIES
    : CATEGORIES.filter((c) => c.id === currentTab);

  listEl.innerHTML = visible.map((cat) => `
    <div class="category-card">
      <div class="category-head">
        <span class="count-badge">${cat.services.length}</span>
        <h2 class="category-title">${cat.title}</h2>
      </div>
      ${cat.services.map((srv) => {
        const active = selectedIds.has(srv.id);
        return `
          <div class="service-row ${active ? "selected" : ""}" data-id="${srv.id}">
            <div>
              <div class="service-name">${srv.name}</div>
              <div class="service-time">${srv.duration} min</div>
            </div>
            <div class="service-actions">
              <span class="service-price">${srv.price} KM</span>
              <button type="button" class="pick-btn">${active ? "Odabrano" : "Izaberi"}</button>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `).join("");

  listEl.querySelectorAll(".service-row").forEach((row) => {
    row.addEventListener("click", () => {
      const id = row.dataset.id;
      if (selectedIds.has(id)) {
        selectedIds.delete(id);
      } else {
        selectedIds.add(id);
      }
      renderServices();
      renderSummary();
    });
  });
}

function renderSlots() {
  const day = dateField.value;
  const booked = bookedTimesForCurrentDate;

  if (selectedTime && booked.includes(selectedTime)) {
    selectedTime = null;
  }

  const firstFree = TIMES.find((t) => !booked.includes(t)) || null;
  if (!selectedTime && firstFree) {
    selectedTime = firstFree;
  }

  slotsEl.innerHTML = TIMES.map((t) => {
    const isBooked = booked.includes(t);
    const isActive = !isBooked && selectedTime === t;
    return `
      <button
        type="button"
        class="slot-btn ${isBooked ? "booked" : ""} ${isActive ? "active" : ""}"
        data-time="${t}"
        ${isBooked ? "disabled" : ""}
      >
        ${t}${isBooked ? " · Zauzeto" : ""}
      </button>
    `;
  }).join("");

  if (!firstFree) {
    bookedNoteEl.textContent = `Svi termini za ${day} su zauzeti. Izaberi drugi datum.`;
    bookBtn.disabled = true;
  } else if (booked.length) {
    bookedNoteEl.textContent = `Zauzeti termini za ${day}: ${booked.join(", ")}`;
    bookBtn.disabled = false;
  } else {
    bookedNoteEl.textContent = `Svi termini za ${day} su slobodni.`;
    bookBtn.disabled = false;
  }

  slotsEl.querySelectorAll(".slot-btn:not(:disabled)").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedTime = btn.dataset.time;
      renderSlots();
      renderSummary();
    });
  });
}

function renderSummary() {
  const chosen = flatServices().filter((s) => selectedIds.has(s.id));
  if (!chosen.length) {
    summaryEl.innerHTML = "Odaberi barem jednu uslugu iz liste iznad.";
    return;
  }

  const mins = chosen.reduce((sum, s) => sum + s.duration, 0);
  const total = chosen.reduce((sum, s) => sum + s.price, 0);
  const day = dateField.value || "—";
  const timeLabel = selectedTime || "Nema slobodnog termina";

  summaryEl.innerHTML = `
    <div><strong>Izabrane usluge:</strong> ${chosen.map((s) => s.name).join(", ")}</div>
    <div><strong>Termin:</strong> ${day} u ${timeLabel}</div>
    <div><strong>Okvirno trajanje i cijena:</strong> ${mins} min · <strong>${total} KM</strong></div>
  `;
}

async function fetchBookedSlots() {
  const day = dateField.value;
  if (!day) return;
  bookedNoteEl.textContent = "Provjera zauzetih termina...";
  try {
    const res = await fetch(`/api/bookings?date=${encodeURIComponent(day)}`);
    const data = await res.json();
    if (!res.ok) {
      showError(data.error || "Greška pri učitavanju termina.");
      return;
    }
    bookedTimesForCurrentDate = Array.isArray(data.bookedTimes) ? data.bookedTimes : [];
    renderSlots();
    renderSummary();
  } catch {
    showError("Nije uspjelo učitavanje termina sa servera.");
  }
}

dateField.addEventListener("change", async () => {
  selectedTime = null;
  confirmEl.style.display = "none";
  errorEl.style.display = "none";
  await fetchBookedSlots();
});

bookBtn.addEventListener("click", async () => {
  const chosen = flatServices().filter((s) => selectedIds.has(s.id));
  const fullName = document.getElementById("nameField").value.trim();
  const phone = document.getElementById("phoneField").value.trim();
  const day = dateField.value;

  if (!chosen.length) {
    showError("Odaberi barem jednu uslugu.");
    return;
  }
  if (!day || !selectedTime) {
    showError("Nema slobodnog termina za izabrani datum.");
    return;
  }
  if (!fullName || !phone) {
    showError("Unesi ime i prezime i broj telefona.");
    return;
  }

  bookBtn.disabled = true;
  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: day,
        time: selectedTime,
        name: fullName,
        phone,
        services: chosen.map((s) => s.name)
      })
    });

    const data = await res.json();
    if (!res.ok) {
      if (Array.isArray(data.bookedTimes)) {
        bookedTimesForCurrentDate = data.bookedTimes;
        renderSlots();
      }
      showError(data.error || "Rezervacija nije uspjela.");
      bookBtn.disabled = false;
      return;
    }

    bookedTimesForCurrentDate = data.bookedTimes || bookedTimesForCurrentDate;
    showSuccess(`Termin ${day} u ${data.booking.time} je zakazan za ${fullName} i sada je označen kao zauzet svima.`);
    selectedTime = null;
    renderSlots();
    renderSummary();
  } catch {
    showError("Greška pri slanju rezervacije.");
    bookBtn.disabled = false;
  }
});

renderTabs();
renderServices();
renderSummary();
fetchBookedSlots();
