// ============================================================================
// Manage-booking page logic: search, edit, pricing feedback, and cancellation.
// ============================================================================

const API_URL = "https://paris-private-backend.onrender.com";

let currentBooking = null;

// Visible texts follow <html lang>; values sent to the API stay unchanged.
const MANAGE_LANG = (() => {
  const lang = String((typeof document !== "undefined" && document.documentElement?.lang) || "en").toLowerCase().split("-")[0];
  return lang === "es" || lang === "it" ? lang : "en";
})();
const MANAGE_TEXT = {
  es: {"Discount": "Descuento", "The discount on this booking cannot be applied to the new fare. Please contact us.": "El descuento de esta reserva no se puede aplicar a la nueva tarifa. Contáctenos.", "Pending confirmation": "Pendiente de confirmación", "Confirmed": "Confirmada", "Modified": "Modificada", "Cancelled": "Cancelada", "Completed": "Completada", "Pending": "Pendiente", "Please enter a valid email and booking reference.": "Indique un correo electrónico y una referencia de reserva válidos.", "Searching reservation...": "Buscando la reserva...", "Booking not found.": "Reserva no encontrada.", "Reservation found successfully.": "Reserva encontrada.", "Server error. Please try again.": "Error del servidor. Inténtelo de nuevo.", "Customer": "Cliente", "Email": "Correo electrónico", "Phone": "Teléfono", "Service": "Servicio", "Trip Type": "Tipo de trayecto", "Round Trip": "Ida y vuelta", "One Way": "Solo ida", "Pickup": "Recogida", "Destination": "Destino", "Date": "Fecha", "Time": "Hora", "Return": "Vuelta", "Vehicle": "Vehículo", "Private van (families and groups)": "Van privada (familias y grupos)", "Passengers": "Pasajeros", "{a} adult(s), {c} child(ren)": "{a} adulto(s), {c} niño(s)", "Suitcases": "Maletas", "Not specified": "No indicado", "Seats": "Sillas", "Baby: {b} · Child: {c}": "Bebé: {b} · Niño: {c}", "Flight": "Vuelo", "Terminal": "Terminal", "Extra luggage vehicle surcharge (included)": "Suplemento de vehículo por equipaje adicional (incluido)", "Total": "Total", "Larger groups travel in several vehicles, on quote. Please contact us.": "Los grupos más grandes viajan en varios vehículos, con presupuesto. Contáctenos.", "For 7 or 8 passengers with 8 or more large suitcases, we prepare a tailored fare. Please contact us.": "Para 7 u 8 pasajeros con 8 o más maletas grandes, preparamos una tarifa a medida. Contáctenos.", "Vehicles arranged by our team for your group": "Vehículos organizados por nuestro equipo para su grupo", "Your group and luggage arrangement is kept as agreed.": "Se mantiene la organización acordada para su grupo y equipaje.", "{n} passenger — Premium Sedan selected.": "{n} pasajero — Sedán premium seleccionado.", "{n} passengers — Premium Sedan selected.": "{n} pasajeros — Sedán premium seleccionado.", "{n} passengers — Private van selected (families and groups).": "{n} pasajeros — Van privada seleccionada (familias y grupos).", "Contact us": "Contáctenos", "{n} passenger": "{n} pasajero", "{n} passengers": "{n} pasajeros", "The sedan accommodates up to 2 passengers. Please select a van and check luggage and child-seat suitability.": "El sedán admite hasta 2 pasajeros. Seleccione una van y compruebe que se adapta al equipaje y a las sillas infantiles.", "Travelling with more than 8 suitcases? Please contact us to arrange a suitable vehicle solution for your group.": "¿Viaja con más de 8 maletas? Contáctenos para organizar una solución de vehículo adecuada para su grupo.", "Please select the number of suitcases.": "Seleccione el número de maletas.", "The sedan accommodates up to 3 large suitcases. Please select a van and check passenger, child-seat and luggage suitability.": "El sedán admite hasta 3 maletas grandes. Seleccione una van y compruebe que se adapta a los pasajeros, las sillas infantiles y el equipaje.", "Saving...": "Guardando...", "Saving your changes...": "Guardando sus cambios...", "Unable to update your booking.": "No se pudo actualizar su reserva.", "Your booking has been successfully updated.": "Su reserva se ha actualizado correctamente.", "Server error. Please try again later.": "Error del servidor. Inténtelo más tarde.", "Save Changes": "Guardar cambios", "Please load a booking first.": "Primero cargue una reserva.", "Cancelling...": "Cancelando...", "Cancellation failed.": "La cancelación no se ha podido realizar.", "Booking cancelled successfully. Emails have been sent.": "Reserva cancelada correctamente. Se han enviado los correos.", "Yes, Cancel Booking": "Sí, cancelar la reserva"},
  it: {"Discount": "Sconto", "The discount on this booking cannot be applied to the new fare. Please contact us.": "Lo sconto di questa prenotazione non può essere applicato alla nuova tariffa. Ci contatti.", "Pending confirmation": "In attesa di conferma", "Confirmed": "Confermata", "Modified": "Modificata", "Cancelled": "Annullata", "Completed": "Completata", "Pending": "In attesa", "Please enter a valid email and booking reference.": "Inserisca un indirizzo e-mail e un riferimento di prenotazione validi.", "Searching reservation...": "Ricerca della prenotazione...", "Booking not found.": "Prenotazione non trovata.", "Reservation found successfully.": "Prenotazione trovata.", "Server error. Please try again.": "Errore del server. Riprovi.", "Customer": "Cliente", "Email": "E-mail", "Phone": "Telefono", "Service": "Servizio", "Trip Type": "Tipo di viaggio", "Round Trip": "Andata e ritorno", "One Way": "Solo andata", "Pickup": "Ritiro", "Destination": "Destinazione", "Date": "Data", "Time": "Ora", "Return": "Ritorno", "Vehicle": "Veicolo", "Private van (families and groups)": "Van privato (famiglie e gruppi)", "Passengers": "Passeggeri", "{a} adult(s), {c} child(ren)": "{a} adulto/i, {c} bambino/i", "Suitcases": "Valigie", "Not specified": "Non indicato", "Seats": "Seggiolini", "Baby: {b} · Child: {c}": "Neonato: {b} · Bambino: {c}", "Flight": "Volo", "Terminal": "Terminal", "Extra luggage vehicle surcharge (included)": "Supplemento veicolo per bagagli extra (incluso)", "Total": "Totale", "Larger groups travel in several vehicles, on quote. Please contact us.": "I gruppi più numerosi viaggiano in più veicoli, su preventivo. Ci contatti.", "For 7 or 8 passengers with 8 or more large suitcases, we prepare a tailored fare. Please contact us.": "Per 7 o 8 passeggeri con 8 o più valigie grandi, prepariamo una tariffa su misura. Ci contatti.", "Vehicles arranged by our team for your group": "Veicoli organizzati dal nostro team per il Suo gruppo", "Your group and luggage arrangement is kept as agreed.": "L’organizzazione concordata per il Suo gruppo e i bagagli resta invariata.", "{n} passenger — Premium Sedan selected.": "{n} passeggero — Berlina premium selezionata.", "{n} passengers — Premium Sedan selected.": "{n} passeggeri — Berlina premium selezionata.", "{n} passengers — Private van selected (families and groups).": "{n} passeggeri — Van privato selezionato (famiglie e gruppi).", "Contact us": "Ci contatti", "{n} passenger": "{n} passeggero", "{n} passengers": "{n} passeggeri", "The sedan accommodates up to 2 passengers. Please select a van and check luggage and child-seat suitability.": "La berlina accoglie fino a 2 passeggeri. Selezioni un van e verifichi che sia adatto a bagagli e seggiolini per bambini.", "Travelling with more than 8 suitcases? Please contact us to arrange a suitable vehicle solution for your group.": "Viaggia con più di 8 valigie? Ci contatti per organizzare una soluzione di veicolo adatta al Suo gruppo.", "Please select the number of suitcases.": "Selezioni il numero di valigie.", "The sedan accommodates up to 3 large suitcases. Please select a van and check passenger, child-seat and luggage suitability.": "La berlina accoglie fino a 3 valigie grandi. Selezioni un van e verifichi che sia adatto a passeggeri, seggiolini per bambini e bagagli.", "Saving...": "Salvataggio...", "Saving your changes...": "Salvataggio delle modifiche...", "Unable to update your booking.": "Impossibile aggiornare la prenotazione.", "Your booking has been successfully updated.": "La prenotazione è stata aggiornata correttamente.", "Server error. Please try again later.": "Errore del server. Riprovi più tardi.", "Save Changes": "Salva le modifiche", "Please load a booking first.": "Carichi prima una prenotazione.", "Cancelling...": "Annullamento...", "Cancellation failed.": "L’annullamento non è riuscito.", "Booking cancelled successfully. Emails have been sent.": "Prenotazione annullata correttamente. Le e-mail sono state inviate.", "Yes, Cancel Booking": "Sì, annulla la prenotazione"}
};
function mbT(text, vars = {}) {
  let out = MANAGE_TEXT[MANAGE_LANG]?.[text] || text;
  Object.keys(vars).forEach(key => { out = out.split("{" + key + "}").join(String(vars[key])); });
  return out;
}

