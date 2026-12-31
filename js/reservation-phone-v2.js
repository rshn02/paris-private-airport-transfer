// ============================================================================
// Reservation page logic: pricing, validation, admin tools, and submission.
// ============================================================================

const NIGHT_SURCHARGE = 10;
const ANALYTICS_FORM_VERSION = 'reservation_main_v1';

// Visible texts follow <html lang>; values sent to the booking API stay unchanged.
const RES_LANG = (() => {
    const lang = String(document.documentElement?.lang || 'en').toLowerCase().split('-')[0];
    return lang === 'es' || lang === 'it' ? lang : 'en';
})();
const RES_TEXT = {
    es: {"Promo code {v}": "Código promocional {v}", "Promo code applied.": "Código promocional aplicado.", "Please enter a promo code.": "Introduzca un código promocional.", "Checking the promo code...": "Comprobando el código promocional...", "This promo code is not valid.": "Este código promocional no es válido.", "This promo code has expired.": "Este código promocional ha caducado.", "This promo code has reached its maximum number of uses.": "Este código promocional ha alcanzado su número máximo de usos.", "This promo code has already been used with this email address.": "Este código promocional ya se ha utilizado con este correo electrónico.", "This promo code cannot be applied to this fare.": "Este código promocional no se puede aplicar a esta tarifa.", "Too many attempts. Please try again in a few minutes.": "Demasiados intentos. Inténtelo de nuevo en unos minutos.", "The promo code could not be checked. Please try again, or remove it to continue.": "No se ha podido comprobar el código promocional. Inténtelo de nuevo o bórrelo para continuar.", "Fare on request": "Tarifa a consultar", "Several vehicles": "Varios vehículos", "Arranged by our team for this booking": "Organizado por nuestro equipo para esta reserva", "Up to 7 large suitcases for 7–8 passengers; beyond that, on quote.": "Hasta 7 maletas grandes para 7–8 pasajeros; a partir de ahí, con presupuesto.", "Larger groups travel in several vehicles: the fare is on request.": "Los grupos más grandes viajan en varios vehículos: la tarifa es a consultar.", "For 7 or 8 passengers with 8 or more large suitcases, we prepare a tailored fare for you. Please contact us.": "Para 7 u 8 pasajeros con 8 o más maletas grandes, le preparamos una tarifa a medida. Contáctenos.", "For larger groups, your transfer is arranged with several vehicles and the fare is on request. Please contact us.": "Para grupos más grandes, su traslado se organiza con varios vehículos y la tarifa es a consultar. Contáctenos.", "For more than 8 large suitcases, we arrange a suitable vehicle solution and prepare a tailored fare for you. Please contact us.": "Para más de 8 maletas grandes, organizamos una solución de vehículo adecuada y le preparamos una tarifa a medida. Contáctenos.", "Please indicate the number of adults.": "Indique el número de adultos.", "Please enter whole numbers for passengers and suitcases.": "Introduzca números enteros para los pasajeros y las maletas.", "Please enter a custom price greater than 0 for this group or luggage count.": "Introduzca un precio personalizado superior a 0 para este grupo o número de maletas.", "Hello, I would like a quote for a private transfer.": "Hola, me gustaría recibir un presupuesto para un traslado privado.", "Route": "Trayecto", "Service": "Servicio", "Date": "Fecha", "Return": "Vuelta", "Passengers": "Pasajeros", "Large suitcases": "Maletas grandes", "more than 8": "más de 8", "children included": "niños incluidos", "Please sign in as an administrator first.": "Inicie sesión primero como administrador.", "Entrez un prix valide supérieur à 0€": "Introduzca un precio válido superior a 0 €", "Prix manuel : {v}€ (pending server validation)": "Precio manual: {v} € (pendiente de validación del servidor)", "Enter a valid discount value": "Introduzca un descuento válido", "Percentage discount cannot exceed 100%.": "El descuento en porcentaje no puede superar el 100 %.", "Promotion applied: {v} (pending server validation)": "Promoción aplicada: {v} (pendiente de validación del servidor)", "No automatic fare — enter a custom price": "Sin tarifa automática — introduzca un precio personalizado", "{n} passenger": "{n} pasajero", "{n} passengers": "{n} pasajeros", "Discount": "Descuento", "Custom price required": "Precio personalizado necesario", "Outbound {v}€ + Return {v}€": "Ida {v} € + Vuelta {v} €", "Please select the number of suitcases.": "Seleccione el número de maletas.", "The sedan accommodates up to 3 large suitcases. Please select a van and check passenger, child-seat and luggage suitability.": "El sedán admite hasta 3 maletas grandes. Seleccione una van y compruebe que se adapta a los pasajeros, las sillas infantiles y el equipaje.", "The sedan accommodates up to 2 passengers. Please select a van and check luggage and child-seat suitability.": "El sedán admite hasta 2 pasajeros. Seleccione una van y compruebe que se adapta al equipaje y a las sillas infantiles.", "Your private vehicle": "Su vehículo privado", "Add your passengers and suitcases to see your vehicle.": "Indique sus pasajeros y maletas para ver su vehículo.", "A tailored transfer for your group": "Un traslado a medida para su grupo", "Please contact us for a quote.": "Contáctenos para obtener un presupuesto.", "Private Sedan": "Sedán privado", "Private Van": "Van privada", "1–2 passengers · Up to 3 large suitcases": "1–2 pasajeros · Hasta 3 maletas grandes", "Ideal for families and groups · Configuration to confirm": "Ideal para familias y grupos · Configuración por confirmar", "Please enter and apply a custom price greater than 0 for Other.": "Introduzca y aplique un precio personalizado superior a 0 para Otro.", "La date doit être dans le futur": "La fecha debe ser futura", "Sign out could not be completed. Please try again.": "No se pudo cerrar la sesión. Inténtelo de nuevo.", "⏳ Sending...": "⏳ Enviando...", "Unable to verify administrator access. Please sign in again.": "No se puede verificar el acceso de administrador. Inicie sesión de nuevo.", "Your admin session has expired. Please sign in again.": "Su sesión de administrador ha caducado. Inicie sesión de nuevo.", "Server error": "Error del servidor", "Error while sending the booking.": "Error al enviar la reserva.", "Send Booking Request": "Enviar la solicitud de reserva", "Charles de Gaulle Airport (CDG)": "Aeropuerto Charles de Gaulle (CDG)", "Paris Orly Airport (ORY)": "Aeropuerto París-Orly (ORY)", "Beauvais Airport (BVA)": "Aeropuerto de Beauvais (BVA)"},
    it: {"Promo code {v}": "Codice promozionale {v}", "Promo code applied.": "Codice promozionale applicato.", "Please enter a promo code.": "Inserisca un codice promozionale.", "Checking the promo code...": "Verifica del codice promozionale...", "This promo code is not valid.": "Questo codice promozionale non è valido.", "This promo code has expired.": "Questo codice promozionale è scaduto.", "This promo code has reached its maximum number of uses.": "Questo codice promozionale ha raggiunto il numero massimo di utilizzi.", "This promo code has already been used with this email address.": "Questo codice promozionale è già stato utilizzato con questo indirizzo e-mail.", "This promo code cannot be applied to this fare.": "Questo codice promozionale non può essere applicato a questa tariffa.", "Too many attempts. Please try again in a few minutes.": "Troppi tentativi. Riprovi tra qualche minuto.", "The promo code could not be checked. Please try again, or remove it to continue.": "Non è stato possibile verificare il codice promozionale. Riprovi oppure lo cancelli per continuare.", "Fare on request": "Tariffa su richiesta", "Several vehicles": "Più veicoli", "Arranged by our team for this booking": "Organizzato dal nostro team per questa prenotazione", "Up to 7 large suitcases for 7–8 passengers; beyond that, on quote.": "Fino a 7 valigie grandi per 7–8 passeggeri; oltre, su preventivo.", "Larger groups travel in several vehicles: the fare is on request.": "I gruppi più numerosi viaggiano in più veicoli: la tariffa è su richiesta.", "For 7 or 8 passengers with 8 or more large suitcases, we prepare a tailored fare for you. Please contact us.": "Per 7 o 8 passeggeri con 8 o più valigie grandi, Le prepariamo una tariffa su misura. Ci contatti.", "For larger groups, your transfer is arranged with several vehicles and the fare is on request. Please contact us.": "Per gruppi più numerosi, il transfer viene organizzato con più veicoli e la tariffa è su richiesta. Ci contatti.", "For more than 8 large suitcases, we arrange a suitable vehicle solution and prepare a tailored fare for you. Please contact us.": "Per più di 8 valigie grandi, organizziamo una soluzione di veicolo adatta e Le prepariamo una tariffa su misura. Ci contatti.", "Please indicate the number of adults.": "Indichi il numero di adulti.", "Please enter whole numbers for passengers and suitcases.": "Inserisca numeri interi per passeggeri e valigie.", "Please enter a custom price greater than 0 for this group or luggage count.": "Inserisca un prezzo personalizzato superiore a 0 per questo gruppo o numero di valigie.", "Hello, I would like a quote for a private transfer.": "Buongiorno, vorrei un preventivo per un transfer privato.", "Route": "Tragitto", "Service": "Servizio", "Date": "Data", "Return": "Ritorno", "Passengers": "Passeggeri", "Large suitcases": "Valigie grandi", "more than 8": "più di 8", "children included": "bambini inclusi", "Please sign in as an administrator first.": "Acceda prima come amministratore.", "Entrez un prix valide supérieur à 0€": "Inserisca un prezzo valido superiore a 0 €", "Prix manuel : {v}€ (pending server validation)": "Prezzo manuale: {v} € (in attesa di convalida del server)", "Enter a valid discount value": "Inserisca uno sconto valido", "Percentage discount cannot exceed 100%.": "Lo sconto percentuale non può superare il 100 %.", "Promotion applied: {v} (pending server validation)": "Promozione applicata: {v} (in attesa di convalida del server)", "No automatic fare — enter a custom price": "Nessuna tariffa automatica — inserisca un prezzo personalizzato", "{n} passenger": "{n} passeggero", "{n} passengers": "{n} passeggeri", "Discount": "Sconto", "Custom price required": "Prezzo personalizzato necessario", "Outbound {v}€ + Return {v}€": "Andata {v} € + Ritorno {v} €", "Please select the number of suitcases.": "Selezioni il numero di valigie.", "The sedan accommodates up to 3 large suitcases. Please select a van and check passenger, child-seat and luggage suitability.": "La berlina accoglie fino a 3 valigie grandi. Selezioni un van e verifichi che sia adatto a passeggeri, seggiolini per bambini e bagagli.", "The sedan accommodates up to 2 passengers. Please select a van and check luggage and child-seat suitability.": "La berlina accoglie fino a 2 passeggeri. Selezioni un van e verifichi che sia adatto a bagagli e seggiolini per bambini.", "Your private vehicle": "Il Suo veicolo privato", "Add your passengers and suitcases to see your vehicle.": "Indichi passeggeri e valigie per vedere il Suo veicolo.", "A tailored transfer for your group": "Un transfer su misura per il Suo gruppo", "Please contact us for a quote.": "Ci contatti per un preventivo.", "Private Sedan": "Berlina privata", "Private Van": "Van privato", "1–2 passengers · Up to 3 large suitcases": "1–2 passeggeri · Fino a 3 valigie grandi", "Ideal for families and groups · Configuration to confirm": "Ideale per famiglie e gruppi · Configurazione da confermare", "Please enter and apply a custom price greater than 0 for Other.": "Inserisca e applichi un prezzo personalizzato superiore a 0 per Altro.", "La date doit être dans le futur": "La data deve essere futura", "Sign out could not be completed. Please try again.": "Non è stato possibile uscire. Riprovi.", "⏳ Sending...": "⏳ Invio in corso...", "Unable to verify administrator access. Please sign in again.": "Impossibile verificare l’accesso amministratore. Acceda di nuovo.", "Your admin session has expired. Please sign in again.": "La sessione amministratore è scaduta. Acceda di nuovo.", "Server error": "Errore del server", "Error while sending the booking.": "Errore durante l’invio della prenotazione.", "Send Booking Request": "Invia la richiesta di prenotazione", "Charles de Gaulle Airport (CDG)": "Aeroporto Charles de Gaulle (CDG)", "Paris Orly Airport (ORY)": "Aeroporto Parigi Orly (ORY)", "Beauvais Airport (BVA)": "Aeroporto di Beauvais (BVA)"}
};
const RES_CONTACT_PATH = { en: '/contact', es: '/es/contacto', it: '/it/contatti' }[RES_LANG];
function resT(text, vars = {}) {
    let out = RES_TEXT[RES_LANG]?.[text] || text;
    Object.keys(vars).forEach(key => { out = out.split('{' + key + '}').join(String(vars[key])); });
    return out;
}

