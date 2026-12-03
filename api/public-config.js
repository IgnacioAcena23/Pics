import { getSupabaseEnv, sendJson } from './_utils.js';

export default async function handler(req, res) {
    if (req.method !== 'GET') {
        return sendJson(res, 405, { error: 'Método no permitido' });
    }

    const { supabaseUrl, supabaseAnonKey } = getSupabaseEnv();
    if (!supabaseUrl || !supabaseAnonKey) {
        return sendJson(res, 500, { error: 'Faltan variables SUPABASE_URL o SUPABASE_ANON_KEY en Vercel.' });
    }

    return sendJson(res, 200, { supabaseUrl, supabaseAnonKey });
}