let manageState = {
  isRoundTrip: false,
  isNight: false,
  estimatedBase: 0,
  estimatedNight: 0,
  estimatedTotal: 0,
  estimatedRoundtrip: 0
};

// Basic presence check used before calling the backend.

function required(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function statusLabel(status) {
  const labels = {
    pending: mbT("Pending confirmation"),
    confirmed: mbT("Confirmed"),
    modified: mbT("Modified"),
    cancelled: mbT("Cancelled"),
    completed: mbT("Completed")
  };
  return mbT(labels[status] || status || mbT("Pending"));
}

// Reuse the inline message box for loading, success, and error states.
function showMessage(message, type = "info") {
  const box = document.getElementById("searchError");
  if (!box) {
    alert(message);
    return;
  }

  box.className = `error-message ${type}`;
  box.textContent = message;
  box.style.display = "block";
}

// Reset the search feedback area before a new request.
function clearMessage() {
  const box = document.getElementById("searchError");
  if (!box) return;

  box.textContent = "";
  box.style.display = "none";
}

// Small DOM helpers to keep form mapping readable.
function setValue(id, value) {
  const el = document.getElementById(id);
  if (el) el.value = value ?? "";
}

function getValue(id) {
  return document.getElementById(id)?.value || "";
}

async function findBooking(e) {
  e.preventDefault();
  clearMessage();

  const customerEmail = getValue("emailInput").trim();
  const bookingNumber = getValue("refInput").trim();

  if (!required(customerEmail) || !customerEmail.includes("@") || !required(bookingNumber)) {
    showMessage(mbT("Please enter a valid email and booking reference."), "error");
    return;
  }

  showMessage(mbT("Searching reservation..."), "info");

  try {
    const response = await fetch(`${API_URL}/api/manage/find`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        booking_number: bookingNumber,
        customer_email: customerEmail
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      showMessage(data.message || mbT("Booking not found."), "error");
      return;
    }

    currentBooking = data.booking;

    renderBooking(currentBooking);
    fillModifyForm(currentBooking);
    updateManagePriceSummary();

    showMessage(mbT("Reservation found successfully."), "success");

  } catch (error) {
    console.error(error);
    showMessage(mbT("Server error. Please try again."), "error");
  }
}

// Render the current booking summary returned by the backend.
function renderBooking(booking) {
  const bookingSection = document.getElementById("bookingSection");
  const details = document.getElementById("bookingDetails");
  const statusBadge = document.getElementById("statusBadge");
  const refDisplay = document.getElementById("refDisplay");

  if (!bookingSection || !details) return;

  bookingSection.hidden = false;

  if (statusBadge) {
    statusBadge.textContent = statusLabel(booking.status);
    statusBadge.className = `status ${booking.status || "pending"}`;
  }

  if (refDisplay) {
    refDisplay.textContent = booking.booking_number || "";
  }

  details.innerHTML = `
    <div class="booking-grid">
      <div class="booking-item"><span>${mbT("Customer")}</span>${booking.customer_name || "-"}</div>
      <div class="booking-item"><span>${mbT("Email")}</span>${booking.customer_email || "-"}</div>
      <div class="booking-item"><span>${mbT("Phone")}</span>${booking.customer_phone || "-"}</div>
      <div class="booking-item"><span>${mbT("Service")}</span>${booking.service_type || "-"}</div>
      <div class="booking-item"><span>${mbT("Trip Type")}</span>${mbT(booking.trip_type === "round_trip" ? mbT("Round Trip") : mbT("One Way"))}</div>
      <div class="booking-item"><span>${mbT("Pickup")}</span>${booking.pickup_location || "-"}</div>
      <div class="booking-item"><span>${mbT("Destination")}</span>${booking.destination || "-"}</div>
      <div class="booking-item"><span>${mbT("Date")}</span>${booking.booking_date || "-"}</div>
      <div class="booking-item"><span>${mbT("Time")}</span>${booking.booking_time || "-"}</div>
      <div class="booking-item"><span>${mbT("Return")}</span>${
        booking.return_date || booking.return_time
          ? `${booking.return_date || "-"} ${booking.return_time || ""}`
          : "-"
      }</div>
      <div class="booking-item"><span>${mbT("Vehicle")}</span>${(Number(booking.passengers) || 0) + (Number(booking.children) || 0) > 8 || Number(booking.luggage) > 8 ? mbT("Vehicles arranged by our team for your group") : booking.vehicle_type === "Luxury Van 7 seats" ? mbT("Private van (families and groups)") : (booking.vehicle_type || "-")}</div>
      <div class="booking-item"><span>${mbT("Passengers")}</span>${mbT("{a} adult(s), {c} child(ren)", { a: booking.passengers || "0", c: booking.children || "0" })}</div>
      <div class="booking-item"><span>${mbT("Suitcases")}</span>${booking.luggage ?? mbT("Not specified")}</div>
      <div class="booking-item"><span>${mbT("Seats")}</span>${mbT("Baby: {b} · Child: {c}", { b: booking.baby_seats || "0", c: booking.child_seats || "0" })}</div>
      <div class="booking-item"><span>${mbT("Flight")}</span>${booking.flight_number || "-"}</div>
      <div class="booking-item"><span>${mbT("Terminal")}</span>${booking.terminal || "-"}</div>
      ${Number(booking.luggage_vehicle_surcharge) === 5 ? `<div class="booking-item"><span>${mbT("Extra luggage vehicle surcharge (included)")}</span>5€</div>` : ''}
      ${bookingDiscount(booking) && Number(booking.discount_amount) > 0 ? `<div class="booking-item"><span>${mbT("Discount")}</span>−${formatPrice(booking.discount_amount)}</div>` : ''}
      <div class="booking-item"><span>${mbT("Total")}</span>${booking.price ? formatPrice(booking.price) : "-"}</div>
    </div>
  `;

  const disabled = booking.status === "cancelled";

  const modifyBtn = document.getElementById("modifyBtn");
  const cancelBtn = document.getElementById("cancelBtn");

  if (modifyBtn) modifyBtn.disabled = disabled;
  if (cancelBtn) cancelBtn.disabled = disabled;

  bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function readManageSuitcases() {
  const value = getValue("modLuggage");
  if (value === "more-than-8") return 9;
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : NaN;
}

// Same rule as the reservation form. A booking keeps the quantities it was accepted
// with: those agreed with our team, or those booked online within the 8/8 limits.
function manageCapacity() {
  const adults = Number(getValue("modPassengers")) || 0;
  const children = Number(getValue("modChildren")) || 0;
  const total = adults + children;
  const suitcases = readManageSuitcases();
  const quoteRequired = total > 8 || suitcases > 8 || (total >= 7 && suitcases >= 8);
  const unchanged = Boolean(currentBooking)
    && adults === (Number(currentBooking.passengers) || 0)
    && children === (Number(currentBooking.children) || 0)
    && suitcases === Number(currentBooking.luggage);
  const accepted = quoteRequired && unchanged
    && (Boolean(currentBooking.has_agreed_total) || (total <= 8 && suitcases <= 8));
  return { total, suitcases, accepted, needsContact: quoteRequired && !accepted };
}

function manageQuoteMessage(total, suitcases) {
  if (total > 8) return mbT("Larger groups travel in several vehicles, on quote. Please contact us.");
  if (total >= 7 && suitcases >= 8) return mbT("For 7 or 8 passengers with 8 or more large suitcases, we prepare a tailored fare. Please contact us.");
  return mbT("Travelling with more than 8 suitcases? Please contact us to arrange a suitable vehicle solution for your group.");
}

function updateManageLuggageHint() {
  const hint = document.getElementById("manageLuggageContactHint");
  const { suitcases, needsContact } = manageCapacity();
  if (hint) hint.hidden = !(needsContact && suitcases >= 8);
}

// Quantities agreed with our team may exceed the standard choices: show them exactly.
function setQuantity(id, value) {
  const select = document.getElementById(id);
  if (select?.options && Number(value) > 8 && ![...select.options].some(option => option.value === String(value))) {
    select.add(new Option(String(value), String(value)));
  }
  setValue(id, value);
}

// Prefill the editable form with the latest stored booking values.
function fillModifyForm(booking) {
  setValue("modService", booking.service_type || "");
  setValue("modPickup", booking.pickup_location || "");
  setValue("modDestination", booking.destination || "");

  setValue("modDate", booking.booking_date || "");
  setValue("modTime", booking.booking_time || "");

  setValue("modReturnDate", booking.return_date || "");
  setValue("modReturnTime", booking.return_time || "");

  setValue("modVehicle", booking.vehicle_type || "");

  setQuantity("modPassengers", booking.passengers || "");
  setQuantity("modChildren", booking.children || "0");
  if (Number(booking.luggage) > 8 && !booking.has_agreed_total) setValue("modLuggage", "more-than-8");
  else setQuantity("modLuggage", booking.luggage ?? "");
  const legacyNote = document.getElementById("legacyLuggageNote");
  if (legacyNote) legacyNote.hidden = Number(booking.luggage) !== 5;
  updateManageLuggageHint();

  setValue("modBabySeats", booking.baby_seats || "0");
  setValue("modChildSeats", booking.child_seats || "0");

  setValue("modFlight", booking.flight_number || "");
  setValue("modTerminal", booking.terminal || "");
  setValue("modNotes", booking.notes || "");

  setManageTripMode(booking.trip_type === "round_trip");
  autoSelectManageVehicle();
}

// Keep the return-trip UI in sync with the underlying state flag.
function setManageTripMode(roundTrip) {
  manageState.isRoundTrip = roundTrip;

  const checkbox = document.getElementById("modRoundtrip");
  const row = document.getElementById("modReturnRow");
  const wrapper = document.getElementById("modRoundtripWrapper");
  const check = document.getElementById("modRtCheck");
  const badge = document.getElementById("modRtBadge");

  if (checkbox) checkbox.checked = roundTrip;
  if (row) row.style.display = roundTrip ? "grid" : "none";

  wrapper?.classList.toggle("checked", roundTrip);
  check?.classList.toggle("is-checked", roundTrip);
  badge?.classList.toggle("show", roundTrip);

  updateManagePriceSummary();
}

// Terms of the discount on a booking. An administrator discount is a fixed amount in euros;
// an agreed total already includes it.
function bookingDiscount(booking) {
  if (booking?.promo) return booking.promo;
  const amount = Number(booking?.discount_amount || 0);
  return amount > 0 && !booking.has_agreed_total ? { type: "fixed", value: amount } : null;
}

// Reuse the shared pricing grid so manage-booking stays aligned with reservation.
function calculateManagePrice() {
  const result = calculatePrice({
    service: getValue("modService"),
    passengers: Number(getValue("modPassengers")) || 1,
    children: Number(getValue("modChildren")) || 0,
    luggage: readManageSuitcases(),
    trip_type: manageState.isRoundTrip ? "round_trip" : "one_way",
    time: getValue("modTime"),
    return_time: getValue("modReturnTime")
  });

  const fareFields = {
    service_type: getValue("modService"), trip_type: manageState.isRoundTrip ? "round_trip" : "one_way",
    booking_time: getValue("modTime"), return_time: manageState.isRoundTrip ? getValue("modReturnTime") : null,
    passengers: Number(getValue("modPassengers")) || 1, children: Number(getValue("modChildren")) || 0,
    luggage: readManageSuitcases()
  };
  const fareChanged = currentBooking && Object.entries(fareFields).some(([key, value]) => {
    const normalize = input => ["booking_time", "return_time"].includes(key)
      ? String(input || "").slice(0, 5) : String(input ?? "");
    return normalize(value) !== normalize(currentBooking[key]);
  });
  if (currentBooking && (currentBooking.has_agreed_total || currentBooking.service_type === "other" || !fareChanged)) {
    result.base = Number(currentBooking.original_price || 0);
    result.total = Number(currentBooking.price || 0);
    result.vehicleSurcharge = Number(currentBooking.luggage_vehicle_surcharge) === 5 ? 5 : 0;
    result.night = Number(currentBooking.night_surcharge || 0);
    // An agreed total is all-inclusive: the grid fare behind it is not part of the offer.
    if (currentBooking.has_agreed_total) {
      result.base = result.total;
      result.night = 0;
      result.roundtrip = false;
    }
  }

  manageState.estimatedBase = result.base;
  manageState.estimatedNight = result.night;
  manageState.estimatedVehicleSurcharge = result.vehicleSurcharge;
  // A booking keeps its promo code or administrator discount. The server applies the same rule.
  const promo = bookingDiscount(currentBooking);
  manageState.estimatedDiscount = 0;
  manageState.estimatedTotal = result.total;
  if (promo && !manageCapacity().needsContact) {
    if (!fareChanged) {
      manageState.estimatedDiscount = Number(currentBooking.discount_amount || 0); // Already in the stored total.
    } else {
      manageState.estimatedDiscount = promo.type === "percent"
        ? Math.round(result.total * promo.value / 100) : Math.min(promo.value, result.total);
      manageState.estimatedTotal = result.total - manageState.estimatedDiscount;
    }
  }
  manageState.estimatedRoundtrip = result.roundtrip ? result.base * 2 : 0;
  manageState.isNight = result.night > 0;
}

// Match the vehicle suggestion logic used on the reservation page.
function autoSelectManageVehicle() {
  const { total, suitcases, accepted, needsContact } = manageCapacity();
  updateManageLuggageHint();
  const vehicleEl = document.getElementById("modVehicle");
  const hintEl = document.getElementById("modVehicleHint");
  const hintText = document.getElementById("modVehicleHintText");

  if (!vehicleEl) return;

  if (total <= 0) {
    hintEl?.classList.remove("show");
    return;
  }

  if (needsContact) {
    vehicleEl.value = "";
    if (hintText) hintText.textContent = manageQuoteMessage(total, suitcases);
  } else if (accepted) {
    vehicleEl.value = currentBooking.vehicle_type || "Luxury Van 7 seats";
    if (hintText) hintText.textContent = mbT("Your group and luggage arrangement is kept as agreed.");
  } else if (total <= 2 && (!Number.isFinite(suitcases) || suitcases <= 3)) {
    vehicleEl.value = "Premium Sedan";
    if (hintText) hintText.textContent = mbT(total > 1 ? "{n} passengers — Premium Sedan selected." : "{n} passenger — Premium Sedan selected.", { n: total });
  } else {
    vehicleEl.value = "Luxury Van 7 seats";
    if (hintText) hintText.textContent = mbT("{n} passengers — Private van selected (families and groups).", { n: total });
  }

  hintEl?.classList.add("show");
}

// Refresh the summary card whenever a price-driving field changes.
function updateManagePriceSummary() {
  calculateManagePrice();

  const baseEl = document.getElementById("manageSummaryBase");
  const totalEl = document.getElementById("manageSummaryTotal");
  const passengersRow = document.getElementById("manageSummaryPassengersRow");
  const passengersVal = document.getElementById("manageSummaryPassengers");
  const roundRow = document.getElementById("manageSummaryRoundtripRow");
  const roundVal = document.getElementById("manageSummaryRoundtrip");
  const nightRow = document.getElementById("manageSummaryNightRow");
  const nightVal = document.getElementById("manageSummaryNight");
  const feeRow = document.getElementById("manageSummaryLuggageFeeRow");
  if (feeRow) feeRow.style.display = manageState.estimatedVehicleSurcharge > 0 ? "flex" : "none";
  const { total: totalPassengers, suitcases, needsContact } = manageCapacity();
  const suitcaseRow = document.getElementById("manageSummarySuitcasesRow");
  const suitcaseValue = document.getElementById("manageSummarySuitcases");
  if (suitcaseRow) suitcaseRow.style.display = Number.isFinite(suitcases) ? "flex" : "none";
  if (suitcaseValue) suitcaseValue.textContent = needsContact && suitcases > 8 ? mbT("Contact us") : String(suitcases);

  const discountRow = document.getElementById("manageSummaryDiscountRow");
  if (discountRow) discountRow.style.display = manageState.estimatedDiscount > 0 ? "flex" : "none";
  const discountVal = document.getElementById("manageSummaryDiscount");
  if (discountVal) discountVal.textContent = "−" + formatPrice(manageState.estimatedDiscount);
  if (feeRow && needsContact) feeRow.style.display = "none";
  if (baseEl) baseEl.textContent = needsContact ? mbT("Contact us") : formatPrice(manageState.estimatedBase);
  if (totalEl) totalEl.textContent = needsContact ? mbT("Contact us") : formatPrice(manageState.estimatedTotal);

  if (passengersRow) passengersRow.style.display = totalPassengers > 0 ? "flex" : "none";
  if (passengersVal && totalPassengers > 0) {
    passengersVal.textContent = mbT(totalPassengers > 1 ? "{n} passengers" : "{n} passenger", { n: totalPassengers });
  }

  if (roundRow) roundRow.style.display = !needsContact && manageState.isRoundTrip && manageState.estimatedRoundtrip > 0 ? "flex" : "none";
  if (roundVal) roundVal.textContent = formatPrice(manageState.estimatedRoundtrip);

  if (nightRow) nightRow.style.display = !needsContact && manageState.isNight ? "flex" : "none";
  if (nightVal) nightVal.textContent = "+" + formatPrice(manageState.estimatedNight);
}

// Submit the modified trip details and refresh the page state with the response.
async function saveModification(e) {
  e.preventDefault();

  if (!currentBooking) {
    showMessage(mbT("Please load a booking first."), "error");
    return;
  }

  const { total: people, suitcases, needsContact } = manageCapacity();
  if (needsContact && people > 8) {
    showMessage(manageQuoteMessage(people, suitcases), "error");
    return;
  }
  if (people > 2 && getValue("modVehicle") === "Premium Sedan") {
    showMessage(mbT("The sedan accommodates up to 2 passengers. Please select a van and check luggage and child-seat suitability."), "error");
    return;
  }

  updateManageLuggageHint();
  if (!Number.isFinite(suitcases) || needsContact) {
    showMessage(needsContact ? manageQuoteMessage(people, suitcases) : mbT("Please select the number of suitcases."), "error");
    document.getElementById("modLuggage")?.focus();
    return;
  }
  if (suitcases > 3 && getValue("modVehicle") === "Premium Sedan") {
    showMessage(mbT("The sedan accommodates up to 3 large suitcases. Please select a van and check passenger, child-seat and luggage suitability."), "error");
    return;
  }

  const submitBtn = document.querySelector("#modifyForm .submit-btn");
  if (submitBtn?.disabled) return;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = mbT("Saving...");
  }

  showMessage(mbT("Saving your changes..."), "info");

  const payload = {
    booking_number: currentBooking.booking_number,
    customer_email: currentBooking.customer_email,

    service_type: getValue("modService"),
    trip_type: manageState.isRoundTrip ? "round_trip" : "one_way",

    booking_date: getValue("modDate"),
    booking_time: getValue("modTime"),

    return_date: manageState.isRoundTrip ? getValue("modReturnDate") : null,
    return_time: manageState.isRoundTrip ? getValue("modReturnTime") : null,

    pickup_location: getValue("modPickup").trim(),
    destination: getValue("modDestination").trim(),

    vehicle_type: getValue("modVehicle"),

    passengers: Number(getValue("modPassengers")) || 1,
    children: Number(getValue("modChildren")) || 0,
    luggage: suitcases,
    pricing_version: "van-luggage-v1",

    baby_seats: Number(getValue("modBabySeats")) || 0,
    child_seats: Number(getValue("modChildSeats")) || 0,

    flight_number: getValue("modFlight").trim(),
    terminal: getValue("modTerminal").trim(),
    notes: getValue("modNotes").trim()
  };

  try {
    const response = await fetch(`${API_URL}/api/manage/modify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...await window.PPATEmailOperations.headers("modify", payload)
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      showMessage(result.message ? mbT(result.message) : mbT("Unable to update your booking."), "error");
      return;
    }

    window.PPATEmailOperations.complete("modify");
    currentBooking = result.booking;

    renderBooking(currentBooking);
    fillModifyForm(currentBooking);
    updateManagePriceSummary();

    const section = document.getElementById("modifySection");
    if (section) section.hidden = true;

    showMessage(mbT("Your booking has been successfully updated."), "success");

  } catch (err) {
    console.error(err);
    showMessage(mbT("Server error. Please try again later."), "error");

  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = mbT("Save Changes");
    }
  }
}

// Cancel the booking after the user confirms the modal dialog.
async function cancelBooking() {
  if (!currentBooking) {
    showMessage(mbT("Please load a booking first."), "error");
    return;
  }

  const btn = document.getElementById("modalConfirmBtn");
  if (btn?.disabled) return;
  if (btn) {
    btn.disabled = true;
    btn.textContent = mbT("Cancelling...");
  }

  try {
    const response = await fetch(`${API_URL}/api/manage/cancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...await window.PPATEmailOperations.headers("cancel", { booking_number: currentBooking.booking_number, customer_email: currentBooking.customer_email })
      },
      body: JSON.stringify({
        booking_number: currentBooking.booking_number,
        customer_email: currentBooking.customer_email
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      showMessage(data.message || mbT("Cancellation failed."), "error");
      return;
    }

    window.PPATEmailOperations.complete("cancel");
    currentBooking = data.booking;
    renderBooking(currentBooking);

    const modal = document.getElementById("cancelModal");
    if (modal) modal.hidden = true;

    showMessage(mbT("Booking cancelled successfully. Emails have been sent."), "success");

  } catch (error) {
    console.error(error);
    showMessage(mbT("Server error. Please try again."), "error");

  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = mbT("Yes, Cancel Booking");
    }
  }
}

// Bind all fields that should trigger a live price refresh.
function initManageEvents() {
  const ids = [
    "modService",
    "modPassengers",
    "modChildren",
    "modLuggage",
    "modDate",
    "modTime",
    "modReturnDate",
    "modReturnTime",
    "modVehicle",
    "modBabySeats",
    "modChildSeats"
  ];

  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    el.addEventListener("input", () => {
      if (id === "modPassengers" || id === "modChildren" || id === "modLuggage") autoSelectManageVehicle();
      updateManagePriceSummary();
    });
    el.addEventListener("change", () => {
      if (id === "modPassengers" || id === "modChildren" || id === "modLuggage") autoSelectManageVehicle();
      updateManagePriceSummary();
    });
  });

  const roundtrip = document.getElementById("modRoundtrip");
  if (roundtrip) {
    roundtrip.addEventListener("change", () => {
      setManageTripMode(roundtrip.checked);
    });
  }

  document.getElementById("modVehicle")?.addEventListener("change", () => {
    document.getElementById("modVehicleHint")?.classList.remove("show");
  });
}