let bookingFormStartedTracked = false;
let bookingSubmitSuccessTracked = false;

let state = {
    isRoundTrip : false,
    isNight     : false,
    adminMode   : false,
    customPrice : null,
    promoAmount : 0,
    promoType   : 'fixed',
    promoLabel  : '',
    promoCode   : null,
};

function trackAnalyticsEvent(name, params = {}) {
    if (window.PPATMarketing?.trackEvent) {
        return window.PPATMarketing.trackEvent(name, params);
    }

    return false;
}

function bookingPagePath() {
    return window.PPATMarketing?.publicPath?.(window.location.pathname)
        || window.location.pathname.replace(/\.html$/i, '')
        || '/';
}

function trackBookingPageView() {
    trackAnalyticsEvent('booking_page_view', {
        page_path: bookingPagePath(),
        form_version: ANALYTICS_FORM_VERSION
    });
}

function trackBookingFormStart() {
    if (bookingFormStartedTracked) return;

    bookingFormStartedTracked = trackAnalyticsEvent('booking_form_start', {
        page_path: bookingPagePath(),
        form_version: ANALYTICS_FORM_VERSION,
        service: document.getElementById('service')?.value || undefined
    });
}

function trackBookingSubmitSuccess(serviceType, tripType) {
    if (bookingSubmitSuccessTracked) return;

    bookingSubmitSuccessTracked = trackAnalyticsEvent('booking_submit_success', {
        page_path: bookingPagePath(),
        form_version: ANALYTICS_FORM_VERSION,
        service_type: serviceType || 'unknown',
        service: serviceType || 'unknown',
        trip_type: tripType || 'unknown',
        success: true
    });
}


