import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const STATUS_LABELS = {
    nueva: 'Nueva',
    en_revision: 'En revisión',
    respondida: 'Respondida',
    cerrada: 'Cerrada',
};

let supabase = null;
let currentQuotes = [];
let activeFilter = '';

const loginView = document.getElementById('admin-login-view');
const dashView = document.getElementById('admin-dashboard-view');
const loginForm = document.getElementById('admin-login-form');
const loginError = document.getElementById('admin-login-error');
const loginBtn = document.getElementById('admin-login-btn');
const dashError = document.getElementById('admin-dash-error');
const quotesList = document.getElementById('admin-quotes-list');
const userLabel = document.getElementById('admin-user-label');
const searchInput = document.getElementById('admin-search');

async function getAuthHeaders() {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (!token) throw new Error('Sesión expirada.');
    return {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
    };
}

function updateStats(quotes) {
    document.getElementById('stat-total').textContent = quotes.length;
    document.getElementById('stat-nueva').textContent = quotes.filter((q) => q.status === 'nueva').length;
    document.getElementById('stat-revision').textContent = quotes.filter((q) => q.status === 'en_revision').length;
    document.getElementById('stat-respondida').textContent = quotes.filter((q) => q.status === 'respondida').length;
}

function renderQuotes() {
    const term = (searchInput.value || '').trim().toLowerCase();
    const filtered = currentQuotes.filter((q) => {
        if (activeFilter && q.status !== activeFilter) return false;
        if (!term) return true;
        return [q.client_name, q.client_email, q.service_name, q.package_name, q.project_details]
            .some((val) => String(val || '').toLowerCase().includes(term));
    });

    quotesList.innerHTML = '';
    if (filtered.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'admin-muted';
        empty.textContent = 'No hay cotizaciones para mostrar con este filtro.';
        quotesList.appendChild(empty);
        return;
    }

    filtered.forEach((q) => {
        const item = document.createElement('article');
        item.className = 'quote-item';

        const left = document.createElement('div');
        const header = document.createElement('div');
        header.className = 'quote-item-header';

        const nameEl = document.createElement('span');
        nameEl.className = 'quote-client-name';
        nameEl.textContent = q.client_name;

        const badge = document.createElement('span');
        badge.className = `quote-status-badge status-${q.status}`;
        badge.textContent = STATUS_LABELS[q.status] || q.status;

        header.append(nameEl, badge);

        const meta = document.createElement('p');
        meta.className = 'quote-meta';
        const dateStr = q.created_at ? new Date(q.created_at).toLocaleString('es-VE') : '';
        meta.textContent = `${q.client_email}${q.client_phone ? ` · ${q.client_phone}` : ''} · ${dateStr}`;

        const servicePill = document.createElement('span');
        servicePill.className = 'quote-service-pill';
        servicePill.textContent = q.package_name
            ? `${q.service_name} — ${q.package_name}${q.package_price ? ` (${q.package_price})` : ''}`
            : q.service_name;

        const details = document.createElement('p');
        details.className = 'quote-details-text';
        details.textContent = q.project_details;

        left.append(header, meta, servicePill, details);

        const right = document.createElement('div');
        right.className = 'quote-controls';

        const select = document.createElement('select');
        select.className = 'quote-status-select';
        Object.entries(STATUS_LABELS).forEach(([val, label]) => {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = label;
            if (q.status === val) opt.selected = true;
            select.appendChild(opt);
        });

        const notes = document.createElement('textarea');
        notes.className = 'quote-notes-input';
        notes.rows = 3;
        notes.placeholder = 'Notas internas...';
        notes.value = q.notes || '';

        const actions = document.createElement('div');
        actions.className = 'quote-controls-actions';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'admin-btn admin-btn-primary';
        saveBtn.textContent = 'Guardar';
        saveBtn.addEventListener('click', async () => {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Guardando...';
            try {
                const headers = await getAuthHeaders();
                const res = await fetch('/api/admin-quotes', {
                    method: 'PATCH',
                    headers,
                    body: JSON.stringify({ id: q.id, status: select.value, notes: notes.value }),
                });
                if (!res.ok) throw new Error('Error al guardar');
                await loadQuotes();
            } catch (err) {
                dashError.textContent = err.message;
                dashError.hidden = false;
            } finally {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Guardar';
            }
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'admin-btn admin-btn-danger';
        delBtn.textContent = 'Eliminar';
        delBtn.addEventListener('click', async () => {
            if (!confirm(`¿Eliminar la cotización de ${q.client_name}?`)) return;
            try {
                const headers = await getAuthHeaders();
                const res = await fetch(`/api/admin-quotes?id=${encodeURIComponent(q.id)}`, {
                    method: 'DELETE',
                    headers,
                });
                if (!res.ok) throw new Error('No se pudo eliminar');
                await loadQuotes();
            } catch (err) {
                dashError.textContent = err.message;
                dashError.hidden = false;
            }
        });

        actions.append(delBtn, saveBtn);
        right.append(select, notes, actions);

        item.append(left, right);
        quotesList.appendChild(item);
    });
}

async function loadQuotes() {
    dashError.hidden = true;
    try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/admin-quotes', { headers });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'No se pudieron cargar las cotizaciones.');

        currentQuotes = data.quotes || [];
        userLabel.textContent = data.adminEmail || '';
        updateStats(currentQuotes);
        renderQuotes();
    } catch (err) {
        dashError.textContent = err.message;
        dashError.hidden = false;
    }
}

async function showDashboard() {
    loginView.hidden = true;
    dashView.hidden = false;
    await loadQuotes();
}

function showLogin() {
    dashView.hidden = true;
    loginView.hidden = false;
}

async function initAdmin() {
    try {
        const cfgRes = await fetch('/api/public-config');
        const cfg = await cfgRes.json();
        if (!cfgRes.ok) throw new Error(cfg.error || 'Falta configurar Supabase en Vercel.');

        supabase = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        const { data } = await supabase.auth.getSession();
        if (data?.session) {
            await showDashboard();
        } else {
            showLogin();
        }
    } catch (err) {
        loginError.textContent = err.message;
        loginError.hidden = false;
    }
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!supabase) return;
    loginError.hidden = true;
    loginBtn.disabled = true;
    loginBtn.textContent = 'Entrando...';

    try {
        const email = document.getElementById('admin-email').value.trim();
        const password = document.getElementById('admin-password').value;
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await showDashboard();
    } catch (err) {
        loginError.textContent = err.message || 'Credenciales incorrectas.';
        loginError.hidden = false;
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Entrar';
    }
});

document.getElementById('admin-logout-btn').addEventListener('click', async () => {
    if (supabase) await supabase.auth.signOut();
    showLogin();
});

document.getElementById('admin-refresh-btn').addEventListener('click', loadQuotes);
searchInput.addEventListener('input', renderQuotes);

document.getElementById('admin-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-pill');
    if (!btn) return;
    document.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    activeFilter = btn.dataset.status || '';
    renderQuotes();
});

initAdmin();