// Wire the page once the DOM is ready.
document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.getElementById("searchForm");
  const modifyForm = document.getElementById("modifyForm");

  const modifyBtn = document.getElementById("modifyBtn");
  const cancelBtn = document.getElementById("cancelBtn");

  const cancelModifyBtn = document.getElementById("cancelModifyBtn");

  const cancelModal = document.getElementById("cancelModal");
  const modalKeepBtn = document.getElementById("modalKeepBtn");
  const modalConfirmBtn = document.getElementById("modalConfirmBtn");

  if (searchForm) searchForm.addEventListener("submit", findBooking);
  if (modifyForm) modifyForm.addEventListener("submit", saveModification);

  if (modifyBtn) {
    modifyBtn.addEventListener("click", () => {
      const section = document.getElementById("modifySection");
      if (section) {
        section.hidden = false;
        section.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

  if (cancelModifyBtn) {
    cancelModifyBtn.addEventListener("click", () => {
      const section = document.getElementById("modifySection");
      if (section) section.hidden = true;
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      if (cancelModal) cancelModal.hidden = false;
    });
  }

  if (modalKeepBtn) {
    modalKeepBtn.addEventListener("click", () => {
      if (cancelModal) cancelModal.hidden = true;
    });
  }

  if (modalConfirmBtn) {
    modalConfirmBtn.addEventListener("click", cancelBooking);
  }

  initManageEvents();
});