// Pricing grid keyed by service and passenger count.
// Services capped at 8 passengers omit the higher indexes on purpose.
const PRICING = {
    // CDG → Paris
    'cdg-paris': {
        1:80,  2:80,  3:90,  4:100, 5:110,
        6:110, 7:120, 8:130, 9:210, 10:220,
        11:220, 12:220, 13:240, 14:240, 15:250, 16:260
    },
    // Orly → Paris
    'orly-paris': {
        1:75,  2:75,  3:80,  4:100, 5:100,
        6:100, 7:110, 8:120, 9:180, 10:200,
        11:200, 12:200, 13:220, 14:220, 15:240, 16:240
    },
    // Orly → Disneyland
    'orly-disney': {
        1:80,  2:80,  3:85,  4:90,  5:95,
        6:100, 7:105, 8:110, 9:185, 10:190,
        11:195, 12:200, 13:205, 14:210, 15:215, 16:220
    },
    // CDG → Disneyland
    'cdg-disney': {
        1:70,  2:70,  3:75,  4:80,  5:85,
        6:90,  7:95,  8:100, 9:165, 10:170,
        11:175, 12:180, 13:185, 14:190, 15:195, 16:200
    },
    // Beauvais → Disneyland
    'beauvais-disney': {
        1:160, 2:160, 3:160, 4:160, 5:165,
        6:170, 7:175, 8:180, 9:315, 10:325,
        11:330, 12:340, 13:345, 14:350, 15:355, 16:360
    },
    // Paris → Disneyland
    'paris-disney': {
        1:90,  2:90,  3:95,  4:100, 5:105,
        6:110, 7:115, 8:120, 9:200, 10:210,
        11:215, 12:220, 13:225, 14:230, 15:235, 16:240
    },
    // Beauvais → Paris  (plafonné 8)
    'beauvais-paris': {
        1:160, 2:160, 3:160, 4:180, 5:180,
        6:180, 7:180, 8:180
    },
    // Paris → Gares  (plafonné 8)
    'paris-gares': {
        1:80, 2:80, 3:80, 4:90, 5:90,
        6:90, 7:90, 8:90
    },
    // CDG → Orly  (plafonné 8)
    'cdg-orly': {
        1:100, 2:100, 3:100, 4:120, 5:120,
        6:120, 7:120, 8:120
    },
    // CDG → Beauvais  (plafonné 8)
    'cdg-beauvais': {
        1:150, 2:150, 3:150, 4:160, 5:160,
        6:160, 7:160, 8:160
    },
    // Beauvais → Orly  (plafonné 8)
    'beauvais-orly': {
        1:180, 2:180, 3:180, 4:210, 5:210,
        6:210, 7:210, 8:210
    },
    // Mise à disposition — tarif fixe
    'dispo-4h'  : { default: 280 },
    'dispo-8h'  : { default: 520 },
    'dispo-10h' : { default: 600 },
};

// Maximum supported passenger count per service key.
const SERVICE_MAX = {
    'cdg-paris':16,'orly-paris':16,'orly-disney':16,'cdg-disney':16,
    'beauvais-disney':16,'paris-disney':16,
    'beauvais-paris':8,'paris-gares':8,'cdg-orly':8,'cdg-beauvais':8,'beauvais-orly':8,
};


// Resolve the base fare from either the hero calculator or the booking form.
function getBasePrice(source = 'form') {
    const useCalc = source === 'calc';

    const serviceKey =
        (useCalc
            ? document.getElementById('calc-service')?.value
            : document.getElementById('service')?.value) ||
        'cdg-paris';

    const adults =
        parseInt(
            (useCalc
                ? document.getElementById('calc-passengers')?.value
                : readAdults()) ||
            '1'
        ) || 1;

    const children =
        parseInt(
            (useCalc
                ? document.getElementById('calc-child')?.value
                : readChildren()) ||
            '0'
        ) || 0;

    const total = adults + children;

    const grid = PRICING[serviceKey];

    if (!grid) return 0;
    if (grid.default !== undefined) return grid.default;

    const max = SERVICE_MAX[serviceKey] || 16;
    const nb = Math.min(Math.max(total, 1), max);

    return grid[nb] || grid[max] || 0;
}


let bookingPhone;
function buildCountryList() {
    bookingPhone ??= window.PPATPhoneInput.create({
        input: 'phone-number', hidden: 'phone-full', trigger: 'countryFlagDisplay',
        dropdown: 'countryDropdown', list: 'countryList', flag: 'selectedFlag', dial: 'selectedDial',
        error: 'phoneError', group: 'fg-phone', wrapper: 'phoneWrapper'
    });
}

function requireAdminUi() {
    if (state.adminMode) return true;
    alert(resT('Please sign in as an administrator first.'));
    return false;
}

// These values are only local estimates. The server authorizes and recalculates
// all admin overrides before they are saved.
function applyAdminPrice() {
    if (!requireAdminUi()) return;
    const val = Number(document.getElementById('adminCustomPrice')?.value);
    if (!Number.isFinite(val) || val <= 0) { alert(resT('Entrez un prix valide supérieur à 0€')); return; }
    state.customPrice = val;
    showAdminNotice(resT('Prix manuel : {v}€ (pending server validation)', { v: val }));
    updatePriceSummary();
}

// Typing the price is enough: a forgotten click on Apply must not send another amount.
function syncAdminPrice() {
    if (!state.adminMode) return;
    const value = Number(document.getElementById('adminCustomPrice')?.value);
    state.customPrice = Number.isFinite(value) && value > 0 ? value : null;
    if (state.customPrice === null) document.getElementById('adminOverrideNotice')?.classList.remove('show');
    updatePriceSummary();
}

const ADMIN_QUANTITIES = { adminPassengers: 'passengers', adminChildren: 'child', adminLuggage: 'luggage' };
const SUITCASE_VALUES = ['No bags', '1 bag', '2 bags', '3 bags', '4 bags', '5+ bags', '6', '7', '8'];

// Keep the hidden customer selector aligned, so an emptied admin field never
// falls back to a previous quantity.
function syncAdminQuantity(id) {
    if (!state.adminMode) return;
    const typed = (document.getElementById(id)?.value || '').trim();
    const select = document.getElementById(ADMIN_QUANTITIES[id]);
    if (select) select.value = id === 'adminLuggage' ? (SUITCASE_VALUES[typed === '' ? -1 : Number(typed)] || '') : typed;
    clearError(id === 'adminLuggage' ? 'fg-luggage' : 'fg-passengers');
    autoSelectVehicle();
}

// Administrators type any quantity; customers keep the selectors.
function setAdminQuantityFields(enabled) {
    Object.entries(ADMIN_QUANTITIES).forEach(([id, selectId]) => {
        const input = document.getElementById(id);
        const select = document.getElementById(selectId);
        if (!input || !select) return;
        if (enabled && input.hidden && select.value && select.value !== 'more-than-8') {
            input.value = id === 'adminLuggage' ? String(readSuitcaseCount(select.value)) : select.value;
        }
        if (!enabled) input.value = '';
        input.hidden = !enabled;
        select.hidden = enabled;
    });
}

function resetAdminPrice() {
    if (!requireAdminUi()) return;
    state.customPrice = null;
    state.promoAmount = 0;
    state.promoLabel = '';
    const amount = document.getElementById('adminPromoAmount');
    if (amount) amount.value = '';
    const input = document.getElementById('adminCustomPrice');
    if (input) input.value = '';
    document.getElementById('adminOverrideNotice')?.classList.remove('show');
    updatePriceSummary();
}

function applyPromo() {
    if (!requireAdminUi()) return;
    const amount = Number(document.getElementById('adminPromoAmount')?.value);
    const type   = document.getElementById('adminPromoType')?.value;
    const label  = document.getElementById('adminPromoLabel')?.value.trim();
    if (!Number.isFinite(amount) || amount <= 0) { alert(resT('Enter a valid discount value')); return; }
    if (type === 'percent' && amount > 100) { alert(resT('Percentage discount cannot exceed 100%.')); return; }
    state.promoAmount = amount;
    state.promoType   = type;
    state.promoLabel  = label || (type === 'percent' ? `Discount ${amount}%` : `Discount ${amount}€`);
    showAdminNotice(resT('Promotion applied: {v} (pending server validation)', { v: state.promoLabel }));
    updatePriceSummary();
}

const PROMO_ERRORS = {
    PROMO_INVALID: () => resT('This promo code is not valid.'),
    PROMO_EXPIRED: () => resT('This promo code has expired.'),
    PROMO_EXHAUSTED: () => resT('This promo code has reached its maximum number of uses.'),
    PROMO_ALREADY_USED: () => resT('This promo code has already been used with this email address.'),
    PROMO_NOT_APPLICABLE: () => resT('This promo code cannot be applied to this fare.')
};
let promoCheckPending = null;

function showPromoStatus(text, isError = false) {
    const status = document.getElementById('promoStatus');
    if (!status) return;
    status.textContent = text;
    status.classList.toggle('error', isError);
}

