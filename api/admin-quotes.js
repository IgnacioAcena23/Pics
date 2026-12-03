import { getSupabaseEnv, readJsonBody, sendJson } from './_utils.js';

const ALLOWED_STATUSES = new Set(['nueva', 'en_revision', 'respondida', 'cerrada']);

async function verifyAdmin(req, supabaseUrl, supabaseAnonKey) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) return { ok: false, status: 401, error: 'Sesión requerida.' };

    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${token}`,
        },
    });

    if (!userRes.ok) {
        return { ok: false, status: 401, error: 'Token inválido o expirado.' };
    }

    const user = await userRes.json();
    const allowedAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (allowedAdminEmail && String(user.email || '').toLowerCase() !== allowedAdminEmail) {
        return { ok: false, status: 403, error: 'Usuario sin permisos de administrador.' };
    }

    return { ok: true, user };
}

export default async function handler(req, res) {
    const { supabaseUrl, supabaseAnonKey, supabaseServiceKey } = getSupabaseEnv();
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
        return sendJson(res, 500, { error: 'Configuración de Supabase incompleta.' });
    }

    const auth = await verifyAdmin(req, supabaseUrl, supabaseAnonKey);
    if (!auth.ok) {
        return sendJson(res, auth.status, { error: auth.error });
    }

    const headers = {
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
        'Content-Type': 'application/json',
    };

    if (req.method === 'GET') {
        const url = new URL(req.url, 'http://localhost');
        const statusFilter = url.searchParams.get('status') || '';
        let endpoint = `${supabaseUrl}/rest/v1/quotes?select=*&order=created_at.desc`;
        if (statusFilter && ALLOWED_STATUSES.has(statusFilter)) {
            endpoint += `&status=eq.${encodeURIComponent(statusFilter)}`;
        }

        const dbRes = await fetch(endpoint, { headers });
        if (!dbRes.ok) {
            return sendJson(res, 500, { error: 'Error consultando cotizaciones.' });
        }
        const quotes = await dbRes.json();
        return sendJson(res, 200, { quotes, adminEmail: auth.user.email });
    }

    if (req.method === 'PATCH') {
        let body;
        try {
            body = await readJsonBody(req);
        } catch {
            return sendJson(res, 400, { error: 'JSON inválido.' });
        }

        const id = String(body.id || '').trim();
        if (!id) return sendJson(res, 400, { error: 'Falta id de cotización.' });

        const patch = {};
        if (body.status !== undefined) {
            if (!ALLOWED_STATUSES.has(body.status)) {
                return sendJson(res, 400, { error: 'Estado inválido.' });
            }
            patch.status = body.status;
        }
        if (body.notes !== undefined) {
            patch.notes = String(body.notes || '');
        }

        const dbRes = await fetch(`${supabaseUrl}/rest/v1/quotes?id=eq.${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: { ...headers, Prefer: 'return=representation' },
            body: JSON.stringify(patch),
        });

        if (!dbRes.ok) {
            return sendJson(res, 500, { error: 'No se pudo actualizar la cotización.' });
        }
        const updated = await dbRes.json();
        return sendJson(res, 200, { quote: updated[0] || null });
    }

    if (req.method === 'DELETE') {
        const url = new URL(req.url, 'http://localhost');
        const id = url.searchParams.get('id') || '';
        if (!id) return sendJson(res, 400, { error: 'Falta id de cotización.' });

        const dbRes = await fetch(`${supabaseUrl}/rest/v1/quotes?id=eq.${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers,
        });

        if (!dbRes.ok) {
            return sendJson(res, 500, { error: 'No se pudo eliminar la cotización.' });
        }
        return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { error: 'Método no permitido' });
}
