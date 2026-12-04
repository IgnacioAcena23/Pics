export function sendJson(res, status, payload) {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(payload));
}

export function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export async function readJsonBody(req) {
    if (req.body && typeof req.body === 'object') {
        return req.body;
    }
    const chunks = [];
    for await (const chunk of req) {
        chunks.push(chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    if (!raw) return {};
    return JSON.parse(raw);
}

export function getSupabaseEnv() {
    const rawUrl = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
    const supabaseUrl = rawUrl.replace(/\/rest\/v1$/i, '');
    const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
    const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    return { supabaseUrl, supabaseAnonKey, supabaseServiceKey };
}

export function buildSupabaseServiceHeaders(serviceKey, extra = {}) {
    const headers = {
        apikey: serviceKey,
        'Content-Type': 'application/json',
        ...extra,
    };
    if (!serviceKey.startsWith('sb_secret_')) {
        headers.Authorization = `Bearer ${serviceKey}`;
    }
    return headers;
}