// Administrators set their own discount, so the customer field is hidden for them.
function refreshPromoField() {
    const applied = Boolean(state.promoCode);
    const field = document.getElementById('promoField');
    if (field) field.hidden = state.adminMode;
    const input = document.getElementById('promoCode');
    if (input) input.readOnly = applied;
    const apply = document.getElementById('promoApplyBtn');
    if (apply) apply.hidden = applied;
    const remove = document.getElementById('promoRemoveBtn');
    if (remove) remove.hidden = !applied;
}

function clearPromoCode({ keepText = false } = {}) {
    if (state.promoCode) {
        state.promoCode = null;
        state.promoAmount = 0;
        state.promoType = 'fixed';
        state.promoLabel = '';
    }
    const input = document.getElementById('promoCode');
    if (input && !keepText) input.value = '';
    showPromoStatus('');
    refreshPromoField();
    updatePriceSummary();
}

// The website only previews the discount: the server checks the code again and
// calculates the price when the booking is sent.
function applyPromoCode() {
    promoCheckPending ||= checkPromoCode().finally(() => { promoCheckPending = null; });
    return promoCheckPending;
}

async function checkPromoCode() {
    if (state.adminMode) return false;
    if (state.promoCode) return true;
    const code = (document.getElementById('promoCode')?.value || '').trim();
    if (!code) {
        showPromoStatus(resT('Please enter a promo code.'), true);
        return false;
    }
    const button = document.getElementById('promoApplyBtn');
    if (button) button.disabled = true;
    showPromoStatus(resT('Checking the promo code...'));
    try {
        const response = await fetch(`${API_URL}/api/promo/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
            signal: AbortSignal.timeout(60000) // The server can be slow to wake up.
        });
        const data = await response.json().catch(() => ({}));
        if (state.adminMode) return false;
        if (!response.ok || !data.success) {
            showPromoStatus(PROMO_ERRORS[data.code]?.() || resT(response.status === 429
                ? 'Too many attempts. Please try again in a few minutes.'
                : 'The promo code could not be checked. Please try again, or remove it to continue.'), true);
            return false;
        }
        state.promoCode = data.code;
        state.promoType = data.type;
        state.promoAmount = data.value;
        state.promoLabel = resT('Promo code {v}', { v: data.code });
        const input = document.getElementById('promoCode');
        if (input) input.value = data.code;
        showPromoStatus(resT('Promo code applied.'));
        refreshPromoField();
        updatePriceSummary();
        return true;
    } catch {
        showPromoStatus(resT('The promo code could not be checked. Please try again, or remove it to continue.'), true);
        return false;
    } finally {
        if (button) button.disabled = false;
    }
}

function showAdminNotice(text) {
    const el  = document.getElementById('adminOverrideNotice');
    const txt = document.getElementById('adminOverrideText');
    if (el && txt) { txt.textContent = text; el.classList.add('show'); }
}


// One vehicle charge per booking, independent of return legs and seat requests.
function getLuggageVehicleSurcharge() {
    const { total, suitcases } = reservationCapacity();
    return total >= 1 && total <= 2 && suitcases >= 4 && suitcases <= 8 ? 5 : 0;
}

// Compute the live reservation total, including round-trip and night rules.
function getTotalPrice() {
    if (state.customPrice !== null) {
        const discount = calcDiscount(state.customPrice);
        return { base: state.customPrice, night: 0, vehicleSurcharge: 0, discount, total: Math.max(0, state.customPrice - discount) };
    }
    if (document.getElementById('service')?.value === 'other') return { base: 0, night: 0, discount: 0, total: 0 };
    const base     = getBasePrice('form');
    const afterRT  = state.isRoundTrip ? base * 2 : base;
    const night    = getNightSurchargeTotal();
    const vehicleSurcharge = getLuggageVehicleSurcharge();
    const subtotal = afterRT + night + vehicleSurcharge;
    const discount = calcDiscount(subtotal);
    return { base, roundtrip: state.isRoundTrip ? afterRT : null, night, vehicleSurcharge, discount, total: Math.max(0, subtotal - discount) };
}

function calcDiscount(sub) {
    if (!state.promoAmount) return 0;
    return state.promoType === 'percent'
        ? Math.round(sub * state.promoAmount / 100)
        : Math.min(state.promoAmount, sub);
}

function isNightTime(value) {
    if (!value) return false;
    const hour = parseInt(String(value).split(':')[0], 10);
    return hour >= 22 || hour < 6;
}

function getNightSurchargeTotal() {
    const outboundNight = isNightTime(document.getElementById('time')?.value) ? NIGHT_SURCHARGE : 0;
    const returnNight =
        state.isRoundTrip && isNightTime(document.getElementById('return-time')?.value)
            ? NIGHT_SURCHARGE
            : 0;

    return outboundNight + returnNight;
}

// The indicative fare exists only within the published passenger grid.
function hasCalculatedFare() {
    const serviceKey = document.getElementById('service')?.value || 'cdg-paris';
    const { total } = reservationCapacity();
    return Boolean(PRICING[serviceKey]?.default || total <= (SERVICE_MAX[serviceKey] || 0));
}

function updatePriceSummary() {
    const { total: nbTot, suitcases, quoteRequired } = reservationCapacity();
    const onRequest = quoteRequired && !state.adminMode;
    const calculated = document.getElementById('adminCalculatedPrice');
    const isOther = document.getElementById('service')?.value === 'other';
    if (calculated) calculated.textContent = isOther || (quoteRequired && !hasCalculatedFare()) ? resT('No automatic fare — enter a custom price') : (getBasePrice('form') * (state.isRoundTrip ? 2 : 1) + getNightSurchargeTotal() + getLuggageVehicleSurcharge()) + '€';
    const priceError = document.getElementById('adminServicePriceError');
    if (priceError && (!(isOther || quoteRequired) || state.customPrice > 0)) priceError.hidden = true;
    const p      = getTotalPrice();
    const fmt    = v => v + '€';
    const suitcaseRow = document.getElementById('summarySuitcases');
    const suitcaseValue = document.getElementById('summarySuitcasesVal');
    if (suitcaseRow) suitcaseRow.style.display = Number.isFinite(suitcases) ? 'flex' : 'none';
    if (suitcaseValue) suitcaseValue.textContent = String(suitcases);

    // Base fare.
    const baseEl = document.getElementById('summaryBaseVal');
    if (baseEl) baseEl.textContent = fmt(state.customPrice !== null ? state.customPrice : p.base);

    // Passenger count summary.
    const paxRow = document.getElementById('summaryPassengers');
    const paxVal = document.getElementById('summaryPassengersVal');
    if (paxRow) {
        paxRow.style.display = (nbTot > 0 && (state.customPrice === null || state.adminMode)) ? 'flex' : 'none';
        if (paxVal && nbTot > 0) paxVal.textContent = resT(nbTot > 1 ? '{n} passengers' : '{n} passenger', { n: nbTot });
    }

    // Round-trip uplift.
    const rtRow = document.getElementById('summaryRoundtrip');
    const rtVal = document.getElementById('summaryRoundtripVal');
    if (rtRow) {
        const show = state.isRoundTrip && state.customPrice === null && p.roundtrip;
        rtRow.style.display = show ? 'flex' : 'none';
        if (rtVal && show) rtVal.textContent = fmt(p.roundtrip);
    }

    // Night surcharge.
    const nightRow = document.getElementById('summaryNight');
    const nightVal = document.getElementById('summaryNightVal');
    if (nightRow) nightRow.style.display = (p.night > 0 && state.customPrice === null) ? 'flex' : 'none';
    if (nightVal) nightVal.textContent = `+${fmt(p.night)}`;

    const luggageFeeRow = document.getElementById('summaryLuggageVehicleFee');
    if (luggageFeeRow) luggageFeeRow.style.display = p.vehicleSurcharge > 0 ? 'flex' : 'none';
    const luggageFeeValue = document.getElementById('summaryLuggageVehicleFeeVal');
    if (luggageFeeValue) luggageFeeValue.textContent = '+5€';

    // Discount.
    const discRow   = document.getElementById('summaryDiscount');
    const discVal   = document.getElementById('summaryDiscountVal');
    const discLabel = document.getElementById('summaryDiscountLabel');
    if (discRow) {
        if (p.discount > 0) {
            discRow.style.display = 'flex';
            if (discVal)   discVal.textContent   = '−' + fmt(p.discount);
            if (discLabel) discLabel.textContent = state.promoLabel || resT('Discount');
        } else {
            discRow.style.display = 'none';
        }
    }

    // Final total.
    const totalEl = document.getElementById('summaryTotal');
    if (totalEl) totalEl.textContent = (isOther || quoteRequired) && state.customPrice === null ? resT('Custom price required') : fmt(p.total);

    // Keep the hero calculator in sync with its own inputs.
    if (state.customPrice === null) {
        const base2  = getBasePrice('calc');
        const total2 = (state.isRoundTrip ? base2 * 2 : base2) + getNightSurchargeTotal();
        const calcPassengers = parseInt(document.getElementById('calc-passengers')?.value) || 1;
        const calcEl = document.getElementById('calcPrice');
        if (calcEl) calcEl.textContent = calcPassengers > 8 ? resT('Fare on request') : total2 + '€';
        const subEl = document.getElementById('calcPriceSub');
        if (subEl) subEl.textContent = calcPassengers > 8
            ? resT('Larger groups travel in several vehicles: the fare is on request.')
            : [state.isRoundTrip ? resT('Outbound {v}€ + Return {v}€', { v: base2 }) : '',
                calcPassengers >= 7 ? resT('Up to 7 large suitcases for 7–8 passengers; beyond that, on quote.') : ''].filter(Boolean).join(' · ');
    }

    // Never present a grid estimate for a trip that the team must quote.
    if (onRequest) {
        [baseEl, totalEl, calculated].forEach(el => { if (el) el.textContent = resT('Fare on request'); });
        [rtRow, nightRow, discRow, luggageFeeRow].forEach(row => { if (row) row.style.display = 'none'; });
    }

    // Toggle the informational night warning.
    document.getElementById('nightWarning')?.classList.toggle('show', p.night > 0 && state.customPrice === null);
}


// Re-evaluate whether any selected trip segment falls in the night window.
function checkNightSurcharge() {
    state.isNight = getNightSurchargeTotal() > 0;
    updatePriceSummary();
}


// Keep the round-trip UI state and required fields synchronized.
function setTripMode(rt) {
    state.isRoundTrip = rt;
    document.getElementById('calcOneWayBtn')?.classList.toggle('active', !rt);
    document.getElementById('calcRoundTripBtn')?.classList.toggle('active', rt);
    const cb = document.getElementById('roundtrip');
    if (cb) cb.checked = rt;
    document.getElementById('rtCheck')?.classList.toggle('is-checked', rt);
    document.getElementById('rtBadge')?.classList.toggle('show', rt);
    document.getElementById('rtWrapper')?.classList.toggle('checked', rt);
    const returnRow = document.getElementById('returnDateRow');
    const rdInput   = document.getElementById('return-date');
    const rtInput   = document.getElementById('return-time');
    if (returnRow) returnRow.style.display = rt ? 'grid' : 'none';
    if (rdInput)   rdInput.required = rt;
    if (rtInput)   rtInput.required = rt;
    updatePriceSummary();
}


// Free admin quantities replace the customer selectors; they are ignored unless
// the server has verified the administrator session.
function adminQuantity(id) {
    return state.adminMode ? (document.getElementById(id)?.value || '').trim() : '';
}

function readQuantity(adminId, selectId) {
    const typed = adminQuantity(adminId);
    if (typed) return /^\d+$/.test(typed) ? Number(typed) : NaN;
    return parseInt(document.getElementById(selectId)?.value) || 0;
}

const readAdults = () => readQuantity('adminPassengers', 'passengers');
const readChildren = () => readQuantity('adminChildren', 'child');

// Preserve legacy UI values while sending an exact numeric luggage count.
function readSuitcaseCount(value = adminQuantity('adminLuggage') || document.getElementById('luggage')?.value || '') {
    const legacy = { 'No bags': 0, '1 bag': 1, '2 bags': 2, '3 bags': 3, '4 bags': 4, '5+ bags': 5 };
    if (Object.prototype.hasOwnProperty.call(legacy, value)) return legacy[value];
    if (value === 'more-than-8') return 9; // Contact-only sentinel, never submitted.
    if (typeof value === 'string' && /^\d+$/.test(value)) {
        const number = Number(value);
        if (Number.isSafeInteger(number)) return number;
    }
    return NaN;
}

// "More than 8" is not an exact count, so an administrator must type the number.
function suitcaseCountIsExact() {
    return Boolean(adminQuantity('adminLuggage')) || document.getElementById('luggage')?.value !== 'more-than-8';
}

function validateSuitcaseCapacity() {
    const { suitcases, excessSuitcases, total } = reservationCapacity();
    if (!Number.isFinite(suitcases) || (state.adminMode && !suitcaseCountIsExact())) {
        showError('fg-luggage', resT('Please select the number of suitcases.'));
        return false;
    }
    if (excessSuitcases && !state.adminMode) {
        showError('fg-luggage', quoteMessage(total, suitcases));
        return false;
    }
    if (suitcases > 3 && document.getElementById('vehicle-type')?.value === 'Premium Sedan') {
        showError('fg-vehicle', resT('The sedan accommodates up to 3 large suitcases. Please select a van and check passenger, child-seat and luggage suitability.'));
        return false;
    }
    return true;
}

function updateLuggageSelection() {
    autoSelectVehicle();
}

// Keep existing API vehicle identifiers and fare tables; this is a frontend capacity guard.
function validatePassengerCapacity() {
    const { total, suitcases, excessPassengers } = reservationCapacity();
    if (!(readAdults() >= 1) || !Number.isSafeInteger(total)) {
        showError('fg-passengers', resT(Number.isNaN(total) ? 'Please enter whole numbers for passengers and suitcases.' : 'Please indicate the number of adults.'));
        return false;
    }
    if (excessPassengers && !state.adminMode) {
        showError('fg-passengers', quoteMessage(total, suitcases));
        return false;
    }
    if (total > 2 && document.getElementById('vehicle-type')?.value === 'Premium Sedan') {
        showError('fg-vehicle', resT('The sedan accommodates up to 2 passengers. Please select a van and check luggage and child-seat suitability.'));
        return false;
    }
    return true;
}

// Online fares cover up to 8 passengers, with at most 7 large suitcases for 7–8
// passengers. Everything above is quoted by the team. The server applies the same rule.
function reservationCapacity() {
    const total = readAdults() + readChildren();
    const suitcases = readSuitcaseCount();
    const excessPassengers = total > 8;
    const excessSuitcases = suitcases > 8 || (total >= 7 && total <= 8 && suitcases >= 8);
    return { total, suitcases, excessPassengers, excessSuitcases, quoteRequired: excessPassengers || excessSuitcases };
}

function quoteMessage(total, suitcases) {
    if (total > 8) return resT('For larger groups, your transfer is arranged with several vehicles and the fare is on request. Please contact us.');
    if (total >= 7 && suitcases >= 8) return resT('For 7 or 8 passengers with 8 or more large suitcases, we prepare a tailored fare for you. Please contact us.');
    return resT('For more than 8 large suitcases, we arrange a suitable vehicle solution and prepare a tailored fare for you. Please contact us.');
}

// Prefill only trip details: never the customer's name, e-mail or phone number.
function quoteWhatsAppUrl() {
    const field = id => (document.getElementById(id)?.value || '').trim();
    const { total, suitcases } = reservationCapacity();
    const service = document.getElementById('service');
    const serviceLabel = service?.value ? (service.selectedOptions?.[0]?.textContent || service.value).replace(/\s+/g, ' ').trim() : '';
    const route = [field('pickup'), field('destination')].filter(Boolean).join(' → ');
    const children = readChildren();
    const lines = [resT('Hello, I would like a quote for a private transfer.')];
    if (serviceLabel) lines.push(`${resT('Service')}: ${serviceLabel}`);
    if (route) lines.push(`${resT('Route')}: ${route}`);
    if (field('date')) lines.push(`${resT('Date')}: ${[field('date'), field('time')].filter(Boolean).join(' ')}`);
    if (state.isRoundTrip && field('return-date')) lines.push(`${resT('Return')}: ${[field('return-date'), field('return-time')].filter(Boolean).join(' ')}`);
    if (total > 0) lines.push(`${resT('Passengers')}: ${total}${children > 0 ? ` (${resT('children included')}: ${children})` : ''}`);
    if (Number.isFinite(suitcases)) lines.push(`${resT('Large suitcases')}: ${suitcaseCountIsExact() ? suitcases : resT('more than 8')}`);
    return 'https://wa.me/33767737309?text=' + encodeURIComponent(lines.join('\n'));
}

function updateQuoteLinks() {
    const url = quoteWhatsAppUrl();
    ['passengerWhatsApp', 'luggageWhatsApp', 'quoteWhatsApp'].forEach(id => {
        const link = document.getElementById(id);
        if (link) link.href = url;
    });
}

let bookingSubmissionPending = false;

// Keep the visible action and notifications consistent, including during async submission.
function updateCapacityState() {
    const { total, suitcases, excessPassengers, excessSuitcases, quoteRequired } = reservationCapacity();
    const blocked = quoteRequired && !state.adminMode;
    const toggle = (id, hidden) => {
        const element = document.getElementById(id);
        if (element) element.hidden = hidden;
    };
    toggle('passengerContactHint', !(blocked && excessPassengers));
    toggle('luggageContactHint', !(blocked && excessSuitcases));
    toggle('quotePanel', !blocked);
    toggle('priceSummary', blocked);
    toggle('bookingFinalSteps', blocked);
    toggle('submitBtn', blocked);
    if (blocked) {
        const luggageText = document.getElementById('luggageContactText');
        if (luggageText) luggageText.textContent = quoteMessage(total > 8 ? 0 : total, suitcases);
        const panelText = document.getElementById('quotePanelText');
        if (panelText) panelText.textContent = quoteMessage(total, suitcases);
        updateQuoteLinks();
    }
    const button = document.getElementById('submitBtn');
    if (button) button.disabled = bookingSubmissionPending || blocked;
    return blocked;
}

function autoSelectVehicle() {
    const { total, suitcases, excessPassengers, quoteRequired } = reservationCapacity();
    const vehicle = document.getElementById('vehicle-type');
    const title = document.getElementById('vehicleHintText');
    const detail = document.getElementById('vehicleCapacityText');
    let value = '', name = resT('Your private vehicle');
    let description = resT('Add your passengers and suitcases to see your vehicle.');

    if (quoteRequired && state.adminMode) {
        value = 'Luxury Van 7 seats';
        name = resT(excessPassengers ? 'Several vehicles' : 'Private Van');
        description = resT('Arranged by our team for this booking');
    } else if (quoteRequired) {
        name = resT('A tailored transfer for your group');
        description = resT('Please contact us for a quote.');
    } else if (total > 0 && Number.isFinite(suitcases)) {
        const sedan = total <= 2 && suitcases <= 3;
        value = sedan ? 'Premium Sedan' : 'Luxury Van 7 seats';
        name = resT(sedan ? 'Private Sedan' : 'Private Van');
        description = sedan
            ? resT('1–2 passengers · Up to 3 large suitcases')
            : resT('Ideal for families and groups · Configuration to confirm');
    }
    if (vehicle) vehicle.value = value;
    if (title) title.textContent = name;
    if (detail) detail.textContent = description;
    updateCapacityState();
    updatePriceSummary();
}


// Form validation and inline error helpers.
function prepareFieldError(group) {
    if (!group) return { control: null, error: null };
    const control = group.querySelector('input[type="tel"]')
        || group.querySelector('input:not([type="hidden"]), select, textarea');
    const error = group.querySelector('.field-error');
    if (!control || !error) return { control, error };

    if (!error.id) error.id = `${group.id || control.id}-error`;
    error.setAttribute('aria-live', 'polite');
    control.setAttribute('aria-describedby', error.id);
    if (!control.hasAttribute('aria-invalid')) control.setAttribute('aria-invalid', 'false');
    return { control, error };
}

function clearError(id) {
    const g = document.getElementById(id);
    if (!g) return;
    const { control, error } = prepareFieldError(g);
    g.classList.remove('has-error');
    error?.classList.remove('show');
    control?.setAttribute('aria-invalid', 'false');
}

function showError(id, msg = null) {
    const g = document.getElementById(id);
    if (!g) return;
    const { control, error: err } = prepareFieldError(g);
    g.classList.add('has-error');
    if (err) {
        if (msg) err.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${msg}`;
        err.classList.add('show');
    }
    control?.setAttribute('aria-invalid', 'true');
}

function isValidEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

function validateAdminService() {
    const isOther = document.getElementById('service')?.value === 'other';
    const needsCustomPrice = isOther || (state.adminMode && reservationCapacity().quoteRequired);
    const valid = !needsCustomPrice || (state.adminMode && Number.isFinite(state.customPrice) && state.customPrice > 0);
    const error = document.getElementById('adminServicePriceError');
    if (error) {
        error.hidden = valid;
        error.textContent = valid ? '' : resT(isOther
            ? 'Please enter and apply a custom price greater than 0 for Other.'
            : 'Please enter a custom price greater than 0 for this group or luggage count.');
    }
    if (!valid) document.getElementById('adminCustomPrice')?.focus();
    return valid;
}

function validateForm() {
    let ok = true;
    ['fg-name','fg-email','fg-phone','fg-service','fg-pickup','fg-destination',
     'fg-date','fg-time','fg-passengers','fg-luggage','fg-vehicle','fg-cgv'].forEach(clearError);

    if (!(document.getElementById('name')?.value.trim().length >= 2)) { showError('fg-name'); ok = false; }
    if (!isValidEmail(document.getElementById('email')?.value.trim() || '')) { showError('fg-email'); ok = false; }

    if (!bookingPhone?.validate()) ok = false;

    ['fg-service','fg-vehicle'].forEach(id => {
        if (!document.querySelector(`#${id} select`)?.value) { showError(id); ok = false; }
    });
    ['fg-pickup','fg-destination','fg-date','fg-time'].forEach(id => {
        if (!document.querySelector(`#${id} input`)?.value.trim()) { showError(id); ok = false; }
    });

    const dateVal = document.getElementById('date')?.value;
    if (dateVal && new Date(dateVal) < new Date(new Date().toDateString())) {
        showError('fg-date', resT('La date doit être dans le futur')); ok = false;
    }
    if (state.isRoundTrip) {
        if (!document.getElementById('return-date')?.value) { showError('fg-return-date'); ok = false; }
        if (!document.getElementById('return-time')?.value) { showError('fg-return-time'); ok = false; }
    }
    if (!document.getElementById('cgv')?.checked) { showError('fg-cgv'); ok = false; }

    if (!validatePassengerCapacity()) ok = false;
    if (!validateSuitcaseCapacity()) ok = false;
    if (!ok) document.querySelector('.form-group.has-error')?.scrollIntoView({ behavior:'smooth', block:'center' });
    return ok;
}

function bindLiveValidation() {
    const map = { 'vehicle-type': 'fg-vehicle' };
    ['name','email','service','pickup','destination','date','time','passengers','luggage','vehicle-type'].forEach(id => {
        const el  = document.getElementById(id);
        const gid = map[id] || `fg-${id}`;
        el?.addEventListener('input',  () => clearError(gid));
        el?.addEventListener('change', () => clearError(gid));
    });
    document.getElementById('cgv')?.addEventListener('change', () => clearError('fg-cgv'));
}


const API_URL = 'https://paris-private-backend.onrender.com';
let adminSessionRevision = 0;
let adminExpiryTimer;
let verifiedAdminUserId = null;
let adminInitialization = Promise.resolve();

function setAdminUi(enabled) {
    state.adminMode = enabled;
    if (enabled) clearPromoCode();
    const other = document.getElementById('adminOtherService');
    if (other) { other.hidden = !enabled; other.disabled = !enabled; }
    if (!enabled && document.getElementById('service')?.value === 'other') {
        document.getElementById('service').value = '';
    }
    setAdminQuantityFields(enabled);
    const panel = document.getElementById('adminPanel');
    if (panel) {
        panel.hidden = !enabled;
        panel.classList.toggle('open', enabled);
    }
    if (!enabled) {
        verifiedAdminUserId = null;
        clearTimeout(adminExpiryTimer);
        state.customPrice = null;
        state.promoAmount = 0;
        state.promoType = 'fixed';
        state.promoLabel = '';
        ['adminCustomPrice', 'adminPromoAmount', 'adminPromoLabel', 'adminClientNote',
            'adminRef', 'adminOverrideReason'].forEach(id => {
            const input = document.getElementById(id);
            if (input) input.value = '';
        });
        const type = document.getElementById('adminPromoType');
        if (type) type.value = 'fixed';
        document.getElementById('adminOverrideNotice')?.classList.remove('show');
        state.promoCode = null;
    }
    refreshPromoField();
    autoSelectVehicle();
}

async function getVerifiedAdminToken() {
    if (!window.ppatSupabase) return null;
    const revision = adminSessionRevision;
    const { data, error } = await window.ppatSupabase.auth.getSession();
    const session = data?.session;
    if (error || !session?.access_token || session.expires_at * 1000 <= Date.now()) return null;
    const response = await fetch(`${API_URL}/api/admin/session`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok || revision !== adminSessionRevision || session.expires_at * 1000 <= Date.now()) return null;
    verifiedAdminUserId = session.user?.id || null;
    clearTimeout(adminExpiryTimer);
    if (Number.isFinite(session.expires_at)) {
        adminExpiryTimer = setTimeout(() => {
            adminSessionRevision++;
            setAdminUi(false);
        }, Math.min(session.expires_at * 1000 - Date.now(), 2147483647));
    }
    return session.access_token;
}

async function syncAdminUi() {
    const revision = ++adminSessionRevision;
    try {
        const token = await getVerifiedAdminToken();
        if (revision === adminSessionRevision) setAdminUi(Boolean(token));
    } catch {
        if (revision === adminSessionRevision) setAdminUi(false);
    }
}

function initializeAdminSession() {
    setAdminUi(false);
    if (!window.ppatSupabase) return;
    window.ppatSupabase.auth.onAuthStateChange((event, session) => {
        if (event === 'INITIAL_SESSION') return; // getSession below handles initial restoration.
        // Never await Supabase calls inside its auth callback.
        adminSessionRevision++;
        if (!session || event === 'SIGNED_OUT' || session.expires_at * 1000 <= Date.now()) {
            setAdminUi(false);
        } else {
            if (verifiedAdminUserId !== (session.user?.id || null)) setAdminUi(false);
            const revision = adminSessionRevision;
            setTimeout(() => {
                if (revision === adminSessionRevision) adminInitialization = syncAdminUi();
            }, 0);
        }
    });
    adminInitialization = syncAdminUi();
}

async function toggleAdminMode() {
    adminSessionRevision++;
    setAdminUi(false);
    try {
        const result = await window.ppatSupabase?.auth.signOut();
        if (result?.error) alert(resT('Sign out could not be completed. Please try again.'));
    } catch {
        alert(resT('Sign out could not be completed. Please try again.'));
    }
}


// Send the booking payload to the backend and reset the UI on success.
async function handleFormSubmit(e) {
    e.preventDefault();
    if (updateCapacityState()) return;
    if (!validateForm() || !validateAdminService()) return;

    const btn = document.getElementById('submitBtn');
    if (btn?.disabled) return;
    const originalButtonHtml = btn?.innerHTML;
    bookingSubmissionPending = true;

    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>' + resT('⏳ Sending...') + '</span>';
    }

    await adminInitialization;
    // Recheck after the async session lookup in case the passenger selection changed.
    const passengersValid = validatePassengerCapacity();
    const suitcasesValid = validateSuitcaseCapacity();
    if (!passengersValid || !suitcasesValid || !validateAdminService()) {
        bookingSubmissionPending = false;
        updateCapacityState();
        if (btn) btn.innerHTML = originalButtonHtml;
        return;
    }
    // A typed code is never ignored: check it even if Apply was not pressed.
    if (!state.adminMode && document.getElementById('promoCode')?.value.trim() && !await applyPromoCode()) {
        bookingSubmissionPending = false;
        updateCapacityState();
        if (btn) btn.innerHTML = originalButtonHtml;
        document.getElementById('promoCode')?.focus();
        return;
    }
    const submittingAsAdmin = state.adminMode;
    const bookingData = {
        pricing_version: 'van-luggage-v1',
        customer_name: document.getElementById('name')?.value.trim(),
        customer_email: document.getElementById('email')?.value.trim(),
        customer_phone: document.getElementById('phone-full')?.value,
        phone_country: bookingPhone?.country,
        language: document.documentElement.lang || 'en',

        pickup_location: document.getElementById('pickup')?.value.trim(),
        destination: document.getElementById('destination')?.value.trim(),

        booking_date: document.getElementById('date')?.value,
        booking_time: document.getElementById('time')?.value,

        return_date: state.isRoundTrip ? document.getElementById('return-date')?.value : null,
        return_time: state.isRoundTrip ? document.getElementById('return-time')?.value : null,

        vehicle_type: document.getElementById('vehicle-type')?.value,

        passengers: readAdults(),
        children: readChildren(),

        luggage: readSuitcaseCount(),

        baby_seats: parseInt(document.getElementById('baby-seat-input')?.value) || 0,
        child_seats: parseInt(document.getElementById('child-seat-input')?.value) || 0,

        flight_number: document.getElementById('flight')?.value.trim() || null,
        terminal: document.getElementById('terminal')?.value.trim() || null,
        notes: document.getElementById('notes')?.value.trim() || null,

        service_type: document.getElementById('service')?.value || null,
        payment_method: document.querySelector('input[name="payment"]:checked')?.value || null,

        trip_type: state.isRoundTrip ? "round_trip" : "one_way",

    };

    if (!submittingAsAdmin && state.promoCode) bookingData.promo_code = state.promoCode;

    if (!state.adminMode) {
        const marketingAttribution = window.PPATMarketing?.getAttribution?.();
        if (marketingAttribution) {
            bookingData.marketing_attribution = marketingAttribution;
        }
    }

    try {
        let token = null;
        if (submittingAsAdmin) {
            try {
                token = await getVerifiedAdminToken();
            } catch {
                setAdminUi(false);
                throw new Error(resT('Unable to verify administrator access. Please sign in again.'));
            }
        }
        if (submittingAsAdmin && (!token || !state.adminMode)) {
            setAdminUi(false);
            throw new Error(resT('Your admin session has expired. Please sign in again.'));
        }
        if (token) {
            bookingData.admin_override = {
                custom_price: state.customPrice,
                discount: state.promoAmount > 0 ? {
                    amount: state.promoAmount,
                    type: state.promoType,
                    label: state.promoLabel
                } : undefined,
                reason: document.getElementById('adminOverrideReason')?.value.trim() || null
            };
            bookingData.internal_note = document.getElementById('adminClientNote')?.value.trim() || null;
            bookingData.internal_reference = document.getElementById('adminRef')?.value.trim() || null;
        }

        const res = await fetch(`${API_URL}/api/bookings${token ? '/admin' : ''}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...await window.PPATEmailOperations.headers("booking", bookingData),
                ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify(bookingData)
        });

        const raw = await res.text();
        let data = {};

        try {
            data = JSON.parse(raw);
        } catch {
            throw new Error(raw || resT("Server error"));
        }

        if (PROMO_ERRORS[data.code]) {
            const reason = PROMO_ERRORS[data.code]();
            clearPromoCode({ keepText: true });
            showPromoStatus(reason, true);
            document.getElementById('promoCode')?.focus();
            throw new Error(reason);
        }
        if (!res.ok || !data.success) {
            throw new Error(data.message || resT("Server error"));
        }

        trackBookingSubmitSuccess(bookingData.service_type, bookingData.trip_type);
        document.getElementById('bookingSuccessRef').textContent = data.booking_number;

        const ok = document.getElementById('bookingSuccess');
        ok?.classList.add('show');
        ok?.scrollIntoView({ behavior: 'smooth', block: 'center' });

        window.PPATEmailOperations.complete("booking");
        e.target.reset();
        bookingFormStartedTracked = false;
        bookingSubmitSuccessTracked = false;

        state = {
            isRoundTrip: false,
            isNight: false,
            adminMode: state.adminMode,
            customPrice: null,
            promoAmount: 0,
            promoType: 'fixed',
            promoLabel: '',
            promoCode: null
        };
        showPromoStatus('');
        refreshPromoField();

        setTripMode(false);
        autoSelectVehicle();

    } catch (err) {
        console.error(err);
        alert(err.message || resT("Error while sending the booking."));
    } finally {
        bookingSubmissionPending = false;
        updateCapacityState();
        if (btn) {
            btn.innerHTML = '<span>' + resT('Send Booking Request') + '</span>';
        }
    }
}
// Seat counters drive both the visible badge and hidden numeric inputs.
function changeSeat(type, change) {

    // Visible counter shown inside the seat card.
    const countEl = document.getElementById(`${type}-count`);

    // Support both the current and the legacy hidden input ids.
    const inputEl =
        document.getElementById(`${type}-input`) ||
        document.getElementById(`${type}-seat-input`);

    if (!countEl || !inputEl) {
        console.warn(`Seat elements not found for: ${type}`);
        return;
    }

    let current = parseInt(countEl.textContent) || 0;

    current += change;

    // Clamp the seat count to a safe range.
    if (current < 0) current = 0;
    if (current > 10) current = 10;

    // Update the visible counter.
    countEl.textContent = current;

    // Mirror the value to the hidden form input.
    inputEl.value = current;
}

// Initialize the reservation page without relying on inline event handlers.
document.addEventListener('DOMContentLoaded', () => {
    initializeAdminSession();
    trackBookingPageView();

    const bookingForm = document.getElementById('bookingForm');

    bookingForm?.addEventListener('input', event => {
        if (event.isTrusted) trackBookingFormStart();
    });

    bookingForm?.addEventListener('change', event => {
        if (event.isTrusted) trackBookingFormStart();
    });

    // Prevent selecting past dates.
    const today = new Date().toISOString().split('T')[0];
    ['date','return-date'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.min = today;
    });

    // Build the phone country dropdown.
    buildCountryList();
    document.querySelectorAll('#bookingForm .form-group').forEach(prepareFieldError);

    // Hero calculator events.
    document.getElementById('calc-service')?.addEventListener('change', updatePriceSummary);
    document.getElementById('calc-passengers')?.addEventListener('change', updatePriceSummary);
    document.getElementById('service')?.addEventListener('change', updatePriceSummary);

    // Round-trip toggles.
    document.getElementById('calcOneWayBtn')?.addEventListener('click',    () => setTripMode(false));
    document.getElementById('calcRoundTripBtn')?.addEventListener('click', () => setTripMode(true));
    document.getElementById('roundtrip')?.addEventListener('change', function() { setTripMode(this.checked); });

    // Night-window checks.
    document.getElementById('time')?.addEventListener('change', checkNightSurcharge);
    document.getElementById('return-time')?.addEventListener('change', checkNightSurcharge);

    // Vehicle suggestion reacts to passenger count changes.
    document.getElementById('passengers')?.addEventListener('change', autoSelectVehicle);
    document.getElementById('child')?.addEventListener('change',      autoSelectVehicle);

    // Live validation bindings.
    bindLiveValidation();
    document.getElementById('luggage')?.addEventListener('change', updateLuggageSelection);

    // Free admin entry.
    document.getElementById('adminCustomPrice')?.addEventListener('input', syncAdminPrice);
    Object.keys(ADMIN_QUANTITIES).forEach(id => {
        document.getElementById(id)?.addEventListener('input', () => syncAdminQuantity(id));
    });

    // Keep the WhatsApp quote message in step with the trip details.
    ['pickup','destination','date','time','return-date','return-time','service'].forEach(id => {
        document.getElementById(id)?.addEventListener('input', updateQuoteLinks);
        document.getElementById(id)?.addEventListener('change', updateQuoteLinks);
    });
    ['calcOneWayBtn','calcRoundTripBtn','roundtrip'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', updateQuoteLinks);
    });

    // Promo code.
    document.getElementById('promoApplyBtn')?.addEventListener('click', applyPromoCode);
    document.getElementById('promoRemoveBtn')?.addEventListener('click', () => clearPromoCode());
    document.getElementById('promoCode')?.addEventListener('input', () => showPromoStatus(''));
    document.getElementById('promoCode')?.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        applyPromoCode();
    });

    // Booking form submission.
    bookingForm?.addEventListener('submit', handleFormSubmit);

    // Admin mode entry point.
    document.getElementById('adminToggleBtn')?.addEventListener('click', toggleAdminMode);

    // Prefill existing dedicated route landing pages.
    // This only selects existing form values; pricing remains calculated by the current engine.
    const routeParams = new URLSearchParams(window.location.search);
    const routePrefills = {
        'cdg-paris': {
            service: 'cdg-paris',
            pickup: resT('Charles de Gaulle Airport (CDG)'),
            destination: ''
        },
        'orly-paris': {
            service: 'orly-paris',
            pickup: resT('Paris Orly Airport (ORY)'),
            destination: ''
        },
        'beauvais-paris': {
            service: 'beauvais-paris',
            pickup: resT('Beauvais Airport (BVA)'),
            destination: ''
        },
        'cdg-disneyland': {
            service: 'cdg-disney',
            pickup: resT('Charles de Gaulle Airport (CDG)'),
            destination: 'Disneyland Paris'
        },
        'orly-disneyland': {
            service: 'orly-disney',
            pickup: resT('Paris Orly Airport (ORY)'),
            destination: 'Disneyland Paris'
        },
        'beauvais-disneyland': {
            service: 'beauvais-disney',
            pickup: resT('Beauvais Airport (BVA)'),
            destination: 'Disneyland Paris'
        },
        'paris-disneyland': {
            service: 'paris-disney',
            destination: 'Disneyland Paris'
        }
    };
    const routePrefill = routePrefills[routeParams.get('route')];

    if (routePrefill) {
        const serviceSelect = document.getElementById('service');
        const calculatorService = document.getElementById('calc-service');
        const pickupInput = document.getElementById('pickup');
        const destinationInput = document.getElementById('destination');

        if (serviceSelect) serviceSelect.value = routePrefill.service;
        if (calculatorService) calculatorService.value = routePrefill.service;
        if (pickupInput && routePrefill.pickup && !pickupInput.value) pickupInput.value = routePrefill.pickup;
        if (destinationInput && !destinationInput.value) destinationInput.value = routePrefill.destination;
    }

    // Restore automatic selection for initial/prefilled form values.
    autoSelectVehicle();
});
