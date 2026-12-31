// Promo code administration. Every request is authorized again by the backend.
const PROMO_API_URL = 'https://paris-private-backend.onrender.com/api/admin/promo-codes';
const SIGN_IN_URL = '/admin?returnTo=/admin-promo';

function promoMessage(text, isError = false) {
    const message = document.getElementById('message');
    message.textContent = text;
    message.classList.toggle('error', isError);
}

async function promoRequest(path = '', method = 'GET', body) {
    const { data } = await window.ppatSupabase.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) {
        window.location.assign(SIGN_IN_URL);
        throw new Error('Connexion nécessaire.');
    }
    let response;
    try {
        response = await fetch(PROMO_API_URL + path, {
            method,
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            ...(body ? { body: JSON.stringify(body) } : {}),
            signal: AbortSignal.timeout(60000) // The server can be slow to wake up.
        });
    } catch {
        throw new Error('Le serveur ne répond pas. Réessayez dans un instant.');
    }
    if (response.status === 401) {
        window.location.assign(SIGN_IN_URL);
        throw new Error('Votre session a expiré.');
    }
    if (response.status === 403) throw new Error("Ce compte n'a pas accès à l'administration.");
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.message || 'Erreur du serveur. Réessayez.');
    return result;
}

function promoDetail(promo) {
    const uses = `${promo.uses}${promo.max_uses ? ` / ${promo.max_uses}` : ''} utilisation${promo.uses > 1 || promo.max_uses > 1 ? 's' : ''}`;
    return [
        promo.discount_type === 'percent' ? `−${promo.discount_value} %` : `−${promo.discount_value} €`,
        uses,
        `${promo.discount_total} € de remises`,
        promo.valid_until ? `jusqu'au ${promo.valid_until.split('-').reverse().join('/')} inclus` : 'sans date de fin'
    ].join(' · ');
}

function promoState(promo) {
    if (!promo.active) return 'Désactivé';
    if (promo.expired) return 'Expiré';
    if (promo.max_uses && promo.uses >= promo.max_uses) return 'Épuisé';
    return 'Actif';
}

function renderPromos(promos) {
    document.getElementById('emptyList').hidden = promos.length > 0;
    document.getElementById('promoList').replaceChildren(...promos.map(promo => {
        const item = document.createElement('li');
        const info = document.createElement('div');
        const code = document.createElement('span');
        code.className = 'code';
        code.textContent = promo.code;
        const state = document.createElement('span');
        state.textContent = promoState(promo);
        state.className = state.textContent === 'Actif' ? 'state' : 'state off';
        const detail = document.createElement('div');
        detail.className = 'detail';
        detail.textContent = promoDetail(promo);
        info.append(code, state, detail);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'quiet';
        button.textContent = promo.active ? 'Désactiver' : 'Réactiver';
        button.setAttribute('aria-label', `${button.textContent} ${promo.code}`);
        button.addEventListener('click', () => runPromoAction(button, async () => {
            await promoRequest(`/${promo.id}`, 'PATCH', { active: !promo.active });
            await loadPromos();
            return `${promo.code} est ${promo.active ? 'désactivé' : 'réactivé'}.`;
        }));
        item.append(info, button);
        return item;
    }));
}

async function loadPromos() {
    renderPromos((await promoRequest()).promo_codes);
}

async function runPromoAction(button, action) {
    if (button?.disabled) return;
    if (button) button.disabled = true;
    try {
        promoMessage(await action());
    } catch (error) {
        promoMessage(error.message, true);
    } finally {
        if (button) button.disabled = false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const value = id => document.getElementById(id).value.trim();
    const form = document.getElementById('promoForm');
    form.addEventListener('submit', event => {
        event.preventDefault();
        runPromoAction(document.getElementById('createBtn'), async () => {
            const code = value('newCode').toUpperCase();
            await promoRequest('', 'POST', {
                code,
                discount_type: value('newType'),
                discount_value: Number(value('newValue')),
                valid_until: value('newUntil') || null,
                max_uses: value('newMax') ? Number(value('newMax')) : null
            });
            form.reset();
            await loadPromos();
            return `${code} est créé et actif.`;
        });
    });

    if (!window.ppatSupabase) {
        promoMessage('La connexion est indisponible. Rechargez la page.', true);
        return;
    }
    runPromoAction(null, async () => {
        await loadPromos();
        document.getElementById('adminContent').hidden = false;
        return '';
    });
});
